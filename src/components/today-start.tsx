"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { splitProgress } from "@/lib/this-week";
import { Celebrate } from "./confetti";
import { CheckIcon, ChevronDownIcon } from "./icons";
import { StartWorkoutForm } from "./start-workout";

const noop = () => () => {};

type Recent = { id: string; name: string; performed_on: string; sets: number };

// A different cheer each day (the same all day long).
const CHEERS = [
  { title: "You're a badass.", sub: "Rest up. Recovery is where the gains happen." },
  { title: "Crushed it.", sub: "Hydrate, refuel and enjoy the rest of your day." },
  { title: "That's a wrap!", sub: "Take it easy tonight. You earned it." },
  { title: "Strong work today.", sub: "Showing up is the hard part, and you did." },
  { title: "Look at you go!", sub: "Kick back. Today's work is done." },
  { title: "Nailed it.", sub: "Stretch, sleep well, come back stronger." },
];
const dayNumber = (iso: string) => Math.floor(Date.parse(iso) / 864e5);
// The start screen's headline, also one per day.
const HYPE = ["Let's get after it.", "Time to move.", "Let's make it count.", "Ready when you are.", "Today's the day."];

/**
 * Today once you've trained: a calm, happy screen that says so (a big breathing check, a
 * cheer, what you did) instead of the start screen. Starting another is a small link.
 */
function DoneToday({
  today,
  done,
  weekComplete,
  start,
}: {
  today: string;
  done: Recent[];
  weekComplete: boolean;
  start: React.ReactNode;
}) {
  const [another, setAnother] = useState(false);
  const cheer = CHEERS[dayNumber(today) % CHEERS.length];

  return (
    <div className="space-y-6">
      {/* A soft green wash down the page. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[75vh] bg-[radial-gradient(ellipse_at_top,var(--color-done),transparent_70%)] opacity-20"
      />

      <section className="px-2 pt-8 pb-2 text-center" aria-label="Done for today">
        <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-done text-on-done shadow-[0_12px_40px_-8px_var(--color-done)] motion-safe:animate-[done-breathe_4s_ease-in-out_infinite]">
          <CheckIcon className="h-12 w-12" strokeWidth={3} />
        </span>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.22em] text-done">Today&apos;s workout is done</p>
        <h1 className="mt-2 text-4xl leading-tight font-black tracking-tight">{cheer.title}</h1>
        <p className="mx-auto mt-3 max-w-xs text-base text-zinc-400">
          {weekComplete ? "And that's your whole split for the week. Legend." : cheer.sub}
        </p>

        {/* What you did, each opening the workout. */}
        <ul className="mt-7 flex flex-wrap justify-center gap-2">
          {done.map((w) => (
            <li key={w.id}>
              <Link
                href={`/workouts/${w.id}?from=today`}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-done/30 bg-done/10 px-4 text-sm font-semibold transition hover:bg-done/15 active:scale-[0.98]"
              >
                {w.name}
                <span className="font-normal text-zinc-400">
                  {w.sets} set{w.sets === 1 ? "" : "s"}
                </span>
                <ChevronDownIcon className="h-4 w-4 -rotate-90 text-zinc-500" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Another workout today is rare, so it's just a quiet link until you ask for it. */}
      {another ? (
        start
      ) : (
        <div className="pt-4 text-center">
          <button
            type="button"
            onClick={() => setAnother(true)}
            className="min-h-11 rounded-full px-4 text-sm text-zinc-500 underline-offset-4 transition hover:text-zinc-300 hover:underline"
          >
            Start another workout
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Today with no workout in progress: the start screen, or, once you've trained today, a calm
 * "done" screen instead. "Today" is the viewer's own date; the server's guess (`serverToday`) is used until
 * the browser says otherwise, so the page doesn't jump in the usual case.
 */
export function TodayStart({
  types,
  recent,
  doneThisWeek,
  serverToday,
  templates,
}: {
  types: WorkoutType[];
  /** Each split workout's template exercise names, for the Up next card. */
  templates: Record<string, string[]>;
  /** Recently finished workouts; the ones dated today count as done. */
  recent: Recent[];
  /** Finished split workouts of the last week or so, for "Done Tuesday" on the choices. */
  doneThisWeek: { typeId: string; date: string }[];
  serverToday: string;
}) {
  const today = useSyncExternalStore(noop, () => localISODate(new Date()), () => serverToday);
  const done = recent.filter((w) => w.performed_on === today);
  const week = types.length ? splitProgress(types, doneThisWeek, today) : null;

  const start = (
    <StartWorkoutForm
      title={done.length ? "Start another" : HYPE[dayNumber(today) % HYPE.length]}
      types={types}
      done={doneThisWeek}
      today={today}
      templates={templates}
    />
  );

  return (
    <>
      {/* Confetti right after finishing a workout. */}
      <Celebrate />
      {done.length > 0 ? (
        <DoneToday today={today} done={done} weekComplete={!!week && week.left === 0} start={start} />
      ) : (
        <div className="pt-2">{start}</div>
      )}
    </>
  );
}
