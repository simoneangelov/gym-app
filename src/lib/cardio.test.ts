import { describe, expect, it } from "vitest";
import { cardioSummary, formatDuration, paceAndSpeed, parseDuration, toMeters } from "./cardio";

describe("parseDuration", () => {
  it("reads mm:ss, h:mm:ss and plain minutes", () => {
    expect(parseDuration("28:40")).toBe(1720);
    expect(parseDuration("1:02:03")).toBe(3723);
    expect(parseDuration("28")).toBe(1680);
    expect(parseDuration("28.5")).toBe(1710);
  });
  it("rejects nonsense", () => {
    expect(parseDuration("")).toBeNull();
    expect(parseDuration("12:75")).toBeNull();
    expect(parseDuration("abc")).toBeNull();
    expect(parseDuration("0")).toBeNull();
  });
});

describe("pace and speed", () => {
  it("works out pace per mile and speed per hour", () => {
    const ps = paceAndSpeed(1800, toMeters(3, "mi"), "mi")!;
    expect(formatDuration(ps.pace)).toBe("10:00");
    expect(ps.speed).toBeCloseTo(6);
  });
  it("needs both duration and distance", () => {
    expect(paceAndSpeed(1800, null, "mi")).toBeNull();
  });
  it("summarizes what's known", () => {
    expect(cardioSummary({ duration_seconds: 1800, distance_m: toMeters(3, "mi") }, "mi")).toBe("3 mi · 30:00 · 10:00 /mi");
    expect(cardioSummary({ duration_seconds: 1500, distance_m: null }, "mi")).toBe("25:00");
  });
});
