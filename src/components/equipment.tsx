"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { addCustomEquipment, listCustomEquipment } from "@/app/actions";
import { MAX_MUSCLES, MUSCLE_LABELS, MUSCLES, cleanMuscles, musclesLabel, type Muscle } from "@/lib/muscles";
import {
  EQUIPMENT_LABELS,
  EQUIPMENT_TYPES,
  MAX_CUSTOM_EQUIPMENT,
  equipmentLabel,
  type Equipment,
} from "@/lib/sets";
import { PlusIcon } from "./icons";

/**
 * Small tag next to an exercise's name, e.g. "Barbell", or your own equipment's name ("TRX").
 * Renders nothing without equipment.
 */
export function EquipmentTag({ equipment, custom }: { equipment?: string | null; custom?: string | null }) {
  const label = equipmentLabel(equipment, custom);
  if (!label) return null;
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-(--pill-bg) px-2.5 py-0.5 text-xs font-semibold text-(--pill-fg)">
      {label}
    </span>
  );
}

/** "Chest · Triceps" in small grey text; nothing without muscles. */
export function MuscleText({ muscles, className = "" }: { muscles?: unknown; className?: string }) {
  const label = musclesLabel(muscles);
  if (!label) return null;
  return <span className={`truncate text-xs text-zinc-500 ${className}`}>{label}</span>;
}

// Your own equipment, loaded once per page (and again after you add one).
let customCache: Promise<string[]> | null = null;
export function loadCustomEquipment(fresh = false) {
  if (!customCache || fresh) customCache = listCustomEquipment().catch(() => []);
  return customCache;
}

const chipClass = (on: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm transition active:scale-95 ${
    on ? "border-accent bg-accent text-zinc-950" : "border-zinc-800 text-zinc-400 hover:text-zinc-100"
  }`;

/**
 * Pick-one row of equipment chips: the built-in ones, then your own (Settings → Equipment),
 * then "+ Your own" to add one right here. Submitted as `equipment` and `custom_equipment`
 * (your own equipment goes with equipment "other"). Required: every exercise has equipment
 * ("Other" when it's none of these), so a chip can't be cleared, and the form won't submit
 * until one is picked (the hidden input carries the "Choose the equipment" message).
 */
export function EquipmentChips({
  defaultValue = null,
  defaultCustom = null,
}: {
  defaultValue?: Equipment | null;
  defaultCustom?: string | null;
}) {
  const [value, setValue] = useState<{ equipment: Equipment | null; custom: string | null }>({
    equipment: defaultCustom ? "other" : defaultValue,
    custom: defaultCustom,
  });
  const [mine, setMine] = useState<string[]>(defaultCustom ? [defaultCustom] : []);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    loadCustomEquipment().then((names) => {
      if (live) setMine((m) => mergeNames(names, m));
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (adding) input.current?.focus();
  }, [adding]);

  function add() {
    const typed = draft.trim();
    if (!typed) return setAdding(false);
    setError(null);
    start(async () => {
      const result = await addCustomEquipment(typed);
      if (result.error) return setError(result.error);
      if (result.builtIn) setValue({ equipment: result.builtIn, custom: null });
      else if (result.name) {
        const name = result.name;
        setMine((m) => mergeNames(m, [name]));
        setValue({ equipment: "other", custom: name });
        loadCustomEquipment(true);
      }
      setDraft("");
      setAdding(false);
    });
  }

  const picked = value.equipment !== null;
  return (
    <div className="space-y-2">
      <div role="radiogroup" aria-label="Equipment" aria-required className="relative flex flex-wrap gap-1.5">
        <input
          type="text"
          name="equipment"
          value={value.equipment ?? ""}
          onChange={() => {}}
          required
          tabIndex={-1}
          aria-hidden
          ref={(el) => el?.setCustomValidity(picked ? "" : "Choose the equipment.")}
          className="pointer-events-none absolute top-0 left-0 h-px w-px opacity-0"
        />
        <input type="hidden" name="custom_equipment" value={value.custom ?? ""} />
        {EQUIPMENT_TYPES.map((e) => {
          const on = value.equipment === e && !value.custom;
          return (
            <button key={e} type="button" role="radio" aria-checked={on} onClick={() => setValue({ equipment: e, custom: null })} className={chipClass(on)}>
              {EQUIPMENT_LABELS[e]}
            </button>
          );
        })}
        {mine.map((name) => {
          const on = value.custom?.toLowerCase() === name.toLowerCase();
          return (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setValue({ equipment: "other", custom: name })}
              className={chipClass(on)}
            >
              {name}
            </button>
          );
        })}
        {!adding && (
          <button
            type="button"
            onClick={() => (setError(null), setAdding(true))}
            className="inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-700 px-3 py-1.5 text-sm text-zinc-400 transition hover:text-zinc-100 active:scale-95"
          >
            <PlusIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
            Your own
          </button>
        )}
      </div>
      {adding && (
        <div className="flex items-center gap-2">
          <input
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              // Enter adds the equipment; it must not submit the exercise form around it.
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                setAdding(false);
              }
            }}
            placeholder="e.g. TRX, Landmine, Rings"
            aria-label="New equipment"
            maxLength={MAX_CUSTOM_EQUIPMENT}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            className="field h-10 min-w-0 flex-1 py-0 text-sm"
          />
          <button
            type="button"
            onClick={add}
            disabled={pending}
            className="h-10 shrink-0 rounded-full bg-accent px-4 text-sm font-semibold text-zinc-950 transition active:scale-95 disabled:opacity-60"
          >
            {pending ? "Adding…" : "Add"}
          </button>
          <button
            type="button"
            onClick={() => (setDraft(""), setAdding(false))}
            className="h-10 shrink-0 px-1 text-sm text-zinc-400 hover:text-zinc-100"
          >
            Cancel
          </button>
        </div>
      )}
      {error && <p className="text-sm text-amber-400">{error}</p>}
    </div>
  );
}

/** Both lists, no case-insensitive repeats, A to Z. */
function mergeNames(a: string[], b: string[]) {
  const seen = new Map<string, string>();
  for (const n of [...a, ...b]) if (!seen.has(n.toLowerCase())) seen.set(n.toLowerCase(), n);
  return [...seen.values()].sort((x, y) => x.localeCompare(y, undefined, { sensitivity: "base" }));
}

/**
 * Optional pick-up-to-2 row of muscle chips, submitted as `muscles` (one input per muscle)
 * plus `muscles_set`, so the server knows the form had them. Picking a third drops the
 * first one you picked.
 */
export function MuscleChips({ defaultValue }: { defaultValue?: unknown }) {
  const [value, setValue] = useState<Muscle[]>(cleanMuscles(defaultValue));
  const toggle = (m: Muscle) =>
    setValue((v) => (v.includes(m) ? v.filter((x) => x !== m) : [...v, m].slice(-MAX_MUSCLES)));
  return (
    <div className="space-y-1.5">
      <span className="text-sm text-zinc-400">
        Muscles worked <span className="text-zinc-600">· optional, up to {MAX_MUSCLES}</span>
      </span>
      <input type="hidden" name="muscles_set" value="1" />
      {value.map((m) => (
        <input key={m} type="hidden" name="muscles" value={m} />
      ))}
      <div role="group" aria-label="Muscles worked" className="flex flex-wrap gap-1.5">
        {MUSCLES.map((m) => {
          const on = value.includes(m);
          return (
            <button key={m} type="button" aria-pressed={on} onClick={() => toggle(m)} className={chipClass(on)}>
              {MUSCLE_LABELS[m]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
