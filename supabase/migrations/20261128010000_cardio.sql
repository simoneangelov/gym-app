-- Cardio: exercises with equipment 'cardio' (Running, Cycling, Rowing…) are logged as
-- entries with optional duration, distance, heart rate, effort and notes, instead of
-- weight × reps sets. Pace and speed are worked out in the app from duration and distance.

alter table public.exercises drop constraint if exists exercises_equipment_check;
alter table public.exercises
  add constraint exercises_equipment_check
  check (equipment in ('barbell', 'dumbbell', 'kettlebell', 'machine', 'cable', 'bodyweight', 'cardio', 'other'));

create table public.cardio_entries (
  id                uuid primary key default gen_random_uuid(),
  workout_id        uuid not null references public.workouts (id) on delete cascade,
  exercise_id       uuid not null references public.exercises (id) on delete cascade,
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  duration_seconds  integer check (duration_seconds is null or duration_seconds between 1 and 86400),
  distance_m        numeric(9, 1) check (distance_m is null or (distance_m > 0 and distance_m < 1000000)),
  avg_heart_rate    smallint check (avg_heart_rate is null or avg_heart_rate between 30 and 250),
  effort            smallint check (effort is null or effort between 1 and 10),
  notes             text check (notes is null or char_length(notes) <= 500),
  created_at        timestamptz not null default now(),
  -- Something has to be logged.
  check (duration_seconds is not null or distance_m is not null)
);
create index cardio_entries_workout_idx on public.cardio_entries (workout_id, created_at);
create index cardio_entries_exercise_idx on public.cardio_entries (exercise_id, created_at);

alter table public.cardio_entries enable row level security;

create policy "own cardio entries" on public.cardio_entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid()))
    and exists (select 1 from public.exercises e where e.id = exercise_id and e.user_id = (select auth.uid()))
  );

create policy "visitors read shared cardio entries" on public.cardio_entries
  for select to anon
  using (private.is_visible_to_visitors(user_id));
