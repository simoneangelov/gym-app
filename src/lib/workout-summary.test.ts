import { describe, expect, it } from "vitest";
import { cardioTotals, formatMinutes, workoutStats } from "./workout-summary";

const run = { distance_m: 4828.032, duration_seconds: 1800 }; // 3 mi, 30 min

describe("formatMinutes", () => {
  it("reads like a duration", () => {
    expect(formatMinutes(45)).toBe("45 s");
    expect(formatMinutes(1800)).toBe("30 min");
    expect(formatMinutes(3600)).toBe("1 h");
    expect(formatMinutes(3900)).toBe("1 h 5 min");
  });
});

describe("cardioTotals", () => {
  it("adds up entries, skipping what wasn't logged (and numeric strings)", () => {
    expect(cardioTotals([run, { distance_m: "1000.0", duration_seconds: null }, { distance_m: null, duration_seconds: 60 }])).toEqual({
      distance: 5828.032,
      duration: 1860,
    });
  });
});

describe("workoutStats", () => {
  it("shows a run-only workout as distance and time, not zero sets", () => {
    expect(workoutStats({ exercises: 1, sets: 0, cardio: [run], distanceUnit: "mi" })).toEqual(["1 exercise", "3 mi", "30 min"]);
  });

  it("shows both for a mixed workout", () => {
    expect(
      workoutStats({ exercises: 3, sets: 9, volume: { value: 4200.4, unit: "lb" }, cardio: [run], distanceUnit: "mi" }),
    ).toEqual(["3 exercises", "9 sets", "4200 lb volume", "3 mi", "30 min"]);
  });

  it("leaves strength-only workouts as they were", () => {
    expect(workoutStats({ exercises: 2, sets: 1, cardio: [], distanceUnit: "km" })).toEqual(["2 exercises", "1 set"]);
  });

  it("hides zero volume (bodyweight) and is empty when nothing is logged", () => {
    expect(workoutStats({ sets: 4, volume: { value: 0, unit: "kg" }, cardio: [], distanceUnit: "km" })).toEqual(["4 sets"]);
    expect(workoutStats({ exercises: 0, sets: 0, cardio: [], distanceUnit: "km" })).toEqual([]);
  });

  it("uses km for kg users", () => {
    expect(workoutStats({ sets: 0, cardio: [{ distance_m: 5000, duration_seconds: null }], distanceUnit: "km" })).toEqual(["5 km"]);
  });
});
