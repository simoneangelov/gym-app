"use client";

import { useRef } from "react";
import { linkSuperset, unlinkSuperset } from "@/app/actions";
import { LinkIcon, XIcon } from "./icons";
import { SubmitButton } from "./submit-button";

/**
 * Link icon on an exercise card: "Superset <exercise> with…" one of the workout's other
 * exercises, or take it out of its superset.
 */
export function SupersetButton({
  workoutId,
  exerciseId,
  exerciseName,
  others,
  inSuperset,
}: {
  workoutId: string;
  exerciseId: string;
  exerciseName: string;
  /** The workout's other exercises. */
  others: { id: string; name: string; sameSuperset: boolean }[];
  inSuperset: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const choices = others.filter((o) => !o.sameSuperset);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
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
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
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

          {choices.length ? (
            <ul className="space-y-2">
              {choices.map((o) => (
                <li key={o.id}>
                  <form action={async (fd) => { await linkSuperset(fd); close(); }}>
                    <input type="hidden" name="workout_id" value={workoutId} />
                    <input type="hidden" name="exercise_id" value={exerciseId} />
                    <input type="hidden" name="other_exercise_id" value={o.id} />
                    <SubmitButton className="btn-ghost h-12 w-full justify-start px-4 text-base" pendingText="Linking…">
                      {o.name}
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-400">
              {others.length ? "Every other exercise is already in this superset." : "Add another exercise to the workout first, then link them here."}
            </p>
          )}

          {inSuperset && (
            <form action={async (fd) => { await unlinkSuperset(fd); close(); }}>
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
