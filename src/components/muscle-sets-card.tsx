"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { setPinnedMuscles } from "@/app/actions";
import { MUSCLES, MUSCLE_LABELS, type Muscle } from "@/lib/muscles";
import { SET_RANGE, setCount, shownMuscles, sumMuscleSets, type MuscleDay } from "@/lib/muscle-sets";
import { PICKER_SHEET, PICKER_SHEET_BODY } from "./sheet";
import { CheckIcon, PencilIcon, XIcon } from "./icons";

/**
 * Analytics → Sets per muscle: working sets each muscle got this week, against the usual
 * 10–20 a week, with last week beside it. "Edit" picks which muscles to pin; before any are
 * pinned it lists every muscle trained in the last 4 weeks.
 */
export function MuscleSetsCard({
  days,
  pinned: savedPinned,
  thisWeek,
  addDays,
}: {
  days: MuscleDay[];
  pinned: Muscle[] | null;
  /** This week's Sunday (YYYY-MM-DD) in the viewer's time zone. */
  thisWeek: string;
  addDays: (iso: string, n: number) => string;
}) {
  // Shown right away when saved from the sheet, before the page refreshes.
  const [pinned, setPinned] = useOptimistic(savedPinned);
  const [editing, setEditing] = useState(false);
  const [, start] = useTransition();

  const current = sumMuscleSets(days, thisWeek, addDays(thisWeek, 6));
  const last = sumMuscleSets(days, addDays(thisWeek, -7), addDays(thisWeek, -1));
  const recent = sumMuscleSets(days, addDays(thisWeek, -21), addDays(thisWeek, 6));
  const muscles = shownMuscles(pinned, recent);
  const scale = Math.max(SET_RANGE.high, ...muscles.map((m) => current[m] ?? 0));

  const save = (next: Muscle[]) => {
    setEditing(false);
    // If saving fails, the optimistic pick falls back to what's saved.
    start(async () => {
      setPinned(next);
      await setPinnedMuscles(next).catch(() => {});
    });
  };

  return (
    <section className="card p-4">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Sets per muscle</h2>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="-my-1 -mr-1 flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
        >
          <PencilIcon className="h-3.5 w-3.5" />
          {pinned ? "Edit" : "Pin muscles"}
        </button>
      </div>
      <p className="mb-3 text-xs text-zinc-500">
        This week · aim for {SET_RANGE.low}–{SET_RANGE.high} hard sets a week
      </p>

      {muscles.length ? (
        <ul className="space-y-3">
          {muscles.map((m) => {
            const n = current[m] ?? 0;
            const prev = last[m] ?? 0;
            const inRange = n >= SET_RANGE.low;
            return (
              <li key={m} className="flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0 truncate font-medium">{MUSCLE_LABELS[m]}</span>
                <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-zinc-800" aria-hidden>
                  {/* The 10–20 band, so it's clear at a glance where "enough" starts. */}
                  <div
                    className="absolute inset-y-0 bg-accent/15"
                    style={{ left: `${(SET_RANGE.low / scale) * 100}%`, width: `${((SET_RANGE.high - SET_RANGE.low) / scale) * 100}%` }}
                  />
                  <div
                    className={`relative h-full rounded-full transition-[width] ${inRange ? "bg-accent" : "bg-accent/60"}`}
                    style={{ width: `${Math.min(100, (n / scale) * 100)}%` }}
                  />
                </div>
                <span className="w-16 shrink-0 text-right leading-tight">
                  <span className={`block tabular-nums ${inRange ? "font-semibold text-accent" : "text-zinc-200"}`}>
                    {setCount(n)}
                    <span className="sr-only"> sets this week</span>
                  </span>
                  <span className="block text-[10px] tabular-nums text-zinc-500">{setCount(prev)} last wk</span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-zinc-400">
          {pinned ? "Pin the muscles you want to track." : "Log some sets and each muscle's weekly sets show up here."}
        </p>
      )}

      <p className="mt-4 text-[11px] leading-snug text-zinc-500">
        Warm-ups don&apos;t count. An exercise&apos;s second muscle counts as half a set. Muscles come from each
        exercise&apos;s tags, or a guess from its name.
      </p>

      <PinSheet open={editing} pinned={pinned ?? muscles} current={current} onClose={() => setEditing(false)} onSave={save} />
    </section>
  );
}

/** The picker sheet, but only as tall as the muscle list. */
const PIN_SHEET = PICKER_SHEET.replace("h-[90dvh] ", "");

function PinSheet({
  open,
  pinned,
  current,
  onClose,
  onSave,
}: {
  open: boolean;
  pinned: Muscle[];
  current: Partial<Record<Muscle, number>>;
  onClose: () => void;
  onSave: (muscles: Muscle[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<Set<Muscle>>(new Set(pinned));

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setPicked(new Set(pinned));
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open, pinned]);

  const toggle = (m: Muscle) =>
    setPicked((p) => {
      const next = new Set(p);
      if (next.has(m)) next.delete(m);
      else next.add(m);
      return next;
    });

  return (
    <dialog
      ref={dialog}
      aria-label="Pin muscles"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={PIN_SHEET}
    >
      {open && (
        <div className={PICKER_SHEET_BODY}>
          <div className="mb-1 flex items-start justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight">Pin muscles</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
          <p className="mb-4 text-sm text-zinc-400">Pick the muscles you want to track each week.</p>

          <ul className="no-scrollbar -mx-1 grid min-h-0 grid-cols-2 gap-2 overflow-y-auto px-1 pb-1">
            {MUSCLES.map((m) => {
              const on = picked.has(m);
              const n = current[m] ?? 0;
              return (
                <li key={m}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(m)}
                    className={`flex w-full items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-sm transition active:scale-[0.98] ${
                      on ? "border-accent bg-accent/10 font-medium" : "border-zinc-800 text-zinc-300 hover:border-zinc-700"
                    }`}
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                        on ? "border-accent bg-accent text-bg" : "border-zinc-700"
                      }`}
                      aria-hidden
                    >
                      {on && <CheckIcon className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{MUSCLE_LABELS[m]}</span>
                    {n > 0 && <span className="shrink-0 text-xs tabular-nums text-zinc-500">{setCount(n)}</span>}
                  </button>
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={() => onSave(MUSCLES.filter((m) => picked.has(m)))}
            className="btn-primary mt-4 h-12 w-full shrink-0 text-base"
          >
            Done
          </button>
        </div>
      )}
    </dialog>
  );
}
