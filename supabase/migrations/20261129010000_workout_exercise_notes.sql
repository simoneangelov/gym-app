-- A note on one exercise in one workout ("left knee felt off", "seat at 4"). It belongs to
-- that workout only: the next workout with the exercise shows it next to "Last time", but
-- doesn't carry it over. (The exercise's own description is the note that always shows.)

create table public.workout_exercise_notes (
  workout_id   uuid not null references public.workouts (id) on delete cascade,
  exercise_id  uuid not null references public.exercises (id) on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  note         text not null check (char_length(note) between 1 and 500),
  updated_at   timestamptz not null default now(),
  primary key (workout_id, exercise_id)
);

create index workout_exercise_notes_exercise on public.workout_exercise_notes (exercise_id);

alter table public.workout_exercise_notes enable row level security;

-- The workout and the exercise must both belong to the same user as the row.
create policy "own workout exercise notes" on public.workout_exercise_notes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid()))
    and exists (select 1 from public.exercises e where e.id = exercise_id and e.user_id = (select auth.uid()))
  );

create policy "visitors read shared workout exercise notes" on public.workout_exercise_notes
  for select to anon
  using (private.is_visible_to_visitors(user_id));
