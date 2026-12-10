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
import { ChevronDownIcon, DumbbellIcon, MoonIcon, PlusIcon, XIcon } from "./icons";
import { DRAGGABLE_DAY_CLASS, useDragToDay } from "./use-drag-to-day";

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
  onPress,
  dragState = null,
}: {
  /** Pressing it can pick up what's on the day, to drag to another day (see useDragToDay). */
  onPress?: (e: React.PointerEvent) => void;
  /** While dragging: this is the day being dragged from, or the one it would drop on. */
  dragState?: "from" | "over" | null;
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
   * show that day under the calendar days.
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

  // Planned and not done yet: a solid accent ring with a small dumbbell badge (like the rest
  // day's moon), so a workout to come reads at a glance.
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
                ? "border-2 border-accent font-semibold text-accent"
                : isRest
                  ? "bg-zinc-800 font-semibold text-zinc-400"
                : isToday
                  ? "font-bold text-zinc-100"
                : isFuture
                  ? "text-zinc-600"
                  : "text-zinc-300"
      }`}
    >
      {parse(day).getDate()}
      {/* Where a drag would drop: a dashed accent frame, the day a bit bigger. */}
      {dragState === "over" && (
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-x-[5px] -inset-y-[7px] rounded-xl border-2 border-dashed border-accent bg-accent/15"
        />
      )}
      {/* Picked: a rounded square frame around the day, in the text color, a different shape
          from every day marker (all circles), so the picked day is unmistakable. */}
      {picked && (
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-x-[5px] -inset-y-[7px] rounded-xl border-2 border-zinc-100 shadow-[0_0_14px_-4px_var(--color-zinc-100)]"
        />
      )}
      {isPlanned && (
        <span className="absolute -top-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-accent text-zinc-950 shadow-[0_0_0_2px_var(--color-zinc-900)]">
          <DumbbellIcon className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      )}
      {isRest && (
        <span className="absolute -top-1 -right-1 grid h-4 w-4 place-items-center rounded-full border border-zinc-700 bg-bg text-zinc-300">
          <MoonIcon className="h-2.5 w-2.5" strokeWidth={2.5} />
        </span>
      )}
      {/* Today is marked by this tag alone (no ring or fill of its own), under whatever the
          day shows. */}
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
    <li
      data-day={day}
      onPointerDown={onPress}
      className={`flex justify-center transition ${onPress ? DRAGGABLE_DAY_CLASS : ""} ${
        dragState === "from" ? "opacity-40" : dragState === "over" ? "scale-110" : ""
      }`}
    >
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
 * full screen, scrolling through the months (a year back to six months ahead, opening on this one), until Done. Days with a workout are filled in (planned ones ringed, with a dumbbell);
 * tapping one picks it (`onPickPlanned`), e.g. to show that day under the days, in the same card.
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
  dragLabel,
  onMoveDay,
}: {
  /**
   * What a day has to drag to another day, named ("Push", "Rest day"), or null if nothing.
   * Given with `onMoveDay`, days can be held and dragged (onto any day, even in the full-screen
   * calendar); the drop is handed to `onMoveDay` to confirm.
   */
  dragLabel?: (day: string) => string | null;
  onMoveDay?: (from: string, to: string) => void;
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
  /** Split workouts planned per day (YYYY-MM-DD), marked with an accent ring and a dumbbell. */
  planned?: Record<string, string[]>;
  /** The day picked (tapped), and what to do when one with a workout or a plan is tapped. */
  pickedDay?: string | null;
  onPickPlanned?: (day: string) => void;
  /** Shown under the days inside the calendar card (or along the bottom when full screen), e.g. what's planned on the picked day. */
  details?: React.ReactNode;
}) {
  const today = useToday();
  const [expanded, setExpanded] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const { drag, press } = useDragToDay((from, to) => onMoveDay?.(from, to), scroller);

  // Full screen: the page behind doesn't scroll, Escape closes it, and focus starts on Close.
  useEffect(() => {
    if (!expanded) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    // Open on this month (earlier months above it, later ones below).
    const current = scroller.current?.querySelector<HTMLElement>("[data-current]");
    if (scroller.current && current) scroller.current.scrollTop = current.offsetTop - 8;
    const onKey = (e: KeyboardEvent) => {
      // Not while a sheet (dialog) is open on top: Escape closes that first.
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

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
      onPress={(() => {
        const label = day && onMoveDay ? dragLabel?.(day) : null;
        return day && label ? press(day, label) : undefined;
      })()}
      dragState={!drag || !day ? null : day === drag.from ? "from" : day === drag.over ? "over" : null}
    />
  );

  const week = today ? weekDays(today) : Array<null>(7).fill(null);
  const todayColumn = today ? parse(today).getDay() : -1;
  const monthName = today ? parse(today).toLocaleDateString(undefined, { month: "long" }) : "\u00a0";

  // Full screen: a year back to six months ahead (for scheduling), scrolled through.
  const months = today ? recentMonths(today, CALENDAR_MONTHS, MONTHS_AHEAD) : [];
  const thisMonth = today ? `${today.slice(0, 7)}-01` : null;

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
            i === todayColumn ? "text-accent" : "text-zinc-500"
          }`}
        >
          {letter}
        </span>
      ))}
    </div>
  );

  // Which column (0-6) of this week the picked day is in, to point the panel at it.
  const pickedColumn = pickedDay ? (week as (string | null)[]).indexOf(pickedDay) : -1;

  return (
    <>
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
        {/* The picked day opens right under the days, in the same card: a tinted panel with a
            small notch pointing up at the day it's about. */}
        {!expanded && details && (
          <section aria-label="Picked day" className="relative mt-4 rounded-xl bg-zinc-800/60 p-3">
            {pickedColumn >= 0 && (
              <span aria-hidden className="pointer-events-none absolute inset-x-0 -top-1.5 grid grid-cols-7 gap-x-1">
                <span
                  style={{ gridColumnStart: pickedColumn + 1 }}
                  className="mx-auto h-3 w-3 rotate-45 rounded-[3px] bg-zinc-800/60 [clip-path:polygon(0_0,100%_0,0_100%)]"
                />
              </span>
            )}
            {details}
          </section>
        )}
      </section>

      {/* Full screen over everything (the tab bar too) until Done: months to scroll through,
          and the picked day in a panel along the bottom. On <body>, so nothing on the page can
          sit on top of it. */}
      {expanded && today && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Calendar" data-full-calendar className="fixed inset-0 z-40 flex flex-col bg-bg">
          <div className="mx-auto w-full max-w-md px-4 pt-[max(env(safe-area-inset-top),1rem)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-2xl font-black tracking-tight">Calendar</h2>
              <div className="flex items-center gap-1">
                {addButton}
                <button
                  ref={closeButton}
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-zinc-800 pr-4 pl-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-700 active:scale-95"
                >
                  <XIcon className="h-4 w-4" strokeWidth={2.5} /> Done
                </button>
              </div>
            </div>
            <div className="mt-3 border-b border-zinc-800 pb-1">{letters}</div>
          </div>
          <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto max-w-md space-y-2 px-3 py-2">
              {months.map((month, i) => (
                // Alternate months get a tinted panel so it's obvious where one ends and the next begins.
                <section
                  key={month}
                  data-current={month === thisMonth || undefined}
                  aria-label={parse(month).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                  className={`rounded-2xl border px-1 pt-2.5 pb-3 ${i % 2 ? "border-zinc-800 bg-zinc-800/40" : "border-transparent"}`}
                >
                  <h3 className="mb-2 px-2 text-base">
                    <span className="font-semibold text-accent">{parse(month).toLocaleDateString(undefined, { month: "long" })}</span>{" "}
                    <span className="text-zinc-500">{parse(month).getFullYear()}</span>
                  </h3>
                  <ol className="grid grid-cols-7 gap-x-1 gap-y-3">
                    {monthWeeks(month)
                      .flat()
                      .map((day, j) => cell(day, day ?? `blank-${j}`))}
                  </ol>
                </section>
              ))}
            </div>
          </div>
          {/* The picked day, along the bottom; tap a day to see it. */}
          <div className="mx-auto w-full max-w-md px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
            {details ? (
              <section aria-label="Picked day" className="card max-h-[40vh] overflow-y-auto p-3">
                {details}
              </section>
            ) : (
              <div className="space-y-2 py-3 text-center text-xs text-zinc-500">
                {/* What the day markers mean. */}
                <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-zinc-400">
                  <li className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-accent" /> Done
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="relative h-3 w-3 rounded-full border-2 border-accent" />
                    <DumbbellIcon className="-ml-1 h-3 w-3 text-accent" strokeWidth={3} /> Scheduled
                  </li>
                  <li className="flex items-center gap-1.5">
                    <MoonIcon className="h-3 w-3 text-zinc-300" strokeWidth={2.5} /> Rest
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full border-2 border-dashed border-accent" /> In progress
                  </li>
                </ul>
                <p>
                  Tap a day to see it{addButton ? ", then + to add to it" : ""}.
                  {onMoveDay ? " Hold a day to drag it to another." : ""}
                </p>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}

      {/* What's being dragged, under the finger (a little above it, so the finger doesn't hide it). */}
      {drag &&
        createPortal(
          <div
            aria-hidden
            // Kept on screen near the edges.
            style={{ left: Math.min(Math.max(drag.x, 110), window.innerWidth - 110), top: drag.y - 44 }}
            className="pointer-events-none fixed z-[60] max-w-[calc(100vw-1rem)] -translate-x-1/2 -translate-y-full truncate rounded-full bg-accent px-3 py-1.5 text-sm font-bold whitespace-nowrap text-zinc-950 shadow-[0_10px_30px_-8px_var(--color-accent)]"
          >
            {drag.label}
            {drag.over && drag.over !== drag.from && (
              <span className="ml-1.5 font-semibold opacity-70">
                → {parse(drag.over).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
              </span>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
