"use client";

import { useState, useTransition } from "react";
import { addSet } from "@/app/actions";
import type { WeightUnit } from "@/lib/units";
import { WeightTimesReps } from "./number-field";
import { useAutoSubmit } from "./use-auto-submit";

type Props = {
  workoutId: string;
  unit: WeightUnit;
  /** The exercise this card logs sets for. */
  exercise: string;
  exerciseId: string;
  /** Faded hints in the empty boxes (the previous set's numbers); weight in the user's unit. */
  hintReps?: number;
  hintWeight?: number;
  /** An error from a one-tap add that didn't save. */
  error?: string | null;
};

/**
 * A new set: an empty weight × reps row that saves by itself once both are filled in (no Log
 * set button). After it saves, the card shows the set and "＋ Add set" again.
 */
export function AddSetForm({ workoutId, unit, exercise, exerciseId, hintReps, hintWeight, error: initialError = null }: Props) {
  const [error, setError] = useState<string | null>(initialError);
  const [pending, start] = useTransition();
  const autoSave = useAutoSubmit((data) =>
    start(async () => {
      const result = await addSet(undefined, data);
      setError(result?.error ?? null);
    }),
  );

  return (
    <form onInput={autoSave} onSubmit={(e) => e.preventDefault()} className="space-y-2">
      <input type="hidden" name="workout_id" value={workoutId} />
      <input type="hidden" name="exercise" value={exercise} />
      <input type="hidden" name="exercise_id" value={exerciseId} />
      <WeightTimesReps unit={unit} hintWeight={hintWeight} hintReps={hintReps} autoFocus />
      {(pending || error) && (
        <p className={`text-xs ${error && !pending ? "text-amber-400" : "text-zinc-500"}`} aria-live="polite">
          {pending ? "Saving…" : error}
        </p>
      )}
    </form>
  );
}
