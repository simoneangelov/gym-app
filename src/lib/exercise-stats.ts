import { e1rm, workingSets, type TrendSession } from "./trends";

// Numbers for one exercise's page in History → Exercises. Sessions can come in any order;
// weights are in the user's unit. Warm-ups and drop sets don't count toward any of these.

const DAY = 864e5;
const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY;
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);
const oldestFirst = (sessions: TrendSession[]) =>
  sessions.filter((s) => workingSets(s.sets).length > 0).sort((a, b) => a.date.localeCompare(b.date));

export type SessionPoint = {
  date: string;
  workoutId: string;
  /** Best estimated 1RM of the session. */
  e1rm: number;
  /** Heaviest working set's weight. */
  top: number;
  /** Most reps at that heaviest weight. */
  topReps: number;
  /** Total weight moved: weight × reps over the working sets. */
  volume: number;
  /** Most reps in one set. */
  reps: number;
  /** Reps over all working sets. */
  totalReps: number;
};

/** One point per session, oldest first, for the charts. */
export function sessionPoints(sessions: TrendSession[]): SessionPoint[] {
  return oldestFirst(sessions).map((s) => {
    const sets = workingSets(s.sets);
    const top = Math.max(...sets.map((x) => x.weight));
    return {
      date: s.date,
      workoutId: s.workoutId,
      e1rm: Math.max(...sets.map((x) => e1rm(x.weight, x.reps))),
      top,
      topReps: Math.max(...sets.filter((x) => x.weight === top).map((x) => x.reps)),
      volume: sets.reduce((n, x) => n + x.weight * x.reps, 0),
      reps: Math.max(...sets.map((x) => x.reps)),
      totalReps: sets.reduce((n, x) => n + x.reps, 0),
    };
  });
}

/**
 * Rep records: your best weight for each number of reps. Only sets that no other set beats
 * on both counts (as heavy or heavier, with as many reps or more) are kept, so the list reads
 * like a ladder: fewer reps, heavier weight. Ties go to the first time you did it.
 */
export function repRecords(sessions: TrendSession[]) {
  const all = oldestFirst(sessions).flatMap((s) => workingSets(s.sets).map((x) => ({ weight: x.weight, reps: x.reps, date: s.date })));
  // Most reps first, then heaviest, then earliest.
  all.sort((a, b) => b.reps - a.reps || b.weight - a.weight || a.date.localeCompare(b.date));
  const records: typeof all = [];
  let heaviest = -Infinity;
  for (const set of all) {
    if (set.weight > heaviest) {
      records.push(set);
      heaviest = set.weight;
    }
  }
  return records.reverse();
}

/**
 * How often you do it lately: sessions and working sets per week over the last `weeks` weeks
 * (or since your first session, if that's more recent).
 */
export function weeklyRate(sessions: TrendSession[], today: string, weeks = 8) {
  const all = oldestFirst(sessions);
  if (!all.length) return null;
  const from = addDays(today, -weeks * 7);
  const recent = all.filter((s) => s.date > from);
  // Whole weeks, so two sessions in your first eight days read as once a week, not 1.75.
  const span = Math.max(1, Math.min(weeks, Math.ceil((days(all[0].date, today) + 1) / 7)));
  const sets = recent.reduce((n, s) => n + workingSets(s.sets).length, 0);
  return { sessions: recent.length / span, sets: sets / span };
}

/**
 * Change in a value (e.g. estimated 1RM) over about the last `weeks` weeks: your best in the
 * four weeks up to your latest session against your best in the four weeks before then. One
 * light day at either end doesn't swing it. Null with fewer than two sessions.
 */
export function recentChange(points: { date: string; value: number }[], weeks = 8) {
  if (points.length < 2) return null;
  const latest = points[points.length - 1].date;
  const bestIn = (end: string) =>
    Math.max(...points.filter((p) => p.date <= end && days(p.date, end) < 28).map((p) => p.value));
  // Then: `weeks` before your latest session, or your first session if that's later.
  const then = [points[0].date, addDays(latest, -weeks * 7)].sort().at(-1)!;
  const thenPoint = points.filter((p) => p.date <= then).at(-1) ?? points[0];
  // Under two weeks apart is day-to-day noise, not a trend.
  if (days(thenPoint.date, latest) < 14) return null;
  const from = bestIn(thenPoint.date);
  const to = bestIn(latest);
  return { from, to, change: to - from, since: thenPoint.date };
}

/**
 * Workouts where you set a real PR: heavier than you'd ever lifted, or the same top weight
 * for more reps (beating every earlier session; not the first).
 */
export function prWorkouts(points: SessionPoint[]) {
  const ids = new Set<string>();
  let best: { top: number; reps: number } | null = null;
  for (const p of points) {
    if (!best || p.top > best.top || (p.top === best.top && p.topReps > best.reps)) {
      if (best) ids.add(p.workoutId);
      best = { top: p.top, reps: p.topReps };
    }
  }
  return ids;
}

/** Workouts where you set a new best estimated 1RM (beating every earlier session; not the first). */
export function e1rmBestWorkouts(points: SessionPoint[]) {
  const ids = new Set<string>();
  let best = -Infinity;
  points.forEach((p, i) => {
    if (i > 0 && p.e1rm > best) ids.add(p.workoutId);
    best = Math.max(best, p.e1rm);
  });
  return ids;
}

/**
 * A session's sets in one short line, grouping a run of sets at the same weight:
 * "135 × 8, 8, 7 · 155 × 5". `label` writes a weight (e.g. "BW + 10" for bodyweight; "" for reps only).
 */
export function setsLine(
  sets: { weight: number; reps: number; set_type?: string | null }[],
  label: (weight: number) => string,
) {
  const groups: { weight: number; reps: number[] }[] = [];
  for (const s of sets) {
    if (s.set_type === "warmup" || s.reps <= 0) continue;
    const last = groups.at(-1);
    if (last && last.weight === s.weight) last.reps.push(s.reps);
    else groups.push({ weight: s.weight, reps: [s.reps] });
  }
  return groups
    .map((g) => {
      const w = label(g.weight);
      return w ? `${w} × ${g.reps.join(", ")}` : `${g.reps.join(", ")} reps`;
    })
    .join(" · ");
}
