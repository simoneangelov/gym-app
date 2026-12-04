"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { swapExerciseInWorkout } from "@/app/actions";
import { ExercisePicker, type ExerciseChoice } from "./exercise-picker";
import { XIcon } from "./icons";

/**
 * "Swap <exercise> for…": pick another of your exercises or create one, and it takes this
 * one's place in the workout (same spot in the order, same superset). Only this workout
 * changes, never the split's template. Opened from the exercise's ⋯ menu.
 */
export function SwapExerciseDialog({
  open,
  onClose,
  workoutId,
  exerciseId,
  exerciseName,
  setCount,
  inWorkout,
  library,
}: {
  open: boolean;
  onClose: () => void;
  workoutId: string;
  exerciseId: string;
  exerciseName: string;
  /** Sets logged in it so far, which go with it. */
  setCount: number;
  /** The workout's other exercises, which can't be picked. */
  inWorkout: ExerciseChoice[];
  /** All of the user's exercises, most recently used first. */
  library: ExerciseChoice[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setPendingId(null);
      setError(null);
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open]);

  const skip = new Set([exerciseId, ...inWorkout.map((e) => e.id)]);
  const choices = library.filter((e) => !skip.has(e.id));

  // Closes at once and saves in the background; if it doesn't save, it opens again with why.
  const submit = (fd: FormData) => {
    onClose();
    start(async () => {
      fd.set("workout_id", workoutId);
      fd.set("exercise_id", exerciseId);
      const result = await swapExerciseInWorkout(undefined, fd);
      if (result?.error) {
        setError(result.error);
        setPendingId(null);
        dialog.current?.showModal();
      }
    });
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Swap exercise"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight">Swap exercise</h2>
              <p className="truncate text-sm text-zinc-400">{exerciseName} for…</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
          <p className="mb-3 text-xs text-zinc-500">
            It takes the same spot, just in this workout. Your split stays the same.
            {setCount > 0 &&
              ` The ${setCount} set${setCount === 1 ? "" : "s"} you logged in ${exerciseName} will be removed.`}
          </p>

          <ExercisePicker
            exercises={choices}
            pending={pending}
            pendingId={pendingId}
            error={error}
            onPick={(e) => {
              setPendingId(e.id);
              setError(null);
              const fd = new FormData();
              fd.set("other_exercise_id", e.id);
              submit(fd);
            }}
            onCreate={submit}
          />
        </div>
      )}
    </dialog>
  );
}
