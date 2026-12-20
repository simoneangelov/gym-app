import { describe, expect, it } from "vitest";
import type { CalendarItem } from "./calendar";
import { addDays, autoRestDays, daysBetween, findMissed, planShift, type ShiftInput } from "./shift";

// Week of Sun Dec 6 – Sat Dec 12, 2026. Today is Tuesday the 8th.
const types = [
  { id: "push", name: "Push", per_week: 1, days: [1] }, // Mon
  { id: "pull", name: "Pull", per_week: 1, days: [3] }, // Wed
  { id: "legs", name: "Legs", per_week: 1, days: [5] }, // Fri
  { id: "arms", name: "Arms", per_week: 1, days: [6] }, // Sat
];
const item = (over: Partial<CalendarItem>): CalendarItem => ({
  id: "x",
  day: "2026-12-10",
  kind: "workout",
  typeId: null,
  name: null,
  note: null,
  ...over,
});
const input = (over: Partial<ShiftInput> = {}): ShiftInput => ({
  types,
  changes: [],
  done: [],
  items: [],
  workouts: [],
  today: "2026-12-08",
  ...over,
});

describe("date helpers", () => {
  it("adds days across months and counts days between", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(daysBetween("2026-12-07", "2026-12-08")).toBe(1);
    expect(daysBetween("2026-11-30", "2026-12-07")).toBe(7);
  });
});

describe("findMissed", () => {
  it("finds yesterday's workout that wasn't done", () => {
    expect(findMissed(input())).toEqual({ day: "2026-12-07", names: ["Push"] });
  });

  it("is null once it's done (even on another day) or skipped", () => {
    expect(findMissed(input({ done: [{ typeId: "push", date: "2026-12-08" }] }))).toBeNull();
    expect(
      findMissed(input({ changes: [{ typeId: "push", weekStart: "2026-12-06", slot: 0, plannedOn: null }] })),
    ).toBeNull();
  });

  it("ignores a split workout hidden by a rest day", () => {
    expect(findMissed(input({ items: [item({ id: "r", day: "2026-12-07", kind: "rest" })] }))).toBeNull();
  });

  it("counts workouts scheduled on the calendar, and last week's", () => {
    const sunday = input({
      today: "2026-12-13",
      done: ["push", "pull", "legs"].map((typeId, i) => ({ typeId, date: `2026-12-${7 + 2 * i < 10 ? "0" : ""}${7 + 2 * i}` })),
    });
    expect(findMissed(sunday)).toEqual({ day: "2026-12-12", names: ["Arms"] });
    const scheduled = input({ done: [{ typeId: "push", date: "2026-12-07" }], items: [item({ id: "h", day: "2026-12-07", name: "Hike" })] });
    expect(findMissed(scheduled)).toEqual({ day: "2026-12-07", names: ["Hike"] });
  });

  it("only looks back to this week's Sunday (or yesterday, on a Sunday)", () => {
    // Monday the 14th: last week's missed ones are left alone.
    expect(findMissed(input({ today: "2026-12-14" }))).toBeNull();
    expect(findMissed(input({ today: "2026-12-15" }))).toEqual({ day: "2026-12-14", names: ["Push"] });
  });
});

describe("planShift", () => {
  it("moves the missed workout to today and every later one a day on", () => {
    const plan = planShift(
      input({
        items: [
          item({ id: "hike", day: "2026-12-09", name: "Hike" }),
          item({ id: "rest", day: "2026-12-10", kind: "rest" }),
          item({ id: "note", day: "2026-12-10", kind: "note", note: "Gym closed" }),
          item({ id: "far", day: "2027-01-04", typeId: "push" }),
        ],
      }),
      1,
    )!;
    expect(plan.plan).toEqual([
      { typeId: "push", weekStart: "2026-12-06", slot: 0, plannedOn: "2026-12-08", note: null },
      { typeId: "pull", weekStart: "2026-12-06", slot: 0, plannedOn: "2026-12-10", note: null },
      { typeId: "legs", weekStart: "2026-12-06", slot: 0, plannedOn: "2026-12-12", note: null },
      // Saturday's goes to Sunday: off this week, scheduled on the 13th instead.
      { typeId: "arms", weekStart: "2026-12-06", slot: 0, plannedOn: null, note: null },
    ]);
    expect(plan.inserts).toEqual([{ day: "2026-12-13", typeId: "arms", note: null }]);
    // Yesterday, the missed day, becomes a rest day.
    expect(plan.restDays).toEqual(["2026-12-07"]);
    // Scheduled workouts and rest days move; the day's note stays.
    expect(plan.moves).toEqual([
      { id: "hike", day: "2026-12-10" },
      { id: "far", day: "2027-01-05" },
      { id: "rest", day: "2026-12-11" },
    ]);
  });

  it("for a week, takes the rest of this week off (next week has them on their usual days)", () => {
    const plan = planShift(input({ items: [item({ id: "hike", day: "2026-12-09", name: "Hike" })] }), 7)!;
    expect(plan.plan.map((p) => [p.typeId, p.plannedOn])).toEqual([
      ["push", null],
      ["pull", null],
      ["legs", null],
      ["arms", null],
    ]);
    expect(plan.inserts).toEqual([]);
    expect(plan.moves).toEqual([{ id: "hike", day: "2026-12-16" }]);
    expect(plan.restDays).toEqual(["2026-12-07"]);
  });

  it("keeps a note with its workout and leaves done ones alone", () => {
    const plan = planShift(
      input({
        changes: [{ typeId: "pull", weekStart: "2026-12-06", slot: 0, plannedOn: "2026-12-09", note: "Go heavy" }],
        done: [{ typeId: "legs", date: "2026-12-08" }],
      }),
      1,
    )!;
    expect(plan.plan.find((p) => p.typeId === "pull")).toMatchObject({ plannedOn: "2026-12-10", note: "Go heavy" });
    expect(plan.plan.some((p) => p.typeId === "legs")).toBe(false);
  });

  it("marks every emptied day before today as rest, except ones with a workout logged", () => {
    // Thursday: Push (Mon) and Pull (Wed) missed; a hike was logged on Tuesday.
    const thursday = input({ today: "2026-12-10", workouts: [{ performed_on: "2026-12-08", name: "Hike" }] });
    expect(planShift(thursday, 3)!.restDays).toEqual(["2026-12-07", "2026-12-09"]);
    expect(planShift(thursday, 1)!.restDays).toEqual(["2026-12-07"]);
  });

  it("does nothing when nothing was missed", () => {
    expect(planShift(input({ done: [{ typeId: "push", date: "2026-12-07" }] }), 1)).toBeNull();
  });
});

describe("autoRestDays", () => {
  const auto = (over: Partial<ShiftInput> = {}, rest: string[] = []) =>
    [...autoRestDays({ ...input(over), restDays: new Set(rest) })].sort();

  it("marks past days with nothing logged as rest, from the first logged workout to yesterday", () => {
    // Today is Monday the 14th: last week's missed ones no longer offer a shift.
    const workouts = [
      { performed_on: "2026-12-07", name: "Push" },
      { performed_on: "2026-12-09", name: "Pull" },
    ];
    expect(auto({ today: "2026-12-14", workouts }, ["2026-12-11"])).toEqual([
      "2026-12-08",
      "2026-12-10",
      "2026-12-12",
      "2026-12-13",
    ]);
  });

  it("leaves today and later alone, and needs a logged workout to start from", () => {
    expect(auto({ today: "2026-12-14" })).toEqual([]);
    expect(auto({ today: "2026-12-14", workouts: [{ performed_on: "2026-12-14", name: "Push" }] })).toEqual([]);
  });

  it("waits on a missed workout this week while it can still be shifted", () => {
    // Tuesday the 8th: Monday's Push was missed, so Monday stays open for the Missed card.
    const workouts = [{ performed_on: "2026-12-05", name: "Legs" }];
    expect(auto({ workouts })).toEqual(["2026-12-06"]);
    // Once Push is skipped this week, Monday is a rest day too.
    const skipped = [{ typeId: "push", weekStart: "2026-12-06", slot: 0, plannedOn: null }];
    expect(auto({ workouts, changes: skipped })).toEqual(["2026-12-06", "2026-12-07"]);
  });
});
