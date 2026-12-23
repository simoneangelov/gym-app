import { describe, expect, it } from "vitest";
import { defaultBar, oneRepMax, percentTable, plateLoad, repsAt, roundToPlates } from "./calculator";

describe("defaultBar", () => {
  it("starts leg press variants on no bar", () => {
    for (const name of ["Leg press", "Single-leg press", "Leg Press Machine", "leg-press"]) {
      expect(defaultBar(name, "lb")).toBe(0);
      expect(defaultBar(name, "kg")).toBe(0);
    }
    expect(plateLoad(240, defaultBar("Leg press", "lb"), "lb").perSide).toEqual([45, 45, 25, 5]);
  });

  it("keeps the standard bar for everything else", () => {
    expect(defaultBar("Bench press", "lb")).toBe(45);
    expect(defaultBar("Leg curl", "kg")).toBe(20);
  });
});

describe("plateLoad", () => {
  it("loads 225 lb as two 45s a side", () => {
    expect(plateLoad(225, 45, "lb")).toEqual({ perSide: [45, 45], loaded: 225, short: 0, underBar: false });
  });

  it("uses smaller plates for the rest", () => {
    expect(plateLoad(185, 45, "lb").perSide).toEqual([45, 25]);
    expect(plateLoad(140, 45, "lb").perSide).toEqual([45, 2.5]);
  });

  it("works in kg with 1.25s", () => {
    expect(plateLoad(102.5, 20, "kg").perSide).toEqual([25, 15, 1.25]);
  });

  it("says how short it is when it can't be exact", () => {
    const r = plateLoad(137, 45, "lb");
    expect(r.perSide).toEqual([45]);
    expect(r.loaded).toBe(135);
    expect(r.short).toBe(2);
  });

  it("flags weights under the bar", () => {
    expect(plateLoad(30, 45, "lb")).toMatchObject({ perSide: [], underBar: true });
  });

  it("works without a bar", () => {
    expect(plateLoad(90, 0, "lb").perSide).toEqual([45]);
  });
});

describe("percentages", () => {
  it("estimates a 1RM like Analytics", () => {
    expect(oneRepMax(200, 1)).toBe(200);
    expect(oneRepMax(150, 10)).toBe(200);
  });

  it("guesses reps at a percentage", () => {
    expect(repsAt(1)).toBe(1);
    expect(repsAt(0.75)).toBe(10);
  });

  it("rounds to plate jumps", () => {
    expect(roundToPlates(183, "lb")).toBe(185);
    expect(roundToPlates(61, "kg")).toBe(60);
  });

  it("lists 100% to 50%", () => {
    const rows = percentTable(200, "lb");
    expect(rows).toHaveLength(11);
    expect(rows[0]).toEqual({ pct: 100, weight: 200, reps: 1 });
    expect(rows.at(-1)).toEqual({ pct: 50, weight: 100, reps: 30 });
  });
});
