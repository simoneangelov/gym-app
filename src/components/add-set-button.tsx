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
  compact = false,
  label,
}: {
  workoutId: string;
  unit: WeightUnit;
  exercise: string;
  exerciseId: string;
  hintReps?: number;
  /** In the user's unit. */
  hintWeight?: number;
  /** A small "＋ Add" (a superset card's empty slot) instead of the full-width "＋ Add set". */
  compact?: boolean;
  /** The button's text when compact (default "Add"). */
  label?: string;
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
      className={`flex items-center gap-2 rounded-lg text-sm font-semibold text-accent transition hover:bg-accent/10 active:bg-accent/15 ${
        compact ? "-ml-2 h-11 px-2" : "-mx-2 h-11 w-[calc(100%+1rem)] px-2"
      }`}
    >
      <PlusIcon className="h-4 w-4" strokeWidth={2.5} />
      {compact ? (label ?? "Add") : "Add set"}
    </button>
  );
}
