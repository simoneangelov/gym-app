-- Seeing other members on your calendar.
-- show_members:       this account wants other members' workout days on its calendar (opt in).
-- share_with_members: this account's workout days may appear on other members' calendars
--                     (on by default; turning it off hides them).
-- Only the member's display name, the date and the workout's label are ever shared, through
-- member_activity() below. The tables themselves stay private to their owner.

alter table public.profiles
  add column show_members boolean not null default false,
  add column share_with_members boolean not null default true;

create function public.member_activity(since date, until date)
returns table (member_name text, performed_on date, label text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(nullif(trim(p.display_name), ''), 'A member') as member_name,
    w.performed_on,
    w.name as label
  from public.workouts w
  left join public.profiles p on p.user_id = w.user_id
  where (select auth.uid()) is not null
    and w.user_id <> (select auth.uid())
    and w.performed_on between since and until
    -- Members without a profile row yet get the default (shared).
    and coalesce(p.share_with_members, true)
    -- Only for callers who turned "Show other members" on.
    and exists (
      select 1 from public.profiles me
      where me.user_id = (select auth.uid()) and me.show_members
    )
  order by w.performed_on, w.created_at
  limit 2000;
$$;

revoke all on function public.member_activity(date, date) from public, anon;
grant execute on function public.member_activity(date, date) to authenticated;
