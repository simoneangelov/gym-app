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
      className="-mx-2 flex h-11 w-[calc(100%+1rem)] items-center gap-2 rounded-lg px-2 text-sm font-semibold text-accent transition hover:bg-accent/10 active:bg-accent/15"
    >
      <PlusIcon className="h-4 w-4" strokeWidth={2.5} />
      Add set
    </button>
  );
}
