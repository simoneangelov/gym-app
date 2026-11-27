import { describe, expect, it } from "vitest";
import { analyzeTrend, bodyWeightOn, nextWeight, topSet, withBodyWeight } from "./trends";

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

describe("nextWeight", () => {
  it("adds about 2.5%, at least one plate jump", () => {
    expect(nextWeight(120, "lb")).toBe(125);
    expect(nextWeight(300, "lb")).toBe(310);
    expect(nextWeight(60, "kg")).toBe(62.5);
  });
});

describe("analyzeTrend", () => {
  it("suggests more weight after repeating the same top set twice", () => {
    const t = analyzeTrend([s("2026-11-20", [120, 5]), s("2026-11-26", [120, 5], [120, 5])], "lb", "2026-11-27");
    expect(t.last?.date).toBe("2026-11-26");
    expect(t.suggestion).toMatchObject({ kind: "increase", weight: 125, reps: 5 });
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
