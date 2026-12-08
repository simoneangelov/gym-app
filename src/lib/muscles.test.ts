import { describe, expect, it } from "vitest";
import { cleanMuscles, musclesLabel, muscleSearchText } from "./muscles";
import { equipmentKey, equipmentLabel, exerciseMatches, normalizeEquipmentName } from "./sets";

describe("cleanMuscles", () => {
  it("keeps known muscles, no repeats, at most 2", () => {
    expect(cleanMuscles(["chest", "nope", "chest", "triceps", "back"])).toEqual(["chest", "triceps"]);
    expect(cleanMuscles(null)).toEqual([]);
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
