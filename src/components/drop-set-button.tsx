"use client";

import { useTransition } from "react";
import { addSet } from "@/app/actions";
import { dropSetWeight, type WeightUnit } from "@/lib/units";
import { DropSetIcon } from "./icons";

/**
 * Drop-set icon on an exercise card: logs a drop set straight after the last set, about 20%
 * lighter with the same reps. Tap the new set to adjust it. Needs a set to drop from.
 */
export function DropSetButton({
  workoutId,
  exercise,
  exerciseId,
  unit,
  last,
}: {
  workoutId: string;
  exercise: string;
  exerciseId: string;
  unit: WeightUnit;
  /** The last set logged for this exercise, weight in the user's unit. */
  last: { weight: number; reps: number } | null;
}) {
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={!last || pending}
      onClick={() => {
        if (!last) return;
        const fd = new FormData();
        fd.set("workout_id", workoutId);
        fd.set("exercise", exercise);
        fd.set("exercise_id", exerciseId);
        fd.set("reps", String(last.reps));
        fd.set("weight", String(dropSetWeight(last.weight, unit)));
        fd.set("set_type", "drop");
        start(async () => {
          await addSet(undefined, fd);
        });
      }}
      title={last ? "Add a drop set" : "Log a set first, then drop from it"}
      aria-label={`Add a drop set of ${exercise}`}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-zinc-500 transition hover:text-zinc-100 active:scale-95 disabled:opacity-30 ${
        pending ? "animate-pulse" : ""
      }`}
    >
      <DropSetIcon className="h-[18px] w-[18px]" />
    </button>
  );
}
