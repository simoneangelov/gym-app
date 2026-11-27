"use client";

import { useRef, useState, useTransition } from "react";
import { addExerciseToWorkout } from "@/app/actions";
import { exerciseMatches, exerciseRank, normalizeExerciseName, sameExerciseName } from "@/lib/sets";
import { PlusIcon, XIcon } from "./icons";

/**
 * Round ＋ that adds one exercise to the workout: pick it from your exercises (most recently
 * used first) or type a new one. It's added right away as an empty card to log sets in.
 */
export function AddExerciseButton({
  workoutId,
  exercises,
}: {
  workoutId: string;
  /** Names of the user's exercises, most recently used first. */
  exercises: string[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const typed = normalizeExerciseName(query);
  // Smart matching: "squats" also finds "BB squats" and "Front squat" (see exerciseMatches).
  const matches = exercises
    .filter((e) => exerciseMatches(e, typed))
    // Best fit first; ties keep the most-recent-first order (sort is stable).
    .sort((a, b) => (typed ? exerciseRank(b, typed) - exerciseRank(a, typed) : 0));
  // Typing a name you already have (in any spelling) picks it instead of making a duplicate.
  const exact = matches.find((e) => sameExerciseName(e, typed));

  const open = () => {
    setQuery("");
    setAdding(null);
    setError(null);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const add = (name: string) => {
    setAdding(name);
    setError(null);
    const fd = new FormData();
    fd.set("workout_id", workoutId);
    fd.set("exercise", name);
    start(async () => {
      const result = await addExerciseToWorkout(undefined, fd);
      if (result?.error) setError(result.error);
      else close();
    });
  };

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
                    // Enter picks your closest existing exercise; tap “New exercise” to make a separate one.
                    add(exact ?? matches[0] ?? typed);
                  }
                }}
              />
              {matches.length > 0 && (
                <p className="mt-3 px-0.5 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  {typed ? "Matching exercises" : "Your exercises · most recent first"}
                </p>
              )}
              <ul className="-mx-2 mt-1 min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {matches.map((name) => (
                  <li key={name}>
                    <button
                      type="button"
                      onClick={() => add(name)}
                      disabled={pending}
                      className="flex min-h-12 w-full items-center rounded-xl px-2 text-left active:bg-zinc-800 hover:bg-zinc-900"
                    >
                      <span className="flex-1">{name}</span>
                      {pending && adding === name && <span className="text-xs text-zinc-500">Adding…</span>}
                    </button>
                  </li>
                ))}
                {typed && !exact && (
                  <li>
                    <button
                      type="button"
                      onClick={() => add(typed)}
                      disabled={pending}
                      className="flex min-h-12 w-full items-center gap-2 rounded-xl px-2 text-left font-medium text-accent active:bg-zinc-800"
                    >
                      <PlusIcon className="h-4 w-4 shrink-0" /> New exercise “{typed}”
                    </button>
                  </li>
                )}
                {error && <li className="px-2 py-2 text-sm text-amber-400">{error}</li>}
                {!typed && exercises.length === 0 && (
                  <li className="px-2 py-3 text-sm text-zinc-500">Type the name of your first exercise.</li>
                )}
              </ul>
          </>
        </div>
      </dialog>
    </>
  );
}
