-- The exercises in a workout, so one can be added (by name) before any sets are logged.
-- Sets still reference the exercise directly; this table only records that the exercise is
-- part of the workout and when it was added, which orders the cards.

create table public.workout_exercises (
  workout_id   uuid not null references public.workouts (id) on delete cascade,
  exercise_id  uuid not null references public.exercises (id) on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (workout_id, exercise_id)
);

alter table public.workout_exercises enable row level security;

-- The workout and the exercise must both belong to the same user as the row.
create policy "own workout exercises" on public.workout_exercises
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid()))
    and exists (select 1 from public.exercises e where e.id = exercise_id and e.user_id = (select auth.uid()))
  );

create policy "visitors read shared workout exercises" on public.workout_exercises
  for select to anon
  using (private.is_visible_to_visitors(user_id));
