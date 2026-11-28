"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { Celebrate } from "./confetti";
import { CheckIcon } from "./icons";
import { StartWorkoutForm } from "./start-workout";

const noop = () => () => {};

/**
 * Today with no workout in progress: what you've already finished today (if anything), then
 * the start screen. "Today" is the viewer's own date, which only the browser knows.
 */
export function TodayStart({
  types,
  recent,
  doneThisWeek,
}: {
  types: WorkoutType[];
  /** Recently finished workouts; the ones dated today show as done. */
  recent: { id: string; name: string; performed_on: string; sets: number }[];
  /** Finished split workouts of the last week or so, for "Done Tuesday" on the choices. */
  doneThisWeek: { typeId: string; date: string }[];
}) {
  const today = useSyncExternalStore(noop, () => localISODate(new Date()), () => null);
  const done = today ? recent.filter((w) => w.performed_on === today) : [];

  return (
    <div className="space-y-6">
      {/* Confetti right after finishing a workout. */}
      <Celebrate />
      {done.length > 0 && (
        <section className="space-y-2" aria-label="Done today">
          <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Done today</h2>
          {done.map((w) => (
            <Link
              key={w.id}
              href={`/workouts/${w.id}`}
              className="card flex items-center gap-3 p-4 transition hover:border-zinc-700 active:bg-zinc-900"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-zinc-950">
                <CheckIcon className="h-4 w-4" strokeWidth={3} />
              </span>
              <span className="min-w-0 flex-1 truncate font-semibold">{w.name}</span>
              <span className="shrink-0 text-sm text-zinc-500">
                {w.sets} set{w.sets === 1 ? "" : "s"}
              </span>
            </Link>
          ))}
        </section>
      )}

      <section className="card space-y-4 p-4 sm:p-5">
        <h1 className="text-xl font-bold tracking-tight">{done.length ? "Start another" : "Start a workout"}</h1>
        <StartWorkoutForm types={types} done={doneThisWeek} today={today} />
      </section>
    </div>
  );
}
