// Sets per muscle for Analytics: working sets per exercise per day, so the client can add up
// any week in the viewer's time zone and show which exercises make up a muscle's number.
//
// Counting follows the volume research (Pelland et al. 2024, "fractional" sets): an exercise's
// first muscle gets a full set and its second muscle half a set, since the second is usually
// helping (Bench Press: Chest 1, Triceps 0.5). Warm-ups don't count. Muscles are the ones
// picked for the exercise, else guessed from its name, same as the muscle filters.
//
// Parts roll up into their muscle: Lateral Raise tagged Side delts counts toward Shoulders and
// toward Side delts, with the same share (a part of the second muscle counts half too).

import { cleanMuscles, guessMuscles, isPart, muscleGroups, rootOf, sortMuscles, type Muscle } from "./muscles";

export type MuscleSetRow = {
  workout_id: string;
  exercise_id: string;
  set_type?: string | null;
  exercises: { name: string; equipment?: string | null; muscles?: unknown } | null;
};

/** Sets per muscle or part, by tag. */
export type MuscleCounts = Record<string, number>;
/** Working sets of one exercise on one day (YYYY-MM-DD), and the muscles it works, main one first. */
export type MuscleEntry = { date: string; exerciseId: string; name: string; muscles: Muscle[]; sets: number };

/** The muscles an exercise works, main one first: picked, else guessed from the name. */
export function exerciseMuscles(e: MuscleSetRow["exercises"]): Muscle[] {
  if (!e) return [];
  const picked = cleanMuscles(e.muscles);
  if (picked.length || e.equipment === "cardio") return picked;
  return guessMuscles(e.name);
}

/**
 * How much one set of an exercise counts for a muscle or part: 1 for its main muscle (and the
 * parts of it that are picked), 0.5 for its second muscle (and its parts), else 0.
 */
export function muscleShare(muscles: Muscle[], m: Muscle) {
  const groups = muscleGroups(muscles);
  const i = groups.findIndex((g) => g.root === rootOf(m));
  if (i < 0 || (isPart(m) && !groups[i].parts.includes(m))) return 0;
  return i === 0 ? 1 : 0.5;
}

/** Every muscle and part an exercise's sets count toward. */
export const countedTags = (muscles: Muscle[]) => muscleGroups(muscles).flatMap((g) => [g.root, ...g.parts]);

/** Working sets per exercise per day, oldest first. Warm-ups and exercises with no muscles are left out. */
export function muscleEntries(dateOf: Map<string, string>, sets: MuscleSetRow[]): MuscleEntry[] {
  const byKey = new Map<string, MuscleEntry>();
  for (const s of sets) {
    if (s.set_type === "warmup") continue;
    const date = dateOf.get(s.workout_id);
    if (!date) continue;
    const key = `${date}|${s.exercise_id}`;
    const entry = byKey.get(key);
    if (entry) {
      entry.sets += 1;
      continue;
    }
    const muscles = exerciseMuscles(s.exercises);
    if (!muscles.length) continue;
    byKey.set(key, { date, exerciseId: s.exercise_id, name: s.exercises?.name ?? "Exercise", muscles, sets: 1 });
  }
  return [...byKey.values()].sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

/** Sets per muscle over days from..to (inclusive). */
export function sumMuscleSets(entries: MuscleEntry[], from: string, to: string): MuscleCounts {
  const total: MuscleCounts = {};
  for (const e of entries) {
    if (e.date < from || e.date > to) continue;
    for (const m of countedTags(e.muscles)) total[m] = (total[m] ?? 0) + e.sets * muscleShare(e.muscles, m);
  }
  return total;
}

/** One exercise's part of a muscle's sets in a week. `counted` = sets × share. */
export type MuscleBreakdownRow = {
  exerciseId: string;
  name: string;
  sets: number;
  share: number;
  counted: number;
  /** Days it was done, oldest first. */
  dates: string[];
};

/** The exercises that make up a muscle's sets over days from..to, biggest part first. */
export function muscleBreakdown(entries: MuscleEntry[], muscle: Muscle, from: string, to: string): MuscleBreakdownRow[] {
  const byExercise = new Map<string, MuscleBreakdownRow>();
  for (const e of entries) {
    if (e.date < from || e.date > to) continue;
    const share = muscleShare(e.muscles, muscle);
    if (!share) continue;
    const row = byExercise.get(e.exerciseId) ?? { exerciseId: e.exerciseId, name: e.name, sets: 0, share, counted: 0, dates: [] };
    row.sets += e.sets;
    row.counted += e.sets * share;
    if (!row.dates.includes(e.date)) row.dates.push(e.date);
    byExercise.set(e.exerciseId, row);
  }
  return [...byExercise.values()].sort((a, b) => b.counted - a.counted || a.name.localeCompare(b.name));
}

/**
 * Which muscles the card lists: the pinned ones (muscles or parts), head to toe. Before any
 * are pinned, every main muscle trained in the recent window.
 */
export function shownMuscles(pinned: Muscle[] | null, recent: MuscleCounts): Muscle[] {
  if (pinned) return sortMuscles(pinned);
  return sortMuscles(Object.keys(recent).filter((m) => !isPart(m) && (recent[m] ?? 0) > 0));
}

/** "12", "7.5". */
export const setCount = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** The usual hypertrophy range: about 10–20 hard sets per muscle per week. */
export const SET_RANGE = { low: 10, high: 20 } as const;
