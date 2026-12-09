// What's been put on calendar days from History (the + on the calendar): a note on the day,
// a rest day, or a scheduled workout (one of the split's types, or a custom one by name).

export type CalendarItem = {
  id: string;
  day: string;
  kind: "note" | "rest" | "workout";
  /** A scheduled split workout's type. */
  typeId: string | null;
  /** A scheduled custom workout's name. */
  name: string | null;
  note: string | null;
};

/** One day's items, sorted out: its note, whether it's a rest day, and the workouts scheduled. */
export function dayItems(items: CalendarItem[], day: string) {
  const mine = items.filter((i) => i.day === day);
  return {
    note: mine.find((i) => i.kind === "note") ?? null,
    rest: mine.find((i) => i.kind === "rest") ?? null,
    workouts: mine.filter((i) => i.kind === "workout"),
  };
}

/** A scheduled workout's name: its type's name, else its own. */
export function scheduledName(item: CalendarItem, types: { id: string; name: string }[]) {
  return (item.typeId ? types.find((t) => t.id === item.typeId)?.name : null) ?? item.name ?? "Workout";
}

/**
 * Whether a scheduled workout was done: a workout that day of the same type (or, for a custom
 * one, with the same name).
 */
export function scheduledDone(
  item: CalendarItem,
  workouts: { performed_on: string; name: string; workout_type_id?: string | null }[],
) {
  const sameDay = workouts.filter((w) => w.performed_on === item.day);
  return (
    sameDay.some((w) =>
      item.typeId ? w.workout_type_id === item.typeId : w.name.trim().toLowerCase() === (item.name ?? "").trim().toLowerCase(),
    ) ||
    // A custom workout logged that day counts for whatever was scheduled, whatever its name.
    sameDay.some((w) => !w.workout_type_id)
  );
}

/**
 * A scheduled day as said on Today's list: its weekday when it's this week ("Thursday"),
 * else a short date ("Fri, Dec 11").
 */
export function scheduledDayName(day: string, today: string) {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const [ty, tm, td] = today.split("-").map(Number);
  const saturday = new Date(ty, tm - 1, td + (6 - new Date(ty, tm - 1, td).getDay()));
  return date <= saturday
    ? date.toLocaleDateString("en-US", { weekday: "long" })
    : date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/**
 * A day is either a rest day or a day with workouts scheduled, not both: whichever was put on it
 * last wins. `items` must be oldest first (as saved). The day's note is kept either way.
 */
export function latestPlanWins(items: CalendarItem[]): CalendarItem[] {
  const last: Record<string, "rest" | "workout"> = {};
  for (const i of items) if (i.kind !== "note") last[i.day] = i.kind;
  return items.filter((i) => i.kind === "note" || i.kind === last[i.day]);
}
