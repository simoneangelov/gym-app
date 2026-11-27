"use client";

import { useRef, useState } from "react";
import { addSet } from "@/app/actions";
import { normalizeExerciseName } from "@/lib/sets";
import type { WeightUnit } from "@/lib/units";
import { ChevronLeftIcon, PlusIcon, XIcon } from "./icons";
import { StepperField, weightIncrement } from "./stepper-field";
import { SubmitButton } from "./submit-button";

/**
 * Round ＋ that adds one exercise to the workout: pick it from your exercises (most recently
 * used first) or type a new one, then log its first set(s).
 */
export function AddExerciseButton({
  workoutId,
  unit,
  exercises,
}: {
  workoutId: string;
  unit: WeightUnit;
  /** Names of the user's exercises, most recently used first. */
  exercises: string[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const typed = normalizeExerciseName(query);
  const matches = exercises.filter((e) => e.toLowerCase().includes(typed.toLowerCase()));
  const exact = exercises.some((e) => e.toLowerCase() === typed.toLowerCase());

  const open = () => {
    setQuery("");
    setPicked(null);
    setError(null);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  return (
    <>
      <div className="flex flex-col items-center gap-1.5 py-2">
        <button
          type="button"
          onClick={open}
          aria-label="Add exercise"
          className="grid h-16 w-16 place-items-center rounded-full bg-accent text-zinc-950 shadow-lg shadow-accent/40 transition active:scale-95"
        >
          <PlusIcon className="h-8 w-8" strokeWidth={2.5} />
        </button>
        <span aria-hidden className="text-sm font-medium text-zinc-400">
          Add exercise
        </span>
      </div>

      <dialog
        ref={dialog}
        aria-label="Add exercise"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-zinc-800 bg-bg p-0 text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex max-h-[85dvh] flex-col p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            {picked ? (
              <button
                type="button"
                onClick={() => setPicked(null)}
                className="-ml-2 inline-flex min-h-10 min-w-0 items-center gap-1 rounded-full pr-2 text-xl font-bold tracking-tight"
              >
                <ChevronLeftIcon className="h-5 w-5 shrink-0 text-zinc-400" />
                <span className="truncate">{picked}</span>
              </button>
            ) : (
              <h2 className="text-xl font-bold tracking-tight">Add exercise</h2>
            )}
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>

          {!picked ? (
            <>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search or type a new exercise"
                autoFocus
                autoComplete="off"
                autoCapitalize="words"
                enterKeyHint="done"
                aria-label="Exercise"
                className="field"
                maxLength={80}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && typed) {
                    e.preventDefault();
                    setPicked(matches.find((m) => m.toLowerCase() === typed.toLowerCase()) ?? typed);
                  }
                }}
              />
              <ul className="-mx-2 mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {matches.map((name) => (
                  <li key={name}>
                    <button
                      type="button"
                      onClick={() => setPicked(name)}
                      className="flex min-h-12 w-full items-center rounded-xl px-2 text-left active:bg-zinc-800 hover:bg-zinc-900"
                    >
                      {name}
                    </button>
                  </li>
                ))}
                {typed && !exact && (
                  <li>
                    <button
                      type="button"
                      onClick={() => setPicked(typed)}
                      className="flex min-h-12 w-full items-center gap-2 rounded-xl px-2 text-left font-medium text-accent active:bg-zinc-800"
                    >
                      <PlusIcon className="h-4 w-4 shrink-0" /> New exercise “{typed}”
                    </button>
                  </li>
                )}
                {!typed && exercises.length === 0 && (
                  <li className="px-2 py-3 text-sm text-zinc-500">Type the name of your first exercise.</li>
                )}
              </ul>
            </>
          ) : (
            <form
              action={async (fd) => {
                const result = await addSet(undefined, fd);
                if (result?.error) setError(result.error);
                else close();
              }}
              className="space-y-3"
            >
              <input type="hidden" name="workout_id" value={workoutId} />
              <input type="hidden" name="exercise" value={picked} />
              <div className="grid grid-cols-2 gap-2">
                <StepperField name="weight" label={`Weight (${unit})`} increment={weightIncrement(unit)} decimal />
                <StepperField name="reps" label="Reps" increment={1} required />
              </div>
              <StepperField name="count" label="Sets" defaultValue={1} increment={1} min={1} />
              <SubmitButton className="btn-primary h-13 w-full text-base" pendingText="Adding…">
                Add to workout
              </SubmitButton>
              {error && <p className="text-sm text-amber-400">{error}</p>}
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
