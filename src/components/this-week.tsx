"use client";

import { useOptimistic, useState, useSyncExternalStore, useTransition } from "react";
import { moveToDay, planWorkout, removeCalendarItem, setPlanNote, setRestDay, setScheduledNote, shiftSchedule } from "@/app/actions";
import { moveCalendarItems, moveName, sameWeek, type MoveItem } from "@/lib/move-day";
import { dayItems, scheduledDone, scheduledName, type CalendarItem } from "@/lib/calendar";
import { localISODate, weekDays } from "@/lib/format";
import {
  DAY_LETTERS,
  weekPlan,
  weekdayOf,
  type DoneWorkout,
  type PlanChange,
  type PlanItem,
} from "@/lib/schedule";
import type { WorkoutType } from "@/lib/supabase/server";
import { progressMessage } from "@/lib/this-week";
import { daysBetween, findMissed } from "@/lib/shift";
import Link from "next/link";
import { DaySheet, type DayStep, type TypeStatus } from "./day-sheet";
import { MoveSheet } from "./move-sheet";
import {
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  DumbbellIcon,
  MoonIcon,
  NoteIcon,
  PencilIcon,
  SwapIcon,
  TrashIcon,
  XIcon,
} from "./icons";
import { WeekStrip } from "./week-strip";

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
function Ring({ done, total, live = false }: { done: number; total: number; live?: boolean }) {
  const n = Math.max(1, total);
  // With round caps each segment grows by the stroke width, so leave that plus a gap.
  const gap = n > 1 ? STROKE + 5 : 0;
  const seg = C / n - gap;
  const complete = total > 0 && done >= total;
  return (
    <div className={`relative shrink-0 ${complete ? "drop-shadow-[0_0_10px_var(--color-accent)]" : ""}`}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden className="-rotate-90">
        {Array.from({ length: n }, (_, i) => (
          <circle
            key={i}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            strokeWidth={STROKE}
            strokeLinecap={n > 1 ? "round" : "butt"}
            strokeDasharray={`${seg} ${C - seg}`}
            // Start each segment half a gap past its slot's start, so the gaps sit evenly.
            strokeDashoffset={-(i * (C / n) + gap / 2)}
            className={
              i < done
                ? "stroke-accent motion-safe:animate-[ring-segment_0.6s_ease-out_both]"
                : live && i === done
                  ? // The one under way: a softer accent, gently pulsing.
                    "stroke-accent/45 motion-safe:animate-pulse"
                  : "stroke-zinc-800"
            }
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

/** When a planned workout is (or was) on, for its row: "Done Thu", "Today", "Missed Mon", "Sat", "Any day", "Skipped". */
function whenLabel(item: PlanItem, today: string) {
  if (item.liveOn) return "In progress";
  if (item.doneOn) return item.doneOn === today ? "Done today" : `Done ${weekdayOf(item.doneOn, true)}`;
  if (item.skipped) return "Skipped";
  if (!item.plannedOn) return "Any day";
  if (item.plannedOn === today) return "Today";
  if (item.plannedOn < today) return `Missed ${weekdayOf(item.plannedOn, true)}`;
  return weekdayOf(item.plannedOn, true);
}

/**
 * A note on one planned workout ("go heavy", "gym closes at 6"). Saves when you leave the
 * field. It shows on Today's card that day and becomes the workout's notes when started.
 */
function PlanNote({ item, weekStart }: { item: PlanItem; weekStart: string }) {
  const [value, setValue] = useState(item.note ?? "");
  const [saved, setSaved] = useState(item.note ?? "");
  const [pending, start] = useTransition();
  // A newer note from the server (saved elsewhere) replaces what's shown, unless you're editing.
  const [seen, setSeen] = useState(item.note ?? "");
  if ((item.note ?? "") !== seen) {
    setSeen(item.note ?? "");
    if (value === saved) {
      setValue(item.note ?? "");
      setSaved(item.note ?? "");
    }
  }

  function save() {
    if (value.trim() === saved.trim()) return;
    const note = value.trim();
    setSaved(note);
    start(async () => {
      await setPlanNote({
        typeId: item.typeId,
        weekStart,
        slot: item.slot,
        plannedOn: item.plannedOn,
        defaultOn: item.defaultOn,
        skipped: item.skipped,
        note,
      });
    });
  }

  return (
    <textarea
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={save}
      placeholder="Add a note"
      rows={value.includes("\n") || value.length > 40 ? 3 : 1}
      maxLength={500}
      aria-label={`Note for ${item.name}`}
      aria-busy={pending}
      className="field min-h-11 resize-none py-2 text-sm"
    />
  );
}

/**
 * One planned workout in This week. Tap one that isn't done to move it to another day this
 * week (today or later), skip it this week, or put it back on its usual day.
 */
function PlanRow({
  item,
  today,
  week,
  weekStart,
  open,
  readOnly,
  onToggle,
  onPlan,
  movedTo = null,
  scheduledOn = null,
}: {
  /** Skipped this week because a shift pushed it into next week: the day it's on now. */
  movedTo?: string | null;
  /** An "any day" workout scheduled on the calendar this week: that day. */
  scheduledOn?: string | null;
  item: PlanItem;
  today: string;
  week: string[];
  weekStart: string;
  readOnly: boolean;
  open: boolean;
  onToggle: () => void;
  onPlan: (plannedOn: string | null | "reset") => void;
}) {
  // An "any day" one scheduled on the calendar reads as planned for that day.
  const on = item.plannedOn ?? (item.skipped ? null : scheduledOn);
  const label = movedTo ? `Moved to ${weekdayOf(movedTo, true)}` : whenLabel({ ...item, plannedOn: on }, today);
  const changed = item.skipped || item.plannedOn !== item.defaultOn;
  const live = !!item.liveOn;
  const isToday = !item.doneOn && (live || on === today);
  const missed = !item.doneOn && !live && !item.skipped && !!on && on < today;

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        // Done or under way: nothing to move.
        disabled={!!item.doneOn || live || readOnly}
        aria-expanded={open}
        className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left text-sm transition ${
          item.doneOn
            ? "bg-accent/15 font-semibold"
            : isToday
              ? "border border-accent/60 bg-accent/10 font-semibold"
              : item.skipped
                ? "text-zinc-500"
                : `border border-dashed border-zinc-700 text-zinc-300 ${readOnly ? "" : "hover:border-zinc-500"}`
        }`}
      >
        {item.doneOn ? (
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-zinc-950">
            <CheckIcon className="h-3 w-3" strokeWidth={3.5} />
          </span>
        ) : live ? (
          // In progress: the dashed accent ring the calendar uses for it.
          <span className="h-5 w-5 shrink-0 rounded-full border-2 border-dashed border-accent" />
        ) : (
          <span className={`h-5 w-5 shrink-0 rounded-full border-2 ${isToday ? "border-accent" : "border-zinc-700"}`} />
        )}
        <span className="min-w-0 flex-1">
          <span className={`block truncate ${item.skipped && !movedTo ? "line-through" : ""}`}>{item.name}</span>
          {item.note && !open && <span className="block truncate text-xs font-normal text-zinc-500">{item.note}</span>}
        </span>
        <span
          className={`shrink-0 text-xs ${
            isToday ? "font-bold text-accent" : missed ? "font-semibold text-amber-400" : "font-normal text-zinc-500"
          }`}
        >
          {label}
        </span>
      </button>

      {open && !item.doneOn && !live && (
        <div className="mt-2 mb-1 space-y-2 px-1">
          {item.plannedOn && <PlanNote item={item} weekStart={weekStart} />}
          {/* This week's days; earlier days are past, so they can't be picked. */}
          <div role="group" aria-label={`Move ${item.name} to`} className="grid grid-cols-7 gap-1">
            {week.map((date, d) => {
              const past = date < today;
              const on = item.plannedOn === date;
              return (
                <button
                  key={date}
                  type="button"
                  disabled={past}
                  aria-pressed={on}
                  aria-label={`${weekdayOf(date)}${date === today ? ", today" : ""}`}
                  onClick={() => onPlan(date)}
                  className={`flex h-12 flex-col items-center justify-center rounded-xl text-xs font-semibold transition active:scale-95 disabled:opacity-30 ${
                    on
                      ? "bg-accent text-zinc-950"
                      : date === today
                        ? "border border-accent/60 text-accent"
                        : "border border-zinc-800 text-zinc-300 hover:border-zinc-600"
                  }`}
                >
                  <span className="text-[10px] opacity-70">{DAY_LETTERS[d]}</span>
                  {Number(date.slice(8))}
                </button>
              );
            })}
          </div>
          <div className="flex justify-end gap-1">
            {changed && (
              <button
                type="button"
                onClick={() => onPlan("reset")}
                className="min-h-9 rounded-full px-3 text-xs font-semibold text-zinc-400 hover:text-zinc-100"
              >
                {item.defaultOn ? `Back to ${weekdayOf(item.defaultOn, true)}` : "Reset"}
              </button>
            )}
            {!item.skipped && (
              <button
                type="button"
                onClick={() => onPlan(null)}
                className="min-h-9 rounded-full px-3 text-xs font-semibold text-zinc-400 hover:text-zinc-100"
              >
                Skip this week
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

const SHIFT_DISMISSED = "lift-log-shift-dismissed";

/** "Push", "Push and Pull", "Push, Pull and Legs". */
const andList = (list: string[]) => (list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);

/**
 * Shown when a workout this week was missed: shift the plan so the missed one is today and
 * everything after it moves along by as much, or push it all back a week. "Not now" hides it
 * until another day is missed.
 */
function ShiftBanner({ missed, today }: { missed: { day: string; names: string[] }; today: string }) {
  const key = `${missed.day}:${missed.names.join(",")}`;
  // Only mounts after hydration (it needs today), so localStorage is safe to read here.
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(SHIFT_DISMISSED) === key;
    } catch {
      return false;
    }
  });
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (dismissed) return null;

  const gap = daysBetween(missed.day, today);
  const when = gap === 1 ? "yesterday" : weekdayOf(missed.day);
  const names = andList(missed.names);
  function shift(days: number) {
    setError(null);
    setBusy(days);
    start(async () => {
      const result = await shiftSchedule({ today, days });
      if (result?.error) setError(result.error);
      setBusy(null);
    });
  }
  function dismiss() {
    try {
      localStorage.setItem(SHIFT_DISMISSED, key);
    } catch {}
    setDismissed(true);
  }

  return (
    <section
      aria-label="Missed workout"
      className="wc-solid rounded-3xl border border-amber-400/40 bg-amber-400/10 p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold">
            Missed {names} {gap === 1 ? when : `on ${when}`}?
          </p>
          <p className="mt-0.5 text-sm text-zinc-400">
            Shift {gap === 1 ? "1 day" : `${gap} days`} moves {missed.names.length === 1 ? "it" : "them"} to today and
            everything after along with {missed.names.length === 1 ? "it" : "them"}. Shift 1 week starts over next week. Either way,{" "}
            {gap === 1 ? "yesterday" : when} becomes a rest day.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Not now"
          className="-mt-2 -mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-zinc-500 hover:text-zinc-200"
        >
          <XIcon className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 grid auto-cols-fr grid-flow-col gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => shift(gap)}
          className="min-h-11 rounded-full bg-accent px-3 text-sm font-bold text-zinc-950 transition active:scale-95 disabled:opacity-60"
        >
          {busy === gap ? "Shifting…" : `Shift ${gap === 1 ? "1 day" : `${gap} days`}`}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => shift(7)}
          className="min-h-11 rounded-full border border-zinc-700 px-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 active:scale-95 disabled:opacity-60"
        >
          {busy === 7 ? "Shifting…" : "Shift 1 week"}
        </button>
      </div>
      {error && (
        <p className="mt-2 text-xs text-amber-400" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

/** A note on a workout scheduled from the calendar. Saves when you leave the field. */
function ScheduledNote({ item }: { item: CalendarItem }) {
  const [value, setValue] = useState(item.note ?? "");
  const [saved, setSaved] = useState(item.note ?? "");
  const [pending, start] = useTransition();
  return (
    <textarea
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => {
        if (value.trim() === saved.trim()) return;
        setSaved(value.trim());
        start(async () => {
          await setScheduledNote(item.id, value);
        });
      }}
      placeholder="Add a note"
      rows={value.includes("\n") || value.length > 40 ? 3 : 1}
      maxLength={500}
      aria-label="Note for this workout"
      aria-busy={pending}
      className="field min-h-11 resize-none py-2 text-sm"
    />
  );
}

/** A small round trash button that takes something off the calendar. */
function RemoveButton({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={label}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-zinc-500 transition hover:text-red-400 active:scale-95 active:bg-zinc-800"
    >
      <TrashIcon className="h-4 w-4" />
    </button>
  );
}

/** A small round button next to something on a picked day, e.g. to edit it. */
function RowButton({ label, icon, onClick }: { label: string; icon: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:text-accent active:scale-95 active:bg-zinc-800"
    >
      {icon}
    </button>
  );
}

/** Buttons at the right of a row on the picked day (the last one sits flush with the edge). */
function RowActions({ children }: { children: React.ReactNode }) {
  return <span className="-my-1 -mr-2 flex shrink-0 items-center">{children}</span>;
}

/** One way to add to the picked day, under what's on it: a small tile, icon over a short label (at most three in the row, so they fit narrow phones). */
function AddChip({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-accent/25 bg-accent/10 px-1 py-2 text-[13px] leading-tight font-semibold whitespace-nowrap text-accent transition hover:bg-accent/20 active:scale-95"
    >
      {icon}
      {label}
    </button>
  );
}

/** What the picked day's buttons ask ThisWeek to do. */
export type DayActions = {
  /** Opens the day sheet on a step (schedule or note). */
  open: (step: DayStep) => void;
  /** Reschedules the day (today or later): opens scheduling, and the new workout replaces what's on it. */
  replace: (name: string, remove: () => void) => void;
  /** Makes the day a rest day (it replaces the workouts planned on it). */
  rest: () => void;
  /** Takes one of the split's workouts off this day (skips it that week). */
  skip: (item: PlanItem, weekStart: string) => void;
};

/** A workout still to do on the picked day: the calendar's planned marker in small. */
function PlannedDot() {
  return (
    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-accent text-accent">
      <DumbbellIcon className="h-3 w-3" strokeWidth={3} />
    </span>
  );
}

/**
 * A day picked on the calendar: a rest day mark and the day's note, the workouts done that
 * day (each with See workout), and what's still planned for it (the split's, and ones
 * scheduled from the calendar, each with its note). Each can be removed right there, and the
 * buttons along the bottom add to the day (or reschedule it).
 */
function PickedDay({
  actions,
  day,
  today,
  workouts,
  plan,
  onClose,
  readOnly,
  workoutBase,
  workoutQuery,
  types,
  items,
  onRemove,
}: {
  /** What's been put on this day from the calendar. */
  items: ReturnType<typeof dayItems>;
  onRemove: (id: string) => void;
  /** Not given for a visitor (read only). */
  actions?: DayActions;
  types: WorkoutType[];
  day: string;
  today: string;
  readOnly: boolean;
  workoutBase: string;
  workoutQuery: string;
  workouts: { id: string; name: string; ongoing?: boolean }[];
  plan: ReturnType<typeof weekPlan>;
  onClose: () => void;
}) {
  // Planned and not done yet: only today or later (a missed day shows on This week instead).
  // A rest day has nothing planned on it.
  const planned =
    day >= today && !items.rest ? plan.items.filter((i) => i.plannedOn === day && !i.doneOn && !i.skipped) : [];
  const [y, m, d] = day.split("-").map(Number);
  // Scheduled from the calendar and not done yet (today or later).
  const scheduled = day >= today ? items.workouts.filter((i) => !scheduledDone(i, workouts.map((w) => ({ ...w, performed_on: day })))) : [];
  const empty = workouts.length + planned.length + scheduled.length === 0 && !items.rest && !items.note;
  // What's on the day (today or later) that rescheduling replaces: a rest day or the workouts still to do.
  const onDay =
    day >= today && actions
      ? [
          ...(items.rest ? [{ name: "Rest day", remove: () => onRemove(items.rest!.id) }] : []),
          ...planned.map((i) => ({ name: i.name, remove: () => actions.skip(i, plan.weekStart) })),
          ...scheduled.map((i) => ({ name: scheduledName(i, types), remove: () => onRemove(i.id) })),
        ]
      : [];
  return (
    <div className="px-1" aria-live="polite">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          {new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-my-2 -mr-2 grid h-9 w-9 place-items-center rounded-full text-zinc-500 hover:text-zinc-200"
        >
          <XIcon className="h-4 w-4" />
        </button>
      </div>
      <ul className="space-y-3">
        {items.rest && (
          <li className="flex min-h-11 items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-semibold">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-zinc-800 text-zinc-300">
                <MoonIcon className="h-3 w-3" strokeWidth={2.5} />
              </span>
              Rest day
            </span>
            {!readOnly && actions && (
              <RowActions>
                <RemoveButton label="Not a rest day" onRemove={() => onRemove(items.rest!.id)} />
              </RowActions>
            )}
          </li>
        )}
        {items.note && (
          <li className="flex items-start justify-between gap-3">
            <span className="flex min-w-0 items-start gap-2 pt-1">
              <NoteIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span className="text-sm whitespace-pre-wrap text-zinc-300">{items.note.note}</span>
            </span>
            {!readOnly && actions && (
              <RowActions>
                <RowButton label="Edit note" icon={<PencilIcon className="h-4 w-4" />} onClick={() => actions.open("note")} />
                <RemoveButton label="Remove note" onRemove={() => onRemove(items.note!.id)} />
              </RowActions>
            )}
          </li>
        )}
        {workouts.map((w) => (
          <li key={w.id} className="flex min-h-11 items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 font-semibold">
              {w.ongoing ? (
                <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-dashed border-accent" />
              ) : (
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-zinc-950">
                  <CheckIcon className="h-3 w-3" strokeWidth={3.5} />
                </span>
              )}
              <span className="truncate">{w.name}</span>
            </span>
            {/* An ongoing workout lives on Today. */}
            <Link
              href={w.ongoing && !readOnly ? "/" : `${workoutBase}${w.id}${workoutQuery}`}
              className="inline-flex min-h-9 shrink-0 items-center gap-0.5 rounded-full border border-zinc-700 pr-2 pl-3 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500 active:scale-95"
            >
              {w.ongoing && !readOnly ? "Continue" : "See workout"}
              <ChevronDownIcon className="h-4 w-4 -rotate-90" />
            </Link>
          </li>
        ))}
        {planned.map((i) => (
          <li key={`${i.typeId}:${i.slot}`} className="space-y-1.5">
            <div className="flex min-h-9 items-center justify-between gap-3">
              <p className="flex min-w-0 items-center gap-2 font-semibold">
                <PlannedDot /> <span className="truncate">{i.name}</span>
              </p>
              {!readOnly && actions && (
                <RowActions>
                  <RemoveButton label={`Take ${i.name} off this day`} onRemove={() => actions.skip(i, plan.weekStart)} />
                </RowActions>
              )}
            </div>
            {readOnly ? (
              i.note && <p className="pl-7 text-sm text-zinc-400">{i.note}</p>
            ) : (
              <PlanNote item={i} weekStart={plan.weekStart} />
            )}
          </li>
        ))}
        {scheduled.map((i) => (
          <li key={i.id} className="space-y-1.5">
            <div className="flex min-h-9 items-center justify-between gap-3">
              <p className="flex min-w-0 items-center gap-2 font-semibold">
                <PlannedDot />
                <span className="truncate">{scheduledName(i, types)}</span>
                <span className="shrink-0 text-xs font-normal text-zinc-500">Scheduled</span>
              </p>
              {!readOnly && actions && (
                <RowActions>
                  <RemoveButton label={`Unschedule ${scheduledName(i, types)}`} onRemove={() => onRemove(i.id)} />
                </RowActions>
              )}
            </div>
            {readOnly ? (
              i.note && <p className="pl-7 text-sm text-zinc-400">{i.note}</p>
            ) : (
              <ScheduledNote key={i.id} item={i} />
            )}
          </li>
        ))}
      </ul>
      {empty && <p className="text-sm text-zinc-500">{day < today ? "No workout logged." : "Nothing planned yet."}</p>}
      {/* Add to the day right here: no separate + to find. */}
      {!readOnly && actions && (
        <div className={`grid auto-cols-fr grid-flow-col gap-2 ${empty ? "mt-3" : "mt-3 border-t border-zinc-700/50 pt-3"}`}>
          {day >= today &&
            (onDay.length ? (
              // Something's already on the day: Swap it, and the new workout takes its place.
              <AddChip
                icon={<SwapIcon className="h-[18px] w-[18px] shrink-0" />}
                label="Swap"
                onClick={() => actions.replace(onDay.map((o) => o.name).join(" + "), () => onDay.forEach((o) => o.remove()))}
              />
            ) : (
              <AddChip icon={<CalendarIcon className="h-[18px] w-[18px] shrink-0" />} label="Schedule" onClick={() => actions.open("schedule")} />
            ))}
          {!items.rest && <AddChip icon={<MoonIcon className="h-[18px] w-[18px] shrink-0" />} label="Rest day" onClick={actions.rest} />}
          {!items.note && <AddChip icon={<NoteIcon className="h-[18px] w-[18px] shrink-0" />} label="Note" onClick={() => actions.open("note")} />}
        </div>
      )}
    </div>
  );
}

/**
 * History's "mission control" for the week: how far through your split you are (a ring and
 * an upbeat headline that names what's left), the week's plan in day order (done ones
 * checked; tap one to move it to another day or skip it this week), then the calendar, with
 * planned days marked. Starts over every Sunday from the days set in Settings. "This week" is
 * the viewer's own, so it fills in after hydration.
 */
export function ThisWeek({
  types,
  changes,
  done,
  calendar: savedCalendar,
  readOnly = false,
  workoutBase = "/workouts/",
  workoutQuery = "",
  calendarItems = [],
}: {
  /** Notes, rest days and workouts put on calendar days (tap a day on the calendar). */
  calendarItems?: CalendarItem[];
  types: WorkoutType[];
  changes: PlanChange[];
  /** A visitor: see the plan and notes, change nothing. */
  readOnly?: boolean;
  /** Where workout links go: /workouts/<id> (yours, or a visitor's), or /members/workouts/<id> (a member browsing). */
  workoutBase?: string;
  /** Added to workout links, e.g. "?member=…" for a visitor. */
  workoutQuery?: string;
  /** Finished split workouts of the last week or so. */
  done: DoneWorkout[];
  /** The calendar's workouts (`ongoing`: in progress right now). */
  calendar: { id: string; name: string; performed_on: string; ongoing?: boolean; workout_type_id?: string | null }[];
}) {
  const today = useSyncExternalStore(noop, () => localISODate(new Date()), () => null);
  const [shownChanges, applyChange] = useOptimistic(changes, (list, change: PlanChange & { reset?: boolean }) => [
    ...list.filter((c) => !(c.typeId === change.typeId && c.weekStart === change.weekStart && c.slot === change.slot)),
    ...(change.reset ? [] : [change]),
  ]);
  const [, start] = useTransition();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  // The day sheet: open on a step, maybe replacing something on the day.
  const [sheet, setSheet] = useState<{ step: DayStep; replacing?: { name: string; remove: () => void } } | null>(null);
  // Calendar changes (rest days, notes, scheduled workouts, removing one) show right away,
  // while they save; the saved version replaces them when the server answers.
  const [shownItems, applyEdit] = useOptimistic(calendarItems, applyCalendarEdit);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  // Finished workouts dragged to another day show there right away, too.
  const [calendar, moveWorkouts] = useOptimistic(savedCalendar, (list, m: { ids: string[]; to: string }) =>
    list.map((w) => (m.ids.includes(w.id) ? { ...w, performed_on: m.to } : w)),
  );
  // A drag on the calendar waiting to be confirmed.
  const [moving, setMoving] = useState<{ from: string; to: string } | null>(null);
  function editCalendar(edit: CalendarEdit, save: () => Promise<{ error?: string } | undefined | void>) {
    setCalendarError(null);
    start(async () => {
      applyEdit(edit);
      const result = await save();
      if (result && "error" in result && result.error) setCalendarError(result.error);
    });
  }
  function removeItem(id: string) {
    editCalendar({ type: "remove", id }, () => removeCalendarItem(id));
  }

  // Workouts in progress right now: on This week they're under way, not still to go.
  const live = calendar.filter((w) => w.ongoing);
  const liveSplit = live.flatMap((l) => (l.workout_type_id ? [{ typeId: l.workout_type_id, date: l.performed_on }] : []));
  const plan = today && types.length ? weekPlan(types, shownChanges, done, today, liveSplit) : null;
  const items = plan?.items ?? [];
  const counted = items.filter((i) => !i.skipped || i.doneOn);
  const doneCount = counted.filter((i) => i.doneOn).length;
  const lastDone = counted.map((i) => i.doneOn ?? "").sort().at(-1);
  const progress = { total: counted.length, done: doneCount, left: counted.length - doneCount, lastToday: lastDone === today };
  const leftNames = [...new Set(counted.filter((i) => !i.doneOn).map((i) => i.name))];
  // A workout under way: say so, rather than "4 to go" while you're in one of them.
  const message = plan ? progressMessage({ ...progress, leftIds: [] }, leftNames, live[0]?.name ?? null) : null;
  const complete = !!plan && progress.total > 0 && progress.left === 0;

  // Days to mark on the calendar: what's still planned this week, then the usual days ahead.
  const planned: Record<string, string[]> = {};
  if (today && plan) {
    for (const i of items) {
      if (!i.doneOn && !i.skipped && i.plannedOn && i.plannedOn >= today) (planned[i.plannedOn] ??= []).push(i.name);
    }
    // Half a year ahead, for the full-screen calendar: the usual days, unless that week's
    // workout was moved (dragged) or skipped.
    for (let w = 1; w <= 27; w++) {
      const [y, m, d] = plan.weekStart.split("-").map(Number);
      const later = weekPlan(types, shownChanges, [], localISODate(new Date(y, m - 1, d + 7 * w)));
      for (const i of later.items) if (i.plannedOn && !i.skipped) (planned[i.plannedOn] ??= []).push(i.name);
    }
  }

  // Rest days, days with a note, and workouts scheduled from the calendar (today or later, not done).
  const restDays = new Set(shownItems.filter((i) => i.kind === "rest").map((i) => i.day));
  const notedDays = new Set(shownItems.filter((i) => i.kind === "note").map((i) => i.day));
  if (today) {
    for (const i of shownItems) {
      if (i.kind === "workout" && i.day >= today && !scheduledDone(i, calendar))
        (planned[i.day] ??= []).push(scheduledName(i, types));
    }
  }
  // A rest day has nothing planned on it, not even the split's usual workout for that day.
  for (const day of restDays) delete planned[day];
  const sheetDay = pickedDay ?? today;
  // "Any day" split workouts scheduled on the calendar this week show that day: each type's
  // scheduled days (not done yet) go to its open any-day slots in order, and the list sorts by them.
  const scheduledOn = new Map<string, string>();
  if (plan) {
    const week = weekDays(plan.weekStart);
    const days = shownItems
      .filter((i) => i.kind === "workout" && i.typeId && i.day >= week[0] && i.day <= week[6] && !scheduledDone(i, calendar))
      .sort((a, b) => a.day.localeCompare(b.day));
    for (const i of days) {
      const slot = items.find(
        (s) => s.typeId === i.typeId && !s.plannedOn && !s.doneOn && !s.skipped && !s.liveOn && !scheduledOn.has(`${s.typeId}:${s.slot}`),
      );
      if (slot) scheduledOn.set(`${slot.typeId}:${slot.slot}`, i.day);
    }
  }
  const sortKey = (i: PlanItem) =>
    i.doneOn ?? i.plannedOn ?? scheduledOn.get(`${i.typeId}:${i.slot}`) ?? (i.skipped ? "99999" : "9999");
  const shownPlanItems = [...items].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  // A split workout a shift pushed past Saturday is scheduled early next week instead.
  const movedOn = (typeId: string) => {
    if (!plan) return null;
    const [y, m, d] = plan.weekStart.split("-").map(Number);
    const nextWeek = weekDays(localISODate(new Date(y, m - 1, d + 7)));
    return (
      shownItems.find((i) => i.kind === "workout" && i.typeId === typeId && i.day >= nextWeek[0] && i.day <= nextWeek[6])
        ?.day ?? null
    );
  };
  // A workout missed this week (or yesterday, on a Sunday): offer to shift the plan.
  const missed =
    today && !readOnly
      ? findMissed({ types, changes: shownChanges, done, live: liveSplit, items: shownItems, workouts: calendar, today })
      : null;
  const sheetItems = sheetDay ? dayItems(shownItems, sheetDay) : null;

  /**
   * Where each split workout stands in the picked day's week, for the schedule sheet's buttons:
   * done (which day), planned (which day, or "Any day"), skipped, with workouts scheduled from
   * the calendar that week filling in "Any day" ones.
   */
  function weekStatus(day: string): { status: TypeStatus; label: string } | null {
    if (!today || !types.length) return null;
    const wp = weekPlan(types, shownChanges, done, day, liveSplit);
    const week = weekDays(wp.weekStart);
    const scheduledThatWeek = shownItems
      .filter((i) => i.kind === "workout" && i.typeId && i.day >= week[0] && i.day <= week[6] && !scheduledDone(i, calendar))
      .sort((a, b) => a.day.localeCompare(b.day));
    const status: TypeStatus = {};
    for (const t of types) {
      const labels = wp.items.filter((i) => i.typeId === t.id).map((i) => whenLabel(i, today));
      for (const i of scheduledThatWeek.filter((i) => i.typeId === t.id)) {
        const when = i.day === today ? "Today" : weekdayOf(i.day, true);
        const any = labels.indexOf("Any day");
        if (any >= 0) labels[any] = when;
        else labels.push(when);
      }
      // "Any day · Any day" reads as "2× any day".
      const anyDays = labels.filter((l) => l === "Any day").length;
      const shown = [...labels.filter((l) => l !== "Any day"), ...(anyDays ? [anyDays > 1 ? `${anyDays}× any day` : "Any day"] : [])];
      if (shown.length) status[t.id] = shown.join(" · ");
    }
    const thisWeek = weekDays(today)[0];
    const [y, m, d] = thisWeek.split("-").map(Number);
    const [wy, wm, wd] = wp.weekStart.split("-").map(Number);
    const label =
      wp.weekStart === thisWeek
        ? "This week"
        : wp.weekStart === localISODate(new Date(y, m - 1, d + 7))
          ? "Next week"
          : `Week of ${new Date(wy, wm - 1, wd).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
    return { status, label };
  }
  const sheetWeek = sheet && sheetDay ? weekStatus(sheetDay) : null;

  /**
   * What's on a day that can be dragged to another: workouts finished that day (not one in
   * progress), and, today or later, what's still planned (the split's and ones scheduled from
   * the calendar); its rest day and note too.
   */
  function movables(day: string): MoveItem[] {
    if (!today) return [];
    const its = dayItems(shownItems, day);
    const out: MoveItem[] = [];
    for (const w of calendar) if (w.performed_on === day && !w.ongoing) out.push({ kind: "done", id: w.id, name: w.name });
    if (day >= today) {
      if (!its.rest && types.length) {
        const week = weekPlan(types, shownChanges, done, day, liveSplit);
        for (const i of week.items)
          if (i.plannedOn === day && !i.doneOn && !i.skipped && !i.liveOn)
            out.push({ kind: "split", typeId: i.typeId, weekStart: week.weekStart, slot: i.slot, note: i.note, name: i.name });
      }
      for (const i of its.workouts)
        if (!scheduledDone(i, calendar)) out.push({ kind: "scheduled", id: i.id, name: scheduledName(i, types) });
    }
    if (its.rest) out.push({ kind: "rest", id: its.rest.id });
    if (its.note) out.push({ kind: "note", id: its.note.id, text: its.note.note ?? "" });
    // Not something still saving.
    return out.filter((i) => !("id" in i && i.id.startsWith("pending-")));
  }
  const dragLabel = (day: string) => {
    const list = movables(day);
    const names = list.filter((i) => i.kind !== "note").map(moveName);
    return list.length ? (names.length ? names.join(" + ") : "Note") : null;
  };
  const moveSheet =
    moving && today
      ? {
          ...moving,
          items: movables(moving.from),
          toRest: restDays.has(moving.to),
          toPlanned: planned[moving.to] ?? [],
          toDone: calendar.filter((w) => w.performed_on === moving.to && !w.ongoing).map((w) => w.name),
          toNote: notedDays.has(moving.to),
        }
      : null;

  /** Applies a confirmed drag: shown right away, saved in the background. */
  function confirmMove(to: string, chosen: MoveItem[]) {
    if (!today) return;
    setMoving(null);
    setPickedDay(to);
    setCalendarError(null);
    start(async () => {
      applyEdit({ type: "move", to, items: chosen });
      const ids = chosen.flatMap((i) => (i.kind === "done" ? [i.id] : []));
      if (ids.length) moveWorkouts({ ids, to });
      for (const i of chosen)
        if (i.kind === "split")
          applyChange({ typeId: i.typeId, weekStart: i.weekStart, slot: i.slot, note: i.note, plannedOn: sameWeek(i.weekStart, to) ? to : null });
      const result = await moveToDay({ to, today, items: chosen });
      if (result?.error) setCalendarError(result.error);
    });
  }

  function onPlan(item: PlanItem, plannedOn: string | null | "reset") {
    if (!plan) return;
    setOpenKey(null);
    const change = { typeId: item.typeId, weekStart: plan.weekStart, slot: item.slot };
    start(async () => {
      applyChange({
        ...change,
        note: item.note,
        plannedOn: plannedOn === "reset" ? item.defaultOn : plannedOn,
        reset: plannedOn === "reset" && !item.note,
      });
      await planWorkout({ ...change, plannedOn, keepOn: plannedOn === "reset" && item.note ? item.defaultOn : null });
    });
  }

  /** The picked day's buttons: add to it, replace what's on it, take something off. */
  function dayActions(day: string): DayActions {
    return {
      open: (step) => setSheet({ step }),
      replace: (name, remove) => setSheet({ step: "schedule", replacing: { name, remove } }),
      rest: () => editCalendar({ type: "rest", day, on: true }, () => setRestDay(day, true)),
      skip: (item, weekStart) => {
        const change = { typeId: item.typeId, weekStart, slot: item.slot };
        start(async () => {
          applyChange({ ...change, note: item.note, plannedOn: null });
          await planWorkout({ ...change, plannedOn: null });
        });
      },
    };
  }

  const weekCard = (
    <>
      {missed && today && <ShiftBanner key={`${missed.day}:${missed.names.join(",")}`} missed={missed} today={today} />}
      {types.length > 0 && (
        <section
          aria-label="This week"
          className={`wc-solid rounded-3xl border p-4 ${complete ? "border-accent/50 bg-accent/15" : "border-accent/20 bg-accent/8"}`}
        >
          <div
            className="flex items-center gap-4"
            role="status"
            aria-label={plan ? `${progress.done} of ${progress.total} workouts done this week` : undefined}
          >
            <Ring
              done={progress.done}
              total={plan ? progress.total : types.reduce((n, t) => n + t.per_week, 0)}
              live={items.some((i) => i.liveOn)}
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-500">This week</p>
              <p className={`mt-0.5 text-xl leading-tight font-black tracking-tight ${complete ? "text-accent" : "text-zinc-100"}`}>
                {message?.title ?? " "}
              </p>
              <p className="mt-0.5 text-sm text-zinc-400">{message?.sub ?? " "}</p>
            </div>
          </div>

          {/* The week's plan in day order. */}
          {plan && (
            <ul className="mt-4 space-y-1.5">
              {shownPlanItems.map((item) => {
                const key = `${item.typeId}:${item.slot}`;
                return (
                  <PlanRow
                    key={key}
                    item={item}
                    today={today!}
                    week={weekDays(today!)}
                    weekStart={plan.weekStart}
                    open={!readOnly && openKey === key}
                    readOnly={readOnly}
                    onToggle={() => setOpenKey(openKey === key ? null : key)}
                    onPlan={(plannedOn) => onPlan(item, plannedOn)}
                    movedTo={item.skipped && !item.doneOn ? movedOn(item.typeId) : null}
                    scheduledOn={scheduledOn.get(key) ?? null}
                  />
                );
              })}
            </ul>
          )}
        </section>
      )}

    </>
  );
  const calendarBlock = (
    <>
      {!readOnly && today && sheetDay && sheetItems && (
        <DaySheet
          day={sheetDay}
          today={today}
          open={!!sheet}
          step={sheet?.step}
          replacing={sheet?.replacing}
          onClose={() => setSheet(null)}
          types={types}
          note={sheetItems.note?.note ?? null}
          rest={!!sheetItems.rest}
          onEdit={editCalendar}
          typeStatus={sheetWeek?.status}
          weekLabel={sheetWeek?.label}
        />
      )}
      {calendarError && (
        <p className="text-xs text-amber-400" role="alert">
          {calendarError}
        </p>
      )}
      {!readOnly && today && (
        <MoveSheet
          move={moveSheet}
          today={today}
          onClose={() => setMoving(null)}
          onConfirm={(chosen) => moving && confirmMove(moving.to, chosen)}
        />
      )}
      <WeekStrip
        dragLabel={readOnly ? undefined : dragLabel}
        onMoveDay={readOnly ? undefined : (from, to) => setMoving({ from, to })}
        workouts={calendar}
        planned={planned}
        rest={restDays}
        noted={notedDays}
        pickAny={!readOnly}
        pickedDay={pickedDay}
        onPickPlanned={(day) => setPickedDay(pickedDay === day ? null : day)}
        details={
          pickedDay &&
          today && (
            <PickedDay
              day={pickedDay}
              today={today}
              workouts={calendar.filter((w) => w.performed_on === pickedDay)}
              plan={weekPlan(types, shownChanges, done, pickedDay)}
              onClose={() => setPickedDay(null)}
              readOnly={readOnly}
              workoutBase={workoutBase}
              workoutQuery={workoutQuery}
              types={types}
              items={dayItems(shownItems, pickedDay)}
              onRemove={removeItem}
              actions={readOnly ? undefined : dayActions(pickedDay)}
            />
          )
        }
      />
    </>
  );

  return (
    <>
      {weekCard}
      {calendarBlock}
    </>
  );
}

/** A change to the calendar, shown before it's saved. */
export type CalendarEdit =
  | { type: "remove"; id: string }
  | { type: "rest"; day: string; on: boolean }
  | { type: "note"; day: string; text: string }
  | { type: "schedule"; day: string; typeId: string | null; name: string | null; note: string | null }
  | { type: "move"; to: string; items: MoveItem[] };

function applyCalendarEdit(list: CalendarItem[], edit: CalendarEdit): CalendarItem[] {
  const temp = (day: string, kind: CalendarItem["kind"]) => `pending-${kind}-${day}-${list.length}`;
  switch (edit.type) {
    case "move":
      return moveCalendarItems(list, edit.items, edit.to, `pending-move-${list.length}`);
    case "remove":
      return list.filter((i) => i.id !== edit.id);
    case "rest": {
      // A rest day replaces the workouts scheduled on it.
      const rest = list.filter((i) => !(i.day === edit.day && (i.kind === "rest" || (edit.on && i.kind === "workout"))));
      return edit.on
        ? [...rest, { id: temp(edit.day, "rest"), day: edit.day, kind: "rest", typeId: null, name: null, note: null }]
        : rest;
    }
    case "note": {
      const text = edit.text.trim();
      const existing = list.find((i) => i.day === edit.day && i.kind === "note");
      const rest = list.filter((i) => i !== existing);
      return text
        ? [...rest, { id: existing?.id ?? temp(edit.day, "note"), day: edit.day, kind: "note", typeId: null, name: null, note: text }]
        : rest;
    }
    case "schedule":
      return [
        // A workout scheduled on a rest day makes it a workout day.
        ...list.filter((i) => !(i.day === edit.day && i.kind === "rest")),
        { id: temp(edit.day, "workout"), day: edit.day, kind: "workout", typeId: edit.typeId, name: edit.name, note: edit.note },
      ];
  }
}
