"use client";

import { useState } from "react";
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
import { DescriptionField } from "./description-field";
import { EquipmentChips, EquipmentTag } from "./equipment";
import { ChevronLeftIcon, PlusIcon } from "./icons";
import { SubmitButton } from "./submit-button";

export type ExerciseChoice = { id: string; name: string; equipment: string | null };

/** Name plus equipment as searchable text, so "bb squat" ranks "Squats · Barbell" first. */
const searchText = (e: ExerciseChoice) =>
  isEquipment(e.equipment) ? `${e.name} ${EQUIPMENT_LABELS[e.equipment]}` : e.name;

/**
 * Search your exercises (smart matching: plurals, shorthand, equipment as a preference),
 * filter by equipment, pick one, or create a new one with its equipment. Used by the Add
 * exercise and Superset dialogs; they decide what picking does.
 */
export function ExercisePicker({
  exercises,
  onPick,
  onCreate,
  pending,
  pendingId,
  error,
  tagFor,
  listLabel = "Your exercises · most recent first",
}: {
  /** In display order (e.g. most recently used first). */
  exercises: ExerciseChoice[];
  onPick: (e: ExerciseChoice) => void;
  /** Gets a FormData with `exercise` (name) and `equipment`. */
  onCreate: (fd: FormData) => void;
  pending: boolean;
  pendingId?: string | null;
  error?: string | null;
  /** Optional extra label on a row, e.g. "In this workout". */
  tagFor?: (e: ExerciseChoice) => string | null;
  listLabel?: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Equipment | null>(null);
  const [creating, setCreating] = useState<{ name: string; equipment: Equipment | null } | null>(null);

  const typed = normalizeExerciseName(query);
  const matches = exercises
    .filter((e) => (!filter || e.equipment === filter) && exerciseMatches(searchText(e), typed))
    // Best fit first; ties keep the given order (sort is stable).
    .sort((a, b) => (typed ? exerciseRank(searchText(b), typed) - exerciseRank(searchText(a), typed) : 0));
  const exact = matches.find((e) => sameExerciseName(searchText(e), typed) || sameExerciseName(e.name, typed));
  const equipmentInList = [...new Set(exercises.map((e) => e.equipment).filter(isEquipment))];
  const startCreating = () => setCreating(splitEquipment(typed));

  if (creating) {
    // New exercise: its name, and (optional) equipment and description.
    return (
      <form action={onCreate} className="space-y-3">
        <button
          type="button"
          onClick={() => setCreating(null)}
          className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-zinc-400 hover:text-zinc-100"
        >
          <ChevronLeftIcon className="h-4 w-4" /> Back
        </button>
        <label className="block space-y-1">
          <span className="text-sm text-zinc-400">New exercise</span>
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
        <DescriptionField />
        <SubmitButton className="btn-primary h-12 w-full text-base" pendingText="Adding…">
          Add
        </SubmitButton>
        {error && <p className="text-sm text-amber-400">{error}</p>}
      </form>
    );
  }

  return (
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
            if (pick) onPick(pick);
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
          {typed || filter ? "Matching exercises" : listLabel}
        </p>
      )}
      <ul className="-mx-2 mt-1 min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {matches.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => onPick(e)}
              disabled={pending}
              className="flex min-h-12 w-full items-center gap-2 rounded-xl px-2 text-left active:bg-zinc-800 hover:bg-zinc-900"
            >
              <span className="min-w-0 truncate">{e.name}</span>
              <EquipmentTag equipment={e.equipment} />
              <span className="flex-1" />
              {pending && pendingId === e.id ? (
                <span className="text-xs text-zinc-500">Adding…</span>
              ) : (
                tagFor?.(e) && <span className="text-xs text-accent">{tagFor(e)}</span>
              )}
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
          <li className="px-2 py-3 text-sm text-zinc-500">Type the name of an exercise.</li>
        )}
      </ul>
    </>
  );
}
