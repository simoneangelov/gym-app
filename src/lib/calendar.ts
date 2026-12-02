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
  return workouts.some(
    (w) =>
      w.performed_on === item.day &&
      (item.typeId ? w.workout_type_id === item.typeId : w.name.trim().toLowerCase() === (item.name ?? "").trim().toLowerCase()),
  );
}
