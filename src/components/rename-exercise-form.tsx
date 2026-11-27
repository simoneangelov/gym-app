"use client";

import { useActionState } from "react";
import { renameExercise } from "@/app/actions";
import { isEquipment } from "@/lib/sets";
import { EquipmentChips } from "./equipment";

/** Edit an exercise's name, equipment and description (on the Exercises page). */
export function RenameExerciseForm({
  id,
  name,
  equipment,
  description,
}: {
  id: string;
  name: string;
  equipment: string | null;
  description: string | null;
}) {
  const [state, action, pending] = useActionState(renameExercise, undefined);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <input
          name="exercise_name"
          autoComplete="off"
          defaultValue={name}
          required
          maxLength={80}
          aria-label="Exercise name"
          autoCapitalize="words"
          className="field"
        />
        <button className="btn-ghost h-12 shrink-0" disabled={pending}>
          {pending ? "…" : "Save"}
        </button>
      </div>
      <EquipmentChips defaultValue={isEquipment(equipment) ? equipment : null} />
      <input
        name="description"
        defaultValue={description ?? ""}
        maxLength={160}
        placeholder="Description (optional)"
        aria-label="Description"
        autoComplete="off"
        autoCapitalize="sentences"
        className="field"
      />
      {state?.error && <p className="text-sm text-amber-400">{state.error}</p>}
      {state?.message && <p className="text-sm text-accent">Saved.</p>}
    </form>
  );
}
