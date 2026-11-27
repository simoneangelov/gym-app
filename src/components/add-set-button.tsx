"use client";

import { useState, useTransition } from "react";
import { addSet } from "@/app/actions";
import type { WeightUnit } from "@/lib/units";
import { AddSetForm } from "./add-set-form";
import { PlusIcon } from "./icons";

/**
 * "＋ Add set" at the bottom of an exercise card. One tap logs a copy of the previous set
 * (or of last time's, for a fresh card); tap the new set to change it. With nothing to copy
 * (a brand-new exercise), it opens the weight and reps form instead.
 */
export function AddSetButton({
  workoutId,
  unit,
  exercise,
  exerciseId,
  defaultReps,
  defaultWeight,
}: {
  workoutId: string;
  unit: WeightUnit;
  exercise: string;
  exerciseId: string;
  defaultReps?: number;
  /** In the user's unit. */
  defaultWeight?: number;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const canCopy = defaultReps !== undefined;

  if (open) {
    return (
      <AddSetForm
        workoutId={workoutId}
        unit={unit}
        exercise={exercise}
        exerciseId={exerciseId}
        defaultReps={defaultReps}
        defaultWeight={defaultWeight}
      />
    );
  }

  const add = () => {
    if (!canCopy) return setOpen(true);
    setError(null);
    const fd = new FormData();
    fd.set("workout_id", workoutId);
    fd.set("exercise", exercise);
    fd.set("exercise_id", exerciseId);
    fd.set("reps", String(defaultReps));
    fd.set("weight", String(defaultWeight ?? 0));
    start(async () => {
      const result = await addSet(undefined, fd);
      if (result?.error) setError(result.error);
    });
  };

  return (
    <div>
      <button
        type="button"
        onClick={add}
        disabled={pending}
        aria-label={`Add a set of ${exercise}`}
        className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-700 text-sm font-semibold text-zinc-400 transition hover:text-zinc-100 active:scale-[0.98] disabled:opacity-60"
      >
        <PlusIcon className="h-5 w-5" strokeWidth={2.5} />
        {pending ? "Adding…" : "Add set"}
      </button>
      {error && <p className="mt-2 text-sm text-amber-400">{error}</p>}
    </div>
  );
}
