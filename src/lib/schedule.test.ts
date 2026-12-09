import { describe, expect, it } from "vitest";
import { cleanDays, nextPlanned, upNext, weekPlan, weekdayOf } from "./schedule";

// 2026-11-25 is a Wednesday; that week runs Sun 2026-11-22 to Sat 2026-11-28.
const types = [
  { id: "legs", name: "Legs", per_week: 1, days: [1] }, // Monday
  { id: "push", name: "Push", per_week: 2, days: [2, 4] }, // Tuesday, Thursday
  { id: "run", name: "Run", per_week: 1, days: [] }, // any day
];

describe("cleanDays", () => {
  it("sorts and drops repeats and junk", () => {
    expect(cleanDays([4, 1, 4, 9])).toEqual([1, 4]);
  });
});

describe("weekPlan", () => {
  it("puts each slot on its default day and matches what was done", () => {
    const { weekStart, items } = weekPlan(types, [], [{ typeId: "legs", date: "2026-11-23" }], "2026-11-25");
    expect(weekStart).toBe("2026-11-22");
    expect(items.map((i) => [i.name, i.plannedOn, i.doneOn])).toEqual([
      ["Legs", "2026-11-23", "2026-11-23"],
      ["Push", "2026-11-24", null],
      ["Push", "2026-11-26", null],
      ["Run", null, null],
    ]);
  });
  it("lets a custom workout fill what was planned that day, so it isn't missed", () => {
    const { items } = weekPlan(types, [], [{ typeId: null, date: "2026-11-24" }], "2026-11-25");
    expect(items.map((i) => [i.name, i.plannedOn, i.doneOn])).toEqual([
      ["Legs", "2026-11-23", null],
      ["Push", "2026-11-24", "2026-11-24"],
      ["Push", "2026-11-26", null],
      ["Run", null, null],
    ]);
  });
  it("counts a custom workout named like a split workout as that one", () => {
    const { items } = weekPlan(types, [], [{ typeId: null, date: "2026-11-25", name: " legs" }], "2026-11-25");
    expect(items.find((i) => i.typeId === "legs")?.doneOn).toBe("2026-11-25");
    expect(items.filter((i) => i.doneOn)).toHaveLength(1);
  });
  it("applies this week's moves and skips", () => {
    const { items } = weekPlan(
      types,
      [
        { typeId: "push", weekStart: "2026-11-22", slot: 0, plannedOn: "2026-11-27" },
        { typeId: "legs", weekStart: "2026-11-22", slot: 0, plannedOn: null },
        // Another week's change doesn't apply.
        { typeId: "run", weekStart: "2026-11-15", slot: 0, plannedOn: "2026-11-17" },
      ],
      [],
      "2026-11-25",
    );
    const push = items.filter((i) => i.typeId === "push").map((i) => i.plannedOn);
    expect(push).toEqual(["2026-11-26", "2026-11-27"]);
    expect(items.at(-1)).toMatchObject({ typeId: "legs", skipped: true, plannedOn: null });
  });
  it("counts a workout done on another day against the earliest open slot", () => {
    const { items } = weekPlan(types, [], [{ typeId: "push", date: "2026-11-25" }], "2026-11-25");
    // Done Wednesday: fills Tuesday's slot (the earliest open one); Thursday's is still to do.
    expect(items.filter((i) => i.typeId === "push").map((i) => [i.plannedOn, i.doneOn])).toEqual([
      ["2026-11-24", "2026-11-25"],
      ["2026-11-26", null],
    ]);
  });
});

describe("upNext and nextPlanned", () => {
  const order = ["legs", "push", "run"];
  const plan = (done: { typeId: string; date: string }[], today: string) => weekPlan(types, [], done, today).items;
  it("in order: offers today's, then the first one left in split order", () => {
    expect(upNext(plan([], "2026-11-24"), "2026-11-24", order)).toMatchObject({ reason: "today", item: { name: "Push" } });
    expect(upNext(plan([], "2026-11-25"), "2026-11-25", order)).toMatchObject({ reason: "missed", item: { name: "Legs" } });
    const allMissedDone = [
      { typeId: "legs", date: "2026-11-23" },
      { typeId: "push", date: "2026-11-24" },
    ];
    expect(upNext(plan(allMissedDone, "2026-11-25"), "2026-11-25", order)).toMatchObject({ reason: "unscheduled", item: { name: "Run" } });
    expect(nextPlanned(plan(allMissedDone, "2026-11-25"), "2026-11-25")).toMatchObject({ name: "Push", plannedOn: "2026-11-26" });
    // The split's order decides, not the day: Run first in the order comes before missed Legs.
    expect(upNext(plan([], "2026-11-25"), "2026-11-25", ["run", "legs", "push"])).toMatchObject({ item: { name: "Run" } });
  });
  it("not in order: only what's planned today", () => {
    expect(upNext(plan([], "2026-11-24"), "2026-11-24")).toMatchObject({ reason: "today", item: { name: "Push" } });
    expect(upNext(plan([], "2026-11-25"), "2026-11-25")).toBeNull();
  });
});

describe("weekPlan with a workout in progress", () => {
  it("marks the slot it fills", () => {
    const { items } = weekPlan(types, [], [], "2026-11-25", [{ typeId: "push", date: "2026-11-25" }]);
    expect(items.filter((i) => i.liveOn).map((i) => [i.name, i.slot])).toEqual([["Push", 0]]);
    // The one in progress isn't offered again.
    expect(upNext(items, "2026-11-25", ["push", "legs"])).toMatchObject({ reason: "missed", item: { name: "Legs" } });
  });
});

describe("weekdayOf", () => {
  it("names the day", () => {
    expect(weekdayOf("2026-11-26")).toBe("Thursday");
    expect(weekdayOf("2026-11-26", true)).toBe("Thu");
  });
});
