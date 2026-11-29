import { describe, expect, it } from "vitest";
import { doneThisWeek, progressMessage, splitProgress } from "./this-week";

// 2026-11-28 is a Saturday; that week started Sunday 2026-11-22.
describe("doneThisWeek", () => {
  it("names the latest day this week", () => {
    expect(doneThisWeek(["2026-11-24"], "2026-11-28")).toEqual({ count: 1, label: "Done Tuesday", short: "Tue" });
    expect(doneThisWeek(["2026-11-24", "2026-11-27"], "2026-11-28")).toMatchObject({ count: 2, label: "Done yesterday", short: "Yesterday" });
    expect(doneThisWeek(["2026-11-28"], "2026-11-28")).toMatchObject({ count: 1, label: "Done today" });
  });
  it("starts over on Sunday", () => {
    expect(doneThisWeek(["2026-11-21"], "2026-11-28")).toBeNull();
    expect(doneThisWeek(["2026-11-28"], "2026-11-29")).toBeNull();
  });
});

describe("splitProgress and progressMessage", () => {
  const types = [
    { id: "a", per_week: 1 },
    { id: "b", per_week: 1 },
    { id: "c", per_week: 2 },
  ];
  const at = (typeId: string, date: string) => ({ typeId, date });
  it("counts this week's workouts up to each one's plan", () => {
    const p = splitProgress(types, [at("a", "2026-11-23"), at("a", "2026-11-24"), at("c", "2026-11-25"), at("b", "2026-11-20")], "2026-11-28");
    expect(p).toEqual({ total: 4, done: 2, left: 2, lastToday: false, leftIds: ["b", "c"] });
    expect(progressMessage(p, ["B", "C"])).toEqual({ title: "Halfway there!", sub: "B and C to go." });
  });
  it("cheers the last one and a finished week", () => {
    const all = [at("a", "2026-11-23"), at("b", "2026-11-24"), at("c", "2026-11-25"), at("c", "2026-11-28")];
    expect(progressMessage(splitProgress(types, all, "2026-11-28"), []).title).toBe("Week complete!");
    expect(progressMessage(splitProgress(types, all, "2026-11-28"), []).sub).toMatch(/^Today's was the last one/);
    expect(progressMessage(splitProgress(types, all.slice(0, 3), "2026-11-28"), ["C"])).toEqual({
      title: "One more to go!",
      sub: "Just C and the week is yours.",
    });
    expect(progressMessage(splitProgress(types, [], "2026-11-28"), ["A", "B", "C"]).title).toBe("Fresh week");
  });
});

describe("progressMessage with a workout in progress", () => {
  const p = { total: 4, done: 0, left: 4, lastToday: false, leftIds: [] };
  it("says it's under way instead of counting it as to go", () => {
    expect(progressMessage(p, ["Push", "Pull", "Legs"], "Push")).toEqual({
      title: "Workout in progress",
      sub: "Push now, then 3 more this week.",
    });
    expect(progressMessage({ ...p, done: 3, left: 1 }, ["Push"], "Push").sub).toBe("Push now. It's the last one this week!");
    expect(progressMessage({ ...p, done: 2, left: 2 }, ["Push", "Legs"], "Push").sub).toBe("Push now, then Legs this week.");
    // Not part of the split: nothing to subtract.
    expect(progressMessage({ ...p, done: 3, left: 1 }, ["Legs"], "Stretch").sub).toBe("Stretch now, then Legs this week.");
  });
});
