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
