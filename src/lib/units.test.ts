import { describe, expect, it } from "vitest";
import { dropSetWeight } from "./units";

describe("dropSetWeight", () => {
  it("drops about 20% to a plate step", () => {
    expect(dropSetWeight(135, "lb")).toBe(105);
    expect(dropSetWeight(100, "kg")).toBe(80);
    expect(dropSetWeight(62.5, "kg")).toBe(50);
    expect(dropSetWeight(60, "kg")).toBe(47.5);
  });
  it("never goes below zero", () => {
    expect(dropSetWeight(3, "lb")).toBe(0);
  });
});
