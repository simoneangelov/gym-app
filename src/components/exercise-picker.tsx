"use client";

import { useState } from "react";
import {
  equipmentKey,
  equipmentLabel,
  exerciseMatches,
  exerciseRank,
  normalizeExerciseName,
  sameExerciseName,
  splitEquipment,
  type Equipment,
} from "@/lib/sets";
import { cleanMuscles, guessMuscles, isPart, muscleChipLabel, muscleLabel, muscleRoots, muscleSearchText, rootOf, sortMuscles, type Muscle } from "@/lib/muscles";
import { DescriptionField } from "./description-field";
import { EquipmentChips, EquipmentTag, MusclePills } from "./equipment";
import { MuscleChips } from "./muscle-chips";
import { ChevronLeftIcon, PlusIcon } from "./icons";
import { SubmitButton } from "./submit-button";

export type ExerciseChoice = {
  id: string;
  name: string;
  equipment: string | null;
  /** Your own equipment's name, if it uses one. */
  custom_equipment?: string | null;
  muscles?: string[] | null;
};

/**
 * Name, equipment and muscles as searchable text, so "bb squat" ranks "Squats · Barbell"
 * first and "chest" (or "pecs") finds exercises tagged Chest.
 */
export const exerciseSearchText = (e: Pick<ExerciseChoice, "name" | "equipment" | "custom_equipment" | "muscles">) =>
  [e.name, equipmentLabel(e.equipment, e.custom_equipment), muscleSearchText(e.muscles)].filter(Boolean).join(" ");
const searchText = exerciseSearchText;

/** Equipment filter chips (key and label) for the exercises in a list, in first-seen order. */
export function equipmentFilters(exercises: Pick<ExerciseChoice, "equipment" | "custom_equipment">[]) {
  const seen = new Map<string, string>();
  for (const e of exercises) {
    const key = equipmentKey(e.equipment, e.custom_equipment);
    if (key && !seen.has(key)) seen.set(key, equipmentLabel(e.equipment, e.custom_equipment)!);
  }
  return [...seen].map(([key, label]) => ({ key, label }));
}

/**
 * The muscles an exercise counts as working for the filters: the ones picked for it, else a
 * guess from its name ("Bench Press" → Chest). Cardio has none.
 */
export function filterMuscles(e: Pick<ExerciseChoice, "name" | "equipment" | "muscles">): Muscle[] {
  const picked = cleanMuscles(e.muscles);
  if (picked.length || e.equipment === "cardio") return picked;
  return guessMuscles(e.name);
}

/**
 * Muscle filter choices for the muscles in a list (picked or guessed), head to toe: every main
 * muscle, plus the parts of `open` (a muscle, or a part's muscle) that any exercise has.
 */
export function muscleFilters(exercises: Pick<ExerciseChoice, "name" | "equipment" | "muscles">[], open?: string | null) {
  const tags = exercises.flatMap(filterMuscles);
  const roots = tags.map(rootOf);
  const parts = open ? tags.filter((t) => isPart(t) && rootOf(t) === rootOf(open)) : [];
  return sortMuscles([...roots, ...parts]);
}

/** Does an exercise work this muscle (any part of it) or this part? */
export function worksMuscle(e: Pick<ExerciseChoice, "name" | "equipment" | "muscles">, muscle: string) {
  const tags = filterMuscles(e);
  return isPart(muscle) ? tags.includes(muscle) : muscleRoots(tags).includes(muscle);
}

/** Does an exercise pass the equipment and muscle filters (null: any)? */
export function passesFilters(
  e: Pick<ExerciseChoice, "name" | "equipment" | "custom_equipment" | "muscles">,
  equipment: string | null,
  muscle: Muscle | null,
) {
  return (
    (!equipment || equipmentKey(e.equipment, e.custom_equipment) === equipment) &&
    (!muscle || worksMuscle(e, muscle))
  );
}

const filterChip = (on: boolean) =>
  `h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition active:scale-95 ${
    on ? "border-accent bg-accent text-zinc-950" : "border-zinc-800 bg-zinc-900 text-zinc-300"
  }`;

const partChip = (on: boolean) =>
  `h-8 shrink-0 rounded-full border px-3 text-[13px] whitespace-nowrap transition active:scale-95 ${
    on ? "border-accent bg-accent/15 text-accent" : "border-dashed border-zinc-700 text-zinc-400"
  }`;

/**
 * Filter chips for an exercise list: one row of equipment (with All, which clears every filter)
 * and, once any exercise has muscles (picked or guessed from its name), one row of muscles. Each row swipes sideways; tapping the
 * picked chip again clears it.
 */
export function ExerciseFilters({
  exercises,
  equipment,
  muscle,
  onEquipment,
  onMuscle,
  bleed = "-mx-5 px-5",
  othersActive = false,
  onClear,
  wrapWide = false,
}: {
  exercises: Pick<ExerciseChoice, "name" | "equipment" | "custom_equipment" | "muscles">[];
  equipment: string | null;
  muscle: Muscle | null;
  onEquipment: (key: string | null) => void;
  onMuscle: (m: Muscle | null) => void;
  /** Negative margin plus padding so the rows scroll to the container's edges. */
  bleed?: string;
  /** Other filters (outside these chips) are on, so All isn't lit. */
  othersActive?: boolean;
  /** All also clears those other filters. */
  onClear?: () => void;
  /** On desktop (lg+), wrap the chips onto more lines instead of swiping. */
  wrapWide?: boolean;
}) {
  const clear = () => (onEquipment(null), onMuscle(null), onClear?.());
  const none = !equipment && !muscle && !othersActive;
  const equipmentChips = equipmentFilters(exercises);
  const muscleChips = muscleFilters(exercises, muscle);
  const showEquipment = equipmentChips.length > 1 || !!equipment;
  const showMuscles = muscleChips.length > 0;
  if (!showEquipment && !showMuscles) return null;
  // Room above and below so the chips' outlines aren't cut off; no scrollbar.
  const row = `no-scrollbar ${bleed} flex shrink-0 items-center gap-2 overflow-x-auto py-0.5 ${
    wrapWide ? "lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0" : ""
  }`;
  return (
    <div className="mt-3 shrink-0 space-y-2">
      {showEquipment && (
        <div className={row} role="group" aria-label="Filter by equipment">
          <button
            type="button"
            onClick={clear}
            aria-pressed={none}
            className={filterChip(none)}
          >
            All
          </button>
          {equipmentChips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => onEquipment(equipment === c.key ? null : c.key)}
              aria-pressed={equipment === c.key}
              className={filterChip(equipment === c.key)}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
      {showMuscles && (
        <div className={row} role="group" aria-label="Filter by muscle">
          {!showEquipment && (
            <button type="button" onClick={clear} aria-pressed={none} className={filterChip(none)}>
              All
            </button>
          )}
          {muscleChips.map((m) => (
            <button
              key={m}
              type="button"
              // Tapping a picked part goes back to its whole muscle; a picked muscle clears.
              onClick={() => onMuscle(muscle === m ? (isPart(m) ? rootOf(m) : null) : m)}
              aria-pressed={muscle === m}
              className={isPart(m) ? partChip(muscle === m) : filterChip(muscle === m || (!!muscle && rootOf(muscle) === m))}
            >
              {isPart(m) ? muscleChipLabel(m) : muscleLabel(m)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Search your exercises (smart matching: plurals, shorthand, equipment as a preference, and
 * muscles: "chest", "abs"), filter by equipment and muscle, pick one, or create a new one with its equipment. Used by the Add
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
  recentLimit,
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
  /**
   * Before anything is typed, show just this many (the first ones, i.e. most recent) under
   * "Recent" and no filters; typing searches everything.
   */
  recentLimit?: number;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [creating, setCreating] = useState<{ name: string; equipment: Equipment | null } | null>(null);

  const typed = normalizeExerciseName(query);
  const filtering = !!filter || !!muscle;
  const browsingRecent = !!recentLimit && !typed && !filtering;
  const allMatches = exercises
    .filter((e) => passesFilters(e, filter, muscle) && exerciseMatches(searchText(e), typed))
    // Best fit first; ties keep the given order (sort is stable).
    .sort((a, b) => (typed ? exerciseRank(searchText(b), typed) - exerciseRank(searchText(a), typed) : 0));
  const matches = browsingRecent ? allMatches.slice(0, recentLimit) : allMatches;
  const exact = matches.find((e) => sameExerciseName(searchText(e), typed) || sameExerciseName(e.name, typed));
  const startCreating = () => setCreating(splitEquipment(typed));

  if (creating) {
    // New exercise: its name, and (optional) equipment and description.
    return (
      <form action={onCreate} className="no-scrollbar -mx-1 min-h-0 flex-1 space-y-3 overflow-y-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => setCreating(null)}
          className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-zinc-400 hover:text-zinc-100"
        >
          <ChevronLeftIcon className="h-4 w-4" /> Back
        </button>
        <label className="block space-y-1">
          <span className="text-sm text-zinc-400">New exercise name</span>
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
        <MuscleChips />
        <DescriptionField />
        <SubmitButton className="btn-primary h-12 w-full text-base" pendingText="Creating…">
          Create and add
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
        className="field shrink-0"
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
      {/* Equipment and muscle filters for browsing your list. Hidden while typing (search covers
          it, and they aren't mistaken for picking a new exercise's equipment), unless one is on. */}
      {(!typed || filtering) && (
        <ExerciseFilters exercises={exercises} equipment={filter} muscle={muscle} onEquipment={setFilter} onMuscle={setMuscle} />
      )}
      {matches.length > 0 && (
        <p className="mt-4 shrink-0 px-0.5 text-xs font-medium uppercase tracking-wider text-zinc-500">
          {typed || filtering ? "Matching exercises" : browsingRecent ? "Recent" : listLabel}
        </p>
      )}
      {/* Each exercise is its own card, so names and their muscle pills don't run together. */}
      <ul className="no-scrollbar mt-1.5 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pb-1">
        {matches.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => onPick(e)}
              disabled={pending}
              className="flex min-h-14 w-full items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 px-3.5 text-left transition hover:border-zinc-700 active:scale-[0.99] active:bg-zinc-800"
            >
              <span className="flex min-w-0 flex-col py-2.5">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="min-w-0 truncate font-semibold">{e.name}</span>
                  <EquipmentTag equipment={e.equipment} custom={e.custom_equipment} />
                </span>
                <MusclePills muscles={e.muscles} className="mt-1" />
              </span>
              <span className="flex-1" />
              {pending && pendingId === e.id ? (
                <span className="text-xs text-zinc-500">Adding…</span>
              ) : (
                tagFor?.(e) && <span className="text-xs text-accent">{tagFor(e)}</span>
              )}
            </button>
          </li>
        ))}
        {typed && !exact && (
          <li className={matches.length ? "!mt-3 border-t border-zinc-800 pt-3" : "!mt-3"}>
            {/* Not in your exercises: make it (its equipment and description come next). */}
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
              {matches.length ? "Or create a new one" : "Not in your exercises yet"}
            </p>
            <button
              type="button"
              onClick={startCreating}
              disabled={pending}
              className="flex min-h-12 w-full items-center gap-2 rounded-xl border border-dashed border-accent/40 px-4 text-left font-semibold text-accent transition hover:bg-accent/8 active:bg-accent/12"
            >
              <PlusIcon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              <span className="min-w-0 truncate">Create “{typed}”</span>
            </button>
          </li>
        )}
        {error && <li className="px-0.5 py-2 text-sm text-amber-400">{error}</li>}
        {!typed && exercises.length === 0 && (
          <li className="px-0.5 py-3 text-sm text-zinc-500">Type the name of an exercise.</li>
        )}
      </ul>
    </>
  );
}
