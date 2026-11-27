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
  defaultReps?: number;
  /** In the user's unit. */
  defaultWeight?: number;
};

/**
 * The first set of an exercise: weight × reps that saves by itself once both are filled in
 * (no Log set button). After it saves, the card shows the set and "＋ Add set".
 */
export function AddSetForm({ workoutId, unit, exercise, exerciseId, defaultReps, defaultWeight }: Props) {
  const [error, setError] = useState<string | null>(null);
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
      <WeightTimesReps unit={unit} weight={defaultWeight} reps={defaultReps} />
      {(pending || error) && (
        <p className={`text-xs ${error && !pending ? "text-amber-400" : "text-zinc-500"}`} aria-live="polite">
          {pending ? "Saving…" : error}
        </p>
      )}
    </form>
  );
}
