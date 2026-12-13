// Pure helpers for the Analytics page. Weights come in pounds (as stored) and are converted
// to the viewer's unit. Anything that depends on "today" lives in the client view, which
// knows the viewer's time zone.

import { toUnit, type WeightUnit } from "./units";

export type AnalyticsWorkout = { id: string; performed_on: string; workout_type_id: string | null };
export type AnalyticsSet = {
  workout_id: string;
  exercise_id: string;
  reps: number;
  weight: number;
  set_type?: string | null;
  exercises: { name: string } | null;
};

/** Per workout: date, split type, set count and volume, all the client needs for week maths. */
export type WorkoutSummary = { date: string; typeId: string | null; sets: number; volume: number };
export type ExerciseStat = {
  name: string;
  sets: number;
  sessions: number;
  /** Best estimated 1RM and the set behind it. */
  bestE1rm: number;
  bestDate: string;
  e1rmSet: { weight: number; reps: number };
  /** Real PR: the heaviest weight actually lifted (most reps at it), and when you first did it. */
  pr: { weight: number; reps: number; date: string } | null;
};

/** Epley estimate of one-rep max (same formula as the Exercises page). */
export const e1rm = (w: number, r: number) => (r <= 1 ? w : w * (1 + r / 30));

export function summarize(workouts: AnalyticsWorkout[], sets: AnalyticsSet[], unit: WeightUnit) {
  const dateOf = new Map(workouts.map((w) => [w.id, w.performed_on]));
  const perWorkout = new Map(workouts.map((w) => [w.id, { sets: 0, volume: 0 }]));
  const byExercise = new Map<string, ExerciseStat & { workoutIds: Set<string> }>();
  let totalVolume = 0;

  for (const s of sets) {
    const date = dateOf.get(s.workout_id);
    if (!date) continue;
    const weight = toUnit(s.weight, unit);
    const volume = weight * s.reps;
    totalVolume += volume;
    const w = perWorkout.get(s.workout_id)!;
    w.sets += 1;
    w.volume += volume;

    const ex = byExercise.get(s.exercise_id) ?? {
      name: s.exercises?.name ?? "Exercise",
      sets: 0,
      sessions: 0,
      bestE1rm: 0,
      bestDate: "",
      e1rmSet: { weight: 0, reps: 0 },
      pr: null,
      workoutIds: new Set<string>(),
    };
    ex.sets += 1;
    ex.workoutIds.add(s.workout_id);
    // Bests count working sets only (as on the exercise page). Ties go to the first time you
    // did it, since matching a best isn't a new one.
    if (s.reps > 0 && weight > 0 && s.set_type !== "warmup" && s.set_type !== "drop") {
      const est = e1rm(weight, s.reps);
      if (est > ex.bestE1rm || (est === ex.bestE1rm && date < ex.bestDate)) {
        ex.bestE1rm = est;
        ex.bestDate = date;
        ex.e1rmSet = { weight, reps: s.reps };
      }
      const pr = ex.pr;
      if (
        !pr ||
        weight > pr.weight ||
        (weight === pr.weight && (s.reps > pr.reps || (s.reps === pr.reps && date < pr.date)))
      ) {
        ex.pr = { weight, reps: s.reps, date };
      }
    }
    byExercise.set(s.exercise_id, ex);
  }

  const exercises: ExerciseStat[] = [...byExercise.values()].map(({ workoutIds, ...e }) => ({
    ...e,
    sessions: workoutIds.size,
  }));

  const summaries: WorkoutSummary[] = workouts.map((w) => ({
    date: w.performed_on,
    typeId: w.workout_type_id,
    ...perWorkout.get(w.id)!,
  }));

  return {
    workouts: summaries,
    totalWorkouts: workouts.length,
    totalSets: sets.filter((s) => dateOf.has(s.workout_id)).length,
    totalVolume,
    firstDate: workouts.reduce<string | null>((min, w) => (!min || w.performed_on < min ? w.performed_on : min), null),
    mostTrained: [...exercises].sort((a, b) => b.sets - a.sets || a.name.localeCompare(b.name)).slice(0, 5),
    /** Real PRs (heaviest lift), newest first. */
    recentPRs: exercises
      .filter((e) => e.pr)
      .sort((a, b) => b.pr!.date.localeCompare(a.pr!.date) || b.pr!.weight - a.pr!.weight)
      .slice(0, 5),
    /** Best estimated 1RMs, newest first. */
    recentE1rms: exercises
      .filter((e) => e.bestE1rm > 0)
      .sort((a, b) => b.bestDate.localeCompare(a.bestDate) || b.bestE1rm - a.bestE1rm)
      .slice(0, 5),
  };
}

/**
 * Weeks in a row (Sunday-start, given as each week's Sunday) with at least one workout,
 * counting back from this week. A week still in progress with nothing logged yet doesn't
 * break the streak; counting starts from last week instead.
 */
export function weekStreak(weekStartsWithWorkouts: Set<string>, thisWeekStart: string) {
  const back = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d - 7);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  };
  let week = weekStartsWithWorkouts.has(thisWeekStart) ? thisWeekStart : back(thisWeekStart);
  let streak = 0;
  while (weekStartsWithWorkouts.has(week)) {
    streak += 1;
    week = back(week);
  }
  return streak;
}
