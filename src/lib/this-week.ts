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
  const lastDate = new Date(ly, lm - 1, ld);
  const day =
    last === today ? "today" : last === yesterday ? "yesterday" : lastDate.toLocaleDateString("en-US", { weekday: "long" });
  return {
    count: done.length,
    label: `Done ${day}`,
    /** The day on its own, short: "Today", "Yesterday", "Thu". */
    short: last === today ? "Today" : last === yesterday ? "Yesterday" : lastDate.toLocaleDateString("en-US", { weekday: "short" }),
  };
}

/**
 * Progress through the split this week: planned workouts (each type's times per week),
 * how many of those are done (extra repeats of one type don't count twice), whether the
 * latest one was today, and which are still to do.
 */
export function splitProgress(
  types: { id: string; per_week: number }[],
  done: { typeId: string | null; date: string }[],
  today: string,
) {
  const week = weekDays(today);
  const thisWeek = done.filter((d) => d.date >= week[0] && d.date <= today);
  const total = types.reduce((n, t) => n + t.per_week, 0);
  const count = (id: string) => thisWeek.filter((d) => d.typeId === id).length;
  const completed = types.reduce((n, t) => n + Math.min(t.per_week, count(t.id)), 0);
  const last = thisWeek.map((d) => d.date).sort().at(-1);
  return {
    total,
    done: completed,
    left: total - completed,
    lastToday: last === today,
    /** The split workouts not yet done as often as planned. */
    leftIds: types.filter((t) => count(t.id) < t.per_week).map((t) => t.id),
  };
}

/** "Quad & Glute", "Quad & Glute and Upper bod", "Legs, Push and Pull". */
const names = (list: string[]) =>
  list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;

/**
 * An upbeat headline and a line under it for the week's progress. `left` names the split
 * workouts still to do (named when there are one or two). `live`: the name of a workout in
 * progress right now; it counts as under way, not as still to go.
 */
export function progressMessage(p: ReturnType<typeof splitProgress>, left: string[], live: string | null = null) {
  if (live) {
    // The one in progress is one of the `left` when it's part of the split.
    const after = Math.max(0, p.left - (left.includes(live) ? 1 : 0));
    const rest = left.filter((n) => n !== live);
    return {
      title: "Workout in progress",
      sub:
        after === 0
          ? p.total > 0 && p.left <= 1 && left.includes(live)
            ? `${live} now. It's the last one this week!`
            : `${live} is under way.`
          : `${live} now, then ${after === 1 && rest.length === 1 ? rest[0] : `${after} more`} this week.`,
    };
  }
  const more = p.left === 1 ? "1 more" : `${p.left} more`;
  if (p.left === 0)
    return {
      title: "Week complete!",
      sub: p.lastToday ? "Today's was the last one. Enjoy the rest." : "Every workout done. Nice work.",
    };
  const which = left.length && left.length <= 2 ? names(left) : null;
  if (p.done === 0) return { title: "Fresh week", sub: `${p.total} workout${p.total === 1 ? "" : "s"} to go. Let's get it.` };
  if (p.left === 1) return { title: "One more to go!", sub: which ? `Just ${which} and the week is yours.` : "Finish strong." };
  if (p.done * 2 === p.total) return { title: "Halfway there!", sub: which ? `${which} to go.` : `${more} to go.` };
  if (p.done * 2 > p.total) return { title: "Almost there", sub: which ? `${which} to go.` : `${more} to go.` };
  return { title: "Off to a good start", sub: which ? `${which} to go.` : `${more} to go this week.` };
}
