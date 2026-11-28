-- Each logged set has a type: a normal working set, a warm-up, a drop set (a lighter set
-- straight after the one before it), or a set taken to failure.

alter table public.workout_sets
  add column set_type text not null default 'normal'
  check (set_type in ('normal', 'warmup', 'drop', 'failure'));
