-- Incline (percent) on cardio entries, e.g. a treadmill walk at 5%. Only for the record:
-- nothing is worked out from it.
alter table public.cardio_entries
  add column if not exists incline numeric(4, 1) check (incline is null or incline between 0 and 100);
