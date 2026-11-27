"use client";

import { SET_TYPE_LABELS, SET_TYPES, type SetType } from "@/lib/sets";

/** Segmented control for a set's type, submitted as `set_type`. */
export function SetTypePicker({ defaultValue = "normal" }: { defaultValue?: SetType }) {
  return (
    <fieldset className="grid grid-cols-4 gap-1 rounded-xl border border-zinc-800 p-1">
      <legend className="sr-only">Set type</legend>
      {SET_TYPES.map((t) => (
        <label key={t} className="relative">
          <input type="radio" name="set_type" value={t} defaultChecked={t === defaultValue} className="peer sr-only" />
          <span className="flex h-9 cursor-pointer items-center justify-center rounded-lg text-xs font-medium text-zinc-400 transition peer-checked:bg-accent peer-checked:text-zinc-950 peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
            {SET_TYPE_LABELS[t]}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
