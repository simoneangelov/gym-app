"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { dayItems, scheduledDayName, scheduledName, type CalendarItem } from "@/lib/calendar";
import { hasSchedule, nextPlanned, upNext, weekPlan, weekdayOf, type PlanChange } from "@/lib/schedule";
import { Celebrate } from "./confetti";
import { CheckIcon, ChevronDownIcon, MoonIcon } from "./icons";
import { StartWorkoutForm } from "./start-workout";

const noop = () => () => {};

/** `stats`: "8 sets", "3 mi · 30 min"… (empty when nothing was logged). */
type Recent = { id: string; name: string; performed_on: string; stats: string };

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
                {w.stats && <span className="font-normal text-zinc-400">{w.stats}</span>}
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
/**
 * Today on a rest day (a split with days set, nothing planned today, nothing missed): calm,
 * like the done screen, with a moon, what's next this week, and a small "Train anyway" link.
 */
function RestDay({
  next,
  weekComplete,
  start,
  marked = false,
  note = null,
}: {
  /** Made a rest day on the History calendar. */
  marked?: boolean;
  /** The note on today, from the History calendar. */
  note?: string | null;
  next: { name: string; day: string } | null;
  weekComplete: boolean;
  start: React.ReactNode;
}) {
  const [train, setTrain] = useState(false);
  return (
    <div className="space-y-6">
      <section className="px-2 pt-8 pb-2 text-center" aria-label="Rest day">
        <span className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300">
          <MoonIcon className="h-11 w-11" />
        </span>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.22em] text-zinc-500">
          {weekComplete ? "Week complete" : "Rest day"}
        </p>
        <h1 className="mt-2 text-4xl leading-tight font-black tracking-tight">
          {marked ? "Take it easy today." : weekComplete ? "Every workout done." : "Nothing planned today."}
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-base text-zinc-400">
          {marked
            ? "You made today a rest day. Recovery is part of the plan."
            : weekComplete
              ? "Enjoy the rest of the week. You earned it."
              : "Recovery is part of the plan. Eat well, sleep well."}
        </p>
        {note && <p className="mx-auto mt-4 max-w-xs text-sm whitespace-pre-wrap text-zinc-300">{note}</p>}
        {next && (
          <p className="mt-7 inline-flex min-h-10 items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/60 px-4 text-sm">
            <span className="text-zinc-500">Next up</span>
            <span className="font-semibold">{next.name}</span>
            <span className="text-zinc-400">{next.day}</span>
          </p>
        )}
      </section>
      {train ? (
        start
      ) : (
        <div className="pt-4 text-center">
          <button
            type="button"
            onClick={() => setTrain(true)}
            className="min-h-11 rounded-full px-4 text-sm text-zinc-500 underline-offset-4 transition hover:text-zinc-300 hover:underline"
          >
            Train anyway
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Today with no workout in progress. The big "recommended" card only shows when there's a
 * reason for it: a workout planned for today (days set in Settings, or moved in History), or,
 * with the split done in order (Settings → Do them in order), the next one in that order not
 * done yet this week. With days set and nothing to recommend, it's a calm rest-day screen;
 * otherwise just the list to pick from. Once you've trained today, a calm "done" screen instead. "Today" is the viewer's own date; the server's guess (`serverToday`) is
 * used until the browser says otherwise, so the page doesn't jump in the usual case.
 */
export function TodayStart({
  types,
  recent,
  doneThisWeek,
  changes,
  serverToday,
  inOrder = true,
  calendarItems = [],
}: {
  /** Notes, rest days and workouts put on days from the History calendar. */
  calendarItems?: CalendarItem[];
  /** The split is done in order, top to bottom (Settings). */
  inOrder?: boolean;
  types: WorkoutType[];
  /** Recently finished workouts; the ones dated today count as done. */
  recent: Recent[];
  /** Finished split workouts of the last week or so, for "Done Tuesday" on the choices. */
  doneThisWeek: { typeId: string | null; date: string; name?: string | null }[];
  /** This week's moved or skipped workouts (History → This week). */
  changes: PlanChange[];
  serverToday: string;
}) {
  const today = useSyncExternalStore(noop, () => localISODate(new Date()), () => serverToday);
  const done = recent.filter((w) => w.performed_on === today);
  const scheduled = hasSchedule(types);
  const plan = types.length ? weekPlan(types, changes, doneThisWeek, today) : null;
  const counted = plan?.items.filter((i) => !i.skipped || i.doneOn) ?? [];
  const weekComplete = counted.length > 0 && counted.every((i) => i.doneOn);

  // With a schedule: today's planned workout, else (in order) the next one in split order.
  const up = scheduled && plan ? upNext(plan.items, today, inOrder ? types.map((t) => t.id) : null) : null;
  // Put on today from the History calendar: a rest day, a note, workouts scheduled (not done yet).
  const marked = dayItems(calendarItems, today);
  // (Once anything's done today, Today is the done screen anyway.)
  const scheduledToday = marked.workouts.find((i) => !i.typeId || types.some((t) => t.id === i.typeId));
  const dayNote = marked.note?.note ?? null;
  // Without days set: the next in split order (StartWorkoutForm picks it), or none at all.
  const featured = scheduledToday && up?.reason !== "today"
    ? {
        typeId: scheduledToday.typeId ?? undefined,
        name: scheduledToday.typeId ? undefined : scheduledName(scheduledToday, types),
        eyebrow: "Scheduled today",
        note: scheduledToday.note ?? dayNote,
      }
    : !scheduled
    ? inOrder
      ? undefined
      : null
    : up
      ? {
          typeId: up.item.typeId,
          note: up.item.note ?? dayNote,
          eyebrow:
            up.reason === "today"
              ? "Today's workout"
              : up.reason === "missed"
                ? `Missed ${weekdayOf(up.item.plannedOn!)}`
                : "Up next",
        }
      : null;
  // When each of the others is scheduled, for their rows: this week's plan ("Scheduled
  // Thursday", "Missed Mon"), else the next time it's scheduled from the History calendar
  // ("Scheduled Fri, Dec 11"). An upcoming day wins over a missed one.
  const notes: Record<string, string> = {};
  const scheduledLabel = (day: string) =>
    day === today ? "Scheduled today" : `Scheduled ${scheduledDayName(day, today)}`;
  for (const i of plan?.items ?? []) {
    if (i.doneOn || i.skipped || !i.plannedOn || notes[i.typeId]) continue;
    notes[i.typeId] = i.plannedOn < today ? `Missed ${weekdayOf(i.plannedOn, true)}` : scheduledLabel(i.plannedOn);
  }
  const upcoming = calendarItems
    .filter((i) => i.kind === "workout" && i.typeId && i.day >= today)
    .sort((a, b) => a.day.localeCompare(b.day));
  for (const t of types) {
    if (notes[t.id] && !notes[t.id].startsWith("Missed")) continue;
    const next = upcoming.find((i) => i.typeId === t.id);
    if (next) notes[t.id] = scheduledLabel(next.day);
  }

  const start = (
    <StartWorkoutForm
      title={done.length ? "Start another" : HYPE[dayNumber(today) % HYPE.length]}
      types={types}
      done={doneThisWeek}
      today={today}
      featured={done.length ? null : featured}
      notes={notes}
    />
  );
  const next = plan ? nextPlanned(plan.items, today) : null;

  return (
    <>
      {/* Confetti right after finishing a workout. */}
      <Celebrate />
      {done.length > 0 ? (
        <DoneToday today={today} done={done} weekComplete={weekComplete} start={start} />
      ) : (marked.rest && !scheduledToday) || (scheduled && !up && !scheduledToday) ? (
        <RestDay
          marked={!!marked.rest}
          note={dayNote}
          next={next?.plannedOn ? { name: next.name, day: weekdayOf(next.plannedOn) } : null}
          weekComplete={weekComplete}
          start={start}
        />
      ) : (
        <div className="pt-2">{start}</div>
      )}
    </>
  );
}
