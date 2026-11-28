-- Scheduling the split. Each workout type gets default weekdays (0 = Sunday … 6 = Saturday);
-- every week starts from those. week_plan holds changes to one week only: a slot (the
-- type's 1st, 2nd… time that week) moved to another day of that week, or skipped
-- (planned_on null). Weeks run Sunday to Saturday.

alter table public.workout_types
  add column if not exists days smallint[] not null default '{}'
  check (days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]);

create table public.week_plan (
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_type_id  uuid not null references public.workout_types (id) on delete cascade,
  week_start       date not null check (extract(dow from week_start) = 0),
  slot             smallint not null check (slot between 0 and 6),
  planned_on       date check (planned_on is null or (planned_on >= week_start and planned_on < week_start + 7)),
  created_at       timestamptz not null default now(),
  primary key (user_id, workout_type_id, week_start, slot)
);
create index week_plan_week_idx on public.week_plan (user_id, week_start);

alter table public.week_plan enable row level security;

create policy "own week plan" on public.week_plan
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workout_types t where t.id = workout_type_id and t.user_id = (select auth.uid()))
  );

create policy "visitors read shared week plans" on public.week_plan
  for select to anon
  using (private.is_visible_to_visitors(user_id));
