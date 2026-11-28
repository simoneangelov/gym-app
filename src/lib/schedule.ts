import { weekDays } from "./format";

// The split's schedule. Each workout type has default weekdays (0 = Sunday … 6 = Saturday);
// a week (Sunday to Saturday) starts from those, and week_plan rows change one week only:
// a slot (the type's 1st, 2nd… time that week) moved to another day, or skipped.

export type ScheduleType = { id: string; name: string; per_week: number; days?: number[] | null };
/** One week_plan row: in the week starting `weekStart`, slot moved to `plannedOn`, or skipped (null). */
export type PlanChange = { typeId: string; weekStart: string; slot: number; plannedOn: string | null; note?: string | null };
export type DoneWorkout = { typeId: string; date: string };

export type PlanItem = {
  typeId: string;
  name: string;
  slot: number;
  /** The day it's planned for this week; null when it has no day (or was skipped). */
  plannedOn: string | null;
  /** The default day (from Settings) for this slot this week, if any. */
  defaultOn: string | null;
  skipped: boolean;
  /** When it was done this week, if it was. */
  doneOn: string | null;
  /** A note left on it this week. */
  note: string | null;
};

export const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** A weekday list in week order without repeats: [4, 1, 4] → [1, 4]. */
export const cleanDays = (days: number[] | null | undefined) =>
  [...new Set((days ?? []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);

export const hasSchedule = (types: ScheduleType[]) => types.some((t) => cleanDays(t.days).length > 0);

/**
 * This week's plan: every slot of every type (per_week of them), on its default day unless
 * this week's changes moved or skipped it, matched with the workouts done this week (a
 * workout done on a slot's day fills that slot; others fill the earliest open slots). In day
 * order; slots with no day, then skipped ones, last.
 */
export function weekPlan(types: ScheduleType[], changes: PlanChange[], done: DoneWorkout[], today: string) {
  const week = weekDays(today);
  const items: PlanItem[] = [];
  for (const t of types) {
    const days = cleanDays(t.days);
    const slots: PlanItem[] = Array.from({ length: t.per_week }, (_, slot) => {
      const defaultOn = slot < days.length ? week[days[slot]] : null;
      const change = changes.find((c) => c.typeId === t.id && c.slot === slot && c.weekStart === week[0]);
      return {
        typeId: t.id,
        name: t.name,
        slot,
        plannedOn: change ? change.plannedOn : defaultOn,
        defaultOn,
        skipped: !!change && change.plannedOn === null,
        doneOn: null,
        note: change?.note ?? null,
      };
    });
    const doneDates = done
      .filter((d) => d.typeId === t.id && d.date >= week[0] && d.date <= today)
      .map((d) => d.date)
      .sort();
    const rest: string[] = [];
    // A workout done on a slot's planned day fills that slot…
    for (const date of doneDates) {
      const match = slots.find((s) => !s.doneOn && s.plannedOn === date);
      if (match) match.doneOn = date;
      else rest.push(date);
    }
    // …the others fill the open slots, earliest planned first (skipped ones count too).
    const open = slots
      .filter((s) => !s.doneOn)
      .sort((a, b) => (a.plannedOn ?? "9999").localeCompare(b.plannedOn ?? "9999"));
    rest.forEach((date, i) => {
      if (open[i]) open[i].doneOn = date;
    });
    items.push(...slots);
  }
  const key = (i: PlanItem) => (i.doneOn ?? i.plannedOn ?? (i.skipped ? "99999" : "9999"));
  return { weekStart: week[0], items: items.sort((a, b) => key(a).localeCompare(key(b))) };
}

/**
 * What Today should offer: the workout planned for today, else one missed earlier this week,
 * else one with no day yet. Null when nothing's left for today (a rest day, or the week is done).
 */
export function upNext(items: PlanItem[], today: string) {
  const open = items.filter((i) => !i.doneOn && !i.skipped);
  const planned = open.find((i) => i.plannedOn === today);
  if (planned) return { item: planned, reason: "today" as const };
  const missed = open.find((i) => i.plannedOn && i.plannedOn < today);
  if (missed) return { item: missed, reason: "missed" as const };
  const free = open.find((i) => !i.plannedOn);
  if (free) return { item: free, reason: "unscheduled" as const };
  return null;
}

/** The next planned workout after today this week (for the rest-day screen), if any. */
export function nextPlanned(items: PlanItem[], today: string) {
  return items.find((i) => !i.doneOn && !i.skipped && i.plannedOn && i.plannedOn > today) ?? null;
}

/** Weekday name of a YYYY-MM-DD date: "Thursday" (or "Thu" with `short`). */
export function weekdayOf(iso: string, short = false) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: short ? "short" : "long" });
}
