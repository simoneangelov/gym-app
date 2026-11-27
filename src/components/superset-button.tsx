"use client";

import { useRef, useState, useTransition } from "react";
import { supersetWith, unlinkSuperset } from "@/app/actions";
import { ExercisePicker, type ExerciseChoice } from "./exercise-picker";
import { LinkIcon, XIcon } from "./icons";
import { SubmitButton } from "./submit-button";

/**
 * Link icon on an exercise card: "Superset <exercise> with…" another exercise. Pick one from
 * this workout or any of yours, or create a new one; it's added to the workout and linked.
 * Also takes the exercise out of its superset.
 */
export function SupersetButton({
  workoutId,
  exerciseId,
  exerciseName,
  inWorkout,
  library,
  inSuperset,
}: {
  workoutId: string;
  exerciseId: string;
  exerciseName: string;
  /** The workout's other exercises; those already in this exercise's superset are left out. */
  inWorkout: (ExerciseChoice & { sameSuperset: boolean })[];
  /** All of the user's exercises, most recently used first. */
  library: ExerciseChoice[];
  inSuperset: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [session, setSession] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const close = () => dialog.current?.close();

  // This workout's exercises first, then the rest of yours; never this one or its partners.
  const skip = new Set([exerciseId, ...inWorkout.filter((o) => o.sameSuperset).map((o) => o.id)]);
  const here = new Set(inWorkout.map((o) => o.id));
  const choices = [
    ...inWorkout.filter((o) => !skip.has(o.id)),
    ...library.filter((e) => !here.has(e.id) && !skip.has(e.id)),
  ];

  const submit = (fd: FormData) =>
    start(async () => {
      fd.set("workout_id", workoutId);
      fd.set("exercise_id", exerciseId);
      const result = await supersetWith(undefined, fd);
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
        aria-label={inSuperset ? `Superset options for ${exerciseName}` : `Superset ${exerciseName} with another exercise`}
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition active:scale-95 ${
          inSuperset ? "bg-accent/15 text-accent" : "text-zinc-500 hover:text-zinc-100"
        }`}
      >
        <LinkIcon className="h-[18px] w-[18px]" />
      </button>
      <dialog
        ref={dialog}
        aria-label="Superset"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex max-h-[85dvh] flex-col p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight">Superset</h2>
              <p className="truncate text-sm text-zinc-400">{exerciseName} with…</p>
            </div>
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
            exercises={choices}
            pending={pending}
            pendingId={pendingId}
            error={error}
            tagFor={(e) => (here.has(e.id) ? "In this workout" : null)}
            listLabel={choices.some((c) => here.has(c.id)) ? "This workout first, then your exercises" : "Your exercises · most recent first"}
            onPick={(e) => {
              setPendingId(e.id);
              setError(null);
              const fd = new FormData();
              fd.set("other_exercise_id", e.id);
              submit(fd);
            }}
            onCreate={submit}
          />

          {inSuperset && (
            <form
              action={async (fd) => {
                await unlinkSuperset(fd);
                close();
              }}
              className="mt-3 border-t border-zinc-800 pt-3"
            >
              <input type="hidden" name="workout_id" value={workoutId} />
              <input type="hidden" name="exercise_id" value={exerciseId} />
              <SubmitButton className="btn w-full text-zinc-400" pendingText="Removing…">
                Remove from superset
              </SubmitButton>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
