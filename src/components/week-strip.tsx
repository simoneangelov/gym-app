"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  CALENDAR_MONTHS,
  CALENDAR_MONTHS_AHEAD,
  localISODate,
  monthWeeks,
  recentMonths,
  weekDays,
} from "@/lib/format";
import type { MemberWorkout } from "@/lib/supabase/server";
import { ChevronDownIcon } from "./icons";

/** `ongoing`: started and not finished yet (shown as "in progress", not as done). */
type Workout = { id: string; name: string; performed_on: string; ongoing?: boolean };

const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

const noop = () => () => {};
/**
 * Today in the viewer's own time zone. The server can't know it, so it renders null
 * (an empty strip of the same size) and the browser fills the days in after hydration.
 */
function useToday() {
  return useSyncExternalStore(noop, () => localISODate(new Date()), () => null);
}

function parse(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

type Member = MemberWorkout;

function DayCell({
  day,
  today,
  workouts,
  others,
  planned,
  social,
  selected,
  onSelect,
  onPickPlanned,
  picked,
}: {
  day: string | null;
  today: string | null;
  workouts?: Workout[];
  others?: Member[];
  /** Split workouts planned that day (today or later, not done yet). */
  planned?: string[];
  /** "Show other members" is on: days are selectable and list who trained below the grid. */
  social: boolean;
  selected: boolean;
  onSelect: (day: string) => void;
  /** Tapping a day with a workout or something planned picks it, e.g. to show that day under the calendar. */
  onPickPlanned?: (day: string) => void;
  /** This planned day is the picked one. */
  picked?: boolean;
}) {
  if (!day) return <li aria-hidden className={social ? "h-11" : "h-9"} />;
  const isToday = day === today;
  const isFuture = !!today && day > today;
  // Only workouts still in progress that day: a dashed accent ring instead of the filled
  // "done" circle.
  const inProgress = !!workouts && workouts.every((w) => w.ongoing);

  // Planned and not done yet: a dashed outline (today keeps its solid accent ring).
  const isPlanned = !workouts && !!planned?.length;
  const circle = (
    <span
      className={`grid h-9 w-9 place-items-center rounded-full text-sm tabular-nums ${
        inProgress
          ? "border-2 border-dashed border-accent font-semibold text-accent"
          : workouts
            ? "bg-accent font-semibold text-zinc-950"
            : isToday
              ? "font-semibold text-accent"
              : isPlanned
                ? "border-2 border-dashed border-zinc-500 font-semibold text-zinc-200"
                : isFuture
                  ? "text-zinc-600"
                  : "text-zinc-300"
      } ${inProgress ? "" : isToday ? "ring-2 ring-accent" : selected || picked ? "ring-2 ring-zinc-500" : ""}`}
    >
      {parse(day).getDate()}
    </span>
  );
  const names = [
    ...(workouts ?? []).map((w) => `you: ${w.name}`),
    ...(others ?? []).map((o) => `${o.member_name}: ${o.label}`),
  ];
  const label = `${parse(day).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}${
    names.length ? ` (${names.join(", ")})` : ""
  }${inProgress ? ", in progress" : ""}${isPlanned ? `, planned: ${planned!.join(", ")}` : ""}${isToday ? ", today" : ""}`;

  if (social) {
    return (
      <li className="flex justify-center">
        <button
          type="button"
          onClick={() => onSelect(day)}
          aria-label={label}
          aria-pressed={selected}
          className="flex h-11 flex-col items-center rounded-full active:scale-95"
        >
          {circle}
          {/* One dot per other member who trained that day (up to three). */}
          <span aria-hidden className="mt-0.5 flex h-1.5 gap-0.5">
            {(others ?? []).slice(0, 3).map((_, i) => (
              <span key={i} className="h-1.5 w-1.5 rounded-full bg-zinc-500" />
            ))}
          </span>
        </button>
      </li>
    );
  }

  return (
    <li className="flex justify-center">
      {(workouts || planned?.length) && onPickPlanned ? (
        <button
          type="button"
          onClick={() => onPickPlanned(day)}
          aria-label={label}
          aria-pressed={picked}
          className="rounded-full active:scale-95"
        >
          {circle}
        </button>
      ) : workouts ? (
        <Link href={`/workouts/${workouts[0].id}`} aria-label={label} className="rounded-full active:scale-95">
          {circle}
        </Link>
      ) : (
        <span aria-label={label}>{circle}</span>
      )}
    </li>
  );
}

/** Who trained on the selected day: you (links to your workout) and other members (label only). */
function DayDetails({ day, workouts, others }: { day: string; workouts: Workout[]; others: Member[] }) {
  return (
    <div className="mt-3 border-t border-zinc-800 px-1 pt-3" aria-live="polite">
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
        {parse(day).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
      </p>
      {workouts.length + others.length === 0 ? (
        <p className="text-sm text-zinc-500">Nobody logged a workout.</p>
      ) : (
        <ul className="space-y-1">
          {workouts.map((w) => (
            <li key={w.id}>
              <Link
                href={`/workouts/${w.id}`}
                className="-mx-2 flex min-h-10 items-center justify-between gap-3 rounded-lg px-2 text-sm active:bg-zinc-800/60"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-accent" /> You
                </span>
                <span className="truncate text-zinc-300">{w.name} ›</span>
              </Link>
            </li>
          ))}
          {others.map((o, i) => (
            <li key={i} className="flex min-h-10 items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2 font-medium">
                {o.member_emoji ? (
                  <span aria-hidden className="w-4 shrink-0 text-center leading-none">
                    {o.member_emoji}
                  </span>
                ) : (
                  <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-zinc-500" />
                )}
                <span className="truncate">{o.member_name}</span>
              </span>
              <span className="truncate text-zinc-400">{o.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * This week, Sunday to Saturday. Tapping the month name in the header expands it into a
 * scrollable calendar of the past year and next month, opening on the current month, the
 * way phone calendar apps do. Days with a workout are filled in and link to it.
 *
 * With `others` (the "Show other members" setting is on), days other members trained get
 * a dot, and tapping a day lists who trained and what they called it.
 */
export function WeekStrip({
  workouts,
  others,
  planned,
  pickedDay,
  onPickPlanned,
  details,
}: {
  workouts: Workout[];
  others?: Member[];
  /** Split workouts planned per day (YYYY-MM-DD), marked with a dashed outline. */
  planned?: Record<string, string[]>;
  /** The day picked (tapped), and what to do when one with a workout or a plan is tapped. */
  pickedDay?: string | null;
  onPickPlanned?: (day: string) => void;
  /** Shown under the calendar, e.g. what's planned on the picked day. */
  details?: React.ReactNode;
}) {
  const today = useToday();
  const [expanded, setExpanded] = useState(false);
  const social = others !== undefined;
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? today;
  const scroller = useRef<HTMLDivElement>(null);

  // Open the calendar on the current month (earlier months are above it, next month below).
  useEffect(() => {
    const current = scroller.current?.querySelector<HTMLElement>("[data-current]");
    if (expanded && scroller.current && current) scroller.current.scrollTop = current.offsetTop;
  }, [expanded]);

  const byDay = new Map<string, Workout[]>();
  for (const w of workouts) byDay.set(w.performed_on, [...(byDay.get(w.performed_on) ?? []), w]);
  const othersByDay = new Map<string, Member[]>();
  for (const o of others ?? []) othersByDay.set(o.performed_on, [...(othersByDay.get(o.performed_on) ?? []), o]);
  const cell = (day: string | null, key: string) => (
    <DayCell
      key={key}
      day={day}
      today={today}
      workouts={day ? byDay.get(day) : undefined}
      others={day ? othersByDay.get(day) : undefined}
      planned={day ? planned?.[day] : undefined}
      onPickPlanned={social ? undefined : onPickPlanned}
      picked={!!day && day === pickedDay}
      social={social}
      selected={!!day && day === selected}
      onSelect={setPicked}
    />
  );

  const week = today ? weekDays(today) : Array<null>(7).fill(null);
  const todayColumn = today ? parse(today).getDay() : -1;
  const showMonths = expanded && !!today;
  const monthName = today ? parse(today).toLocaleDateString(undefined, { month: "long" }) : "\u00a0";

  return (
    <section className="card p-3" aria-label="Calendar">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        aria-label={expanded ? "Collapse calendar to this week" : "Expand calendar to the full month"}
        className="-mt-1 mb-1 flex min-h-11 items-center gap-1 rounded-xl pr-2 pl-1 text-left transition active:bg-zinc-800/50"
      >
        <span className="text-base font-semibold text-zinc-100">{monthName}</span>
        <ChevronDownIcon
          className={`h-5 w-5 text-accent transition-transform ${expanded ? "rotate-180" : ""}`}
        />
      </button>
      <div aria-hidden className="mb-1 grid grid-cols-7 gap-1">
        {LETTERS.map((letter, i) => (
          <span
            key={i}
            className={`text-center text-[11px] font-medium ${i === todayColumn ? "text-accent" : "text-zinc-500"}`}
          >
            {letter}
          </span>
        ))}
      </div>
      {showMonths ? (
        <div ref={scroller} className="relative -mx-1 max-h-[23rem] space-y-2 overflow-y-auto overscroll-contain px-1">
          {recentMonths(today, CALENDAR_MONTHS, CALENDAR_MONTHS_AHEAD).map((month, i) => (
            // Alternate months get a tinted panel so it's obvious where one ends and the next begins.
            <section
              key={month}
              data-current={month.slice(0, 7) === today.slice(0, 7) || undefined}
              aria-label={parse(month).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
              className={`rounded-xl border px-1 pt-2 pb-2.5 ${
                i % 2 ? "border-zinc-800 bg-zinc-800/40" : "border-transparent"
              }`}
            >
              <h3 className="mb-1.5 px-1 text-sm">
                <span className="font-semibold text-accent">
                  {parse(month).toLocaleDateString(undefined, { month: "long" })}
                </span>{" "}
                <span className="text-zinc-500">{parse(month).getFullYear()}</span>
              </h3>
              <ol className="grid grid-cols-7 gap-x-1 gap-y-1.5">
                {monthWeeks(month)
                  .flat()
                  .map((day, j) => cell(day, day ?? `blank-${j}`))}
              </ol>
            </section>
          ))}
        </div>
      ) : (
        <ol className="grid grid-cols-7 gap-x-1 gap-y-1.5">
          {week.map((day, i) => cell(day, day ?? `blank-${i}`))}
        </ol>
      )}
      {details}
      {social && selected && (
        <DayDetails day={selected} workouts={byDay.get(selected) ?? []} others={othersByDay.get(selected) ?? []} />
      )}
    </section>
  );
}
