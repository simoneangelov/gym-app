-- Templates: the exercises each workout in a split starts with. Starting a workout of that
-- type adds these exercises (in order) as empty cards; you can still add or remove any.

create table public.workout_type_exercises (
  workout_type_id  uuid not null references public.workout_types (id) on delete cascade,
  exercise_id      uuid not null references public.exercises (id) on delete cascade,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  primary key (workout_type_id, exercise_id)
);
create index workout_type_exercises_order_idx on public.workout_type_exercises (workout_type_id, position);

alter table public.workout_type_exercises enable row level security;

-- The workout type and the exercise must both belong to the same user as the row.
create policy "own workout type exercises" on public.workout_type_exercises
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workout_types t where t.id = workout_type_id and t.user_id = (select auth.uid()))
    and exists (select 1 from public.exercises e where e.id = exercise_id and e.user_id = (select auth.uid()))
  );
