import { describe, expect, it } from "vitest";
import { summarize, weekStreak } from "./analytics";

const workouts = [
  { id: "w1", performed_on: "2026-11-02", workout_type_id: "lower" },
  { id: "w2", performed_on: "2026-11-09", workout_type_id: null },
];
const sq = { exercise_id: "squat", exercises: { name: "Squat" } };
const bp = { exercise_id: "bench", exercises: { name: "Bench" } };
const sets = [
  { workout_id: "w1", reps: 5, weight: 200, ...sq },
  { workout_id: "w1", reps: 5, weight: 200, ...sq },
  { workout_id: "w2", reps: 3, weight: 225, ...sq },
  { workout_id: "w2", reps: 8, weight: 135, ...bp },
];

describe("summarize", () => {
  const s = summarize(workouts, sets, "lb");

  it("totals workouts, sets and volume", () => {
    expect(s.totalWorkouts).toBe(2);
    expect(s.totalSets).toBe(4);
    expect(s.totalVolume).toBe(200 * 5 * 2 + 225 * 3 + 135 * 8);
    expect(s.firstDate).toBe("2026-11-02");
  });

  it("summarizes each workout", () => {
    expect(s.workouts).toEqual([
      { date: "2026-11-02", typeId: "lower", sets: 2, volume: 2000 },
      { date: "2026-11-09", typeId: null, sets: 2, volume: 675 + 1080 },
    ]);
  });

  it("ranks most-trained exercises and finds each one's best estimated 1RM", () => {
    expect(s.mostTrained.map((e) => [e.name, e.sets, e.sessions])).toEqual([
      ["Squat", 3, 2],
      ["Bench", 1, 1],
    ]);
    const squat = s.mostTrained[0];
    // 225×3 → 247.5 beats 200×5 → 233.3
    expect(squat.bestE1rm).toBeCloseTo(247.5);
    expect(squat.bestDate).toBe("2026-11-09");
    expect(squat.e1rmSet).toEqual({ weight: 225, reps: 3 });
  });

  it("keeps real PRs (heaviest lift) apart from est. 1RM bests, skipping warm-ups and drop sets", () => {
    const r = summarize(
      workouts,
      [
        { workout_id: "w1", reps: 3, weight: 200, ...sq },
        { workout_id: "w1", reps: 1, weight: 300, set_type: "warmup", ...sq },
        { workout_id: "w2", reps: 10, weight: 180, ...sq },
        { workout_id: "w2", reps: 2, weight: 200, set_type: "drop", ...sq },
      ],
      "lb",
    );
    expect(r.recentPRs[0].pr).toEqual({ weight: 200, reps: 3, date: "2026-11-02" });
    // 180 × 10 → 240 beats 200 × 3 → 220
    expect(r.recentE1rms[0].bestE1rm).toBeCloseTo(240);
    expect(r.recentE1rms[0].e1rmSet).toEqual({ weight: 180, reps: 10 });
  });

  it("converts to kg", () => {
    expect(summarize(workouts, sets, "kg").totalVolume).toBeCloseTo(s.totalVolume / 2.20462262);
  });
});

describe("weekStreak", () => {
  it("counts consecutive weeks back from this week", () => {
    const weeks = new Set(["2026-11-22", "2026-11-15", "2026-11-08", "2026-10-25"]);
    expect(weekStreak(weeks, "2026-11-22")).toBe(3);
  });

  it("doesn't break the streak for a week with nothing logged yet", () => {
    expect(weekStreak(new Set(["2026-11-15", "2026-11-08"]), "2026-11-22")).toBe(2);
  });

  it("is zero with no recent workouts", () => {
    expect(weekStreak(new Set(["2026-10-01"]), "2026-11-22")).toBe(0);
  });
});
