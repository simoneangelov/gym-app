-- Visitor comments: people browsing as visitors can leave a short comment for a member who
-- shares their workouts (on one workout, or on their page). The member sees them in the app
-- and marks them as seen. Visitors can't read any comments.
--
-- Visitors aren't signed in, so they never write to the table directly: they call
-- leave_visitor_comment(), which checks the member shares, the workout is theirs, the
-- lengths, and a rate limit, then inserts.

create table public.visitor_comments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  workout_id   uuid references public.workouts (id) on delete cascade,
  author_name  text check (author_name is null or char_length(author_name) between 1 and 40),
  body         text not null check (char_length(trim(body)) between 1 and 500),
  created_at   timestamptz not null default now(),
  seen_at      timestamptz
);
create index visitor_comments_user_idx on public.visitor_comments (user_id, created_at desc);

alter table public.visitor_comments enable row level security;

-- The member reads, marks as seen and deletes their own comments. No insert policy: only
-- leave_visitor_comment() writes.
create policy "own comments: read" on public.visitor_comments
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "own comments: mark seen" on public.visitor_comments
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "own comments: delete" on public.visitor_comments
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create function public.leave_visitor_comment(member uuid, workout uuid, name text, body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_body text := trim(body);
  clean_name text := nullif(trim(coalesce(name, '')), '');
begin
  if not private.is_visible_to_visitors(member) then
    raise exception 'This member is not sharing.';
  end if;
  if clean_body is null or char_length(clean_body) < 1 or char_length(clean_body) > 500 then
    raise exception 'A comment is 1 to 500 characters.';
  end if;
  if clean_name is not null and char_length(clean_name) > 40 then
    raise exception 'A name is up to 40 characters.';
  end if;
  if workout is not null
     and not exists (select 1 from public.workouts w where w.id = workout and w.user_id = member) then
    raise exception 'That workout is not theirs.';
  end if;
  -- Flood guard: at most 30 comments per member per hour, and 300 overall.
  if (select count(*) from public.visitor_comments c
      where c.user_id = member and c.created_at > now() - interval '1 hour') >= 30
     or (select count(*) from public.visitor_comments c
      where c.created_at > now() - interval '1 hour') >= 300 then
    raise exception 'Too many comments right now. Try again later.';
  end if;
  insert into public.visitor_comments (user_id, workout_id, author_name, body)
  values (member, workout, clean_name, clean_body);
end;
$$;

revoke all on function public.leave_visitor_comment(uuid, uuid, text, text) from public;
grant execute on function public.leave_visitor_comment(uuid, uuid, text, text) to anon;
