"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { setPinnedMuscles } from "@/app/actions";
import { isPart, muscleChipLabel, muscleLabel, rootOf, sortMuscles, type Muscle } from "@/lib/muscles";
import { partChoices, rootChoices, useCustomMuscles } from "./muscle-chips";
import Link from "next/link";
import {
  SET_RANGE,
  muscleBreakdown,
  setCount,
  shownMuscles,
  sumMuscleSets,
  type MuscleEntry,
} from "@/lib/muscle-sets";
import { PICKER_SHEET, PICKER_SHEET_BODY } from "./sheet";
import { CheckIcon, ChevronLeftIcon, PencilIcon, XIcon } from "./icons";

/** The picker sheet, but only as tall as what's in it. */
const AUTO_SHEET = PICKER_SHEET.replace("h-[90dvh] ", "");

/**
 * Analytics → Sets per muscle: working sets each muscle got this week, against the usual
 * 10–20 a week, with last week beside it. "Edit" picks which muscles to pin; before any are
 * pinned it lists every muscle trained in the last 4 weeks. Tapping a muscle shows the
 * exercises behind its number, a week at a time.
 */
export function MuscleSetsCard({
  entries,
  pinned: savedPinned,
  thisWeek,
  addDays,
}: {
  entries: MuscleEntry[];
  pinned: Muscle[] | null;
  /** This week's Sunday (YYYY-MM-DD) in the viewer's time zone. */
  thisWeek: string;
  addDays: (iso: string, n: number) => string;
}) {
  // Shown right away when saved from the sheet, before the page refreshes.
  const [pinned, setPinned] = useOptimistic(savedPinned);
  const [editing, setEditing] = useState(false);
  const [detail, setDetail] = useState<Muscle | null>(null);
  const [, start] = useTransition();

  const current = sumMuscleSets(entries, thisWeek, addDays(thisWeek, 6));
  const last = sumMuscleSets(entries, addDays(thisWeek, -7), addDays(thisWeek, -1));
  const recent = sumMuscleSets(entries, addDays(thisWeek, -21), addDays(thisWeek, 6));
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
        This week · aim for {SET_RANGE.low}–{SET_RANGE.high} hard sets · tap for details
      </p>

      {muscles.length ? (
        <ul className="space-y-1">
          {muscles.map((m) => {
            const n = current[m] ?? 0;
            const prev = last[m] ?? 0;
            const inRange = n >= SET_RANGE.low;
            return (
              <li key={m}>
                <button
                  type="button"
                  onClick={() => setDetail(m)}
                  className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm transition hover:bg-zinc-800/60 active:scale-[0.99]"
                >
                  {isPart(m) && muscles.includes(rootOf(m)) ? (
                    // A part right under its muscle: indented, short name.
                    <span className="w-24 shrink-0 truncate pl-3 text-zinc-400">{muscleChipLabel(m)}</span>
                  ) : (
                    <span className="w-24 shrink-0 truncate font-medium">{muscleLabel(m)}</span>
                  )}
                  <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-zinc-800" aria-hidden>
                    {/* The 10–20 band, so it's clear at a glance where "enough" starts. */}
                    <span
                      className="absolute inset-y-0 bg-accent/15"
                      style={{ left: `${(SET_RANGE.low / scale) * 100}%`, width: `${((SET_RANGE.high - SET_RANGE.low) / scale) * 100}%` }}
                    />
                    <span
                      className={`relative block h-full rounded-full transition-[width] ${inRange ? "bg-accent" : "bg-accent/60"}`}
                      style={{ width: `${Math.min(100, (n / scale) * 100)}%` }}
                    />
                  </span>
                  <span className="w-16 shrink-0 text-right leading-tight">
                    <span className={`block tabular-nums ${inRange ? "font-semibold text-accent" : "text-zinc-200"}`}>
                      {setCount(n)}
                      <span className="sr-only"> sets this week</span>
                    </span>
                    <span className="block text-[10px] tabular-nums text-zinc-500">{setCount(prev)} last wk</span>
                  </span>
                </button>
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
        Warm-ups don&apos;t count. An exercise&apos;s main muscle counts as a full set, its others as half. Muscles
        come from each exercise&apos;s tags, or a guess from its name. Parts (like side delts) count toward their muscle too.
      </p>

      <MuscleSheet
        muscle={detail}
        entries={entries}
        thisWeek={thisWeek}
        addDays={addDays}
        onClose={() => setDetail(null)}
      />
      <PinSheet
        open={editing}
        pinned={pinned ?? muscles}
        current={current}
        seen={entries.flatMap((e) => e.muscles)}
        onClose={() => setEditing(false)}
        onSave={save}
      />
    </section>
  );
}

function PinSheet({
  open,
  pinned,
  current,
  seen,
  onClose,
  onSave,
}: {
  open: boolean;
  pinned: Muscle[];
  current: Record<string, number>;
  /** Muscles and parts on exercises you've logged, so they can be pinned too. */
  seen: string[];
  onClose: () => void;
  onSave: (muscles: Muscle[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<Set<Muscle>>(new Set(pinned));
  const [mine] = useCustomMuscles();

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

  const extra = [...seen, ...pinned];

  return (
    <dialog
      ref={dialog}
      aria-label="Pin muscles"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={AUTO_SHEET}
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
          <p className="mb-4 text-sm text-zinc-400">Pick the muscles, or parts of them, you want to track each week.</p>

          <ul className="no-scrollbar -mx-1 min-h-0 space-y-2 overflow-y-auto px-1 pb-1">
            {rootChoices(mine, extra).map((m) => {
              const on = picked.has(m);
              const n = current[m] ?? 0;
              const parts = partChoices(m, mine, extra);
              return (
                <li key={m} className={`rounded-2xl border transition ${on ? "border-accent bg-accent/10" : "border-zinc-800"}`}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(m)}
                    className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm active:scale-[0.99] ${on ? "font-medium" : "text-zinc-300"}`}
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                        on ? "border-accent bg-accent text-bg" : "border-zinc-700"
                      }`}
                      aria-hidden
                    >
                      {on && <CheckIcon className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{muscleLabel(m)}</span>
                    {n > 0 && <span className="shrink-0 text-xs tabular-nums text-zinc-500">{setCount(n)}</span>}
                  </button>
                  {parts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pl-10" role="group" aria-label={`Parts of ${muscleLabel(m)}`}>
                      {parts.map((p) => {
                        const pOn = picked.has(p);
                        const pn = current[p] ?? 0;
                        return (
                          <button
                            key={p}
                            type="button"
                            aria-pressed={pOn}
                            onClick={() => toggle(p)}
                            className={`rounded-full border px-2.5 py-1 text-[13px] transition active:scale-95 ${
                              pOn ? "border-accent bg-accent text-zinc-950" : "border-zinc-800 text-zinc-400 hover:text-zinc-100"
                            }`}
                          >
                            {muscleChipLabel(p)}
                            {pn > 0 && <span className="ml-1 tabular-nums opacity-70">{setCount(pn)}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={() => onSave(sortMuscles(picked))}
            className="btn-primary mt-4 h-12 w-full shrink-0 text-base"
          >
            Done
          </button>
        </div>
      )}
    </dialog>
  );
}

function parse(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
const shortDate = (iso: string) => parse(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const weekday = (iso: string) => parse(iso).toLocaleDateString(undefined, { weekday: "short" });

/**
 * One muscle's week: its total and the exercises that made it up (sets, days, and whether
 * they count half). Arrows step back through earlier weeks.
 */
function MuscleSheet({
  muscle,
  entries,
  thisWeek,
  addDays,
  onClose,
}: {
  muscle: Muscle | null;
  entries: MuscleEntry[];
  thisWeek: string;
  addDays: (iso: string, n: number) => string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Weeks back from this one: 0 = this week, 1 = last week, …
  const [back, setBack] = useState(0);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (muscle && !d.open) {
      setBack(0);
      d.showModal();
    }
    if (!muscle && d.open) d.close();
  }, [muscle]);

  const from = addDays(thisWeek, -7 * back);
  const to = addDays(from, 6);
  const rows = muscle ? muscleBreakdown(entries, muscle, from, to) : [];
  // For a whole muscle: how its sets split over the parts picked on its exercises.
  const week = muscle && !isPart(muscle) ? sumMuscleSets(entries, from, to) : {};
  const parts = sortMuscles(Object.keys(week).filter((k) => isPart(k) && rootOf(k) === muscle && week[k] > 0));
  const total = rows.reduce((n, r) => n + r.counted, 0);
  // Nothing logged before this week: no point going further back.
  const earliest = entries[0]?.date;
  const canGoBack = !!earliest && earliest < from;
  const weekLabel = back === 0 ? "This week" : back === 1 ? "Last week" : `Week of ${shortDate(from)}`;
  const inRange = total >= SET_RANGE.low;
  const scale = Math.max(SET_RANGE.high, total);

  const arrow =
    "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-zinc-800 text-zinc-300 transition hover:bg-zinc-800 active:scale-95 disabled:pointer-events-none disabled:opacity-30";

  return (
    <dialog
      ref={dialog}
      aria-label={muscle ? `${muscleLabel(muscle)} sets` : "Muscle sets"}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={AUTO_SHEET}
    >
      {muscle && (
        <div className={PICKER_SHEET_BODY}>
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight">{muscleLabel(muscle)}</h2>
              {isPart(muscle) && <p className="text-xs text-zinc-500">Part of {muscleLabel(rootOf(muscle))}</p>}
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

          <div className="mb-4 flex items-center gap-3">
            <button type="button" onClick={() => setBack((b) => b + 1)} disabled={!canGoBack} aria-label="Earlier week" className={arrow}>
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1 text-center" aria-live="polite">
              <div className="text-sm font-semibold">{weekLabel}</div>
              <div className="text-xs text-zinc-500">
                {shortDate(from)} – {shortDate(to)}
              </div>
            </div>
            <button type="button" onClick={() => setBack((b) => b - 1)} disabled={back === 0} aria-label="Later week" className={arrow}>
              <ChevronLeftIcon className="h-5 w-5 rotate-180" />
            </button>
          </div>

          <div className="mb-4">
            <p className="mb-2 text-sm text-zinc-400">
              <span className={`text-3xl font-bold tabular-nums ${inRange ? "text-accent" : "text-zinc-100"}`}>{setCount(total)}</span>{" "}
              set{total === 1 ? "" : "s"} · aim for {SET_RANGE.low}–{SET_RANGE.high}
            </p>
            <div className="relative h-2 overflow-hidden rounded-full bg-zinc-800" aria-hidden>
              <div
                className="absolute inset-y-0 bg-accent/15"
                style={{ left: `${(SET_RANGE.low / scale) * 100}%`, width: `${((SET_RANGE.high - SET_RANGE.low) / scale) * 100}%` }}
              />
              <div
                className={`relative h-full rounded-full ${inRange ? "bg-accent" : "bg-accent/60"}`}
                style={{ width: `${Math.min(100, (total / scale) * 100)}%` }}
              />
            </div>
          </div>

          {parts.length > 0 && (
            <div className="-mt-1 mb-4 flex flex-wrap gap-1.5" aria-label="By part">
              {parts.map((p) => (
                <span key={p} className="rounded-full bg-zinc-800/80 px-2.5 py-1 text-xs text-zinc-300">
                  {muscleChipLabel(p)} <span className="font-semibold tabular-nums">{setCount(week[p])}</span>
                </span>
              ))}
            </div>
          )}

          {rows.length ? (
            <ul className="no-scrollbar -mx-1 min-h-0 divide-y divide-zinc-800/80 overflow-y-auto px-1">
              {rows.map((r) => (
                <li key={r.exerciseId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <Link href={`/history/exercises/${r.exerciseId}`} className="block truncate font-medium hover:text-accent">
                      {r.name}
                    </Link>
                    <div className="truncate text-xs text-zinc-500">
                      {r.dates.map(weekday).join(" · ")}
                      {r.share < 1 && " · helping muscle, counts half"}
                    </div>
                  </div>
                  <div className="shrink-0 text-right leading-tight">
                    <div className="font-semibold tabular-nums">
                      {setCount(r.counted)} set{r.counted === 1 ? "" : "s"}
                    </div>
                    {r.share < 1 && <div className="text-[11px] tabular-nums text-zinc-500">of {r.sets} done</div>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-4 text-center text-sm text-zinc-400">
              No {muscleLabel(muscle).toLowerCase()} sets {back === 0 ? "yet this week" : "this week"}.
            </p>
          )}
        </div>
      )}
    </dialog>
  );
}
