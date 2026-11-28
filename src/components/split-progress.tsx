"use client";

import { useSyncExternalStore } from "react";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { progressLabel, splitProgress } from "@/lib/this-week";

const noop = () => () => {};

/**
 * How far through this week's split you are (under the week calendar on Today): a line like
 * "2 workouts left" with "2/4", and a bar with one segment per planned workout. Starts over
 * every Sunday. "This week" is the viewer's own, so it fills in after hydration.
 */
export function SplitProgress({ types, done }: { types: WorkoutType[]; done: { typeId: string; date: string }[] }) {
  const today = useSyncExternalStore(noop, () => localISODate(new Date()), () => null);
  const p = today ? splitProgress(types, done, today) : null;
  if (!types.length) return null;
  const total = types.reduce((n, t) => n + t.per_week, 0);
  const complete = !!p && p.left === 0;

  return (
    <div className="mt-3 space-y-2 px-1" aria-live="polite">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className={`truncate font-medium ${complete ? "text-accent" : "text-zinc-300"}`}>
          {p ? progressLabel(p) : " "}
        </span>
        <span className="shrink-0 tabular-nums text-zinc-500">
          {p ? p.done : 0}/{total}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="This week's workouts"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={p?.done ?? 0}
        className="flex gap-1"
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
              p && i < p.done ? "bg-accent" : "bg-zinc-800"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
