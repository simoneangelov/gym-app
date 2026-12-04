"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  CALENDAR_MONTHS,
  localISODate,
  monthWeeks,
  recentMonths,
  weekDays,
} from "@/lib/format";
import { ChevronDownIcon, ChevronLeftIcon, MoonIcon, PlusIcon, XIcon } from "./icons";

/** `ongoing`: started and not finished yet (shown as "in progress", not as done). */
type Workout = { id: string; name: string; performed_on: string; ongoing?: boolean };

const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
/** How many months ahead the Calendar tab's month view goes, for scheduling. */
const MONTHS_AHEAD = 6;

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

function DayCell({
  day,
  today,
  workouts,
  planned,
  onPickPlanned,
  picked,
  rest,
  noted,
  pickAny,
}: {
  /** Marked as a rest day: a muted fill with a small moon. */
  rest?: boolean;
  /** Has a note on it: a small dot under the date. */
  noted?: boolean;
  /** Any day can be picked (to put something on it with +), not just ones with something on them. */
  pickAny?: boolean;
  day: string | null;
  today: string | null;
  workouts?: Workout[];
  /** Split workouts planned that day (today or later, not done yet). */
  planned?: string[];
  /**
   * Tapping a day with a workout or something planned, or any earlier day, picks it, e.g. to
   * show that day above the calendar.
   */
  onPickPlanned?: (day: string) => void;
  /** This planned day is the picked one. */
  picked?: boolean;
}) {
  if (!day) return <li aria-hidden className="h-9" />;
  const isToday = day === today;
  const isFuture = !!today && day > today;
  // Only workouts still in progress that day: a dashed accent ring instead of the filled
  // "done" circle.
  const inProgress = !!workouts && workouts.every((w) => w.ongoing);

  // Planned and not done yet: a dashed outline (today keeps its solid accent ring).
  const isPlanned = !workouts && !!planned?.length;
  // A rest day (with nothing done that day): a muted fill and a small moon.
  const isRest = !!rest && !workouts;
  const circle = (
    <span
      className={`relative grid h-9 w-9 place-items-center rounded-full text-sm tabular-nums ${
        inProgress
          ? "border-2 border-dashed border-accent font-semibold text-accent"
          : workouts
            ? "bg-accent font-semibold text-zinc-950"
            : isPlanned
                ? "border-2 border-dashed border-zinc-500 font-semibold text-zinc-200"
                : isRest
                  ? "bg-zinc-800 font-semibold text-zinc-400"
                : isToday
                  ? "bg-accent/15 font-bold text-accent"
                : isFuture
                  ? "text-zinc-600"
                  : "text-zinc-300"
      } ${
        // Today: a solid accent ring with a gap around whatever the day shows (done, planned,
        // rest), plus a "Today" tag under it, so it stands out among the other marked days.
        isToday ? "outline-2 outline-offset-2 outline-accent" : picked ? "ring-2 ring-zinc-500" : ""
      }`}
    >
      {parse(day).getDate()}
      {isRest && (
        <span className="absolute -top-1 -right-1 grid h-4 w-4 place-items-center rounded-full border border-zinc-700 bg-bg text-zinc-300">
          <MoonIcon className="h-2.5 w-2.5" strokeWidth={2.5} />
        </span>
      )}
      {isToday && (
        <span
          aria-hidden
          className="absolute top-full left-1/2 -mt-2.5 -translate-x-1/2 rounded-full bg-accent px-1.5 py-px text-[8px] leading-[11px] font-black tracking-wider text-zinc-950 uppercase shadow-[0_0_0_2px_var(--color-zinc-900)]"
        >
          Today
        </span>
      )}
      {noted && (
        <span
          className={`absolute ${isToday ? "top-0.5" : "bottom-0.5"} left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${
            workouts && !inProgress ? "bg-zinc-950" : "bg-accent"
          }`}
        />
      )}
    </span>
  );
  const names = (workouts ?? []).map((w) => w.name);
  const label = `${parse(day).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}${
    names.length ? ` (${names.join(", ")})` : ""
  }${inProgress ? ", in progress" : ""}${isPlanned ? `, planned: ${planned!.join(", ")}` : ""}${isRest ? ", rest day" : ""}${noted ? ", has a note" : ""}${isToday ? ", today" : ""}`;

  return (
    <li className="flex justify-center">
      {(workouts || planned?.length || rest || noted || pickAny || (!!today && day < today)) && onPickPlanned ? (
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

/**
 * This week, Sunday to Saturday. Tapping the month name (or its caret) opens the calendar
 * full screen, a month at a time with arrows (a year back to six months ahead), until Done. Days with a workout are filled in (and planned ones dashed);
 * tapping one picks it (`onPickPlanned`), e.g. to show that day above the calendar.
 */
export function WeekStrip({
  workouts,
  planned,
  pickedDay,
  onPickPlanned,
  details,
  rest,
  noted,
  onAdd,
}: {
  /** Rest days (YYYY-MM-DD), shown muted with a small moon. */
  rest?: Set<string>;
  /** Days with a note, shown with a small dot. */
  noted?: Set<string>;
  /**
   * The + at the right of the month row, to put something on the picked day (or today). Given,
   * any day can be picked.
   */
  onAdd?: () => void;
  workouts: Workout[];
  /** Split workouts planned per day (YYYY-MM-DD), marked with a dashed outline. */
  planned?: Record<string, string[]>;
  /** The day picked (tapped), and what to do when one with a workout or a plan is tapped. */
  pickedDay?: string | null;
  onPickPlanned?: (day: string) => void;
  /** Shown above the calendar, e.g. what's planned on the picked day. */
  details?: React.ReactNode;
}) {
  const today = useToday();
  const [expanded, setExpanded] = useState(false);
  // Month view: the month shown (YYYY-MM-01); null until stepped, which means this month.
  const [stepped, setStepped] = useState<string | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  // Full screen: the page behind doesn't scroll, Escape closes it, and focus starts on Close.
  useEffect(() => {
    if (!expanded) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // Not while a sheet (dialog) is open on top: Escape closes that first.
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
        setExpanded(false);
        setStepped(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);
  function close() {
    setExpanded(false);
    setStepped(null);
  }

  const byDay = new Map<string, Workout[]>();
  for (const w of workouts) byDay.set(w.performed_on, [...(byDay.get(w.performed_on) ?? []), w]);
  const cell = (day: string | null, key: string) => (
    <DayCell
      key={key}
      day={day}
      today={today}
      workouts={day ? byDay.get(day) : undefined}
      planned={day ? planned?.[day] : undefined}
      onPickPlanned={onPickPlanned}
      picked={!!day && day === pickedDay}
      rest={!!day && !!rest?.has(day)}
      noted={!!day && !!noted?.has(day)}
      pickAny={!!onAdd}
    />
  );

  const week = today ? weekDays(today) : Array<null>(7).fill(null);
  const todayColumn = today ? parse(today).getDay() : -1;
  const monthName = today ? parse(today).toLocaleDateString(undefined, { month: "long" }) : "\u00a0";

  // Month view: from a year back to six months ahead (for scheduling).
  const months = today ? recentMonths(today, CALENDAR_MONTHS, MONTHS_AHEAD) : [];
  const thisMonth = today ? `${today.slice(0, 7)}-01` : null;
  const shown = stepped ?? thisMonth;
  const at = shown ? months.indexOf(shown) : -1;
  const step = (by: number) => {
    const next = months[at + by];
    if (next) setStepped(next);
  };

  const addButton = onAdd && today && (
    <button
      type="button"
      onClick={onAdd}
      aria-label={`Add to ${parse(pickedDay ?? today).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}`}
      className="-mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-accent transition hover:bg-accent/10 active:scale-95"
    >
      <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-zinc-950 shadow-[0_6px_18px_-6px_var(--color-accent)]">
        <PlusIcon className="h-[18px] w-[18px]" strokeWidth={2.75} />
      </span>
    </button>
  );
  const letters = (
    <div aria-hidden className="mb-1 grid grid-cols-7 gap-1">
      {LETTERS.map((letter, i) => (
        <span
          key={i}
          className={`text-center text-[11px] font-medium ${
            i === todayColumn && shown === thisMonth ? "text-accent" : "text-zinc-500"
          }`}
        >
          {letter}
        </span>
      ))}
    </div>
  );
  const arrow =
    "grid h-11 w-11 shrink-0 place-items-center rounded-full text-zinc-300 transition hover:bg-zinc-800 active:scale-95 disabled:opacity-25";

  // The picked day sits above the calendar, so what's on it reads first.
  const picked = details && (
    <section className="card p-3" aria-label="Picked day">
      {details}
    </section>
  );

  return (
    <>
      {!expanded && picked}
      <section className="card p-3" aria-label="Calendar">
        <div className="-mt-1 mb-1 flex items-center justify-between gap-2">
          {/* The month name and caret open the full-screen calendar. */}
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-expanded={expanded}
            aria-label="Open the full calendar"
            className="flex min-h-11 items-center gap-1 rounded-xl pr-2 pl-1 text-left transition active:bg-zinc-800/50"
          >
            <span className="text-base font-semibold text-zinc-100">{monthName}</span>
            <ChevronDownIcon className="h-5 w-5 text-accent" />
          </button>
          {!expanded && addButton}
        </div>
        {letters}
        <ol className="grid grid-cols-7 gap-x-1 gap-y-1.5">{week.map((day, i) => cell(day, day ?? `blank-${i}`))}</ol>
      </section>

      {/* Full screen, a month at a time, over everything (the tab bar too) until closed. */}
      {/* On <body>, so nothing on the page (the tab bar included) can sit on top of it. */}
      {expanded && today && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Calendar"
          className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-bg"
        >
          <div className="mx-auto max-w-md space-y-4 px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-2xl font-black tracking-tight">Calendar</h2>
              <button
                ref={closeButton}
                type="button"
                onClick={close}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-zinc-800 pr-4 pl-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700 active:scale-95"
              >
                <XIcon className="h-4 w-4" strokeWidth={2.5} /> Done
              </button>
            </div>
            {picked}
            <section className="card p-3" aria-label="Month">
              <div className="-mt-1 mb-2 flex items-center gap-1">
                <button type="button" onClick={() => step(-1)} disabled={at <= 0} aria-label="Previous month" className={`-ml-1 ${arrow}`}>
                  <ChevronLeftIcon className="h-5 w-5" />
                </button>
                <p className="min-w-0 flex-1 truncate text-center text-base" aria-live="polite">
                  {shown && (
                    <>
                      <span className="font-semibold text-zinc-100">
                        {parse(shown).toLocaleDateString(undefined, { month: "long" })}
                      </span>{" "}
                      <span className="text-zinc-500">{parse(shown).getFullYear()}</span>
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => step(1)}
                  disabled={at < 0 || at >= months.length - 1}
                  aria-label="Next month"
                  className={arrow}
                >
                  <ChevronLeftIcon className="h-5 w-5 rotate-180" />
                </button>
                {addButton}
              </div>
              {letters}
              <ol className="grid min-h-[17rem] grid-cols-7 content-start gap-x-1 gap-y-3.5 pt-1">
                {shown &&
                  monthWeeks(shown)
                    .flat()
                    .map((day, j) => cell(day, day ?? `blank-${j}`))}
              </ol>
              {/* Back to this month after stepping away. */}
              {shown && shown !== thisMonth && (
                <div className="mt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setStepped(null)}
                    className="min-h-9 rounded-full border border-zinc-700 px-4 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500 active:scale-95"
                  >
                    Back to today
                  </button>
                </div>
              )}
            </section>
            <p className="px-1 text-center text-xs text-zinc-500">
              Tap a day to see it{addButton ? ", then + to add to it" : ""}.
            </p>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
