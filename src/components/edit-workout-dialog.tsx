"use client";

import { useRef } from "react";
import { updateWorkout } from "@/app/actions";
import { PencilIcon, XIcon } from "./icons";
import { SubmitButton } from "./submit-button";

/** Pencil button that opens a centered dialog to edit a workout's name, date and notes. */
export function EditWorkoutDialog({
  id,
  name,
  date,
  notes,
  className = "",
}: {
  id: string;
  name: string;
  date: string;
  notes: string | null;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Edit workout"
        className={`grid h-10 w-10 place-items-center rounded-full transition active:scale-95 ${className}`}
      >
        <PencilIcon className="h-[18px] w-[18px]" />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="edit-workout-title"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <form
          action={async (fd) => {
            // Closes at once; the page shows the change when it has saved.
            dialog.current?.close();
            await updateWorkout(fd);
          }}
          className="space-y-3 p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="edit-workout-title" className="text-xl font-bold tracking-tight">
              Edit workout
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
          <input type="hidden" name="id" value={id} />
          <label className="block space-y-1">
            <span className="text-sm text-zinc-400">Name</span>
            <input name="workout_name" autoComplete="off" defaultValue={name} maxLength={80} className="field" />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-zinc-400">Date</span>
            <input name="performed_on" type="date" defaultValue={date} className="field" />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-zinc-400">Notes</span>
            <textarea name="notes" defaultValue={notes ?? ""} rows={3} className="field" />
          </label>
          <SubmitButton className="btn-primary h-12 w-full text-base" pendingText="Saving…">
            Save
          </SubmitButton>
        </form>
      </dialog>
    </>
  );
}
