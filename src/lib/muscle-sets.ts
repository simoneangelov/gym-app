// Sets per muscle for Analytics: how many working sets each muscle got, by day, so the client
// can add up any week in the viewer's time zone.
//
// Counting follows the volume research (Pelland et al. 2024, "fractional" sets): an exercise's
// first muscle gets a full set and its second muscle half a set, since the second is usually
// helping (Bench Press: Chest 1, Triceps 0.5). Warm-ups don't count. Muscles are the ones
// picked for the exercise, else guessed from its name, same as the muscle filters.

import { MUSCLES, cleanMuscles, guessMuscles, type Muscle } from "./muscles";

export type MuscleSetRow = {
  workout_id: string;
  set_type?: string | null;
  exercises: { name: string; equipment?: string | null; muscles?: unknown } | null;
};

export type MuscleCounts = Partial<Record<Muscle, number>>;
/** One entry per day with sets: date (YYYY-MM-DD) and sets per muscle. */
export type MuscleDay = { date: string; counts: MuscleCounts };

/** The muscles an exercise works, main one first: picked, else guessed from the name. */
export function exerciseMuscles(e: MuscleSetRow["exercises"]): Muscle[] {
  if (!e) return [];
  const picked = cleanMuscles(e.muscles);
  if (picked.length || e.equipment === "cardio") return picked;
  return guessMuscles(e.name);
}

export function muscleSetsByDay(dateOf: Map<string, string>, sets: MuscleSetRow[]): MuscleDay[] {
  const byDate = new Map<string, MuscleCounts>();
  for (const s of sets) {
    if (s.set_type === "warmup") continue;
    const date = dateOf.get(s.workout_id);
    if (!date) continue;
    const muscles = exerciseMuscles(s.exercises);
    if (!muscles.length) continue;
    const counts = byDate.get(date) ?? {};
    muscles.forEach((m, i) => {
      counts[m] = (counts[m] ?? 0) + (i === 0 ? 1 : 0.5);
    });
    byDate.set(date, counts);
  }
  return [...byDate].map(([date, counts]) => ({ date, counts })).sort((a, b) => a.date.localeCompare(b.date));
}

/** Sets per muscle over days from..to (inclusive). */
export function sumMuscleSets(days: MuscleDay[], from: string, to: string): MuscleCounts {
  const total: MuscleCounts = {};
  for (const d of days) {
    if (d.date < from || d.date > to) continue;
    for (const [m, n] of Object.entries(d.counts) as [Muscle, number][]) total[m] = (total[m] ?? 0) + n;
  }
  return total;
}

/**
 * Which muscles the card lists: the pinned ones, head to toe. Before any are pinned, every
 * muscle trained in the recent window.
 */
export function shownMuscles(pinned: Muscle[] | null, recent: MuscleCounts): Muscle[] {
  if (pinned) return MUSCLES.filter((m) => pinned.includes(m));
  return MUSCLES.filter((m) => (recent[m] ?? 0) > 0);
}

/** "12", "7.5". */
export const setCount = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** The usual hypertrophy range: about 10–20 hard sets per muscle per week. */
export const SET_RANGE = { low: 10, high: 20 } as const;
