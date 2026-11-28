"use client";

import { useState } from "react";
import { addWorkoutType, updateWorkoutType } from "@/app/actions";
import { ChevronDownIcon, PlusIcon } from "@/components/icons";
import { Removable } from "@/components/removable";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import type { WorkoutType } from "@/lib/supabase/server";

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

/** One workout in the split: tap it to open its page (template, rename, delete). */
function SplitRow({ type, exerciseCount }: { type: WorkoutType; exerciseCount: number }) {
  return (
    <li>
      <Link
        href={`/settings/split/${type.id}`}
        className="-mx-2 flex min-h-14 items-center gap-2 rounded-xl px-2 transition hover:bg-zinc-800/30 active:bg-zinc-800/50"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{type.name}</span>
          <span className="block text-xs text-zinc-500">
            {type.per_week}× / week · {exerciseCount} exercise{exerciseCount === 1 ? "" : "s"}
          </span>
        </span>
        <ChevronDownIcon className="h-4 w-4 shrink-0 -rotate-90 text-zinc-500" />
      </Link>
    </li>
  );
}

/**
 * The Settings card for the training split: header with the weekly total and a + button
 * that adds a blank row at the bottom, then one row per workout type, each opening its page.
 */
export function SplitEditor({
  types,
  exerciseCounts = {},
}: {
  types: WorkoutType[];
  /** How many template exercises each workout type has. */
  exerciseCounts?: Record<string, number>;
}) {
  const [adding, setAdding] = useState(types.length === 0);
  const total = types.reduce((n, t) => n + t.per_week, 0);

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

      {(types.length > 0 || adding) && (
        <ul className="mt-2 divide-y divide-zinc-800/80">
          {types.map((t) => (
            <Removable key={t.id}>
              <SplitRow type={t} exerciseCount={exerciseCounts[t.id] ?? 0} />
            </Removable>
          ))}
          {adding && <SplitRowForm onDone={() => setAdding(false)} />}
        </ul>
      )}
    </div>
  );
}
