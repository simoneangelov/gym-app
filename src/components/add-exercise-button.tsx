"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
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
  /** A full-width box with a thin dashed accent outline and accent text (under the last card):
   * easy-going, between Add set (bold) and Finish workout (quiet). */
  outlined?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Bumped on each open so the picker starts fresh (empty search, list view).
  const [session, setSession] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // The exercise being added, shown at once while it saves (the dialog closes right away).
  const [adding, showAdding] = useOptimistic<string | null>(null);

  const close = () => dialog.current?.close();
  const submit = (fd: FormData, name: string) => {
    close();
    start(async () => {
      showAdding(name || "exercise");
      fd.set("workout_id", workoutId);
      const result = await addExerciseToWorkout(undefined, fd);
      if (result?.error) {
        // Didn't save: open the picker again with the reason.
        setError(result.error);
        setPendingId(null);
        dialog.current?.showModal();
      }
    });
  };

  if (adding && outlined) {
    // The new card's place, shown until the saved card arrives.
    return (
      <div
        aria-live="polite"
        className="mt-4 flex h-12 w-full animate-pulse items-center justify-center gap-2 rounded-2xl border border-dashed border-accent/35 text-sm font-semibold text-accent/85"
      >
        <PlusIcon className="h-4 w-4" strokeWidth={2.5} />
        Adding {adding}…
      </div>
    );
  }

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
        aria-label={adding ? `Adding ${adding}` : "Add exercise"}
        title="Add exercise"
        className={
          outlined
            ? "mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-accent/35 text-sm font-semibold text-accent/85 transition hover:border-accent/60 hover:bg-accent/8 hover:text-accent active:scale-[0.99]"
            : `${
                round ? "grid h-14 w-14 shrink-0 place-items-center" : "inline-flex h-11 items-center gap-1.5 px-4 text-sm font-bold"
              } rounded-full transition active:scale-95 ${adding ? "animate-pulse" : ""} ${className}`
        }
      >
        <PlusIcon className={round ? "h-7 w-7" : outlined ? "h-4 w-4" : "h-5 w-5"} strokeWidth={2.5} />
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
              submit(fd, e.name);
            }}
            onCreate={(fd) => submit(fd, String(fd.get("exercise") ?? "").trim())}
          />
        </div>
      </dialog>
    </>
  );
}
