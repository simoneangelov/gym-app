import { describe, expect, it } from "vitest";
import { MUSCLES, builtInParts, cleanMuscles, guessMuscles, muscleGroups, muscleLabel, musclesLabel, muscleSearchText, normalizeMuscleName, sortMuscles } from "./muscles";
import { equipmentKey, equipmentLabel, exerciseMatches, normalizeEquipmentName } from "./sets";

describe("cleanMuscles", () => {
  it("keeps valid tags, no repeats, any number of muscles", () => {
    expect(cleanMuscles(["chest", "", "chest", "triceps", "back"])).toEqual(["chest", "triceps", "back"]);
    const all = MUSCLES.flatMap((m) => (builtInParts(m).length ? builtInParts(m) : [m]));
    expect(cleanMuscles(all)).toEqual(all);
    expect(cleanMuscles(["a/b/c", 4, " x"])).toEqual([]);
    expect(cleanMuscles(null)).toEqual([]);
  });
  it("keeps parts with their muscle; a muscle with parts is stored as just its parts", () => {
    expect(cleanMuscles(["shoulders", "triceps", "shoulders/side_delts", "shoulders/rear_delts"])).toEqual([
      "shoulders/side_delts",
      "shoulders/rear_delts",
      "triceps",
    ]);
    expect(cleanMuscles(["back/lats", "biceps", "Brachialis"])).toEqual(["back/lats", "biceps", "Brachialis"]);
    expect(muscleGroups(["back/lats", "back/upper_back", "Brachialis"])).toEqual([
      { root: "back", parts: ["back/lats", "back/upper_back"] },
      { root: "Brachialis", parts: [] },
    ]);
  });
  it("labels parts and your own muscles", () => {
    expect(musclesLabel(["shoulders/side_delts", "triceps/long_head"])).toBe("Side delts · Triceps long head");
    expect(musclesLabel(["biceps/Brachialis", "Neck"])).toBe("Brachialis · Neck");
    expect(muscleLabel("Neck/Front neck")).toBe("Front neck");
  });
  it("sorts head to toe, parts after their muscle, your own last", () => {
    expect(sortMuscles(["Neck", "shoulders/rear_delts", "chest", "shoulders", "shoulders/Rotator cuff", "shoulders/front_delts"])).toEqual([
      "chest",
      "shoulders",
      "shoulders/front_delts",
      "shoulders/rear_delts",
      "shoulders/Rotator cuff",
      "Neck",
    ]);
  });
  it("tidies typed names", () => {
    expect(normalizeMuscleName("  upper/lower   chest ")).toBe("upper lower chest");
  });
  it("guesses parts when the name says", () => {
    expect(guessMuscles("Cable Lateral Raise")).toEqual(["shoulders/side_delts"]);
    expect(guessMuscles("Lat Pulldown")).toEqual(["back/lats"]);
    expect(guessMuscles("Barbell Row")).toEqual(["back"]);
  });
  it("labels them", () => {
    expect(musclesLabel(["chest", "triceps"])).toBe("Chest · Triceps");
    expect(musclesLabel([])).toBe("");
  });
});

describe("muscle search", () => {
  it("finds exercises by muscle or a common alias", () => {
    const text = `Crunch ${muscleSearchText(["core"])}`;
    expect(exerciseMatches(text, "abs")).toBe(true);
    expect(exerciseMatches(text, "core")).toBe(true);
    expect(exerciseMatches(`Squat ${muscleSearchText(["quads", "glutes"])}`, "legs")).toBe(true);
    expect(exerciseMatches(`Curl ${muscleSearchText(["biceps"])}`, "chest")).toBe(false);
    expect(exerciseMatches(`Raise ${muscleSearchText(["shoulders/side_delts"])}`, "delts")).toBe(true);
    expect(exerciseMatches(`Raise ${muscleSearchText(["shoulders/side_delts"])}`, "shoulders")).toBe(true);
  });
});

describe("custom equipment", () => {
  it("labels and keys built-in and custom equipment", () => {
    expect(equipmentLabel("barbell")).toBe("Barbell");
    expect(equipmentLabel("other", "TRX")).toBe("TRX");
    expect(equipmentLabel(null)).toBeNull();
    expect(equipmentKey("other", "TRX")).toBe("custom:trx");
    expect(equipmentKey("cable", null)).toBe("cable");
  });
  it("tidies names", () => {
    expect(normalizeEquipmentName("  trx   straps ")).toBe("trx straps");
  });
});
