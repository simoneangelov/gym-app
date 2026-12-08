"use client";

import { useState } from "react";
import { deleteExerciseAndReturn } from "@/app/actions";
import { EditExerciseDialog } from "@/components/edit-exercise-button";
import { PencilIcon, TrashIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";

const iconButton =
  "grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 active:scale-95";

/** Edit (name, equipment, muscles, description) and delete, as icons in the exercise page's top row. */
export function ExerciseActions({
  id,
  name,
  equipment,
  customEquipment,
  muscles,
  description,
}: {
  id: string;
  name: string;
  equipment: string | null;
  customEquipment: string | null;
  muscles: string[] | null;
  description: string | null;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="-mr-2 flex items-center">
      <button type="button" onClick={() => setEditing(true)} aria-label={`Edit ${name}`} className={`${iconButton} hover:text-zinc-100`}>
        <PencilIcon className="h-[18px] w-[18px]" />
      </button>
      <form action={deleteExerciseAndReturn}>
        <input type="hidden" name="id" value={id} />
        <SubmitButton
          className={`${iconButton} hover:text-red-400`}
          confirmText={`Delete ${name} and all its logged sets?`}
          aria-label={`Delete ${name}`}
        >
          <TrashIcon className="h-[18px] w-[18px]" />
        </SubmitButton>
      </form>
      <EditExerciseDialog
        open={editing}
        onClose={() => setEditing(false)}
        id={id}
        name={name}
        equipment={equipment}
        customEquipment={customEquipment}
        muscles={muscles}
        description={description}
      />
    </div>
  );
}
