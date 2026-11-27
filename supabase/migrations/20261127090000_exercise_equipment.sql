-- Equipment is part of an exercise ("Squat · Barbell" vs "Goblet squat · Dumbbell"), chosen
-- once when the exercise is created. The same name with different equipment is a different
-- exercise, since the weights aren't comparable.

alter table public.exercises
  add column equipment text
  check (equipment in ('barbell', 'dumbbell', 'kettlebell', 'machine', 'cable', 'bodyweight', 'other'));

drop index public.exercises_user_name_key;
create unique index exercises_user_name_equipment_key
  on public.exercises (user_id, lower(name), coalesce(equipment, ''));

-- Turn names that start with equipment ("BB squats", "Dumbbell row") into the plain movement
-- plus equipment ("Squats" · barbell), unless that would collide with an existing exercise.
with parsed as (
  select
    id,
    user_id,
    case lower(split_part(name, ' ', 1))
      when 'bb' then 'barbell' when 'barbell' then 'barbell'
      when 'db' then 'dumbbell' when 'dumbbell' then 'dumbbell'
      when 'kb' then 'kettlebell' when 'kettlebell' then 'kettlebell'
    end as equipment,
    trim(substr(name, length(split_part(name, ' ', 1)) + 1)) as rest
  from public.exercises
  where equipment is null
)
update public.exercises e
set name = upper(left(p.rest, 1)) || substr(p.rest, 2),
    equipment = p.equipment
from parsed p
where e.id = p.id
  and p.equipment is not null
  and p.rest <> ''
  and not exists (
    select 1 from public.exercises o
    where o.user_id = p.user_id and lower(o.name) = lower(p.rest) and o.equipment = p.equipment
  );
