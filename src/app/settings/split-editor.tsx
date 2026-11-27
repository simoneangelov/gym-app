"use client";

import { useActionState, useState } from "react";
import { addWorkoutType, deleteWorkoutType, updateWorkoutType } from "@/app/actions";
import { PencilIcon, TrashIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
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

/** One workout in the split: name and times per week, with Edit (pencil) and Delete (trash). */
function SplitRow({ type }: { type: WorkoutType }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="py-3">
        <form
          action={async (fd) => {
            await updateWorkoutType(fd);
            setEditing(false);
          }}
          className="space-y-2"
        >
          <input type="hidden" name="id" value={type.id} />
          <div className="flex gap-2">
            <input
              name="type_name"
              defaultValue={type.name}
              required
              maxLength={40}
              autoFocus
              autoComplete="off"
              autoCapitalize="words"
              aria-label="Workout name"
              className="field"
            />
            <PerWeekSelect defaultValue={type.per_week} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost">
              Cancel
            </button>
            <SubmitButton className="btn-primary" pendingText="Saving…">
              Save
            </SubmitButton>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex min-h-14 items-center gap-1">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{type.name}</p>
        <p className="text-xs text-zinc-500">{type.per_week}× / week</p>
      </div>
      <button
        type="button"
        onClick={() => setEditing(true)}
        aria-label={`Edit ${type.name}`}
        className="grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:text-zinc-100 active:scale-95 active:bg-zinc-800"
      >
        <PencilIcon className="h-[18px] w-[18px]" />
      </button>
      <form action={deleteWorkoutType}>
        <input type="hidden" name="id" value={type.id} />
        <SubmitButton
          className="grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:text-red-400 active:scale-95 active:bg-zinc-800"
          confirmText={`Delete ${type.name} from your split? Workouts you already logged keep their name.`}
          aria-label={`Delete ${type.name}`}
        >
          <TrashIcon className="h-[18px] w-[18px]" />
        </SubmitButton>
      </form>
    </li>
  );
}

/** The training split: workout types and how many times a week each is planned. */
export function SplitEditor({ types }: { types: WorkoutType[] }) {
  const [state, action, pending] = useActionState(addWorkoutType, undefined);
  const [name, setName] = useState("");
  // Clear the box once an add succeeds (adjusting state during render, as React recommends).
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.message) setName("");
  }

  return (
    <div className="space-y-4">
      {types.length > 0 && (
        <ul className="divide-y divide-zinc-800/80">
          {types.map((t) => (
            <SplitRow key={t.id} type={t} />
          ))}
        </ul>
      )}

      <form action={action} className="space-y-2">
        <div className="flex gap-2">
          <input
            name="type_name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Lower body"
            maxLength={40}
            autoComplete="off"
            autoCapitalize="words"
            aria-label="Workout name"
            className="field"
          />
          <PerWeekSelect defaultValue={1} />
        </div>
        <button className="btn-primary w-full" disabled={pending || !name.trim()}>
          {pending ? "Adding…" : "Add to split"}
        </button>
        {state?.error && <p className="text-sm text-amber-400">{state.error}</p>}
      </form>
    </div>
  );
}
