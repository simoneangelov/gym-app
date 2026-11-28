import { describe, expect, it } from "vitest";
import { doneThisWeek } from "./this-week";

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
