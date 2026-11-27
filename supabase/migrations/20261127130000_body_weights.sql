-- A body-weight log: one entry per day (pounds, like set weights). Used for bodyweight
-- exercises (real load = body weight + added weight) and relative strength in Trends.

create table public.body_weights (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measured_on  date not null default current_date,
  weight       numeric(6, 2) not null check (weight > 0 and weight < 1500),
  created_at   timestamptz not null default now(),
  primary key (user_id, measured_on)
);

alter table public.body_weights enable row level security;

create policy "own body weights" on public.body_weights
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
