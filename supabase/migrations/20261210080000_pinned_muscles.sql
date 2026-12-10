-- Muscles pinned on Analytics → Sets per muscle (the ones the person cares about tracking).
-- Null means never picked: the card then shows every muscle trained lately.
-- Values come from src/lib/muscles.ts (same list as exercises_muscles_check).
alter table public.profiles
  add column if not exists pinned_muscles text[];

alter table public.profiles
  drop constraint if exists profiles_pinned_muscles_check;
alter table public.profiles
  add constraint profiles_pinned_muscles_check check (
    pinned_muscles is null
    or pinned_muscles <@ array[
      'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms',
      'core', 'glutes', 'quads', 'hamstrings', 'calves', 'full_body'
    ]::text[]
  );
