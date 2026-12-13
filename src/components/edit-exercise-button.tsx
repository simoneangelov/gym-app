"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { renameExercise } from "@/app/actions";
import { isEquipment } from "@/lib/sets";
import { DescriptionField } from "./description-field";
import { EquipmentChips } from "./equipment";
import { MuscleChips } from "./muscle-chips";
import { XIcon } from "./icons";

/**
 * "Edit exercise" (from the exercise card's ⋯ menu): change the exercise's name, equipment,
 * muscles and description.
 * This edits the exercise itself, so it changes everywhere it's logged (like on the Exercises page).
 */
export function EditExerciseDialog({
  open,
  onClose,
  id,
  name,
  equipment,
  customEquipment,
  muscles,
  description,
  workoutId,
}: {
  open: boolean;
  onClose: () => void;
  id: string;
  name: string;
  equipment: string | null;
  /** Your own equipment's name, if the exercise uses one. */
  customEquipment: string | null;
  muscles: string[] | null;
  description: string | null;
  /** Opened from a workout's card: the equipment picked here is that workout's too. */
  workoutId?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const close = onClose;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setError(null);
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <dialog
        ref={dialog}
        aria-labelledby={`edit-exercise-${id}`}
        onClose={onClose}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="no-scrollbar m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        {/* Mounted only while open, so each open starts from the saved name and equipment. */}
        {open && (
        <form
          action={(fd) =>
            start(async () => {
              const result = await renameExercise(undefined, fd);
              if (result?.error) setError(result.error);
              else close();
            })
          }
          className="space-y-3 p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id={`edit-exercise-${id}`} className="text-xl font-bold tracking-tight">
              Edit exercise
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
          <input type="hidden" name="id" value={id} />
          {workoutId && <input type="hidden" name="workout_id" value={workoutId} />}
          <label className="block space-y-1">
            <span className="text-sm text-zinc-400">Name</span>
            <input
              name="exercise_name"
              defaultValue={name}
              required
              maxLength={80}
              autoComplete="off"
              autoCapitalize="words"
              className="field"
            />
          </label>
          <div className="space-y-1.5">
            <span className="text-sm text-zinc-400">{workoutId ? "Equipment today" : "Usual equipment"}</span>
            <EquipmentChips defaultValue={isEquipment(equipment) ? equipment : null} defaultCustom={customEquipment} />
          </div>
          <MuscleChips defaultValue={muscles} />
          <DescriptionField defaultValue={description} />
          <p className="text-xs text-zinc-500">
            The name, muscles and description change everywhere you&apos;ve logged it. Equipment can differ each
            workout: tap the pill on its card.
          </p>
          <button className="btn-primary h-12 w-full text-base" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
          {error && <p className="text-sm text-amber-400">{error}</p>}
        </form>
        )}
      </dialog>
    </>
  );
}
