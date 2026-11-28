import { localISODate, weekDays } from "./format";

/**
 * How a split workout stands this week (Sunday to Saturday, so it starts over every Sunday),
 * from the dates you finished it: how many times, and "Done today" / "Done yesterday" /
 * "Done Tuesday" for the latest. Null if not done yet this week.
 */
export function doneThisWeek(dates: string[], today: string) {
  const week = weekDays(today);
  const done = dates.filter((d) => d >= week[0] && d <= today).sort();
  const last = done.at(-1);
  if (!last) return null;
  const [y, m, d] = today.split("-").map(Number);
  const yesterday = localISODate(new Date(y, m - 1, d - 1));
  const [ly, lm, ld] = last.split("-").map(Number);
  const day =
    last === today
      ? "today"
      : last === yesterday
        ? "yesterday"
        : new Date(ly, lm - 1, ld).toLocaleDateString("en-US", { weekday: "long" });
  return { count: done.length, label: `Done ${day}` };
}

/**
 * Progress through the split this week: planned workouts (each type's times per week),
 * how many of those are done (extra repeats of one type don't count twice), and whether
 * the latest one was today.
 */
export function splitProgress(
  types: { id: string; per_week: number }[],
  done: { typeId: string; date: string }[],
  today: string,
) {
  const week = weekDays(today);
  const thisWeek = done.filter((d) => d.date >= week[0] && d.date <= today);
  const total = types.reduce((n, t) => n + t.per_week, 0);
  const completed = types.reduce((n, t) => n + Math.min(t.per_week, thisWeek.filter((d) => d.typeId === t.id).length), 0);
  const last = thisWeek.map((d) => d.date).sort().at(-1);
  return { total, done: completed, left: total - completed, lastToday: last === today };
}

/** "2 workouts left", "Halfway there · 2 left", "1 workout left", "Week done", … */
export function progressLabel(p: ReturnType<typeof splitProgress>) {
  if (p.total === 0) return "";
  if (p.left === 0) return p.lastToday ? "Today's was the last one. Week done!" : "Week done!";
  if (p.done === 0) return `${p.total} workout${p.total === 1 ? "" : "s"} this week`;
  if (p.left === 1) return "1 workout left";
  if (p.done * 2 === p.total) return `Halfway there · ${p.left} left`;
  return `${p.left} workouts left`;
}
