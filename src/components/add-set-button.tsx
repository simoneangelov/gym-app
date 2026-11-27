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
  trailing,
  tone = "text-accent",
}: {
  workoutId: string;
  unit: WeightUnit;
  exercise: string;
  exerciseId: string;
  hintReps?: number;
  /** In the user's unit. */
  hintWeight?: number;
  /** "＋ <label>" (a superset card's empty slot) instead of "＋ Add set". */
  compact?: boolean;
  /** The button's text when compact (default "Add"). */
  label?: React.ReactNode;
  /** Shown at the end of the button, e.g. which superset exercise the slot is for. */
  trailing?: React.ReactNode;
  /** Text color class, e.g. a superset exercise's color. */
  tone?: string;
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
      className={`-mx-2 flex h-11 w-[calc(100%+1rem)] items-center gap-2 rounded-lg px-2 text-sm font-semibold transition hover:bg-zinc-800/30 active:bg-zinc-800/50 ${tone}`}
    >
      <PlusIcon className="h-4 w-4" strokeWidth={2.5} />
      {compact ? (label ?? "Add") : "Add set"}
      {trailing && <span className="ml-auto flex min-w-0 items-center gap-1.5 text-xs font-normal">{trailing}</span>}
    </button>
  );
}
