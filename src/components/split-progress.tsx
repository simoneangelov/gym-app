"use client";

import { useSyncExternalStore } from "react";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { progressMessage, splitProgress } from "@/lib/this-week";
import { CheckIcon } from "./icons";

const noop = () => () => {};

const SIZE = 68;
const STROKE = 7;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

/**
 * A ring split into one segment per planned workout this week; done ones light up in the
 * accent color (drawing in one after another). The middle shows "2/4", or a check once the
 * week is complete.
 */
function Ring({ done, total }: { done: number; total: number }) {
  // With round caps each segment grows by the stroke width, so leave that plus a gap.
  const gap = total > 1 ? STROKE + 5 : 0;
  const seg = C / total - gap;
  const complete = done >= total;
  return (
    <div className={`relative shrink-0 ${complete ? "drop-shadow-[0_0_10px_var(--color-accent)]" : ""}`}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="-rotate-90">
        {Array.from({ length: total }, (_, i) => (
          <circle
            key={i}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            strokeWidth={STROKE}
            strokeLinecap={total > 1 ? "round" : "butt"}
            strokeDasharray={`${seg} ${C - seg}`}
            // Start each segment half a gap past its slot's start, so the gaps sit evenly.
            strokeDashoffset={-(i * (C / total) + gap / 2)}
            className={i < done ? "stroke-accent motion-safe:animate-[ring-segment_0.6s_ease-out_both]" : "stroke-zinc-800"}
            style={i < done ? ({ "--c": C, animationDelay: `${i * 120}ms` } as React.CSSProperties) : undefined}
          />
        ))}
      </svg>
      <span className="absolute inset-0 grid place-items-center">
        {complete ? (
          <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-zinc-950">
            <CheckIcon className="h-5 w-5" strokeWidth={3} />
          </span>
        ) : (
          <span className="text-lg leading-none font-black tabular-nums">
            {done}
            <span className="text-sm font-bold text-zinc-500">/{total}</span>
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * This week's split (under the calendar on Today): a segmented ring and an upbeat line about
 * where you are ("Halfway there!", "One more to go!", "Week complete!") that names what's
 * left. Starts over every Sunday. "This week" is the viewer's own, so it fills in after
 * hydration.
 */
export function SplitProgress({ types, done }: { types: WorkoutType[]; done: { typeId: string; date: string }[] }) {
  const today = useSyncExternalStore(noop, () => localISODate(new Date()), () => null);
  if (!types.length) return null;
  const total = types.reduce((n, t) => n + t.per_week, 0);
  const p = today ? splitProgress(types, done, today) : null;
  const left = types.filter((t) => p?.leftIds.includes(t.id)).map((t) => t.name);
  const message = p ? progressMessage(p, left) : null;
  const complete = !!p && p.left === 0;

  return (
    <div
      className={`mt-3 flex items-center gap-4 rounded-2xl border p-3 pr-4 ${
        complete ? "border-accent/50 bg-accent/15" : "border-accent/20 bg-accent/8"
      }`}
      role="status"
      aria-label={p ? `${p.done} of ${total} workouts done this week` : undefined}
    >
      <Ring done={p?.done ?? 0} total={total} />
      <div className="min-w-0">
        <p className={`text-lg leading-tight font-black tracking-tight ${complete ? "text-accent" : "text-zinc-100"}`}>
          {message?.title ?? " "}
        </p>
        <p className="mt-0.5 text-sm text-zinc-400">{message?.sub ?? " "}</p>
      </div>
    </div>
  );
}
