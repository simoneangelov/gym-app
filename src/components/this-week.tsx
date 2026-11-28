"use client";

import { useOptimistic, useState, useSyncExternalStore, useTransition } from "react";
import { planWorkout } from "@/app/actions";
import { localISODate, weekDays } from "@/lib/format";
import {
  DAY_LETTERS,
  cleanDays,
  weekPlan,
  weekdayOf,
  type DoneWorkout,
  type PlanChange,
  type PlanItem,
} from "@/lib/schedule";
import type { MemberWorkout, WorkoutType } from "@/lib/supabase/server";
import { progressMessage } from "@/lib/this-week";
import { CheckIcon } from "./icons";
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
function Ring({ done, total }: { done: number; total: number }) {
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

/** When a planned workout is (or was) on, for its row: "Done Thu", "Today", "Missed Mon", "Sat", "Any day", "Skipped". */
function whenLabel(item: PlanItem, today: string) {
  if (item.doneOn) return item.doneOn === today ? "Done today" : `Done ${weekdayOf(item.doneOn, true)}`;
  if (item.skipped) return "Skipped";
  if (!item.plannedOn) return "Any day";
  if (item.plannedOn === today) return "Today";
  if (item.plannedOn < today) return `Missed ${weekdayOf(item.plannedOn, true)}`;
  return weekdayOf(item.plannedOn, true);
}

/**
 * One planned workout in This week. Tap one that isn't done to move it to another day this
 * week (today or later), skip it this week, or put it back on its usual day.
 */
function PlanRow({
  item,
  today,
  week,
  open,
  onToggle,
  onPlan,
}: {
  item: PlanItem;
  today: string;
  week: string[];
  open: boolean;
  onToggle: () => void;
  onPlan: (plannedOn: string | null | "reset") => void;
}) {
  const label = whenLabel(item, today);
  const changed = item.skipped || item.plannedOn !== item.defaultOn;
  const isToday = !item.doneOn && item.plannedOn === today;
  const missed = !item.doneOn && !item.skipped && !!item.plannedOn && item.plannedOn < today;

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        disabled={!!item.doneOn}
        aria-expanded={open}
        className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition ${
          item.doneOn
            ? "bg-accent/15 font-semibold"
            : isToday
              ? "border border-accent/60 bg-accent/10 font-semibold"
              : item.skipped
                ? "text-zinc-500"
                : "border border-dashed border-zinc-700 text-zinc-300 hover:border-zinc-500"
        }`}
      >
        {item.doneOn ? (
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-zinc-950">
            <CheckIcon className="h-3 w-3" strokeWidth={3.5} />
          </span>
        ) : (
          <span className={`h-5 w-5 shrink-0 rounded-full border-2 ${isToday ? "border-accent" : "border-zinc-700"}`} />
        )}
        <span className={`min-w-0 flex-1 truncate ${item.skipped ? "line-through" : ""}`}>{item.name}</span>
        <span
          className={`shrink-0 text-xs ${
            isToday ? "font-bold text-accent" : missed ? "font-semibold text-amber-400" : "font-normal text-zinc-500"
          }`}
        >
          {label}
        </span>
      </button>

      {open && !item.doneOn && (
        <div className="mt-2 mb-1 space-y-2 px-1">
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
  calendar,
  others,
}: {
  types: WorkoutType[];
  changes: PlanChange[];
  /** Finished split workouts of the last week or so. */
  done: DoneWorkout[];
  /** The calendar's workouts. */
  calendar: { id: string; name: string; performed_on: string; ongoing?: boolean }[];
  others?: MemberWorkout[];
}) {
  const today = useSyncExternalStore(noop, () => localISODate(new Date()), () => null);
  const [shownChanges, applyChange] = useOptimistic(changes, (list, change: PlanChange & { reset?: boolean }) => [
    ...list.filter((c) => !(c.typeId === change.typeId && c.weekStart === change.weekStart && c.slot === change.slot)),
    ...(change.reset ? [] : [change]),
  ]);
  const [, start] = useTransition();
  const [openKey, setOpenKey] = useState<string | null>(null);

  const plan = today && types.length ? weekPlan(types, shownChanges, done, today) : null;
  const items = plan?.items ?? [];
  const counted = items.filter((i) => !i.skipped || i.doneOn);
  const doneCount = counted.filter((i) => i.doneOn).length;
  const lastDone = counted.map((i) => i.doneOn ?? "").sort().at(-1);
  const progress = { total: counted.length, done: doneCount, left: counted.length - doneCount, lastToday: lastDone === today };
  const leftNames = [...new Set(counted.filter((i) => !i.doneOn).map((i) => i.name))];
  const message = plan ? progressMessage({ ...progress, leftIds: [] }, leftNames) : null;
  const complete = !!plan && progress.total > 0 && progress.left === 0;

  // Days to mark on the calendar: what's still planned this week, then the usual days ahead.
  const planned: Record<string, string[]> = {};
  if (today && plan) {
    for (const i of items) {
      if (!i.doneOn && !i.skipped && i.plannedOn && i.plannedOn >= today) (planned[i.plannedOn] ??= []).push(i.name);
    }
    for (let w = 1; w <= 5; w++) {
      const [y, m, d] = plan.weekStart.split("-").map(Number);
      const days = weekDays(localISODate(new Date(y, m - 1, d + 7 * w)));
      for (const t of types) for (const day of cleanDays(t.days)) (planned[days[day]] ??= []).push(t.name);
    }
  }

  function onPlan(item: PlanItem, plannedOn: string | null | "reset") {
    if (!plan) return;
    setOpenKey(null);
    const change = { typeId: item.typeId, weekStart: plan.weekStart, slot: item.slot };
    start(async () => {
      applyChange({ ...change, plannedOn: plannedOn === "reset" ? null : plannedOn, reset: plannedOn === "reset" });
      await planWorkout({ ...change, plannedOn });
    });
  }

  return (
    <>
      {types.length > 0 && (
        <section
          aria-label="This week"
          className={`rounded-3xl border p-4 ${complete ? "border-accent/50 bg-accent/15" : "border-accent/20 bg-accent/8"}`}
        >
          <div
            className="flex items-center gap-4"
            role="status"
            aria-label={plan ? `${progress.done} of ${progress.total} workouts done this week` : undefined}
          >
            <Ring done={progress.done} total={plan ? progress.total : types.reduce((n, t) => n + t.per_week, 0)} />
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
              {items.map((item) => {
                const key = `${item.typeId}:${item.slot}`;
                return (
                  <PlanRow
                    key={key}
                    item={item}
                    today={today!}
                    week={weekDays(today!)}
                    open={openKey === key}
                    onToggle={() => setOpenKey(openKey === key ? null : key)}
                    onPlan={(plannedOn) => onPlan(item, plannedOn)}
                  />
                );
              })}
            </ul>
          )}
        </section>
      )}

      <WeekStrip workouts={calendar} others={others} planned={planned} />
    </>
  );
}
