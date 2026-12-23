"use client";

import { useRef } from "react";
import { formatWeight } from "@/lib/format";

/**
 * A number box with its unit inside, after the number ("135 lb", "8 reps"). Tapping it opens
 * the phone's number keypad and selects the current value, so typing replaces it.
 */
export function NumberField({
  name,
  label,
  suffix,
  defaultValue,
  hint,
  decimal,
  required,
  autoFocus,
  compact = false,
}: {
  name: string;
  /** Read out to screen readers, e.g. "Weight"; the visible label sits above the box. */
  label: string;
  /** Unit inside the box, after the number, e.g. "lb" or "reps". */
  suffix: string;
  defaultValue?: number;
  /** Faded number shown while the box is empty, e.g. the previous set's weight. */
  hint?: number;
  /** Allow decimals (weights). Reps are whole numbers. */
  decimal?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  /** Three boxes on a row (dumbbells): less padding and a narrower unit. */
  compact?: boolean;
}) {
  return (
    <label
      className={`flex h-13 min-w-0 items-center rounded-xl border border-zinc-800 bg-zinc-900 focus-within:border-accent ${
        compact ? "gap-1 px-2" : "gap-1.5 px-3"
      }`}
    >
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
        placeholder={hint === undefined ? "0" : formatWeight(hint)}
        autoFocus={autoFocus}
        aria-label={`${label} (${suffix})`}
        className="h-full w-full min-w-0 bg-transparent text-right text-lg font-semibold tabular-nums text-zinc-50 outline-none placeholder:text-zinc-600"
      />
      <span aria-hidden className={`shrink-0 text-zinc-500 ${compact ? "text-xs" : "w-9 text-sm"}`}>
        {suffix}
      </span>
    </label>
  );
}

/**
 * Weight × reps on one line, with small labels above:
 *   WEIGHT          REPS
 *   [ 135 lb ]  ×  [ 8 reps ]
 */
export function WeightTimesReps({
  unit,
  weight,
  reps,
  hintWeight,
  hintReps,
  autoFocus,
  focus,
  labels = true,
  dumbbells = false,
  weight2,
  hintWeight2,
}: {
  unit: string;
  weight?: number;
  reps?: number;
  /** Faded hints for empty boxes, e.g. the previous set. */
  hintWeight?: number;
  hintReps?: number;
  /** Put the cursor in the weight box straight away. */
  autoFocus?: boolean;
  /**
   * Editing a logged set by tapping its weight or reps: that box opens empty and focused,
   * ready to type, with the old number faded in it (left empty, nothing changes).
   */
  focus?: "weight" | "reps";
  /** The small WEIGHT / REPS labels above the boxes; the units inside always show. */
  labels?: boolean;
  /**
   * Dumbbells: a box per dumbbell (`weight` and `weight2`). The second copies the first as
   * it's typed; change it for an uneven pair, or clear it for a single dumbbell.
   */
  dumbbells?: boolean;
  weight2?: number;
  hintWeight2?: number;
}) {
  // While the two dumbbells match, the second box follows the first. Typing something else in
  // the second (or clearing it) stops that; so does editing a set logged as uneven or single.
  const paired = useRef(weight === weight2);
  const mirrorFirst = (e: React.FormEvent<HTMLDivElement>) => {
    const box = e.target as HTMLInputElement;
    const first = box.form?.elements.namedItem("weight");
    const second = box.form?.elements.namedItem("weight2");
    if (!(first instanceof HTMLInputElement) || !(second instanceof HTMLInputElement)) return;
    if (box === second) paired.current = second.value === first.value;
    else if (box === first && paired.current) second.value = first.value;
  };

  if (dumbbells) {
    const label = "text-xs font-medium uppercase tracking-wider text-zinc-500";
    return (
      <div className="space-y-1" onInput={mirrorFirst}>
        <div className="grid grid-cols-[1fr_auto_1fr_auto_0.85fr] items-center gap-x-1.5 gap-y-1">
          {labels && (
            <>
              <span aria-hidden className={`col-span-3 ${label}`}>
                Each dumbbell
              </span>
              <span />
              <span aria-hidden className={label}>
                Reps
              </span>
            </>
          )}
          <NumberField
            name="weight"
            label="First dumbbell"
            suffix={unit}
            defaultValue={weight}
            hint={hintWeight}
            decimal
            compact
            autoFocus={autoFocus || focus === "weight"}
          />
          <span aria-hidden className="text-base font-semibold text-zinc-500">
            +
          </span>
          <NumberField
            name="weight2"
            label="Second dumbbell"
            suffix={unit}
            defaultValue={weight2}
            hint={hintWeight2}
            decimal
            compact
          />
          <span aria-hidden className="text-base font-semibold text-zinc-500">
            ×
          </span>
          <NumberField
            name="reps"
            label="Reps"
            suffix="reps"
            defaultValue={focus === "reps" ? undefined : reps}
            hint={focus === "reps" ? reps : hintReps}
            autoFocus={focus === "reps"}
            compact
            required
          />
        </div>
        <input type="hidden" name="dumbbells" value="1" />
        {labels && <p className="text-xs text-zinc-500">One dumbbell? Clear the second box.</p>}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-x-2 gap-y-1">
      {labels && (
        <>
          <span aria-hidden className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Weight
          </span>
          <span />
          <span aria-hidden className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Reps
          </span>
        </>
      )}
      <NumberField
        name="weight"
        label="Weight"
        suffix={unit}
        defaultValue={focus === "weight" ? undefined : weight}
        hint={focus === "weight" ? weight : hintWeight}
        decimal
        autoFocus={autoFocus || focus === "weight"}
      />
      <span aria-hidden className="text-lg font-semibold text-zinc-500">
        ×
      </span>
      <NumberField
        name="reps"
        label="Reps"
        suffix="reps"
        defaultValue={focus === "reps" ? undefined : reps}
        hint={focus === "reps" ? reps : hintReps}
        autoFocus={focus === "reps"}
        required
      />
    </div>
  );
}
