"use client";

import { useRef, useState, useTransition } from "react";
import { addTemplateExercise, moveTemplateExercise, removeTemplateExercise } from "@/app/actions";
import { ChevronDownIcon, PlusIcon, XIcon } from "@/components/icons";
import { EquipmentTag } from "@/components/equipment";
import { ExercisePicker, type ExerciseChoice } from "@/components/exercise-picker";

export type TemplateItem = { exerciseId: string; name: string; equipment: string | null };

/**
 * A split workout's template: the exercises a workout of this type starts with, in order.
 * Reorder with the arrows, remove with ×, add from your exercises or a new one.
 */
export function TemplateEditor({
  typeId,
  typeName,
  items,
  exercises,
}: {
  typeId: string;
  typeName: string;
  items: TemplateItem[];
  /** All of your exercises, for the picker. */
  exercises: ExerciseChoice[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [session, setSession] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [, startMove] = useTransition();

  const close = () => dialog.current?.close();
  const submit = (fd: FormData) =>
    start(async () => {
      fd.set("workout_type_id", typeId);
      const result = await addTemplateExercise(undefined, fd);
      if (result?.error) setError(result.error);
      else close();
    });
  const act = (action: (fd: FormData) => Promise<void>, exerciseId: string, extra?: Record<string, string>) => {
    const fd = new FormData();
    fd.set("workout_type_id", typeId);
    fd.set("exercise_id", exerciseId);
    for (const [k, v] of Object.entries(extra ?? {})) fd.set(k, v);
    startMove(() => action(fd));
  };

  const inTemplate = new Set(items.map((i) => i.exerciseId));
  const arrow = "grid h-8 w-8 place-items-center rounded-full text-zinc-500 transition hover:text-zinc-100 active:scale-95 disabled:opacity-25";

  return (
    <div className="mt-1 mb-2 space-y-1 rounded-xl bg-zinc-800/30 p-2">
      {items.length === 0 && <p className="px-1 py-1 text-sm text-zinc-500">No exercises yet.</p>}
      <ol className="space-y-0.5">
        {items.map((it, i) => (
          <li key={it.exerciseId} className="flex min-h-10 items-center gap-2 pl-1">
            <span className="w-4 shrink-0 text-xs font-bold text-zinc-500 tabular-nums">{i + 1}</span>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span className="truncate text-sm font-medium">{it.name}</span>
              <EquipmentTag equipment={it.equipment} />
            </span>
            <button
              type="button"
              aria-label={`Move ${it.name} up`}
              disabled={i === 0}
              onClick={() => act(moveTemplateExercise, it.exerciseId, { direction: "up" })}
              className={arrow}
            >
              <ChevronDownIcon className="h-4 w-4 rotate-180" />
            </button>
            <button
              type="button"
              aria-label={`Move ${it.name} down`}
              disabled={i === items.length - 1}
              onClick={() => act(moveTemplateExercise, it.exerciseId, { direction: "down" })}
              className={arrow}
            >
              <ChevronDownIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`Remove ${it.name} from ${typeName}`}
              onClick={() => act(removeTemplateExercise, it.exerciseId)}
              className={`${arrow} hover:text-red-400`}
            >
              <XIcon className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => {
          setSession((n) => n + 1);
          setPendingId(null);
          setError(null);
          dialog.current?.showModal();
        }}
        className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-700/70 text-sm font-semibold text-zinc-500 transition hover:border-accent/50 hover:text-accent"
      >
        <PlusIcon className="h-4 w-4" strokeWidth={2.5} /> Add exercise
      </button>

      <dialog
        ref={dialog}
        aria-label={`Add an exercise to ${typeName}`}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl border border-zinc-800 bg-bg p-0 text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex max-h-[85dvh] flex-col p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight">Add exercise</h2>
              <p className="truncate text-sm text-zinc-400">to {typeName}</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
          <ExercisePicker
            key={session}
            exercises={exercises.filter((e) => !inTemplate.has(e.id))}
            pending={pending}
            pendingId={pendingId}
            error={error}
            onPick={(e) => {
              setPendingId(e.id);
              setError(null);
              const fd = new FormData();
              fd.set("exercise_id", e.id);
              submit(fd);
            }}
            onCreate={submit}
          />
        </div>
      </dialog>
    </div>
  );
}
