import { describe, expect, it } from "vitest";
import { currentCard, formatElapsed, isOngoing } from "./live";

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

describe("currentCard", () => {
  const card = (addedAt: number, ...loggedAt: number[]) => ({ addedAt, loggedAt });

  it("starts on the first card, however many were added", () => {
    expect(currentCard([])).toBe(0);
    expect(currentCard([card(0), card(1), card(50)])).toBe(0);
  });
  it("is the last card with something logged", () => {
    expect(currentCard([card(0, 10), card(1, 20, 30), card(2)])).toBe(1);
  });
  it("stays put when an exercise is added at the end mid-workout", () => {
    expect(currentCard([card(0, 10), card(1, 20), card(2), card(100)])).toBe(1);
  });
  it("moves to an exercise added right after the one you just did", () => {
    expect(currentCard([card(0, 10), card(100)])).toBe(1);
    expect(currentCard([card(0, 10), card(100), card(110)])).toBe(1);
  });
  it("stays put when the exercises after it were added before you logged", () => {
    expect(currentCard([card(0, 30), card(20), card(100)])).toBe(0);
  });
});
