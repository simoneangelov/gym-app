"use client";

import { useState } from "react";
import { EQUIPMENT_LABELS, EQUIPMENT_TYPES, isEquipment, type Equipment } from "@/lib/sets";

/** Small tag next to an exercise's name, e.g. "Barbell". Renders nothing without equipment. */
export function EquipmentTag({ equipment }: { equipment?: string | null }) {
  if (!isEquipment(equipment)) return null;
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-(--pill-bg) px-2.5 py-0.5 text-xs font-semibold text-(--pill-fg)">
      {EQUIPMENT_LABELS[equipment]}
    </span>
  );
}

/**
 * Pick-one row of equipment chips, submitted as `equipment`. Required: every exercise has
 * equipment ("Other" when it's none of these), so a chip can't be cleared, and the form
 * won't submit until one is picked (the hidden input carries the "Choose the equipment"
 * message).
 */
export function EquipmentChips({ defaultValue = null }: { defaultValue?: Equipment | null }) {
  const [value, setValue] = useState<Equipment | null>(defaultValue);
  return (
    <div role="radiogroup" aria-label="Equipment" aria-required className="relative flex flex-wrap gap-1.5">
      <input
        type="text"
        name="equipment"
        value={value ?? ""}
        onChange={() => {}}
        required
        tabIndex={-1}
        aria-hidden
        ref={(el) => el?.setCustomValidity(value ? "" : "Choose the equipment.")}
        className="pointer-events-none absolute top-0 left-0 h-px w-px opacity-0"
      />
      {EQUIPMENT_TYPES.map((e) => (
        <button
          key={e}
          type="button"
          role="radio"
          aria-checked={value === e}
          onClick={() => setValue(e)}
          className={`rounded-full border px-3 py-1.5 text-sm transition active:scale-95 ${
            value === e ? "border-accent bg-accent text-zinc-950" : "border-zinc-800 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          {EQUIPMENT_LABELS[e]}
        </button>
      ))}
    </div>
  );
}
