"use client";

import { useState, useTransition } from "react";
import { addCustomEquipment, deleteCustomEquipment, renameCustomEquipment } from "@/app/actions";
import { CheckIcon, PencilIcon, TrashIcon, XIcon } from "@/components/icons";
import { EQUIPMENT_LABELS, EQUIPMENT_TYPES, MAX_CUSTOM_EQUIPMENT } from "@/lib/sets";

const iconButton =
  "grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95 disabled:opacity-50";

/**
 * Settings → Equipment: the built-in types (fixed), and your own, which you can add, rename
 * (their exercises follow) and delete (their exercises become "Other").
 */
export function EquipmentEditor({ names }: { names: string[] }) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function add() {
    if (!draft.trim()) return;
    setError(null);
    start(async () => {
      const result = await addCustomEquipment(draft);
      if (result.error) return setError(result.error);
      if (result.builtIn) return setError(`${EQUIPMENT_LABELS[result.builtIn]} is already built in.`);
      setDraft("");
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" aria-label="Built-in equipment">
        {EQUIPMENT_TYPES.map((e) => (
          <span key={e} className="rounded-full border border-zinc-800 px-3 py-1 text-sm text-zinc-500">
            {EQUIPMENT_LABELS[e]}
          </span>
        ))}
      </div>
      {names.length > 0 && (
        <ul className="divide-y divide-zinc-800/70">
          {names.map((n) => (
            <CustomRow key={n} name={n} />
          ))}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
        className="flex items-center gap-2"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add your own, e.g. TRX"
          aria-label="New equipment"
          maxLength={MAX_CUSTOM_EQUIPMENT}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          className="field min-w-0 flex-1"
        />
        <button className="btn-primary h-12 shrink-0 px-5" disabled={pending || !draft.trim()}>
          {pending ? "…" : "Add"}
        </button>
      </form>
      {error && <p className="text-sm text-amber-400">{error}</p>}
    </div>
  );
}

/** One of your own: its name, with rename (inline) and delete (tap twice). */
function CustomRow({ name }: { name: string }) {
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
    });
  };

  return (
    <li className="py-1">
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim() === name) return setEditing(false);
            run(() => renameCustomEquipment(name, draft), () => setEditing(false));
          }}
          className="flex min-h-12 items-center gap-1"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={`Rename ${name}`}
            maxLength={MAX_CUSTOM_EQUIPMENT}
            autoFocus
            autoComplete="off"
            autoCapitalize="words"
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
        <div className="flex min-h-12 items-center gap-1">
          <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
          {confirming ? (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => deleteCustomEquipment(name), () => setConfirming(false))}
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
      {confirming && !error && <p className="pb-2 text-xs text-zinc-500">Its exercises will show as Other.</p>}
      {error && <p className="pb-2 text-sm text-amber-400">{error}</p>}
    </li>
  );
}
