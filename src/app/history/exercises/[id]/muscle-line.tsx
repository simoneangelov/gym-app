"use client";

import { useState } from "react";
import { EditExerciseDialog } from "@/components/edit-exercise-button";
import { PencilIcon, PlusIcon } from "@/components/icons";
import { cleanMuscles, guessMuscles, musclesLabel } from "@/lib/muscles";

/**
 * The muscles under an exercise's name, tappable to change them. With none picked yet it's an
 * "Add muscle groups" button, and the edit form starts with a guess from the name (Bench Press
 * → Chest) for you to keep or change. Visitors just see the text.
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
  const label = musclesLabel(picked);
  if (!canEdit) return label ? <p className="mt-1 text-sm font-medium text-zinc-400">{label}</p> : null;
  if (equipment === "cardio" && !label) return null;
  const guess = picked.length ? [] : guessMuscles(name);

  return (
    <>
      {label ? (
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Change muscles for ${name}`}
          className="-ml-1 mt-0.5 inline-flex min-h-8 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-zinc-400 transition hover:text-zinc-200 active:bg-zinc-900"
        >
          {label}
          <PencilIcon className="h-3.5 w-3.5 opacity-70" />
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
