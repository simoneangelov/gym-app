import { describe, expect, it } from "vitest";
import {
  canSwitchEquipment,
  dumbbellLabel,
  handWeights,
  parseDumbbells,
  sameEquipment,
  weightMoved,
  buildSetRows,
  escapeLike,
  exerciseMatches,
  exerciseRank,
  exerciseWords,
  sameExerciseName,
  setRounds,
  splitEquipment,
  isUniqueViolation,
  MAX_SETS_PER_ADD,
  normalizeExerciseName,
  groupSupersets,
  parseSetInput,
  setBadges,
} from "./sets";

const base = { exercise: "Bench Press", reps: "5", weight: "135", count: "3" };

describe("normalizeExerciseName", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeExerciseName("  Bench \t  Press  ")).toBe("Bench Press");
  });
});

describe("escapeLike", () => {
  it("escapes LIKE wildcards and backslashes", () => {
    expect(escapeLike("100%_curl\\x")).toBe("100\\%\\_curl\\\\x");
  });
  it("leaves plain names alone", () => {
    expect(escapeLike("Squat")).toBe("Squat");
  });
});

describe("parseSetInput", () => {
  it("parses a normal set", () => {
    expect(parseSetInput(base)).toEqual({
      ok: true,
      value: { exerciseName: "Bench Press", reps: 5, weight: 135, count: 3 },
    });
  });

  it("treats empty weight as bodyweight and empty count as one set", () => {
    const r = parseSetInput({ ...base, weight: "", count: "" });
    expect(r).toMatchObject({ ok: true, value: { weight: 0, count: 1 } });
  });

  it("accepts half-pound weights", () => {
    expect(parseSetInput({ ...base, weight: "22.5" })).toMatchObject({ ok: true, value: { weight: 22.5 } });
  });

  it("clamps count to 1..MAX_SETS_PER_ADD", () => {
    expect(parseSetInput({ ...base, count: "0" })).toMatchObject({ value: { count: 1 } });
    expect(parseSetInput({ ...base, count: "-4" })).toMatchObject({ value: { count: 1 } });
    expect(parseSetInput({ ...base, count: "500" })).toMatchObject({ value: { count: MAX_SETS_PER_ADD } });
    expect(parseSetInput({ ...base, count: "abc" })).toMatchObject({ value: { count: 1 } });
  });

  it("requires an exercise name", () => {
    expect(parseSetInput({ ...base, exercise: "   " })).toEqual({ ok: false, error: "Pick or type an exercise." });
  });

  it.each(["", "2.5", "-1", "1001", "ten"])("rejects reps %j", (reps) => {
    expect(parseSetInput({ ...base, reps })).toEqual({ ok: false, error: "Reps must be a whole number." });
  });

  it("allows zero reps (e.g. a failed attempt)", () => {
    expect(parseSetInput({ ...base, reps: "0" })).toMatchObject({ ok: true, value: { reps: 0 } });
  });

  it.each(["-5", "10000", "heavy"])("rejects weight %j", (weight) => {
    expect(parseSetInput({ ...base, weight })).toEqual({ ok: false, error: "Weight looks off." });
  });
});

describe("buildSetRows", () => {
  it("creates one row per set", () => {
    const rows = buildSetRows("w1", "e1", { exerciseName: "Squat", reps: 5, weight: 225, count: 3 });
    expect(rows).toHaveLength(3);
    expect(rows[0]).toEqual({ workout_id: "w1", exercise_id: "e1", reps: 5, weight: 225 });
  });
});

describe("isUniqueViolation", () => {
  it("detects Postgres 23505", () => {
    expect(isUniqueViolation({ code: "23505" })).toBe(true);
    expect(isUniqueViolation({ code: "23514" })).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});

describe("parseSetInput maxWeight", () => {
  const fields = { exercise: "Squat", reps: "5", weight: "4600", count: "" };
  it("uses the default limit when none is given", () => {
    expect(parseSetInput(fields).ok).toBe(true);
  });
  it("rejects weights over a custom limit (e.g. kg)", () => {
    expect(parseSetInput(fields, { maxWeight: 4500 })).toEqual({ ok: false, error: "Weight looks off." });
  });
});

describe("setBadges", () => {
  it("numbers working sets and marks warm-ups and drop sets", () => {
    expect(setBadges(["warmup", "normal", "normal", "drop", "drop", "failure"])).toEqual([
      "W",
      "1",
      "2",
      "D",
      "D",
      "3",
    ]);
  });

  it("treats a missing type as a normal set", () => {
    expect(setBadges([undefined, null, "normal"])).toEqual(["1", "2", "3"]);
  });
});

describe("groupSupersets", () => {
  it("keeps a superset's exercises together at the first one's position", () => {
    const groups = new Map([
      ["b", "g1"],
      ["d", "g1"],
    ]);
    expect(groupSupersets(["a", "b", "c", "d"], groups)).toEqual([
      { group: null, ids: ["a"] },
      { group: "g1", ids: ["b", "d"] },
      { group: null, ids: ["c"] },
    ]);
  });

  it("shows a group with one exercise left as a normal card", () => {
    expect(groupSupersets(["a", "b"], new Map([["a", "g1"]]))).toEqual([
      { group: null, ids: ["a"] },
      { group: null, ids: ["b"] },
    ]);
  });
});

describe("exercise search", () => {
  it("normalizes words: case, plurals and shorthand", () => {
    expect(exerciseWords("BB Squats")).toEqual(["barbell", "squat"]);
    expect(exerciseWords("DB bench presses")).toEqual(["dumbbell", "bench", "press"]);
    expect(exerciseWords("RDL")).toEqual(["romanian", "deadlift"]);
    expect(exerciseWords("Glutes")).toEqual(["glute"]);
  });

  it("finds every squat variation from 'squats'", () => {
    const names = ["Squat", "BB squats", "Front squat", "Barbell back squat", "Leg press"];
    expect(names.filter((n) => exerciseMatches(n, "squats"))).toEqual([
      "Squat",
      "BB squats",
      "Front squat",
      "Barbell back squat",
    ]);
  });

  it("matches shorthand both ways and partial words", () => {
    expect(exerciseMatches("BB squats", "barbell squat")).toBe(true);
    expect(exerciseMatches("Barbell back squat", "bb squat")).toBe(true);
    expect(exerciseMatches("Dumbbell bench press", "db pre")).toBe(true);
    expect(exerciseMatches("Romanian deadlift", "rdl")).toBe(true);
    expect(exerciseMatches("Leg press", "squat")).toBe(false);
  });

  it("keeps words that end in ss or us", () => {
    expect(exerciseWords("Press")).toEqual(["press"]);
    expect(exerciseWords("Gluteus")).toEqual(["gluteus"]);
  });
});

describe("sameExerciseName", () => {
  it("treats spelling variants as the same exercise", () => {
    expect(sameExerciseName("BB squats", "Barbell squat")).toBe(true);
    expect(sameExerciseName("Squats", "squat")).toBe(true);
    expect(sameExerciseName("Squat", "Front squat")).toBe(false);
  });
});

describe("equipment is a preference, not a requirement", () => {
  it("'bb squa' still finds plain Squats, ranking barbell versions first", () => {
    const names = ["Squats", "BB squats", "Leg press", "Front squat"];
    const found = names.filter((n) => exerciseMatches(n, "bb squa"));
    expect(found).toEqual(["Squats", "BB squats", "Front squat"]);
    const ranked = [...found].sort((a, b) => exerciseRank(b, "bb squa") - exerciseRank(a, "bb squa"));
    expect(ranked[0]).toBe("BB squats");
  });

  it("typing only an equipment word lists that equipment", () => {
    expect(exerciseMatches("Dumbbell row", "db")).toBe(true);
    expect(exerciseMatches("Squats", "db")).toBe(false);
  });
});

describe("splitEquipment", () => {
  it("moves a leading equipment word into the equipment field", () => {
    expect(splitEquipment("BB squats")).toEqual({ name: "Squats", equipment: "barbell" });
    expect(splitEquipment("dumbbell row")).toEqual({ name: "Row", equipment: "dumbbell" });
    expect(splitEquipment("KB swings")).toEqual({ name: "Swings", equipment: "kettlebell" });
  });

  it("leaves other names alone", () => {
    expect(splitEquipment("Goblet squat")).toEqual({ name: "Goblet squat", equipment: null });
    expect(splitEquipment("Barbell")).toEqual({ name: "Barbell", equipment: null });
  });
});

describe("setRounds", () => {
  it("starts a round at each normal or warm-up set and keeps drop sets with their set", () => {
    const rounds = setRounds([
      { id: "a", set_type: "normal" },
      { id: "b", set_type: "drop" },
      { id: "c", set_type: null },
      { id: "d", set_type: "warmup" },
    ]);
    expect(rounds.map((r) => r.map((x) => `${x.set.id}:${x.badge}`))).toEqual([["a:1", "b:D"], ["c:2"], ["d:W"]]);
  });
  it("puts a leading drop set in its own round", () => {
    expect(setRounds([{ set_type: "drop" }]).length).toBe(1);
  });
});

describe("dumbbells", () => {
  it("adds up two dumbbells and keeps one alone", () => {
    expect(parseDumbbells("45", "45")).toEqual({ weight: 90, hands: [45, 45] });
    expect(parseDumbbells("45", "")).toEqual({ weight: 45, hands: [45] });
    expect(parseDumbbells("", " 30 ")).toEqual({ weight: 30, hands: [30] });
    expect(parseDumbbells("", "")).toEqual({ error: "Type the dumbbell's weight." });
    expect(parseDumbbells("-5", "")).toEqual({ error: "Weight looks off." });
  });
  it("labels and reads hand weights", () => {
    expect(dumbbellLabel([45, 45], String)).toBe("45 + 45");
    expect(handWeights(["45.00", "40.00"])).toEqual([45, 40]);
    expect(handWeights(null)).toBeNull();
    expect(handWeights([])).toBeNull();
  });
  it("counts weight moved without warm-ups", () => {
    expect(
      weightMoved([
        { weight: 45, reps: 10, set_type: "warmup" },
        { weight: 90, reps: 10 },
        { weight: 70, reps: 8, set_type: "drop" },
      ]),
    ).toBe(1460);
  });
  it("compares equipment", () => {
    expect(sameEquipment({ equipment: "other", custom: "TRX" }, { equipment: "other", custom: "trx" })).toBe(true);
    expect(sameEquipment({ equipment: "barbell", custom: null }, { equipment: "dumbbell", custom: null })).toBe(false);
    expect(canSwitchEquipment("cardio")).toBe(false);
  });
});
