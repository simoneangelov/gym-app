"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { addWorkoutType, reorderWorkoutTypes, updateWorkoutType } from "@/app/actions";
import { ChevronDownIcon, GripIcon, PlusIcon } from "@/components/icons";
import { Removable } from "@/components/removable";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import type { WorkoutType } from "@/lib/supabase/server";
import { DAY_SHORT, cleanDays } from "@/lib/schedule";

const PER_WEEK = [1, 2, 3, 4, 5, 6, 7];

function PerWeekSelect({ defaultValue }: { defaultValue: number }) {
  return (
    <select
      name="per_week"
      defaultValue={String(defaultValue)}
      aria-label="Times per week"
      className="field w-24 shrink-0 px-2"
    >
      {PER_WEEK.map((n) => (
        <option key={n} value={n}>
          {n}× / wk
        </option>
      ))}
    </select>
  );
}

/** Name + times-per-week form, used both to edit a row and to fill in a new one. */
function SplitRowForm({
  type,
  onDone,
}: {
  type?: WorkoutType;
  onDone: () => void;
}) {
  const [error, setError] = useState<string | null>(null);

  return (
    <li className="py-3">
      <form
        action={async (fd) => {
          if (type) {
            await updateWorkoutType(fd);
            return onDone();
          }
          const result = await addWorkoutType(undefined, fd);
          if (result?.error) setError(result.error);
          else onDone();
        }}
        className="space-y-2"
      >
        {type && <input type="hidden" name="id" value={type.id} />}
        <div className="flex gap-2">
          <input
            name="type_name"
            defaultValue={type?.name}
            placeholder="e.g. Lower body"
            required
            maxLength={40}
            autoFocus
            autoComplete="off"
            autoCapitalize="words"
            aria-label="Workout name"
            className="field"
          />
          <PerWeekSelect defaultValue={type?.per_week ?? 1} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onDone} className="btn-ghost">
            Cancel
          </button>
          <SubmitButton className="btn-primary" pendingText={type ? "Saving…" : "Adding…"}>
            {type ? "Save" : "Add"}
          </SubmitButton>
        </div>
        {error && <p className="text-sm text-amber-400">{error}</p>}
      </form>
    </li>
  );
}

/**
 * One workout in the split: drag the handle to move it up or down, tap the rest to open its
 * page (template, days, rename, delete).
 */
function SplitRow({
  type,
  index,
  dragging,
  onGrab,
}: {
  type: WorkoutType;
  index: number;
  dragging: boolean;
  onGrab: (e: React.PointerEvent<HTMLButtonElement>) => void;
}) {
  return (
    <div
      className={`-mx-2 flex items-center rounded-xl transition-shadow ${
        dragging ? "bg-zinc-900 shadow-lg shadow-black/30 ring-1 ring-accent" : ""
      }`}
    >
      {/* Drag handle: touch-action none so dragging doesn't scroll the page. */}
      <button
        type="button"
        aria-label={`Drag to reorder ${type.name}`}
        onPointerDown={onGrab}
        className="grid h-14 w-9 shrink-0 cursor-grab touch-none place-items-center text-zinc-600 active:cursor-grabbing"
      >
        <GripIcon className="h-5 w-5" />
      </button>
      <span aria-hidden className="w-5 shrink-0 text-xs font-bold tabular-nums text-zinc-600">
        {index + 1}
      </span>
      <Link
        href={`/settings/split/${type.id}`}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-xl pr-2 transition hover:bg-zinc-800/30 active:bg-zinc-800/50"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{type.name}</span>
          <span className="block text-xs text-zinc-500">
            {type.days?.length ? cleanDays(type.days).map((d) => DAY_SHORT[d]).join(" · ") : `${type.per_week}× / week`}
          </span>
        </span>
        <ChevronDownIcon className="h-4 w-4 shrink-0 -rotate-90 text-zinc-500" />
      </Link>
    </div>
  );
}

/**
 * The Settings card for the training split: header with the weekly total and a + button
 * that adds a blank row at the bottom, then one row per workout type, each opening its page.
 * Top to bottom is the order you do them in the week; drag a row's handle to change it.
 * `footer`: the "Do them in order" switch.
 */
export function SplitEditor({ types: initial, footer }: { types: WorkoutType[]; footer?: React.ReactNode }) {
  const [adding, setAdding] = useState(initial.length === 0);
  // Local order while dragging; reset whenever the server sends a new list.
  const [types, setTypes] = useState(initial);
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setTypes(initial);
  }
  const total = types.reduce((n, t) => n + t.per_week, 0);
  const [, start] = useTransition();
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  // The same, readable right away in the pointer handlers (state lags a render behind).
  const dragRef = useRef<number | null>(null);
  const typesRef = useRef(types);
  useEffect(() => {
    typesRef.current = types;
  }, [types]);
  const startDrag = (i: number | null) => {
    dragRef.current = i;
    setDragging(i);
  };

  // As the finger passes another row's middle, they swap.
  const onDragMove = (e: React.PointerEvent) => {
    const from = dragRef.current;
    if (from === null) return;
    let target = from;
    rowRefs.current.forEach((el, i) => {
      if (!el || i === from) return;
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      if (i < from && e.clientY < mid) target = Math.min(target, i);
      if (i > from && e.clientY > mid) target = Math.max(target, i);
    });
    if (target !== from) {
      const next = [...typesRef.current];
      const [moved] = next.splice(from, 1);
      next.splice(target, 0, moved);
      typesRef.current = next;
      setTypes(next);
      startDrag(target);
    }
  };
  const onDragEnd = () => {
    if (dragRef.current === null) return;
    startDrag(null);
    const ids = typesRef.current.map((t) => t.id);
    if (ids.join() !== initial.map((t) => t.id).join()) start(() => reorderWorkoutTypes(ids));
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Your split</h2>
          <p className="mt-0.5 text-sm text-zinc-400">
            {types.length ? `${total} workout${total === 1 ? "" : "s"} a week` : "The workouts you do each week"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAdding(true)}
          disabled={adding}
          aria-label="Add a workout to your split"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-zinc-950 shadow-sm transition active:scale-95 disabled:opacity-40"
        >
          <PlusIcon className="h-5 w-5" strokeWidth={2.5} />
        </button>
      </div>

      {types.length > 1 && (
        <p className="mt-2 text-xs text-zinc-500">
          Top to bottom is the order you do them in the week, even on days you haven&apos;t picked. Drag{" "}
          <GripIcon className="inline h-3.5 w-3.5 align-[-2px]" /> to reorder.
        </p>
      )}

      {(types.length > 0 || adding) && (
        <ul
          className="mt-2 divide-y divide-zinc-800/80"
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          {types.map((t, i) => (
            <li
              key={t.id}
              ref={(el) => {
                rowRefs.current[i] = el;
              }}
            >
              <Removable>
                <SplitRow
                  type={t}
                  index={i}
                  dragging={dragging === i}
                  onGrab={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    startDrag(i);
                  }}
                />
              </Removable>
            </li>
          ))}
          {adding && <SplitRowForm onDone={() => setAdding(false)} />}
        </ul>
      )}

      {types.length > 1 && footer && <div className="mt-3 border-t border-zinc-800/80 pt-3">{footer}</div>}
    </div>
  );
}
