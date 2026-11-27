"use client";

import { formatWeight } from "@/lib/format";

/**
 * A number box with its unit inside, at the end ("135 lb"). Tapping it opens the
 * phone's number keypad and selects the current value, so typing replaces it.
 */
export function NumberField({
  name,
  label,
  suffix,
  defaultValue,
  decimal,
  required,
}: {
  name: string;
  /** Shown as the placeholder and read out to screen readers, e.g. "Weight". */
  label: string;
  /** Unit inside the box, after the number, e.g. "lb". */
  suffix?: string;
  defaultValue?: number;
  /** Allow decimals (weights). Reps are whole numbers. */
  decimal?: boolean;
  required?: boolean;
}) {
  return (
    <label className="flex h-13 min-w-0 items-center rounded-xl border border-zinc-800 bg-zinc-900 pr-3 focus-within:border-accent">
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
        placeholder={label}
        aria-label={suffix ? `${label} (${suffix})` : label}
        className="h-full w-full min-w-0 bg-transparent pl-3 text-right text-lg font-semibold tabular-nums text-zinc-50 outline-none placeholder:text-base placeholder:font-normal placeholder:text-zinc-500"
      />
      {suffix && (
        <span aria-hidden className="ml-1.5 shrink-0 text-sm text-zinc-500">
          {suffix}
        </span>
      )}
    </label>
  );
}

/** Weight × reps on one line: "[ 135 lb ] × [ 8 ]", reading "Weight lb × Reps" when empty. */
export function WeightTimesReps({
  unit,
  weight,
  reps,
}: {
  unit: string;
  weight?: number;
  reps?: number;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
      <NumberField name="weight" label="Weight" suffix={unit} defaultValue={weight} decimal />
      <span aria-hidden className="text-lg font-semibold text-zinc-500">
        ×
      </span>
      <NumberField name="reps" label="Reps" defaultValue={reps} required />
    </div>
  );
}
