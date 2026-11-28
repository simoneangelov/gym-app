-- A weight unit per exercise (null: follow the account's lb/kg setting), switched from the
-- exercise's ⋯ menu in a workout. Weights are still stored in pounds; this only changes how
-- that exercise's weights are shown and typed.
alter table public.exercises
  add column if not exists unit text check (unit is null or unit in ('lb', 'kg'));
