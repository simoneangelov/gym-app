"use client";

import { useRef, useState, useTransition } from "react";
import { addExerciseToWorkout } from "@/app/actions";
import { ExercisePicker, type ExerciseChoice } from "./exercise-picker";
import { PlusIcon, XIcon } from "./icons";

export type { ExerciseChoice } from "./exercise-picker";

/**
 * "＋ Add exercise" button (in the workout's header). Pick one of your exercises or create a
 * new one; it's added right away as an empty card to log sets in.
 */
export function AddExerciseButton({
  workoutId,
  exercises,
  className = "",
  round = false,
  outlined = false,
}: {
  workoutId: string;
  exercises: ExerciseChoice[];
  /** Styles for the button itself. */
  className?: string;
  /** A round ＋ icon button instead of "＋ Add exercise" text. */
  round?: boolean;
  /** A full-width dashed accent box with a solid + (under the last exercise card). */
  outlined?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Bumped on each open so the picker starts fresh (empty search, list view).
  const [session, setSession] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const close = () => dialog.current?.close();
  const submit = (fd: FormData) =>
    start(async () => {
      fd.set("workout_id", workoutId);
      const result = await addExerciseToWorkout(undefined, fd);
      if (result?.error) setError(result.error);
      else close();
    });

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSession((n) => n + 1);
          setPendingId(null);
          setError(null);
          dialog.current?.showModal();
        }}
        aria-label="Add exercise"
        title="Add exercise"
        className={
          outlined
            ? "mt-4 flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-accent/40 bg-accent/8 text-base font-bold text-accent transition hover:bg-accent/12 active:scale-[0.99] active:bg-accent/15"
            : `${
                round ? "grid h-14 w-14 shrink-0 place-items-center" : "inline-flex h-11 items-center gap-1.5 px-4 text-sm font-bold"
              } rounded-full transition active:scale-95 ${className}`
        }
      >
        {outlined ? (
          // A small solid accent circle with the +, so adding an exercise feels like an invitation.
          <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-zinc-950 shadow-sm">
            <PlusIcon className="h-4 w-4" strokeWidth={3} />
          </span>
        ) : (
          <PlusIcon className={round ? "h-7 w-7" : "h-5 w-5"} strokeWidth={2.5} />
        )}
        {!round && "Add exercise"}
      </button>

      <dialog
        ref={dialog}
        aria-label="Add exercise"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-zinc-800 bg-bg p-0 text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex max-h-[85dvh] flex-col p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight">Add exercise</h2>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
          <ExercisePicker
            key={session}
            exercises={exercises}
            pending={pending}
            pendingId={pendingId}
            error={error}
            onPick={(e) => {
              setPendingId(e.id);
              setError(null);
              const fd = new FormData();
              fd.set("exercise_id", e.id);
              submit(fd);
            }}
            onCreate={submit}
          />
        </div>
      </dialog>
    </>
  );
}
