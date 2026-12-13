-- Your own muscles (Brachialis, Neck…) and parts of muscles (Shoulders → your own part), on
-- top of the built-in ones in src/lib/muscles.ts. Parts of built-in muscles (Side delts,
-- Lats…) need no rows: they're tags like 'shoulders/side_delts'.
--
-- parent '' = a main muscle of your own; otherwise the muscle it's part of ('shoulders', or
-- the name of one of your own). An exercise's tag for it is parent/name, or just name.
create table if not exists public.custom_muscles (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  parent      text not null default '',
  name        text not null check (
    char_length(name) between 1 and 30
    and name = btrim(name)
    and position('/' in name) = 0
  ),
  created_at  timestamptz not null default now(),
  primary key (user_id, parent, name)
);
-- "Brachialis" and "brachialis" are the same muscle.
create unique index if not exists custom_muscles_user_parent_lower_name_key
  on public.custom_muscles (user_id, lower(parent), lower(name));

alter table public.custom_muscles enable row level security;

drop policy if exists "own custom muscles" on public.custom_muscles;
create policy "own custom muscles" on public.custom_muscles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Exercises can now carry parts and your own muscles: up to 2 main muscles, 8 tags in all.
-- The app keeps the tags tidy (src/lib/muscles.ts cleanMuscles).
alter table public.exercises
  drop constraint if exists exercises_muscles_check;
alter table public.exercises
  add constraint exercises_muscles_check check (cardinality(muscles) <= 8);

-- Analytics can pin parts and your own muscles too.
alter table public.profiles
  drop constraint if exists profiles_pinned_muscles_check;
alter table public.profiles
  add constraint profiles_pinned_muscles_check check (
    pinned_muscles is null or cardinality(pinned_muscles) <= 100
  );
