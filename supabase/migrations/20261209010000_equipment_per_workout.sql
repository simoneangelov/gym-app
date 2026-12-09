-- Equipment is chosen per workout, not per exercise. "Squat" is one exercise: one workout you
-- do it with dumbbells, the next with a barbell, and its history, "Last time" and charts cover
-- both. Each workout's card (workout_exercises) records the equipment it was done with;
-- exercises.equipment is now just what a new card starts with (the last one you picked).
--
-- Cardio stays its own kind: a cardio exercise can't switch to weights or back, and a cardio
-- "Rowing" and a weighted "Rowing" can both exist.
--
-- Dumbbell sets also record each dumbbell's weight (hand_weights: one or two of them); the
-- set's weight is their total, so 2 × 45 lb dumbbells count the same as a 90 lb barbell.

-- ---------- The equipment each workout used ----------

alter table public.workout_exercises
  add column if not exists equipment text
    check (equipment is null or equipment in ('barbell', 'dumbbell', 'kettlebell', 'machine', 'cable', 'bodyweight', 'cardio', 'other')),
  add column if not exists custom_equipment text;

alter table public.workout_exercises
  add constraint workout_exercises_custom_equipment_fkey
    foreign key (user_id, custom_equipment) references public.custom_equipment (user_id, name)
    on update cascade on delete set null (custom_equipment),
  add constraint workout_exercises_custom_equipment_other
    check (custom_equipment is null or equipment = 'other');

-- Every exercise logged in a workout gets a card row (older sets were sometimes logged
-- without one), placed at its first set or entry, so the card order doesn't change.
insert into public.workout_exercises (workout_id, exercise_id, user_id, created_at)
select workout_id, exercise_id, (array_agg(user_id))[1], min(created_at)
from (
  select workout_id, exercise_id, user_id, created_at from public.workout_sets
  union all
  select workout_id, exercise_id, user_id, created_at from public.cardio_entries
) logged
group by workout_id, exercise_id
on conflict (workout_id, exercise_id) do nothing;

-- Past workouts keep the equipment their exercise had.
update public.workout_exercises we
set equipment = e.equipment, custom_equipment = e.custom_equipment
from public.exercises e
where e.id = we.exercise_id and we.equipment is null;

-- ---------- Each dumbbell's weight ----------

alter table public.workout_sets
  add column if not exists hand_weights numeric(6, 2)[]
    check (hand_weights is null or (cardinality(hand_weights) between 1 and 2 and 0 <= all (hand_weights)));

-- ---------- One exercise per name ----------
-- Exercises with the same name (ignoring case) become one. The one you used most recently is
-- kept, with its equipment as the starting point; everything logged with the others moves to
-- it, and each of those workouts keeps the equipment it was done with.

create temp table exercise_merge as
with used as (
  select
    e.id,
    e.user_id,
    lower(e.name) as lname,
    e.equipment is not distinct from 'cardio' as cardio,
    e.created_at,
    greatest(
      (select max(s.created_at) from public.workout_sets s where s.exercise_id = e.id),
      (select max(c.created_at) from public.cardio_entries c where c.exercise_id = e.id)
    ) as last_used
  from public.exercises e
),
ranked as (
  select
    id,
    first_value(id) over (
      partition by user_id, lname, cardio
      order by last_used desc nulls last, created_at, id
    ) as keep
  from used
)
select id as loser, keep as survivor from ranked where id <> keep;

-- The kept one picks up a description, muscles or lb/kg it was missing.
update public.exercises s
set
  description = coalesce(
    s.description,
    (select l.description from public.exercises l join exercise_merge m on m.loser = l.id
     where m.survivor = s.id and l.description is not null limit 1)
  ),
  muscles = case
    when cardinality(s.muscles) > 0 then s.muscles
    else coalesce(
      (select l.muscles from public.exercises l join exercise_merge m on m.loser = l.id
       where m.survivor = s.id and cardinality(l.muscles) > 0 limit 1),
      s.muscles
    )
  end,
  unit = coalesce(
    s.unit,
    (select l.unit from public.exercises l join exercise_merge m on m.loser = l.id
     where m.survivor = s.id and l.unit is not null limit 1)
  )
where s.id in (select survivor from exercise_merge);

-- Cards: if a workout had both (say Squat with dumbbells and Squat with a barbell), they
-- become one card at the earlier spot, with that one's equipment.
insert into public.workout_exercises (workout_id, exercise_id, user_id, created_at, equipment, custom_equipment)
select distinct on (we.workout_id, m.survivor)
  we.workout_id, m.survivor, we.user_id, we.created_at, we.equipment, we.custom_equipment
from public.workout_exercises we
join exercise_merge m on m.loser = we.exercise_id
order by we.workout_id, m.survivor, we.created_at
on conflict (workout_id, exercise_id) do update
  set created_at = excluded.created_at,
      equipment = excluded.equipment,
      custom_equipment = excluded.custom_equipment
  where excluded.created_at < public.workout_exercises.created_at;
delete from public.workout_exercises where exercise_id in (select loser from exercise_merge);

-- Sets and cardio entries.
update public.workout_sets s set exercise_id = m.survivor from exercise_merge m where s.exercise_id = m.loser;
update public.cardio_entries c set exercise_id = m.survivor from exercise_merge m where c.exercise_id = m.loser;

-- Supersets.
insert into public.superset_members (workout_id, exercise_id, user_id, superset_id, created_at)
select distinct on (sm.workout_id, m.survivor)
  sm.workout_id, m.survivor, sm.user_id, sm.superset_id, sm.created_at
from public.superset_members sm
join exercise_merge m on m.loser = sm.exercise_id
order by sm.workout_id, m.survivor, sm.created_at
on conflict (workout_id, exercise_id) do nothing;
delete from public.superset_members where exercise_id in (select loser from exercise_merge);

-- Notes on an exercise in a workout: both kept if there were two.
insert into public.workout_exercise_notes (workout_id, exercise_id, user_id, note, updated_at)
select distinct on (n.workout_id, m.survivor)
  n.workout_id, m.survivor, n.user_id, n.note, n.updated_at
from public.workout_exercise_notes n
join exercise_merge m on m.loser = n.exercise_id
order by n.workout_id, m.survivor, n.updated_at desc
on conflict (workout_id, exercise_id) do update
  set note = left(public.workout_exercise_notes.note || ' · ' || excluded.note, 500);
delete from public.workout_exercise_notes where exercise_id in (select loser from exercise_merge);

-- Split templates.
insert into public.workout_type_exercises (workout_type_id, exercise_id, user_id, position, created_at, superset_key)
select distinct on (t.workout_type_id, m.survivor)
  t.workout_type_id, m.survivor, t.user_id, t.position, t.created_at, t.superset_key
from public.workout_type_exercises t
join exercise_merge m on m.loser = t.exercise_id
order by t.workout_type_id, m.survivor, t.position
on conflict (workout_type_id, exercise_id) do nothing;
delete from public.workout_type_exercises where exercise_id in (select loser from exercise_merge);

delete from public.exercises where id in (select loser from exercise_merge);
drop table exercise_merge;

-- One exercise per name from now on (a cardio one can share a name with a weighted one).
drop index if exists public.exercises_user_name_equipment_key;
create unique index exercises_user_name_kind_key
  on public.exercises (user_id, lower(name), (equipment is not distinct from 'cardio'));

-- ---------- Keeping cards' equipment filled in ----------

-- A new card starts with its exercise's equipment, unless it's given one.
create or replace function private.workout_exercise_equipment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.equipment is null then
    select e.equipment, e.custom_equipment
    into new.equipment, new.custom_equipment
    from public.exercises e
    where e.id = new.exercise_id;
  end if;
  return new;
end;
$$;
revoke all on function private.workout_exercise_equipment() from public;

create trigger workout_exercises_equipment
  before insert on public.workout_exercises
  for each row execute function private.workout_exercise_equipment();

-- Logging a set or entry makes sure its exercise has a card in that workout (which then
-- records the equipment), so every logged exercise has one.
create or replace function private.ensure_workout_exercise()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.workout_exercises (workout_id, exercise_id, user_id, created_at)
  values (new.workout_id, new.exercise_id, new.user_id, new.created_at)
  on conflict (workout_id, exercise_id) do nothing;
  return null;
end;
$$;
revoke all on function private.ensure_workout_exercise() from public;

create trigger workout_sets_ensure_card
  after insert on public.workout_sets
  for each row execute function private.ensure_workout_exercise();

create trigger cardio_entries_ensure_card
  after insert on public.cardio_entries
  for each row execute function private.ensure_workout_exercise();
