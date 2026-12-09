import type { CalendarItem } from "./calendar";
import { weekDays } from "./format";

// Dragging things from one calendar day to another (Log → calendar): a finished workout (its
// date changes), a workout scheduled from the calendar, one of the split's planned workouts,
// a rest day or the day's note. A day is either a rest day or a workout day (see
// latestPlanWins), so a workout dropped on a rest day replaces the rest, and a rest day
// dropped on a day with workouts scheduled replaces those.

export type MoveItem =
  /** A workout logged that day (finished). */
  | { kind: "done"; id: string; name: string }
  /** A workout scheduled from the calendar (calendar_items, kind workout). */
  | { kind: "scheduled"; id: string; name: string }
  /** One of the split's workouts planned that day (a week_plan slot). */
  | { kind: "split"; typeId: string; weekStart: string; slot: number; note: string | null; name: string }
  | { kind: "rest"; id: string }
  | { kind: "note"; id: string; text: string };

export const moveKey = (i: MoveItem) =>
  i.kind === "split" ? `split:${i.typeId}:${i.weekStart}:${i.slot}` : `${i.kind}:${i.id}`;

export const moveName = (i: MoveItem) =>
  i.kind === "rest" ? "Rest day" : i.kind === "note" ? "Note" : i.name;

/** A workout of some kind (not a rest day or a note). */
export const isWorkout = (i: MoveItem) => i.kind === "done" || i.kind === "scheduled" || i.kind === "split";

/**
 * Whether `item` can go to `to`: a finished workout only to today or earlier (it happened), a
 * workout still to do only to today or later; rest days and notes anywhere.
 */
export function canMoveTo(item: MoveItem, to: string, today: string) {
  if (item.kind === "done") return to <= today;
  if (item.kind === "scheduled" || item.kind === "split") return to >= today;
  return true;
}

/** Why `item` can't go to `to`, for the confirm sheet. */
export function whyNot(item: MoveItem, to: string, today: string) {
  if (canMoveTo(item, to, today)) return null;
  return item.kind === "done" ? "Finished workouts can't move to a future day" : "Can't plan a workout on a past day";
}

/** A split workout moved within its own week stays a week_plan move; to another week it's scheduled there instead. */
export const sameWeek = (weekStart: string, to: string) => weekDays(to)[0] === weekStart;

/**
 * The calendar items after moving `moves` (already checked with canMoveTo) to `to`: what the
 * server does, for showing it right away. Split workouts moved to another week are scheduled
 * there (new items at the end); finished workouts and split moves within a week aren't
 * calendar items, but they still clear a rest day they land on.
 */
export function moveCalendarItems(list: CalendarItem[], moves: MoveItem[], to: string, tempId = "pending-move") {
  const ids = new Set(moves.flatMap((m) => (m.kind === "split" || m.kind === "done" ? [] : [m.id])));
  const restMoves = moves.some((m) => m.kind === "rest");
  const workoutMoves = moves.some(isWorkout);
  const targetNote = list.find((i) => i.day === to && i.kind === "note" && !ids.has(i.id));
  const movingNote = list.find((i) => i.kind === "note" && ids.has(i.id));
  let out = list.filter(
    (i) =>
      ids.has(i.id) ||
      i.day !== to ||
      // A rest day replaces the workouts scheduled there; a workout replaces the rest day.
      !(restMoves ? i.kind === "rest" || i.kind === "workout" : workoutMoves && i.kind === "rest"),
  );
  if (movingNote && targetNote) {
    // One note a day: the moved note joins the one already there.
    out = out
      .filter((i) => i.id !== movingNote.id)
      .map((i) => (i.id === targetNote.id ? { ...i, note: mergeNotes(targetNote.note, movingNote.note) } : i));
  }
  out = out.map((i) => (ids.has(i.id) ? { ...i, day: to } : i));
  moves.forEach((m, n) => {
    if (m.kind === "split" && !sameWeek(m.weekStart, to))
      out.push({ id: `${tempId}-${n}`, day: to, kind: "workout", typeId: m.typeId, name: null, note: m.note });
  });
  return out;
}

/** Two notes on one day, the one already there first (at most 500 characters, like any note). */
export const mergeNotes = (a: string | null, b: string | null) =>
  [a, b].filter((s) => s && s.trim()).join("\n").slice(0, 500);
