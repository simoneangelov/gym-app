"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { getCardioTrend, type CardioTrendEntry } from "@/app/actions";
import { ExerciseChart, type ChartMetric } from "@/app/history/exercises/[id]/exercise-chart";
import { cardioExtras, cardioSummary, formatDistance, formatDuration, fromMeters, paceAndSpeed, type DistanceUnit } from "@/lib/cardio";
import { formatDate } from "@/lib/format";
import { XIcon } from "./icons";

/**
 * "See trends" for a cardio exercise (a run, ride…), from its ⋯ menu: last time, the longest
 * and fastest, how many, and distance or time over time. Loads when opened.
 */
export function CardioTrendsDialog({
  open,
  onClose,
  exerciseId,
  exerciseName,
  workoutId,
}: {
  open: boolean;
  onClose: () => void;
  exerciseId: string;
  exerciseName: string;
  /** The workout you're in, left out of "last time". */
  workoutId: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<{ unit: DistanceUnit; entries: CardioTrendEntry[] } | null>(null);
  const [loading, start] = useTransition();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      start(async () => setData(await getCardioTrend(exerciseId)));
    }
    if (!open && d.open) d.close();
  }, [open, exerciseId]);

  return (
    <dialog
      ref={dialog}
      aria-label={`${exerciseName} trends`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[88dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Trends</p>
            <h2 className="truncate text-xl font-black tracking-tight">{exerciseName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        {loading && !data && <div className="h-40 animate-pulse rounded-2xl bg-zinc-900" />}

        {data && !data.entries.length && <p className="text-sm text-zinc-400">Nothing logged yet.</p>}

        {data && <CardioTrends unit={data.unit} entries={data.entries} workoutId={workoutId} />}
      </div>
    </dialog>
  );
}

/** "Nov 23" (short enough for a tile). */
function day(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Last time, the longest and fastest, how many, and distance or time over time. */
export function CardioTrends({
  unit,
  entries,
  workoutId,
}: {
  unit: DistanceUnit;
  /** Oldest first. */
  entries: CardioTrendEntry[];
  /** The workout you're in, left out of "last time". */
  workoutId: string;
}) {
  const last = entries.filter((e) => e.workoutId !== workoutId).at(-1);
  const longest = entries.reduce<CardioTrendEntry | null>((b, e) => ((e.distance_m ?? 0) > (b?.distance_m ?? 0) ? e : b), null);
  const longestTime = entries.reduce<CardioTrendEntry | null>(
    (b, e) => ((e.duration_seconds ?? 0) > (b?.duration_seconds ?? 0) ? e : b),
    null,
  );
  const fastest = entries.reduce<{ pace: number; date: string } | null>((b, e) => {
    const ps = paceAndSpeed(e.duration_seconds, e.distance_m, unit);
    return ps && (!b || ps.pace < b.pace) ? { pace: ps.pace, date: e.date } : b;
  }, null);

  const tiles: [string, string, string][] = [];
  if (longest?.distance_m) tiles.push(["Longest", `${formatDistance(longest.distance_m, unit)} ${unit}`, day(longest.date)]);
  else if (longestTime?.duration_seconds)
    tiles.push(["Longest", formatDuration(longestTime.duration_seconds), day(longestTime.date)]);
  if (fastest) tiles.push(["Best pace", `${formatDuration(fastest.pace)} /${unit}`, day(fastest.date)]);
  if (entries.length) tiles.push(["Sessions", String(entries.length), `Since ${day(entries[0].date)}`]);

  const metrics: ChartMetric[] = [];
  const withDistance = entries.filter((e) => e.distance_m);
  const withTime = entries.filter((e) => e.duration_seconds);
  if (withDistance.length >= 2)
    metrics.push({
      key: "distance",
      label: "Distance",
      unit,
      decimals: 1,
      points: withDistance.map((e) => ({ date: e.date, value: fromMeters(e.distance_m!, unit) })),
    });
  if (withTime.length >= 2)
    metrics.push({
      key: "time",
      label: "Time",
      unit: "min",
      points: withTime.map((e) => ({ date: e.date, value: e.duration_seconds! / 60 })),
    });

  return (
    <>
      {last && (
        <section>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Last time · {formatDate(last.date)}
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums">{cardioSummary(last, unit)}</p>
          {last.incline != null && <p className="text-xs text-zinc-500 tabular-nums">{cardioExtras(last)}</p>}
        </section>
      )}

      {tiles.length > 0 && (
        <section className={`grid gap-2 text-center ${["", "grid-cols-1", "grid-cols-2", "grid-cols-3"][tiles.length]}`}>
          {tiles.map(([label, value, sub]) => (
            <div key={label} className="rounded-xl bg-zinc-900 px-2 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{label}</p>
              <p className="truncate text-lg font-black tabular-nums">{value}</p>
              <p className="truncate text-[11px] text-zinc-500">{sub}</p>
            </div>
          ))}
        </section>
      )}

      {metrics.length > 0 && <ExerciseChart metrics={metrics} />}
    </>
  );
}
