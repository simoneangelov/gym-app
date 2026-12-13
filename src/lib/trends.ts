import { plateStep, type WeightUnit } from "./units";

// "See trends" for one exercise: past sessions, best and heaviest sets, and a suggestion for
// today's working set. Weights are in the user's unit.

export type TrendSet = { weight: number; reps: number; set_type?: string | null };
export type TrendSession = { date: string; workoutId: string; sets: TrendSet[] };

export type BodyWeight = { date: string; weight: number };

/** Body weight on a date: the latest entry on or before it, else the earliest one (or null). */
export function bodyWeightOn(date: string, log: BodyWeight[]) {
  if (!log.length) return null;
  const sorted = [...log].sort((a, b) => a.date.localeCompare(b.date));
  let found = sorted[0].weight;
  for (const e of sorted) if (e.date <= date) found = e.weight;
  return found;
}

/**
 * For a bodyweight exercise (pull-ups, dips…) the real load is body weight plus any added
 * weight, so each set's weight becomes that sum on the session's date. Without a body-weight
 * log the sets are left as they are.
 */
export function withBodyWeight(sessions: TrendSession[], log: BodyWeight[]): TrendSession[] {
  if (!log.length) return sessions;
  return sessions.map((s) => {
    const bw = bodyWeightOn(s.date, log) ?? 0;
    return { ...s, sets: s.sets.map((x) => ({ ...x, weight: Math.round((x.weight + bw) * 10) / 10 })) };
  });
}

/** Estimated one-rep max (Epley). A single rep is its own max. */
export const e1rm = (weight: number, reps: number) => (reps <= 1 ? weight : weight * (1 + reps / 30));

/** Sets that count toward progress: not warm-ups or drop sets, and with reps. */
export const workingSets = (sets: TrendSet[]) => sets.filter((s) => s.reps > 0 && s.set_type !== "warmup" && s.set_type !== "drop");

/** A session's top set: heaviest weight, then most reps. */
export function topSet(sets: TrendSet[]) {
  return workingSets(sets).reduce<TrendSet | null>(
    (best, s) => (!best || s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps) ? s : best),
    null,
  );
}

const weeksBetween = (a: string, b: string) => Math.abs(Date.parse(b) - Date.parse(a)) / (7 * 864e5);

export type Suggestion = { weight: number; reps: number; reason: string; kind: "increase" | "plateau" | "build" };

export type Trend = {
  /** Most recent session first. */
  sessions: TrendSession[];
  last: TrendSession | null;
  best: { e1rm: number; weight: number; reps: number; date: string } | null;
  heaviest: { weight: number; reps: number; date: string } | null;
  /** Each session's best estimated 1RM, oldest first, for the chart. */
  points: { date: string; value: number }[];
  /** Sessions since the one with the best estimated 1RM (0: the last session was the best). */
  sessionsSinceBest: number;
  weeksSinceBest: number;
  suggestion: Suggestion | null;
};

/**
 * Trend for one exercise from its past sessions (any order). The suggestion follows the
 * usual progressive-overload rule of thumb (ACSM: add about 2–10% once the current load
 * is repeatable for a rep or two more than planned), rounded to a real plate jump:
 * - repeated the same top set (or beat it) last two sessions → add a little weight;
 * - no new best in 3+ sessions over 3+ weeks → plateau: a small jump, or a rep, or a lighter week;
 * - otherwise → match last time and add a rep.
 */
export function analyzeTrend(input: TrendSession[], unit: WeightUnit, today: string): Trend {
  const sessions = input
    .filter((s) => workingSets(s.sets).length > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
  const last = sessions[0] ?? null;

  let best: Trend["best"] = null;
  let heaviest: Trend["heaviest"] = null;
  let bestIndex = -1;
  sessions.forEach((s, i) => {
    for (const set of workingSets(s.sets)) {
      const est = e1rm(set.weight, set.reps);
      // Ties go to the older session, so "since best" counts sessions with no improvement.
      if (!best || est > best.e1rm || (est === best.e1rm && i > bestIndex)) {
        best = { e1rm: est, weight: set.weight, reps: set.reps, date: s.date };
        bestIndex = i;
      }
      // Sessions run newest first, so an exact tie moves it back to the first time you lifted it.
      if (!heaviest || set.weight > heaviest.weight || (set.weight === heaviest.weight && set.reps >= heaviest.reps)) {
        heaviest = { weight: set.weight, reps: set.reps, date: s.date };
      }
    }
  });

  const points = [...sessions]
    .reverse()
    .map((s) => ({ date: s.date, value: Math.max(...workingSets(s.sets).map((x) => e1rm(x.weight, x.reps))) }));

  const sessionsSinceBest = bestIndex < 0 ? 0 : bestIndex;
  const weeksSinceBest = best ? weeksBetween((best as { date: string }).date, today) : 0;

  return {
    sessions,
    last,
    best,
    heaviest,
    points,
    sessionsSinceBest,
    weeksSinceBest,
    suggestion: suggest(sessions, unit, sessionsSinceBest, weeksSinceBest),
  };
}

/** A little more weight: about 2.5%, rounded up to the next plate jump (at least one). */
export function nextWeight(weight: number, unit: WeightUnit) {
  const step = plateStep(unit);
  return Math.max(weight + step, Math.ceil((weight * 1.025) / step) * step);
}

function suggest(sessions: TrendSession[], unit: WeightUnit, sinceBest: number, weeksSinceBest: number): Suggestion | null {
  const lastTop = sessions[0] ? topSet(sessions[0].sets) : null;
  if (!lastTop) return null;
  const prevTop = sessions[1] ? topSet(sessions[1].sets) : null;

  if (sinceBest >= 3 && weeksSinceBest >= 3) {
    return {
      kind: "plateau",
      weight: nextWeight(lastTop.weight, unit),
      reps: lastTop.reps,
      reason: `No higher est. 1RM in ${sinceBest} sessions (${Math.round(weeksSinceBest)} weeks). Try a small jump, or one more rep at ${lastTop.weight}. If it still stalls, a lighter week often helps.`,
    };
  }

  if (prevTop && lastTop.weight === prevTop.weight && lastTop.reps >= prevTop.reps && lastTop.weight > 0) {
    return {
      kind: "increase",
      weight: nextWeight(lastTop.weight, unit),
      reps: lastTop.reps,
      reason: `You've done ${lastTop.weight} × ${lastTop.reps === prevTop.reps ? lastTop.reps : `${prevTop.reps}–${lastTop.reps}`} two sessions in a row, so it's time for a little more weight.`,
    };
  }

  return {
    kind: "build",
    weight: lastTop.weight,
    reps: lastTop.reps + 1,
    reason: `Match last time's ${lastTop.weight} × ${lastTop.reps}, then go for one more rep.`,
  };
}
