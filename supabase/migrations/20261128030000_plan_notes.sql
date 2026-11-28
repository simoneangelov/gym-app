-- A note on a planned workout (e.g. "go heavy", "gym closes early"): on its week_plan row,
-- which may then just hold the note with the workout still on its usual day.
alter table public.week_plan
  add column if not exists note text check (note is null or char_length(note) <= 500);
