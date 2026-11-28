import { describe, expect, it } from "vitest";
import { formatElapsed, isOngoing } from "./live";

const now = Date.parse("2026-11-27T02:00:00Z");

describe("isOngoing", () => {
  it("is live when started recently and not finished", () => {
    expect(isOngoing({ created_at: "2026-11-27T01:30:00Z", finished_at: null }, now)).toBe(true);
  });
  it("stops once finished", () => {
    expect(isOngoing({ created_at: "2026-11-27T01:30:00Z", finished_at: "2026-11-27T01:55:00Z" }, now)).toBe(false);
  });
  it("stays live until finished, however long ago it started", () => {
    expect(isOngoing({ created_at: "2026-11-20T13:00:00Z", finished_at: null }, now)).toBe(true);
  });
  it("is not live without a start time (e.g. before the column existed)", () => {
    expect(isOngoing({}, now)).toBe(false);
  });
});

describe("formatElapsed", () => {
  it("shows minutes and seconds, then hours", () => {
    expect(formatElapsed(65_000)).toBe("1:05");
    expect(formatElapsed(3_725_000)).toBe("1:02:05");
    expect(formatElapsed(-5)).toBe("0:00");
  });
});
