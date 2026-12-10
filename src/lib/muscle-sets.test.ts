import { describe, expect, it } from "vitest";
import { muscleSetsByDay, setCount, shownMuscles, sumMuscleSets, type MuscleSetRow } from "./muscle-sets";

const set = (workout_id: string, name: string, extra: Partial<MuscleSetRow> & { muscles?: string[] } = {}): MuscleSetRow => ({
  workout_id,
  set_type: extra.set_type ?? "normal",
  exercises: { name, equipment: "barbell", muscles: extra.muscles ?? [] },
});

describe("muscleSetsByDay", () => {
  const dates = new Map([
    ["w1", "2026-12-07"],
    ["w2", "2026-12-09"],
  ]);

  it("counts the first muscle fully and the second as half", () => {
    const days = muscleSetsByDay(dates, [set("w1", "Bench", { muscles: ["chest", "triceps"] }), set("w1", "Bench", { muscles: ["chest", "triceps"] })]);
    expect(days).toEqual([{ date: "2026-12-07", counts: { chest: 2, triceps: 1 } }]);
  });

  it("skips warm-ups, unknown workouts and exercises with no muscles", () => {
    const days = muscleSetsByDay(dates, [
      set("w1", "Bench", { muscles: ["chest"], set_type: "warmup" }),
      set("nope", "Bench", { muscles: ["chest"] }),
      set("w1", "Mystery move"),
    ]);
    expect(days).toEqual([]);
  });

  it("guesses muscles from the name when none are picked; drop and failure sets count", () => {
    const days = muscleSetsByDay(dates, [set("w2", "Barbell Row", { set_type: "drop" }), set("w2", "Leg Curl", { set_type: "failure" })]);
    expect(days).toEqual([{ date: "2026-12-09", counts: { back: 1, hamstrings: 1 } }]);
  });

  it("ignores cardio", () => {
    const row: MuscleSetRow = { workout_id: "w1", exercises: { name: "Rowing machine", equipment: "cardio", muscles: [] } };
    expect(muscleSetsByDay(dates, [row])).toEqual([]);
  });
});

describe("sumMuscleSets", () => {
  it("adds up days in the range only", () => {
    const days = [
      { date: "2026-12-05", counts: { chest: 3 } },
      { date: "2026-12-07", counts: { chest: 4, back: 2 } },
      { date: "2026-12-13", counts: { back: 1.5 } },
      { date: "2026-12-14", counts: { back: 9 } },
    ];
    expect(sumMuscleSets(days, "2026-12-07", "2026-12-13")).toEqual({ chest: 4, back: 3.5 });
  });
});

describe("shownMuscles", () => {
  it("lists pinned muscles head to toe, even with no sets", () => {
    expect(shownMuscles(["quads", "chest"], {})).toEqual(["chest", "quads"]);
  });
  it("before pinning, lists muscles trained recently", () => {
    expect(shownMuscles(null, { back: 2, chest: 0, biceps: 1 })).toEqual(["back", "biceps"]);
  });
  it("an empty pin list shows nothing", () => {
    expect(shownMuscles([], { back: 2 })).toEqual([]);
  });
});

describe("setCount", () => {
  it("shows halves with one decimal", () => {
    expect(setCount(12)).toBe("12");
    expect(setCount(7.5)).toBe("7.5");
  });
});
