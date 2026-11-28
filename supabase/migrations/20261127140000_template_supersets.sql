-- Supersets in templates: template exercises sharing a superset_key are a superset (or
-- triset…). Starting a workout from the template links them in the new workout too.
alter table public.workout_type_exercises add column superset_key uuid;
