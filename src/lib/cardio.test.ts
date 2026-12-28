import { describe, expect, it } from "vitest";
import { cardioExtras, cardioSummary, fillFromPace, formatDistance, formatDuration, formatRate, fromMeters, paceAndSpeed, parseDuration, parsePace, parseRate, toMeters } from "./cardio";

describe("parseDuration", () => {
  it("reads mm:ss, h:mm:ss and plain minutes", () => {
    expect(parseDuration("28:40")).toBe(1720);
    expect(parseDuration("1:02:03")).toBe(3723);
    expect(parseDuration("28")).toBe(1680);
    expect(parseDuration("28.5")).toBe(1710);
  });
  it("adds the colons a number keypad doesn't have", () => {
    expect(parseDuration("2840")).toBe(1720);
    expect(parseDuration("930")).toBe(570);
    expect(parseDuration("11500")).toBe(4500);
    expect(parseDuration("2875")).toBeNull();
  });
  it("keeps up to 300 as plain minutes", () => {
    expect(parseDuration("75")).toBe(75 * 60);
    expect(parseDuration("120")).toBe(120 * 60);
    expect(parseDuration("300")).toBe(300 * 60);
  });
  it("rejects nonsense", () => {
    expect(parseDuration("")).toBeNull();
    expect(parseDuration("12:75")).toBeNull();
    expect(parseDuration("abc")).toBeNull();
    expect(parseDuration("0")).toBeNull();
  });
});

describe("parsePace", () => {
  it("reads m:ss, plain minutes, and digits typed without a colon", () => {
    expect(parsePace("15:30")).toBe(930);
    expect(parsePace("15")).toBe(900);
    expect(parsePace("1530")).toBe(930);
    expect(parsePace("915")).toBe(555);
    expect(parsePace("1575")).toBeNull();
    expect(parsePace("")).toBeNull();
  });
});

describe("parseRate and formatRate", () => {
  it("reads 2.9 as a speed, not as 2.9 minutes per mile", () => {
    const pace = parseRate("2.9", "speed");
    expect(formatRate(pace!, "pace")).toBe("20:41");
    expect(formatRate(pace!, "speed")).toBe("2.9");
    expect(formatDistance(fillFromPace({ seconds: 1800, meters: null, pace }, "mi").meters!, "mi")).toBe("1.45");
  });
  it("reads a pace in pace mode, and rejects nonsense", () => {
    expect(parseRate("20:41", "pace")).toBe(1241);
    for (const bad of ["", "0", "-1", "fast", "20:41"]) expect(parseRate(bad, "speed")).toBeNull();
  });
});

describe("cardioExtras", () => {
  it("lists incline and effort when they're recorded", () => {
    expect(cardioExtras({ incline: 2.5, effort: 6 })).toBe("Incline 2.5% · Effort 6/10");
    expect(cardioExtras({ incline: 0, effort: null })).toBe("Incline 0%");
    expect(cardioExtras({ incline: null, effort: null })).toBe("");
  });
});

describe("fillFromPace", () => {
  it("works out the distance from time and pace", () => {
    const { seconds, meters } = fillFromPace({ seconds: 1800, meters: null, pace: 900 }, "mi");
    expect(seconds).toBe(1800);
    expect(fromMeters(meters!, "mi")).toBeCloseTo(2);
    expect(fillFromPace({ seconds: 1800, meters: null, pace: 600 }, "km").meters).toBeCloseTo(3000);
  });
  it("works out the time from distance and pace", () => {
    expect(fillFromPace({ seconds: null, meters: toMeters(2, "mi"), pace: 930 }, "mi").seconds).toBe(1860);
  });
  it("leaves what's known alone, and can't fill anything from pace only", () => {
    expect(fillFromPace({ seconds: 1800, meters: 5000, pace: 1 }, "km")).toEqual({ seconds: 1800, meters: 5000 });
    expect(fillFromPace({ seconds: null, meters: null, pace: 900 }, "mi")).toEqual({ seconds: null, meters: null });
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
