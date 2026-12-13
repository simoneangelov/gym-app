"use client";

import { useState, useTransition } from "react";
import { deleteCustomMuscle, renameCustomMuscle } from "@/app/actions";
import { CheckIcon, PencilIcon, TrashIcon, XIcon } from "@/components/icons";
import { MAX_MUSCLE_NAME, muscleLabel, type CustomMuscle } from "@/lib/muscles";

const iconButton =
  "grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95 disabled:opacity-50";

/** One of your own muscles or parts: its name, with rename (inline) and delete (tap twice). */
export function CustomMuscleRow({ muscle, onChange }: { muscle: CustomMuscle; onChange: () => void }) {
  const { parent, name } = muscle;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ error?: string } | undefined>, after?: () => void) => {
    setError(null);
    start(async () => {
      const result = await fn();
      if (result?.error) return setError(result.error);
      after?.();
      onChange();
    });
  };

  return (
    <div>
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim() === name) return setEditing(false);
            run(() => renameCustomMuscle(parent, name, draft), () => setEditing(false));
          }}
          className="flex min-h-10 items-center gap-1"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={`Rename ${name}`}
            maxLength={MAX_MUSCLE_NAME}
            autoFocus
            autoComplete="off"
            enterKeyHint="done"
            className="field h-10 min-w-0 flex-1 py-0"
          />
          <button className={iconButton} disabled={pending} aria-label="Save">
            <CheckIcon className="h-5 w-5" />
          </button>
          <button type="button" className={iconButton} onClick={() => (setDraft(name), setEditing(false))} aria-label="Cancel">
            <XIcon className="h-5 w-5" />
          </button>
        </form>
      ) : (
        <div className="flex min-h-10 items-center gap-1">
          <span className={`min-w-0 flex-1 truncate ${parent ? "text-sm text-zinc-200" : "font-medium"}`}>
            {name}
            <span className="ml-2 rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Yours
            </span>
          </span>
          {confirming ? (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => deleteCustomMuscle(parent, name), () => setConfirming(false))}
                className="h-9 rounded-full bg-red-500/15 px-3 text-sm font-semibold text-red-400 active:scale-95"
              >
                {pending ? "Deleting…" : "Delete"}
              </button>
              <button type="button" className={iconButton} onClick={() => setConfirming(false)} aria-label="Keep it">
                <XIcon className="h-5 w-5" />
              </button>
            </>
          ) : (
            <>
              <button type="button" className={iconButton} onClick={() => setEditing(true)} aria-label={`Rename ${name}`}>
                <PencilIcon className="h-[18px] w-[18px]" />
              </button>
              <button
                type="button"
                className={`${iconButton} hover:text-red-400`}
                onClick={() => setConfirming(true)}
                aria-label={`Delete ${name}`}
              >
                <TrashIcon className="h-[18px] w-[18px]" />
              </button>
            </>
          )}
        </div>
      )}
      {confirming && !error && (
        <p className="pb-2 text-xs text-zinc-500">
          {parent
            ? `It comes off its exercises; they keep ${muscleLabel(parent)}.`
            : "It comes off its exercises, along with its parts."}
        </p>
      )}
      {error && <p className="pb-2 text-sm text-amber-400">{error}</p>}
    </div>
  );
}
