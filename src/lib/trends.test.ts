import { describe, expect, it } from "vitest";
import { analyzeTrend, bodyWeightOn, topSet, withBodyWeight } from "./trends";

const s = (date: string, ...sets: [number, number, string?][]) => ({
  date,
  workoutId: date,
  sets: sets.map(([weight, reps, set_type]) => ({ weight, reps, set_type })),
});

describe("topSet", () => {
  it("is the heaviest working set, ignoring warm-ups and drop sets", () => {
    expect(topSet(s("2026-11-01", [45, 10, "warmup"], [135, 5], [135, 6], [100, 8, "drop"]).sets)).toMatchObject({ weight: 135, reps: 6 });
  });
});

describe("analyzeTrend", () => {
  it("adds a rep at the same weight inside the 8–12 range (double progression)", () => {
    const t = analyzeTrend([s("2026-11-20", [240, 9]), s("2026-11-26", [240, 10], [240, 9])], "lb", "2026-11-27");
    expect(t.last?.date).toBe("2026-11-26");
    expect(t.suggestion).toMatchObject({ kind: "build", weight: 240, reps: 11 });
    expect(t.suggestion?.note).toMatch(/At 12, add 5 lb/);
  });

  it("adds one plate jump and drops to 8 reps once the top set hits 12", () => {
    expect(analyzeTrend([s("2026-11-26", [240, 12])], "lb", "2026-11-27").suggestion).toMatchObject({ kind: "increase", weight: 245, reps: 8 });
    expect(analyzeTrend([s("2026-11-26", [60, 13])], "kg", "2026-11-27").suggestion).toMatchObject({ kind: "increase", weight: 62.5, reps: 8 });
  });

  it("builds reps up toward the range when below it", () => {
    expect(analyzeTrend([s("2026-11-26", [245, 6])], "lb", "2026-11-27").suggestion).toMatchObject({ kind: "build", weight: 245, reps: 7 });
  });

  it("just adds reps when there's no weight", () => {
    expect(analyzeTrend([s("2026-11-26", [0, 15])], "lb", "2026-11-27").suggestion).toMatchObject({ weight: 0, reps: 16 });
  });

  it("calls a plateau after 3+ sessions and 3+ weeks without a new best", () => {
    const t = analyzeTrend(
      [s("2026-10-01", [140, 5]), s("2026-10-10", [135, 5]), s("2026-10-20", [135, 4]), s("2026-11-01", [130, 5])],
      "lb",
      "2026-11-02",
    );
    expect(t.sessionsSinceBest).toBe(3);
    expect(t.suggestion?.kind).toBe("plateau");
  });

  it("otherwise suggests matching last time plus a rep", () => {
    const t = analyzeTrend([s("2026-11-20", [100, 8]), s("2026-11-26", [110, 6])], "lb", "2026-11-27");
    expect(t.suggestion).toMatchObject({ kind: "build", weight: 110, reps: 7 });
    expect(t.best).toMatchObject({ weight: 110, reps: 6 });
    expect(t.points.map((p) => p.date)).toEqual(["2026-11-20", "2026-11-26"]);
  });

  it("has nothing to say without history", () => {
    expect(analyzeTrend([], "lb", "2026-11-27").suggestion).toBeNull();
  });
});

describe("body weight", () => {
  const log = [
    { date: "2026-11-01", weight: 150 },
    { date: "2026-11-15", weight: 148 },
  ];
  it("uses the latest entry on or before the date, else the earliest", () => {
    expect(bodyWeightOn("2026-11-10", log)).toBe(150);
    expect(bodyWeightOn("2026-11-20", log)).toBe(148);
    expect(bodyWeightOn("2026-10-01", log)).toBe(150);
    expect(bodyWeightOn("2026-11-20", [])).toBeNull();
  });
  it("adds body weight to bodyweight-exercise sets", () => {
    const [s1] = withBodyWeight([s("2026-11-20", [0, 8], [10, 5])], log);
    expect(s1.sets.map((x) => x.weight)).toEqual([148, 158]);
  });
});
