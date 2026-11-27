-- A workout is "ongoing" from when it is started (created_at) until "Finish workout" sets
-- finished_at. The app also stops treating an unfinished workout as ongoing after 12 hours,
-- so older workouts (which have no finished_at) need no backfill.

alter table public.workouts
  add column finished_at timestamptz;

-- Whether live workouts show a running timer (Settings → Workout timer). Off by default.
alter table public.profiles
  add column show_timer boolean not null default false;
