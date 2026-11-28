import { describe, expect, it } from "vitest";
import { doneThisWeek, progressLabel, splitProgress } from "./this-week";

// 2026-11-28 is a Saturday; that week started Sunday 2026-11-22.
describe("doneThisWeek", () => {
  it("names the latest day this week", () => {
    expect(doneThisWeek(["2026-11-24"], "2026-11-28")).toEqual({ count: 1, label: "Done Tuesday" });
    expect(doneThisWeek(["2026-11-24", "2026-11-27"], "2026-11-28")).toEqual({ count: 2, label: "Done yesterday" });
    expect(doneThisWeek(["2026-11-28"], "2026-11-28")).toEqual({ count: 1, label: "Done today" });
  });
  it("starts over on Sunday", () => {
    expect(doneThisWeek(["2026-11-21"], "2026-11-28")).toBeNull();
    expect(doneThisWeek(["2026-11-28"], "2026-11-29")).toBeNull();
  });
});

describe("splitProgress and progressLabel", () => {
  const types = [
    { id: "a", per_week: 1 },
    { id: "b", per_week: 1 },
    { id: "c", per_week: 2 },
  ];
  const at = (typeId: string, date: string) => ({ typeId, date });
  it("counts this week's workouts up to each one's plan", () => {
    const p = splitProgress(types, [at("a", "2026-11-23"), at("a", "2026-11-24"), at("c", "2026-11-25"), at("b", "2026-11-20")], "2026-11-28");
    expect(p).toEqual({ total: 4, done: 2, left: 2, lastToday: false });
    expect(progressLabel(p)).toBe("Halfway there · 2 left");
  });
  it("says when the week is done, and if today's was the last", () => {
    const all = [at("a", "2026-11-23"), at("b", "2026-11-24"), at("c", "2026-11-25"), at("c", "2026-11-28")];
    expect(progressLabel(splitProgress(types, all, "2026-11-28"))).toBe("Today's was the last one. Week done!");
    expect(progressLabel(splitProgress(types, all.slice(0, 3), "2026-11-28"))).toBe("1 workout left");
    expect(progressLabel(splitProgress(types, [], "2026-11-28"))).toBe("4 workouts this week");
  });
});
