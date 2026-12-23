-- An exercise can have as many muscles and parts as you want (was 8 tags). The check only
-- keeps junk out; keep in sync with MAX_MUSCLE_TAGS in src/lib/muscles.ts.
alter table public.exercises
  drop constraint if exists exercises_muscles_check;
alter table public.exercises
  add constraint exercises_muscles_check check (cardinality(muscles) <= 200);
