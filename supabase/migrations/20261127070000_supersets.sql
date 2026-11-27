-- Supersets: exercises in a workout that are done back to back, alternating sets.
-- Each row puts one exercise of one workout into a superset; rows sharing superset_id form
-- the group. An exercise is in at most one superset per workout.

create table public.superset_members (
  workout_id   uuid not null references public.workouts (id) on delete cascade,
  exercise_id  uuid not null references public.exercises (id) on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  superset_id  uuid not null,
  created_at   timestamptz not null default now(),
  primary key (workout_id, exercise_id)
);
create index superset_members_group_idx on public.superset_members (superset_id);

alter table public.superset_members enable row level security;

-- The workout and the exercise must both belong to the same user as the row.
create policy "own superset members" on public.superset_members
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid()))
    and exists (select 1 from public.exercises e where e.id = exercise_id and e.user_id = (select auth.uid()))
  );

-- Visitors can see supersets in shared accounts' workouts, like the rest of the log.
create policy "visitors read shared superset members" on public.superset_members
  for select to anon
  using (private.is_visible_to_visitors(user_id));
