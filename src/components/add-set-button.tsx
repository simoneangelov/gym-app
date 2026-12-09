"use client";

import { useOptimistic, useState, useTransition } from "react";
import { addSet } from "@/app/actions";
import { formatWeight } from "@/lib/format";
import type { WeightUnit } from "@/lib/units";
import { AddSetForm } from "./add-set-form";
import { PlusIcon } from "./icons";

/**
 * "＋ Add set" on an exercise card. When there's a previous set to go by (this workout's last
 * set, or last time's), one tap logs a set with those numbers right away, shown at once while
 * it saves; tap its weight or reps to change them. With nothing to go by, it opens an empty
 * weight × reps row that saves by itself once both are typed in.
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
  ghostBadge,
  outlined = false,
  dumbbells = false,
  hintHands,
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
  /** The new set's number badge, for the row shown while a one-tap add saves. */
  ghostBadge?: string;
  /** A full-width dashed accent box with a solid + (the main "log a set" action on a card). */
  outlined?: boolean;
  /** Dumbbells: a weight per dumbbell. */
  dumbbells?: boolean;
  /** Each dumbbell of the previous dumbbell set, in the user's unit. */
  hintHands?: number[];
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const [adding, showAdding] = useOptimistic(false);
  // Dumbbells repeat only a set that recorded each dumbbell; an older one opens the boxes.
  const canRepeat = hintWeight !== undefined && hintReps !== undefined && (!dumbbells || !!hintHands);

  const repeat = () => {
    const fd = new FormData();
    fd.set("workout_id", workoutId);
    fd.set("exercise", exercise);
    fd.set("exercise_id", exerciseId);
    if (dumbbells && hintHands) {
      fd.set("dumbbells", "1");
      fd.set("weight", String(hintHands[0]));
      fd.set("weight2", hintHands[1] === undefined ? "" : String(hintHands[1]));
    } else fd.set("weight", String(hintWeight));
    fd.set("reps", String(hintReps));
    start(async () => {
      showAdding(true);
      const result = await addSet(undefined, fd);
      if (result?.error) {
        setError(result.error);
        setOpen(true);
      }
    });
  };

  if (adding) {
    // The new set, shown in place until the saved one arrives.
    return (
      <div aria-hidden className="flex min-h-11 items-center gap-3 tabular-nums opacity-60">
        {ghostBadge && (
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-accent/12 text-xs font-bold text-accent">
            {ghostBadge}
          </span>
        )}
        <span className="flex-1 text-base">
          <span className="font-bold">
            {dumbbells && hintHands ? hintHands.map(formatWeight).join(" + ") : formatWeight(hintWeight ?? 0)}
          </span>
          <span className="text-zinc-500"> {unit}</span>
          <span className="px-1.5 text-zinc-600">×</span>
          <span className="font-bold">{hintReps}</span>
          <span className="text-zinc-500"> reps</span>
        </span>
      </div>
    );
  }

  if (open) {
    return (
      <AddSetForm
        workoutId={workoutId}
        unit={unit}
        exercise={exercise}
        exerciseId={exerciseId}
        hintReps={hintReps}
        hintWeight={hintWeight}
        error={error}
        ghostBadge={ghostBadge}
        dumbbells={dumbbells}
        hintHands={hintHands}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => (canRepeat ? repeat() : setOpen(true))}
      aria-label={`Add a set of ${exercise}`}
      className={
        outlined
          ? "flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-accent/40 bg-accent/8 px-3 text-sm font-bold text-accent transition hover:bg-accent/12 active:scale-[0.99] active:bg-accent/15"
          : `-mx-2 flex h-11 w-[calc(100%+1rem)] items-center gap-2 rounded-lg px-2 text-sm font-semibold transition hover:bg-zinc-800/30 active:bg-zinc-800/50 ${tone}`
      }
    >
      {outlined ? (
        // The inviting one: a small solid accent circle with the + (logging sets is the main job).
        <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-zinc-950 shadow-sm">
          <PlusIcon className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      ) : (
        <PlusIcon className="h-4 w-4" strokeWidth={2.5} />
      )}
      {compact ? (label ?? "Add") : "Add set"}
      {trailing && <span className="ml-auto flex min-w-0 items-center gap-1.5 text-xs font-normal">{trailing}</span>}
    </button>
  );
}
