import { describe, expect, it } from "vitest";
import { e1rmBestWorkouts, prWorkouts, recentChange, repRecords, sessionPoints, setsLine, weeklyRate } from "./exercise-stats";

const s = (date: string, ...sets: [number, number, string?][]) => ({
  date,
  workoutId: date,
  sets: sets.map(([weight, reps, set_type]) => ({ weight, reps, set_type })),
});

describe("repRecords", () => {
  it("keeps only sets nothing beats on both weight and reps, fewest reps first", () => {
    const records = repRecords([
      s("2026-10-01", [135, 10], [155, 6]),
      s("2026-10-08", [155, 8], [175, 3], [45, 15, "warmup"]),
      s("2026-10-15", [155, 8]),
    ]);
    expect(records).toEqual([
      { weight: 175, reps: 3, date: "2026-10-08" },
      { weight: 155, reps: 8, date: "2026-10-08" },
      { weight: 135, reps: 10, date: "2026-10-01" },
    ]);
  });
});

describe("sessionPoints and prWorkouts", () => {
  it("gives one point per session and flags sessions that beat every earlier one", () => {
    const points = sessionPoints([s("2026-10-08", [100, 5]), s("2026-10-01", [100, 5], [100, 5]), s("2026-10-15", [110, 5])]);
    expect(points.map((p) => p.date)).toEqual(["2026-10-01", "2026-10-08", "2026-10-15"]);
    expect(points[0]).toMatchObject({ top: 100, topReps: 5, volume: 1000, reps: 5 });
    expect([...prWorkouts(points)]).toEqual(["2026-10-15"]);
    expect([...e1rmBestWorkouts(points)]).toEqual(["2026-10-15"]);
  });

  it("keeps real PRs (heaviest lift) apart from est. 1RM bests", () => {
    const points = sessionPoints([
      s("2026-10-01", [200, 3]),
      // More reps at a lighter weight: a better est. 1RM, but not a heavier lift.
      s("2026-10-08", [180, 8]),
      // Same top weight, one more rep: a PR, though 180 × 8 still has the better estimate.
      s("2026-10-15", [200, 4]),
      s("2026-10-22", [205, 1]),
    ]);
    expect([...prWorkouts(points)]).toEqual(["2026-10-15", "2026-10-22"]);
    expect([...e1rmBestWorkouts(points)]).toEqual(["2026-10-08"]);
  });
});

describe("weeklyRate", () => {
  it("averages over the last 8 weeks, or since the first session if newer", () => {
    expect(weeklyRate([s("2026-11-20", [100, 5], [100, 5]), s("2026-11-27", [100, 5])], "2026-11-27")).toEqual({
      sessions: 1,
      sets: 1.5,
    });
  });
});

describe("recentChange", () => {
  it("compares the best of the last four weeks with the best around eight weeks earlier", () => {
    const pts = [
      { date: "2026-09-01", value: 200 },
      { date: "2026-09-20", value: 205 },
      { date: "2026-11-01", value: 220 },
      { date: "2026-11-20", value: 210 },
    ];
    expect(recentChange(pts)).toEqual({ from: 205, to: 220, change: 15, since: "2026-09-20" });
  });
  it("needs two sessions at least two weeks apart", () => {
    expect(recentChange([{ date: "2026-11-01", value: 200 }])).toBeNull();
    expect(recentChange([{ date: "2026-11-01", value: 200 }, { date: "2026-11-10", value: 210 }])).toBeNull();
  });
});

describe("setsLine", () => {
  it("groups runs at the same weight and skips warm-ups", () => {
    const line = setsLine(s("x", [45, 10, "warmup"], [135, 8], [135, 8], [135, 7], [155, 5]).sets, String);
    expect(line).toBe("135 × 8, 8, 7 · 155 × 5");
  });
  it("shows reps only when there's no weight label", () => {
    expect(setsLine(s("x", [0, 12], [0, 10]).sets, () => "")).toBe("12, 10 reps");
  });
});
