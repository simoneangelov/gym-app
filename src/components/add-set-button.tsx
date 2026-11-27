"use client";

import { useState } from "react";
import type { WeightUnit } from "@/lib/units";
import { AddSetForm } from "./add-set-form";
import { PlusIcon } from "./icons";

/**
 * "＋ Add set" at the bottom of an exercise card. Opens an empty weight × reps row that saves
 * by itself once both are typed in. The previous set's numbers (or last time's, for a fresh
 * card) show faded in the boxes as a hint.
 */
export function AddSetButton({
  workoutId,
  unit,
  exercise,
  exerciseId,
  hintReps,
  hintWeight,
}: {
  workoutId: string;
  unit: WeightUnit;
  exercise: string;
  exerciseId: string;
  hintReps?: number;
  /** In the user's unit. */
  hintWeight?: number;
}) {
  const [open, setOpen] = useState(false);

  if (open) {
    return (
      <AddSetForm
        workoutId={workoutId}
        unit={unit}
        exercise={exercise}
        exerciseId={exerciseId}
        hintReps={hintReps}
        hintWeight={hintWeight}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={`Add a set of ${exercise}`}
      className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-700 text-sm font-semibold text-zinc-400 transition hover:text-zinc-100 active:scale-[0.98]"
    >
      <PlusIcon className="h-5 w-5" strokeWidth={2.5} />
      Add set
    </button>
  );
}
