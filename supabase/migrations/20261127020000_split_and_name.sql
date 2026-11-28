-- Per-account display name and training split.
-- A split is a list of workout types ("Lower body", "Running", ...) with how many times a
-- week each is planned. Starting a workout can pick one of them; the workout keeps its own
-- name too, so history reads the same if a type is later renamed or deleted.

alter table public.profiles
  add column display_name text check (char_length(display_name) <= 40);

create table public.workout_types (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 40),
  per_week    smallint not null default 1 check (per_week between 1 and 7),
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);
create index workout_types_user_idx on public.workout_types (user_id, position, created_at);

alter table public.workout_types enable row level security;

create policy "own workout types" on public.workout_types
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Visitors (anon) can read the split of accounts that share their workouts, for Analytics.
create policy "visitors read shared workout types" on public.workout_types
  for select to anon
  using (private.is_visible_to_visitors(user_id));

alter table public.workouts
  add column workout_type_id uuid references public.workout_types (id) on delete set null;
create index workouts_type_idx on public.workouts (workout_type_id);

-- A workout may only point at one of its owner's own workout types.
alter policy "own workouts" on public.workouts
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      workout_type_id is null
      or exists (select 1 from public.workout_types t where t.id = workout_type_id and t.user_id = (select auth.uid()))
    )
  );

-- Visitors can read the profile (display name) of accounts that share their workouts, so the
-- header can say whose workouts they are looking at.
create policy "visitors read shared profiles" on public.profiles
  for select to anon
  using (visible_to_visitors);
