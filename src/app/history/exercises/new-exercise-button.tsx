"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createExercise } from "@/app/actions";
import { DescriptionField } from "@/components/description-field";
import { EquipmentChips } from "@/components/equipment";
import { MuscleChips } from "@/components/muscle-chips";
import { PlusIcon, XIcon } from "@/components/icons";

/**
 * The + on History → Exercises: a round button that opens a small form for a new exercise
 * (name, equipment, optional muscles and description). It goes into your library, not into a workout.
 */
export function NewExerciseButton({ onCreated }: { onCreated: (id: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // showModal focuses the first button (the ×), so put the cursor in the name instead.
      d.querySelector<HTMLInputElement>('input[name="exercise_name"]')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => (setError(null), setOpen(true))}
        aria-label="New exercise"
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-zinc-950 shadow-sm transition active:scale-95"
      >
        <PlusIcon className="h-5 w-5" strokeWidth={2.5} />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="new-exercise-title"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className="no-scrollbar m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        {/* Mounted only while open, so each open starts blank. */}
        {open && (
          <form
            // onSubmit, not action: a form action clears the fields when it finishes, which
            // would wipe the name you typed when it comes back with an error.
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              start(async () => {
                const result = await createExercise(undefined, fd);
                if (result.error || !result.id) return setError(result.error ?? "Couldn't add it.");
                setOpen(false);
                onCreated(result.id);
              });
            }}
            className="space-y-3 p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="new-exercise-title" className="text-xl font-bold tracking-tight">
                New exercise
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-sm text-zinc-400">Name</span>
              <input
                name="exercise_name"
                required
                maxLength={80}
                autoComplete="off"
                autoCapitalize="words"
                className="field"
              />
            </label>
            <div className="space-y-1.5">
              <span className="text-sm text-zinc-400">Equipment</span>
              <EquipmentChips />
            </div>
            <MuscleChips />
            <DescriptionField />
            <button className="btn-primary h-12 w-full text-base" disabled={pending}>
              {pending ? "Adding…" : "Add"}
            </button>
            {error && <p className="text-sm text-amber-400">{error}</p>}
          </form>
        )}
      </dialog>
    </>
  );
}
