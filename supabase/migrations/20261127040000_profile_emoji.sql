-- An emoji each member picks to represent themselves: shown next to "<name>'s workouts"
-- in the header and next to their name on other members' calendars.

alter table public.profiles
  add column emoji text check (char_length(emoji) <= 16);

-- member_activity() now also returns each member's emoji. Its return type changes, so it is
-- dropped and recreated (same rules as before: name, emoji, date and label only).
drop function public.member_activity(date, date);

create function public.member_activity(since date, until date)
returns table (member_name text, member_emoji text, performed_on date, label text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(nullif(trim(p.display_name), ''), 'A member') as member_name,
    nullif(trim(p.emoji), '') as member_emoji,
    w.performed_on,
    w.name as label
  from public.workouts w
  left join public.profiles p on p.user_id = w.user_id
  where (select auth.uid()) is not null
    and w.user_id <> (select auth.uid())
    and w.performed_on between since and until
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
