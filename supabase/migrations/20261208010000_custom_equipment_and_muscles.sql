-- Your own equipment types (TRX, Landmine, Rings…), on top of the built-in ones, and the
-- muscles an exercise mainly works (up to 2, optional), for searching and filtering.

create table if not exists public.custom_equipment (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 30),
  created_at  timestamptz not null default now(),
  primary key (user_id, name)
);
-- "TRX" and "trx" are the same equipment.
create unique index if not exists custom_equipment_user_lower_name_key
  on public.custom_equipment (user_id, lower(name));

alter table public.custom_equipment enable row level security;

create policy "own custom equipment" on public.custom_equipment
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- An exercise with your own equipment keeps equipment 'other' (logged as weight × reps) and
-- names it in custom_equipment. Renaming the equipment renames it on its exercises; deleting
-- it leaves them as plain "Other".
alter table public.exercises
  add column if not exists custom_equipment text,
  add column if not exists muscles text[] not null default '{}';

alter table public.exercises
  add constraint exercises_custom_equipment_fkey
    foreign key (user_id, custom_equipment) references public.custom_equipment (user_id, name)
    on update cascade on delete set null (custom_equipment),
  add constraint exercises_custom_equipment_other
    check (custom_equipment is null or equipment = 'other'),
  add constraint exercises_muscles_check
    check (
      cardinality(muscles) <= 2
      and muscles <@ array[
        'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms',
        'core', 'glutes', 'quads', 'hamstrings', 'calves', 'full_body'
      ]::text[]
    );

create index if not exists exercises_custom_equipment_idx
  on public.exercises (user_id, custom_equipment) where custom_equipment is not null;

-- Same name is a different exercise with different equipment, your own ones included.
drop index if exists public.exercises_user_name_equipment_key;
create unique index exercises_user_name_equipment_key
  on public.exercises (user_id, lower(name), coalesce(equipment, ''), lower(coalesce(custom_equipment, '')));
