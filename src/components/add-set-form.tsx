"use client";

import { useActionState } from "react";
import { addSet } from "@/app/actions";
import type { WeightUnit } from "@/lib/units";
import { SetTypePicker } from "./set-type-picker";
import { StepperField, weightIncrement } from "./stepper-field";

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

/** "Log set" form at the bottom of an exercise card, prefilled from the previous set. */
export function AddSetForm({ workoutId, unit, exercise, exerciseId, defaultReps, defaultWeight }: Props) {
  const [state, action, pending] = useActionState(addSet, undefined);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="workout_id" value={workoutId} />
      <input type="hidden" name="exercise" value={exercise} />
      <input type="hidden" name="exercise_id" value={exerciseId} />

      <div className="grid grid-cols-2 gap-2">
        <StepperField
          name="weight"
          label={`Weight (${unit})`}
          defaultValue={defaultWeight}
          increment={weightIncrement(unit)}
          decimal
        />
        <StepperField name="reps" label="Reps" defaultValue={defaultReps} increment={1} required />
      </div>
      <SetTypePicker />

      <button className="btn-primary h-13 w-full text-base" disabled={pending}>
        {pending ? "Logging…" : "Log set"}
      </button>
      {state?.error && <p className="text-sm text-amber-400">{state.error}</p>}
    </form>
  );
}
