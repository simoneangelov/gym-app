"use client";

import { useState } from "react";
import { EditExerciseDialog } from "@/components/edit-exercise-button";
import { PencilIcon, PlusIcon } from "@/components/icons";
import { musclePill } from "@/components/equipment";
import { cleanMuscles, guessMuscles, musclesList } from "@/lib/muscles";

/**
 * The muscles under an exercise's name, tappable to change them. With none picked yet it's an
 * "Add muscle groups" button, and the edit form starts with a guess from the name (Bench Press
 * → Chest) for you to keep or change. Each muscle is a pill. Visitors just see the pills.
 */
export function MuscleLine({
  id,
  name,
  equipment,
  customEquipment,
  muscles,
  description,
  canEdit,
}: {
  id: string;
  name: string;
  equipment: string | null;
  customEquipment: string | null;
  muscles: string[] | null;
  description: string | null;
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const picked = cleanMuscles(muscles);
  const names = musclesList(picked);
  const label = names.length > 0;
  const pills = names.map((n) => (
    <span key={n} className={musclePill(true)}>
      {n}
    </span>
  ));
  if (!canEdit) return label ? <div className="mt-2 flex flex-wrap gap-1.5">{pills}</div> : null;
  if (equipment === "cardio" && !label) return null;
  const guess = picked.length ? [] : guessMuscles(name);

  return (
    <>
      {label ? (
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Change muscles for ${name}`}
          className="-ml-1 mt-1 flex min-h-9 flex-wrap items-center gap-1.5 rounded-xl px-1 py-0.5 text-zinc-400 transition hover:text-zinc-200 active:bg-zinc-900"
        >
          {pills}
          <PencilIcon className="ml-0.5 h-3.5 w-3.5 opacity-70" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-zinc-700 px-3 text-xs font-semibold text-zinc-300 transition hover:border-accent hover:text-accent active:scale-95"
        >
          <PlusIcon className="h-3.5 w-3.5" /> Add muscle groups
        </button>
      )}
      <EditExerciseDialog
        open={editing}
        onClose={() => setEditing(false)}
        id={id}
        name={name}
        equipment={equipment}
        customEquipment={customEquipment}
        muscles={picked.length ? picked : guess}
        description={description}
      />
    </>
  );
}
