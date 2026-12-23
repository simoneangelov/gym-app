import { describe, expect, it } from "vitest";
import {
  muscleBreakdown,
  muscleEntries,
  setCount,
  shownMuscles,
  sumMuscleSets,
  type MuscleEntry,
  type MuscleSetRow,
} from "./muscle-sets";

const set = (workout_id: string, name: string, extra: { muscles?: string[]; set_type?: string; id?: string } = {}): MuscleSetRow => ({
  workout_id,
  exercise_id: extra.id ?? name,
  set_type: extra.set_type ?? "normal",
  exercises: { name, equipment: "barbell", muscles: extra.muscles ?? [] },
});

const dates = new Map([
  ["w1", "2026-12-07"],
  ["w2", "2026-12-09"],
]);

describe("muscleEntries", () => {
  it("groups sets per exercise per day", () => {
    const bench = set("w1", "Bench", { muscles: ["chest", "triceps"] });
    expect(muscleEntries(dates, [bench, bench, set("w2", "Bench", { muscles: ["chest", "triceps"] })])).toEqual([
      { date: "2026-12-07", exerciseId: "Bench", name: "Bench", muscles: ["chest", "triceps"], sets: 2 },
      { date: "2026-12-09", exerciseId: "Bench", name: "Bench", muscles: ["chest", "triceps"], sets: 1 },
    ]);
  });

  it("skips warm-ups, unknown workouts and exercises with no muscles", () => {
    const entries = muscleEntries(dates, [
      set("w1", "Bench", { muscles: ["chest"], set_type: "warmup" }),
      set("nope", "Bench", { muscles: ["chest"] }),
      set("w1", "Mystery move"),
    ]);
    expect(entries).toEqual([]);
  });

  it("guesses muscles from the name when none are picked; drop and failure sets count", () => {
    const entries = muscleEntries(dates, [set("w2", "Barbell Row", { set_type: "drop" }), set("w2", "Leg Curl", { set_type: "failure" })]);
    expect(entries.map((e) => [e.name, e.muscles, e.sets])).toEqual([
      ["Barbell Row", ["back"], 1],
      ["Leg Curl", ["hamstrings"], 1],
    ]);
  });

  it("ignores cardio", () => {
    const row: MuscleSetRow = { workout_id: "w1", exercise_id: "c", exercises: { name: "Rowing machine", equipment: "cardio", muscles: [] } };
    expect(muscleEntries(dates, [row])).toEqual([]);
  });
});

const entry = (date: string, name: string, muscles: string[], sets: number): MuscleEntry => ({
  date,
  exerciseId: name,
  name,
  muscles: muscles as MuscleEntry["muscles"],
  sets,
});

describe("sumMuscleSets", () => {
  it("counts the first muscle fully and the others as half, in the range only", () => {
    const entries = [
      entry("2026-12-05", "Bench", ["chest", "triceps"], 3),
      entry("2026-12-07", "Bench", ["chest", "triceps"], 4),
      entry("2026-12-13", "Row", ["back", "biceps", "forearms"], 2),
      entry("2026-12-14", "Row", ["back"], 9),
    ];
    expect(sumMuscleSets(entries, "2026-12-07", "2026-12-13")).toEqual({ chest: 4, triceps: 2, back: 2, biceps: 1, forearms: 1 });
  });
  it("parts count toward their muscle and themselves, with the muscle's share", () => {
    const entries = [
      entry("2026-12-07", "Lateral Raise", ["shoulders/side_delts"], 4),
      entry("2026-12-08", "Face Pull", ["shoulders/rear_delts", "back/upper_back"], 2),
      entry("2026-12-09", "OHP", ["shoulders", "triceps"], 3),
    ];
    expect(sumMuscleSets(entries, "2026-12-07", "2026-12-13")).toEqual({
      shoulders: 9,
      "shoulders/side_delts": 4,
      "shoulders/rear_delts": 2,
      back: 1,
      "back/upper_back": 1,
      triceps: 1.5,
    });
    expect(muscleBreakdown(entries, "shoulders/side_delts", "2026-12-07", "2026-12-13").map((r) => r.name)).toEqual(["Lateral Raise"]);
  });
});

describe("muscleBreakdown", () => {
  const entries = [
    entry("2026-12-06", "Pushdown", ["triceps"], 4),
    entry("2026-12-07", "Bench", ["chest", "triceps"], 4),
    entry("2026-12-09", "Bench", ["chest", "triceps"], 2),
    entry("2026-12-09", "Curl", ["biceps"], 3),
    entry("2026-12-14", "Pushdown", ["triceps"], 9),
  ];

  it("lists the exercises behind a muscle's sets, biggest part first, with their days", () => {
    expect(muscleBreakdown(entries, "triceps", "2026-12-06", "2026-12-12")).toEqual([
      { exerciseId: "Pushdown", name: "Pushdown", sets: 4, share: 1, counted: 4, dates: ["2026-12-06"] },
      { exerciseId: "Bench", name: "Bench", sets: 6, share: 0.5, counted: 3, dates: ["2026-12-07", "2026-12-09"] },
    ]);
  });

  it("adds up to the muscle's total", () => {
    const rows = muscleBreakdown(entries, "triceps", "2026-12-06", "2026-12-12");
    const total = sumMuscleSets(entries, "2026-12-06", "2026-12-12").triceps;
    expect(rows.reduce((t, r) => t + r.counted, 0)).toBe(total);
  });

  it("is empty for a week with none", () => {
    expect(muscleBreakdown(entries, "chest", "2026-11-29", "2026-12-05")).toEqual([]);
  });
});

describe("shownMuscles", () => {
  it("lists pinned muscles head to toe, even with no sets", () => {
    expect(shownMuscles(["quads", "chest"], {})).toEqual(["chest", "quads"]);
  });
  it("before pinning, lists muscles trained recently", () => {
    expect(shownMuscles(null, { back: 2, chest: 0, biceps: 1 })).toEqual(["back", "biceps"]);
  });
  it("pinned parts and your own muscles sit with their muscle; unpinned, parts stay hidden", () => {
    expect(shownMuscles(["Neck", "shoulders/side_delts", "shoulders"], {})).toEqual(["shoulders", "shoulders/side_delts", "Neck"]);
    expect(shownMuscles(null, { shoulders: 3, "shoulders/side_delts": 3 })).toEqual(["shoulders"]);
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
