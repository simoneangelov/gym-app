-- An optional one-sentence description for each exercise, shown under its name.
alter table public.exercises
  add column description text
  check (description is null or char_length(description) <= 160);
