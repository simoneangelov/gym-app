"use client";

import { formatWeight } from "@/lib/format";

/**
 * A labeled number box for weight or reps. Tapping it opens the phone's number keypad and
 * selects the current value, so typing replaces it.
 */
export function NumberField({
  name,
  label,
  defaultValue,
  decimal,
  required,
}: {
  name: string;
  label: string;
  defaultValue?: number;
  /** Allow decimals (weights). Reps are whole numbers. */
  decimal?: boolean;
  required?: boolean;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-medium text-zinc-500">{label}</span>
      <input
        name={name}
        type="number"
        inputMode={decimal ? "decimal" : "numeric"}
        enterKeyHint="done"
        min={0}
        step={decimal ? "any" : "1"}
        defaultValue={defaultValue === undefined ? undefined : formatWeight(defaultValue)}
        onFocus={(e) => e.target.select()}
        required={required}
        placeholder="0"
        className="h-13 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-center text-lg font-semibold tabular-nums text-zinc-50 outline-none placeholder:text-zinc-600 focus:border-accent"
      />
    </label>
  );
}
