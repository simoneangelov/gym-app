"use client";

import { useRef, useState, useTransition } from "react";
import { addExerciseToWorkout } from "@/app/actions";
import {
  EQUIPMENT_LABELS,
  exerciseMatches,
  exerciseRank,
  isEquipment,
  normalizeExerciseName,
  sameExerciseName,
  splitEquipment,
  type Equipment,
} from "@/lib/sets";
import { EquipmentChips, EquipmentTag } from "./equipment";
import { ChevronLeftIcon, PlusIcon, XIcon } from "./icons";
import { SubmitButton } from "./submit-button";

export type ExerciseChoice = { id: string; name: string; equipment: string | null };

/** Name plus equipment as searchable text, so "bb squat" ranks "Squats · Barbell" first. */
const searchText = (e: ExerciseChoice) =>
  isEquipment(e.equipment) ? `${e.name} ${EQUIPMENT_LABELS[e.equipment]}` : e.name;

/**
 * Round ＋ that adds one exercise to the workout: pick one of yours (most recently used first,
 * filterable by equipment), or create a new one with its equipment. It's added right away as
 * an empty card to log sets in.
 */
export function AddExerciseButton({ workoutId, exercises }: { workoutId: string; exercises: ExerciseChoice[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Equipment | null>(null);
  const [creating, setCreating] = useState<{ name: string; equipment: Equipment | null } | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const typed = normalizeExerciseName(query);
  const matches = exercises
    .filter((e) => (!filter || e.equipment === filter) && exerciseMatches(searchText(e), typed))
    // Best fit first; ties keep the most-recent-first order (sort is stable).
    .sort((a, b) => (typed ? exerciseRank(searchText(b), typed) - exerciseRank(searchText(a), typed) : 0));
  const exact = matches.find((e) => sameExerciseName(searchText(e), typed) || sameExerciseName(e.name, typed));
  const equipmentInList = [...new Set(exercises.map((e) => e.equipment).filter(isEquipment))];

  const open = () => {
    setQuery("");
    setFilter(null);
    setCreating(null);
    setAdding(null);
    setError(null);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const submit = (fd: FormData) =>
    start(async () => {
      fd.set("workout_id", workoutId);
      const result = await addExerciseToWorkout(undefined, fd);
      if (result?.error) setError(result.error);
      else close();
    });

  const addExisting = (e: ExerciseChoice) => {
    setAdding(e.id);
    setError(null);
    const fd = new FormData();
    fd.set("exercise_id", e.id);
    submit(fd);
  };

  const startCreating = () => setCreating(splitEquipment(typed));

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
            {creating ? (
              <button
                type="button"
                onClick={() => setCreating(null)}
                className="-ml-2 inline-flex min-h-10 items-center gap-1 rounded-full pr-2 text-xl font-bold tracking-tight"
              >
                <ChevronLeftIcon className="h-5 w-5 text-zinc-400" /> New exercise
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

          {creating ? (
            // New exercise: its name and (optional) equipment, then it's added to the workout.
            <form action={submit} className="space-y-3">
              <label className="block space-y-1">
                <span className="text-sm text-zinc-400">Name</span>
                <input
                  name="exercise"
                  defaultValue={creating.name}
                  required
                  maxLength={80}
                  autoFocus
                  autoComplete="off"
                  autoCapitalize="words"
                  className="field"
                />
              </label>
              <div className="space-y-1.5">
                <span className="text-sm text-zinc-400">Equipment</span>
                <EquipmentChips defaultValue={creating.equipment} />
              </div>
              <SubmitButton className="btn-primary h-12 w-full text-base" pendingText="Adding…">
                Add to workout
              </SubmitButton>
              {error && <p className="text-sm text-amber-400">{error}</p>}
            </form>
          ) : (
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
                    // Enter picks your closest existing exercise, or starts a new one.
                    const pick = exact ?? matches[0];
                    if (pick) addExisting(pick);
                    else startCreating();
                  }
                }}
              />
              {equipmentInList.length > 1 && (
                <div className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
                  {equipmentInList.map((eq) => (
                    <button
                      key={eq}
                      type="button"
                      onClick={() => setFilter(filter === eq ? null : eq)}
                      aria-pressed={filter === eq}
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs transition ${
                        filter === eq ? "border-accent bg-accent text-zinc-950" : "border-zinc-800 text-zinc-400"
                      }`}
                    >
                      {EQUIPMENT_LABELS[eq]}
                    </button>
                  ))}
                </div>
              )}
              {matches.length > 0 && (
                <p className="mt-3 px-0.5 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  {typed || filter ? "Matching exercises" : "Your exercises · most recent first"}
                </p>
              )}
              <ul className="-mx-2 mt-1 min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {matches.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => addExisting(e)}
                      disabled={pending}
                      className="flex min-h-12 w-full items-center gap-2 rounded-xl px-2 text-left active:bg-zinc-800 hover:bg-zinc-900"
                    >
                      <span className="min-w-0 truncate">{e.name}</span>
                      <EquipmentTag equipment={e.equipment} />
                      <span className="flex-1" />
                      {pending && adding === e.id && <span className="text-xs text-zinc-500">Adding…</span>}
                    </button>
                  </li>
                ))}
                {typed && (
                  <li>
                    <button
                      type="button"
                      onClick={startCreating}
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
          )}
        </div>
      </dialog>
    </>
  );
}
