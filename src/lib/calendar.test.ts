import { describe, expect, it } from "vitest";
import { dayItems, scheduledDayName, scheduledDone, scheduledName, type CalendarItem } from "./calendar";

const item = (over: Partial<CalendarItem>): CalendarItem => ({
  id: "x",
  day: "2026-12-04",
  kind: "workout",
  typeId: null,
  name: null,
  note: null,
  ...over,
});

describe("dayItems", () => {
  it("splits a day into its note, rest mark and scheduled workouts", () => {
    const items = [
      item({ id: "n", kind: "note", note: "Gym closes at 6" }),
      item({ id: "r", kind: "rest" }),
      item({ id: "w", typeId: "legs" }),
      item({ id: "other", day: "2026-12-05", typeId: "push" }),
    ];
    const d = dayItems(items, "2026-12-04");
    expect(d.note?.id).toBe("n");
    expect(d.rest?.id).toBe("r");
    expect(d.workouts.map((w) => w.id)).toEqual(["w"]);
    expect(dayItems(items, "2026-12-06")).toEqual({ note: null, rest: null, workouts: [] });
  });
});

describe("scheduledName", () => {
  it("uses the type's name, else its own", () => {
    const types = [{ id: "legs", name: "Legs" }];
    expect(scheduledName(item({ typeId: "legs" }), types)).toBe("Legs");
    expect(scheduledName(item({ name: "Hike" }), types)).toBe("Hike");
  });
});

describe("scheduledDone", () => {
  it("matches a workout that day by type, or by name for a custom one", () => {
    const done = [{ performed_on: "2026-12-04", name: "hike ", workout_type_id: null }];
    expect(scheduledDone(item({ name: "Hike" }), done)).toBe(true);
    expect(scheduledDone(item({ typeId: "legs" }), done)).toBe(false);
    expect(scheduledDone(item({ typeId: "legs" }), [{ performed_on: "2026-12-04", name: "Legs", workout_type_id: "legs" }])).toBe(true);
    expect(scheduledDone(item({ name: "Hike", day: "2026-12-05" }), done)).toBe(false);
  });
});

describe("scheduledDayName", () => {
  it("says the weekday this week, else a short date", () => {
    // 2026-12-02 is a Wednesday; that week ends Saturday 2026-12-05.
    expect(scheduledDayName("2026-12-03", "2026-12-02")).toBe("Thursday");
    expect(scheduledDayName("2026-12-05", "2026-12-02")).toBe("Saturday");
    expect(scheduledDayName("2026-12-11", "2026-12-02")).toBe("Fri, Dec 11");
  });
});
