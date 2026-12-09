"use client";

import { useOptimistic, useState, useTransition } from "react";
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
  /** The new set's number badge, for the row shown while it saves. */
  ghostBadge?: string;
  /** Dumbbells: a weight box per dumbbell. */
  dumbbells?: boolean;
  /** Hints for each dumbbell's box (the previous dumbbell set's), in the user's unit. */
  hintHands?: number[];
};

/**
 * A new set: an empty weight × reps row that saves by itself once both are filled in (no Log
 * set button): half a second after typing stops, or straight away on Return or when you tap
 * away. The moment it saves, the row turns into the logged set (shown faded until the
 * server confirms), so there's no wait. After that the card shows "＋ Add set" again.
 */
export function AddSetForm({
  workoutId,
  unit,
  exercise,
  exerciseId,
  hintReps,
  hintWeight,
  error: initialError = null,
  ghostBadge,
  dumbbells = false,
  hintHands,
}: Props) {
  const [error, setError] = useState<string | null>(initialError);
  const [, start] = useTransition();
  const [saving, showSaving] = useOptimistic<{ weight: string; reps: string } | null>(null);
  const autoSave = useAutoSubmit((data) =>
    start(async () => {
      showSaving({
        weight: [data.get("weight"), data.get("weight2")]
          .map((v) => String(v ?? "").trim())
          .filter(Boolean)
          .join(" + "),
        reps: String(data.get("reps")),
      });
      const result = await addSet(undefined, data);
      setError(result?.error ?? null);
    }),
  );

  return (
    <>
      {/* Hidden (not removed) while saving, so the numbers are still there if it fails. */}
      <form
        hidden={!!saving}
        onInput={autoSave.onInput}
        onSubmit={(e) => {
          e.preventDefault();
          autoSave.flush(e.currentTarget);
        }}
        onBlur={(e) => {
          // Leaving the form (not just moving between its two boxes) saves right away.
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) autoSave.flush(e.currentTarget);
        }}
        className="space-y-2"
      >
        <input type="hidden" name="workout_id" value={workoutId} />
        <input type="hidden" name="exercise" value={exercise} />
        <input type="hidden" name="exercise_id" value={exerciseId} />
        <WeightTimesReps
          unit={unit}
          hintWeight={dumbbells && hintHands ? hintHands[0] : hintWeight}
          hintWeight2={dumbbells ? hintHands?.[1] : undefined}
          hintReps={hintReps}
          dumbbells={dumbbells}
          autoFocus
        />
        {/* Lets Return on the keyboard submit (and so save) the form. */}
        <button type="submit" hidden />
        {error && (
          <p className="text-xs text-amber-400" aria-live="polite">
            {error}
          </p>
        )}
      </form>
      {saving && (
        <div aria-hidden className="flex min-h-11 items-center gap-3 tabular-nums opacity-60">
          {ghostBadge && (
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-accent/12 text-xs font-bold text-accent">
              {ghostBadge}
            </span>
          )}
          <span className="flex-1 text-base">
            <span className="font-bold">{saving.weight}</span>
            <span className="text-zinc-500"> {unit}</span>
            <span className="px-1.5 text-zinc-600">×</span>
            <span className="font-bold">{saving.reps}</span>
            <span className="text-zinc-500"> reps</span>
          </span>
        </div>
      )}
    </>
  );
}
