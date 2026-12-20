import { latestPlanWins, scheduledDone, scheduledName, type CalendarItem } from "./calendar";
import { localISODate, weekDays } from "./format";
import { weekPlan, type DoneWorkout, type PlanChange, type ScheduleType } from "./schedule";

// Catching up after a missed workout (Log → This week): every workout still to do from the
// missed day on moves later by the same number of days (or a week), so the missed one lands
// on today (or a week later) and the gaps between workouts stay the same. Rest days move with
// them; day notes stay on their dates. The split's usual weekdays (Settings) don't change, so
// next week starts on the usual days again.

/** The earliest day a missed workout still offers a shift: this week's Sunday, or yesterday on a Sunday. */
export const shiftLookback = (today: string) => {
  const sunday = weekDays(today)[0];
  const yesterday = addDays(today, -1);
  return yesterday < sunday ? yesterday : sunday;
};

export type ShiftInput = {
  types: ScheduleType[];
  /** week_plan rows (moved or skipped split workouts) for last week and on. */
  changes: PlanChange[];
  /** Finished split workouts of the last two weeks. */
  done: DoneWorkout[];
  /** Split workouts in progress right now. */
  live?: DoneWorkout[];
  /** Calendar items (rest days, notes, scheduled workouts), oldest first as saved. */
  items: CalendarItem[];
  /** Workouts logged lately, to tell whether a scheduled one was done. */
  workouts: { performed_on: string; name: string; workout_type_id?: string | null }[];
  today: string;
};

export const addDays = (day: string, n: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return localISODate(new Date(y, m - 1, d + n));
};

/** Whole days from `a` to `b` (both YYYY-MM-DD). */
export const daysBetween = (a: string, b: string) => {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 864e5);
};

type OpenWorkout =
  | {
      kind: "split";
      day: string;
      name: string;
      typeId: string;
      weekStart: string;
      slot: number;
      note: string | null;
      /** On a rest day, so hidden (not missed); it still moves with the rest day. */
      onRest: boolean;
    }
  | { kind: "scheduled"; day: string; name: string; id: string };

/**
 * Every workout still to do from `from` on (split workouts of the weeks from `from`'s to
 * today's, and workouts scheduled on the calendar), skipping ones done or under way.
 */
function openWorkouts(input: ShiftInput, from: string): OpenWorkout[] {
  const { types, changes, done, live = [], today } = input;
  const items = latestPlanWins(input.items);
  const rest = new Set(items.filter((i) => i.kind === "rest").map((i) => i.day));
  const out: OpenWorkout[] = [];
  // The weeks from the missed day's to today's (one or two).
  const weeks: string[] = [];
  for (let ws = weekDays(from)[0]; ws <= weekDays(today)[0]; ws = addDays(ws, 7)) weeks.push(ws);
  for (const ws of weeks) {
    const saturday = addDays(ws, 6);
    // A past week's plan as it stood at its end; this week's as of today.
    const plan = weekPlan(types, changes, done, saturday < today ? saturday : today, live);
    for (const i of plan.items) {
      if (i.doneOn || i.liveOn || i.skipped || !i.plannedOn || i.plannedOn < from) continue;
      out.push({
        kind: "split",
        day: i.plannedOn,
        name: i.name,
        typeId: i.typeId,
        weekStart: ws,
        slot: i.slot,
        note: i.note,
        onRest: rest.has(i.plannedOn),
      });
    }
  }
  for (const i of items) {
    if (i.kind !== "workout" || i.day < from || scheduledDone(i, input.workouts)) continue;
    out.push({ kind: "scheduled", day: i.day, name: scheduledName(i, types), id: i.id });
  }
  return out.sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * The earliest workout missed this week (or yesterday, on a Sunday) (planned before today and not done), and
 * every one missed that day. Null when nothing was missed.
 */
export function findMissed(input: ShiftInput) {
  const from = shiftLookback(input.today);
  const missed = openWorkouts(input, from).filter(
    (w) => w.day < input.today && !(w.kind === "split" && w.onRest),
  );
  if (!missed.length) return null;
  const day = missed[0].day;
  return { day, names: [...new Set(missed.filter((w) => w.day === day).map((w) => w.name))] };
}

export type ShiftPlan = {
  /** week_plan rows to write: a split workout on its new day this week, or off this week (null). */
  plan: { typeId: string; weekStart: string; slot: number; plannedOn: string | null; note: string | null }[];
  /** Calendar items (scheduled workouts and rest days) to move, in an order that never puts two rest marks on one day. */
  moves: { id: string; day: string }[];
  /** Split workouts pushed past the end of their week, scheduled on their new day instead. */
  inserts: { day: string; typeId: string; note: string | null }[];
  /** The missed days (before today) that end up empty, marked as rest days. */
  restDays: string[];
};

/**
 * What shifting by `days` changes, starting from the earliest missed day. A split workout
 * moves within its week; one pushed past Saturday comes off that week and is scheduled on its
 * new day instead (for a whole week, not even that: next week has it on its usual day anyway).
 * The missed day (and any day after it before today that the shift empties) becomes a rest
 * day, unless a workout was logged on it.
 */
export function planShift(input: ShiftInput, days: number): ShiftPlan | null {
  const missed = findMissed(input);
  if (!missed || days < 1) return null;
  const from = missed.day;
  const plan: ShiftPlan = { plan: [], moves: [], inserts: [], restDays: [] };
  for (const w of openWorkouts(input, from)) {
    const day = addDays(w.day, days);
    if (w.kind === "scheduled") {
      plan.moves.push({ id: w.id, day });
    } else if (day <= addDays(w.weekStart, 6)) {
      plan.plan.push({ typeId: w.typeId, weekStart: w.weekStart, slot: w.slot, plannedOn: day, note: w.note });
    } else {
      plan.plan.push({ typeId: w.typeId, weekStart: w.weekStart, slot: w.slot, plannedOn: null, note: w.note });
      if (days % 7 !== 0) plan.inserts.push({ day, typeId: w.typeId, note: w.note });
    }
  }
  // Rest days move too, latest first, so none lands on one that hasn't moved yet.
  const rests = latestPlanWins(input.items)
    .filter((i) => i.kind === "rest" && i.day >= from)
    .sort((a, b) => b.day.localeCompare(a.day));
  for (const r of rests) plan.moves.push({ id: r.id, day: addDays(r.day, days) });
  // Rest marks go on after the moves, so they never meet a rest day that hasn't moved yet.
  for (let day = from; day < input.today && day < addDays(from, days); day = addDays(day, 1)) {
    if (!input.workouts.some((w) => w.performed_on === day)) plan.restDays.push(day);
  }
  return plan;
}

/**
 * Past days with nothing logged count as rest days on their own: every day from the first
 * logged workout up to yesterday that has no workout (done or under way) and no rest mark.
 * Days a missed workout can still be shifted from (Log's "Missed X?" card) are left as they
 * are until that offer goes away, so the card keeps working. Shown only, never saved: logging
 * a workout on such a day later simply makes it a workout day.
 */
export function autoRestDays(input: ShiftInput & { restDays: Set<string> }): Set<string> {
  const { today, workouts, restDays } = input;
  const logged = new Set(workouts.map((w) => w.performed_on));
  const first = [...logged].sort()[0];
  const out = new Set<string>();
  if (!first || first >= today) return out;
  const missed = new Set(
    openWorkouts(input, shiftLookback(today))
      .filter((w) => w.day < today && !(w.kind === "split" && w.onRest))
      .map((w) => w.day),
  );
  for (let day = first; day < today; day = addDays(day, 1)) {
    if (!logged.has(day) && !restDays.has(day) && !missed.has(day)) out.add(day);
  }
  return out;
}
