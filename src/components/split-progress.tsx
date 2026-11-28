"use client";

import { useSyncExternalStore } from "react";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { doneThisWeek, progressMessage, splitProgress } from "@/lib/this-week";
import { CheckIcon } from "./icons";

const noop = () => () => {};

const SIZE = 76;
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
 * "This week" at the top of History: a segmented ring and an upbeat headline about where you
 * are ("Halfway there!", "One more to go!", "Week complete!") that names what's left, then
 * one chip per split workout: done ones filled with the day ("Thu"), the rest outlined.
 * Starts over every Sunday. "This week" is the viewer's own, so it fills in after hydration.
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
    <section
      aria-label="This week"
      className={`rounded-3xl border p-4 ${complete ? "border-accent/50 bg-accent/15" : "border-accent/20 bg-accent/8"}`}
    >
      <div className="flex items-center gap-4" role="status" aria-label={p ? `${p.done} of ${total} workouts done this week` : undefined}>
        <Ring done={p?.done ?? 0} total={total} />
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-500">This week</p>
          <p className={`mt-0.5 text-xl leading-tight font-black tracking-tight ${complete ? "text-accent" : "text-zinc-100"}`}>
            {message?.title ?? "\u00a0"}
          </p>
          <p className="mt-0.5 text-sm text-zinc-400">{message?.sub ?? "\u00a0"}</p>
        </div>
      </div>

      {/* Each workout of the split: done (with the day) or still to do. */}
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {types.map((t) => {
          const status = today ? doneThisWeek(done.filter((d) => d.typeId === t.id).map((d) => d.date), today) : null;
          const count = Math.min(status?.count ?? 0, t.per_week);
          const finished = count >= t.per_week;
          return (
            <li
              key={t.id}
              className={`flex min-h-14 items-center gap-2.5 rounded-xl px-3 py-2 text-sm ${
                finished
                  ? "bg-accent/15 font-semibold text-zinc-100"
                  : "border border-dashed border-zinc-700 text-zinc-400"
              }`}
            >
              {finished ? (
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-zinc-950">
                  <CheckIcon className="h-3 w-3" strokeWidth={3.5} />
                </span>
              ) : (
                <span className="h-5 w-5 shrink-0 rounded-full border-2 border-zinc-700" />
              )}
              {/* The name gets the whole width; when (or how many of how many) goes under it. */}
              <span className="min-w-0 flex-1">
                <span className="block truncate leading-tight">{t.name}</span>
                {(status || t.per_week > 1) && (
                  <span className="block text-xs leading-tight font-normal text-zinc-500">
                    {t.per_week > 1 ? `${count} of ${t.per_week}${status ? ` · ${status.short}` : ""}` : status?.short}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
