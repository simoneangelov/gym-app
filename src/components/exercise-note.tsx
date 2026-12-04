"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { setExerciseNote } from "@/app/actions";
import { NoteIcon, XIcon } from "./icons";

/**
 * A dialog to write a note on one exercise in this workout only ("seat at 4", "knee felt
 * off, went lighter"). Clearing it removes the note. Opened from the exercise's ⋯ menu, or
 * by tapping the note on the card.
 */
export function ExerciseNoteDialog({
  open,
  onClose,
  workoutId,
  exerciseId,
  exerciseName,
  note,
  onSaving,
}: {
  /** Called as the note starts saving, inside its transition, to show it right away. */
  onSaving?: (text: string) => void;
  open: boolean;
  onClose: () => void;
  workoutId: string;
  exerciseId: string;
  exerciseName: string;
  note: string | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(note ?? "");
  const [, start] = useTransition();

  useEffect(() => {
    if (open && !dialog.current?.open) {
      setValue(note ?? "");
      dialog.current?.showModal();
    }
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open, note]);

  // Closes at once; the card shows the note while it saves.
  const save = (text: string) => {
    dialog.current?.close();
    start(async () => {
      onSaving?.(text.trim());
      await setExerciseNote(workoutId, exerciseId, text);
    });
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`note-${exerciseId}`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(value);
        }}
        className="space-y-3 p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={`note-${exerciseId}`} className="text-xl font-bold tracking-tight break-words">
              Note on {exerciseName}
            </h2>
            <p className="mt-0.5 text-sm text-zinc-500">Just for this workout. Next time, it shows by Last time.</p>
          </div>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            className="-mt-1 -mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          rows={3}
          maxLength={500}
          autoFocus
          placeholder="Seat at 4, went lighter on the last set…"
          aria-label={`Note on ${exerciseName} for this workout`}
          className="field resize-none py-2"
        />
        <div className={`grid gap-2 ${note ? "grid-cols-2" : ""}`}>
          {note && (
            <button type="button" onClick={() => save("")} className="btn-ghost h-12">
              Remove
            </button>
          )}
          <button className="btn-primary h-12 text-base">
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}

/**
 * The note on an exercise in this workout, on its card. While you can edit the workout,
 * tapping it opens the note to change or remove.
 */
export function ExerciseNote({
  workoutId,
  exerciseId,
  exerciseName,
  note,
  editable,
  prefix,
  className = "",
}: {
  /** Shown before the note, e.g. the exercise's name in a superset. */
  prefix?: string;
  workoutId: string;
  exerciseId: string;
  exerciseName: string;
  note: string;
  editable: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  // An edit shows right away while it saves.
  const [shown, showNote] = useOptimistic(note);
  if (!shown) return null;
  const body = (
    <>
      <NoteIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
      <span className="min-w-0 whitespace-pre-wrap break-words">
        {prefix && <span className="font-semibold text-zinc-200">{prefix}: </span>}
        {shown}
      </span>
    </>
  );
  if (!editable) return <p className={`flex items-start gap-1.5 text-sm text-zinc-300 ${className}`}>{body}</p>;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Note: ${shown}. Edit note`}
        className={`flex w-full items-start gap-1.5 rounded-lg text-left text-sm text-zinc-300 transition hover:text-zinc-100 ${className}`}
      >
        {body}
      </button>
      <ExerciseNoteDialog
        open={open}
        onClose={() => setOpen(false)}
        workoutId={workoutId}
        exerciseId={exerciseId}
        exerciseName={exerciseName}
        note={note}
        onSaving={showNote}
      />
    </>
  );
}
