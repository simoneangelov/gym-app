import { describe, expect, it } from "vitest";
import type { CalendarItem } from "./calendar";
import { canMoveTo, moveCalendarItems, sameWeek, type MoveItem } from "./move-day";

const item = (over: Partial<CalendarItem>): CalendarItem => ({
  id: "x",
  day: "2026-12-10",
  kind: "workout",
  typeId: null,
  name: null,
  note: null,
  ...over,
});
const today = "2026-12-09";

describe("canMoveTo", () => {
  it("keeps finished workouts in the past and planned ones ahead", () => {
    const done: MoveItem = { kind: "done", id: "w", name: "Push" };
    const planned: MoveItem = { kind: "scheduled", id: "s", name: "Hike" };
    expect(canMoveTo(done, "2026-12-08", today)).toBe(true);
    expect(canMoveTo(done, "2026-12-10", today)).toBe(false);
    expect(canMoveTo(planned, "2026-12-08", today)).toBe(false);
    expect(canMoveTo(planned, today, today)).toBe(true);
    expect(canMoveTo({ kind: "rest", id: "r" }, "2026-12-01", today)).toBe(true);
  });
});

describe("moveCalendarItems", () => {
  it("replaces a rest day with the workout dropped on it", () => {
    const list = [item({ id: "rest", day: "2026-12-11", kind: "rest" }), item({ id: "hike", name: "Hike" })];
    const out = moveCalendarItems(list, [{ kind: "scheduled", id: "hike", name: "Hike" }], "2026-12-11");
    expect(out).toEqual([item({ id: "hike", name: "Hike", day: "2026-12-11" })]);
  });

  it("clears a rest day for a finished workout or a split one too", () => {
    const list = [item({ id: "rest", day: "2026-12-08", kind: "rest" })];
    expect(moveCalendarItems(list, [{ kind: "done", id: "w", name: "Push" }], "2026-12-08")).toEqual([]);
    const split: MoveItem = { kind: "split", typeId: "legs", weekStart: "2026-12-06", slot: 0, note: null, name: "Legs" };
    expect(moveCalendarItems([item({ id: "rest", day: "2026-12-12", kind: "rest" })], [split], "2026-12-12")).toEqual([]);
  });

  it("schedules a split workout moved to another week on its new day", () => {
    const split: MoveItem = { kind: "split", typeId: "legs", weekStart: "2026-12-06", slot: 0, note: "heavy", name: "Legs" };
    expect(sameWeek("2026-12-06", "2026-12-12")).toBe(true);
    expect(sameWeek("2026-12-06", "2026-12-13")).toBe(false);
    const out = moveCalendarItems([], [split], "2026-12-14", "t");
    expect(out).toEqual([item({ id: "t-0", day: "2026-12-14", typeId: "legs", note: "heavy" })]);
  });

  it("puts a rest day over the workouts scheduled there", () => {
    const list = [item({ id: "rest", day: "2026-12-10", kind: "rest" }), item({ id: "hike", day: "2026-12-12", name: "Hike" })];
    const out = moveCalendarItems(list, [{ kind: "rest", id: "rest" }], "2026-12-12");
    expect(out).toEqual([item({ id: "rest", day: "2026-12-12", kind: "rest" })]);
  });

  it("joins a moved note to the one already there", () => {
    const list = [
      item({ id: "a", day: "2026-12-10", kind: "note", note: "Deload" }),
      item({ id: "b", day: "2026-12-11", kind: "note", note: "Gym closes at 6" }),
    ];
    const out = moveCalendarItems(list, [{ kind: "note", id: "a", text: "Deload" }], "2026-12-11");
    expect(out).toEqual([item({ id: "b", day: "2026-12-11", kind: "note", note: "Gym closes at 6\nDeload" })]);
  });
});
