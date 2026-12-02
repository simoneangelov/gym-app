-- Things put on a calendar day from History (the + on the calendar): a note on the day, the
-- day marked as a rest day, or a workout scheduled for it (one of the split's types, or a
-- custom one with just a name, each with an optional note). Scheduled workouts sit on top of
-- the split's weekly days (week_plan still moves or skips those). At most one note and one
-- rest mark per day.

create table public.calendar_items (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day              date not null,
  kind             text not null check (kind in ('note', 'rest', 'workout')),
  workout_type_id  uuid references public.workout_types (id) on delete cascade,
  name             text check (name is null or char_length(name) between 1 and 80),
  note             text check (note is null or char_length(note) between 1 and 500),
  created_at       timestamptz not null default now(),
  check (kind <> 'note' or note is not null),
  check (kind <> 'workout' or workout_type_id is not null or name is not null),
  check (kind = 'workout' or workout_type_id is null)
);

create index calendar_items_day_idx on public.calendar_items (user_id, day);
create unique index calendar_items_one_note_or_rest on public.calendar_items (user_id, day, kind)
  where kind <> 'workout';

alter table public.calendar_items enable row level security;

create policy "own calendar items" on public.calendar_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      workout_type_id is null
      or exists (select 1 from public.workout_types t where t.id = workout_type_id and t.user_id = (select auth.uid()))
    )
  );

create policy "visitors read shared calendar items" on public.calendar_items
  for select to anon
  using (private.is_visible_to_visitors(user_id));
