"use client";

import { useState, useTransition } from "react";
import { addCustomMuscle, deleteCustomMuscle, renameCustomMuscle } from "@/app/actions";
import { CheckIcon, PencilIcon, TrashIcon, XIcon } from "@/components/icons";
import { rootChoices } from "@/components/muscle-chips";
import { MAX_MUSCLE_NAME, builtInParts, isMuscle, customTag, muscleChipLabel, muscleLabel, type CustomMuscle } from "@/lib/muscles";

const iconButton =
  "grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95 disabled:opacity-50";

/**
 * Log → Exercises → Muscles: every muscle with its parts (built-in ones fixed), your own
 * muscles and parts with rename (exercises follow) and delete (they come off exercises), and
 * a form to add one, on its own or as part of a muscle. `onChange` runs after each change.
 */
export function MuscleEditor({ custom, onChange }: { custom: CustomMuscle[]; onChange: () => void }) {
  const [draft, setDraft] = useState("");
  const [parent, setParent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const roots = rootChoices(custom);

  function add() {
    if (!draft.trim()) return;
    setError(null);
    setNote(null);
    start(async () => {
      const result = await addCustomMuscle(parent, draft);
      if (result.error) return setError(result.error);
      const tag = result.tag ?? "";
      if (isMuscle(tag) || builtInParts(parent).includes(tag)) setNote(`${muscleLabel(tag)} is already built in.`);
      else if (custom.some((c) => customTag(c) === tag)) setNote(`You already have ${muscleLabel(tag)}.`);
      else onChange();
      setDraft("");
    });
  }

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-zinc-800/70">
        {roots.map((root) => {
          const mineRoot = custom.find((c) => !c.parent && c.name === root);
          const mineParts = custom.filter((c) => c.parent === root);
          const builtIn = builtInParts(root);
          return (
            <li key={root} className="py-2">
              {mineRoot ? (
                <CustomRow muscle={mineRoot} onChange={onChange} />
              ) : (
                <div className="flex min-h-10 items-center font-medium">{muscleLabel(root)}</div>
              )}
              {(builtIn.length > 0 || mineParts.length > 0) && (
                <div className="pl-3">
                  {builtIn.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pb-1" aria-label={`Built-in parts of ${muscleLabel(root)}`}>
                      {builtIn.map((p) => (
                        <span key={p} className="rounded-full border border-zinc-800 px-2.5 py-0.5 text-xs text-zinc-500">
                          {muscleChipLabel(p)}
                        </span>
                      ))}
                    </div>
                  )}
                  {mineParts.map((c) => (
                    <CustomRow key={c.name} muscle={c} onChange={onChange} />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
        className="space-y-2"
      >
        <div className="flex items-center gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={parent ? `New part of ${muscleLabel(parent).toLowerCase()}` : "Add your own, e.g. Brachialis"}
            aria-label="New muscle"
            maxLength={MAX_MUSCLE_NAME}
            autoComplete="off"
            autoCapitalize="sentences"
            enterKeyHint="done"
            className="field min-w-0 flex-1"
          />
          <button className="btn-primary h-12 shrink-0 px-5" disabled={pending || !draft.trim()}>
            {pending ? "…" : "Add"}
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm text-zinc-400">
          Part of
          <select value={parent} onChange={(e) => setParent(e.target.value)} className="field h-10 flex-1 py-0 text-sm">
            <option value="">Nothing, it&apos;s its own muscle</option>
            {roots.map((r) => (
              <option key={r} value={r}>
                {muscleLabel(r)}
              </option>
            ))}
          </select>
        </label>
      </form>
      {error && <p className="text-sm text-amber-400">{error}</p>}
      {note && <p className="text-sm text-zinc-400">{note}</p>}
    </div>
  );
}

/** One of your own: its name, with rename (inline) and delete (tap twice). */
function CustomRow({ muscle, onChange }: { muscle: CustomMuscle; onChange: () => void }) {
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
