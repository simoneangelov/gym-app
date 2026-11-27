"use client";

import { useState } from "react";
import { EQUIPMENT_LABELS, EQUIPMENT_TYPES, isEquipment, type Equipment } from "@/lib/sets";

/** Small tag next to an exercise's name, e.g. "Barbell". Renders nothing without equipment. */
export function EquipmentTag({ equipment }: { equipment?: string | null }) {
  if (!isEquipment(equipment)) return null;
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
      {EQUIPMENT_LABELS[equipment]}
    </span>
  );
}

/**
 * Pick-one row of equipment chips, submitted as `equipment` ("" for none). Tapping the
 * selected chip again clears it, since equipment is optional.
 */
export function EquipmentChips({ defaultValue = null }: { defaultValue?: Equipment | null }) {
  const [value, setValue] = useState<Equipment | null>(defaultValue);
  return (
    <div role="radiogroup" aria-label="Equipment" className="flex flex-wrap gap-1.5">
      <input type="hidden" name="equipment" value={value ?? ""} />
      {EQUIPMENT_TYPES.map((e) => (
        <button
          key={e}
          type="button"
          role="radio"
          aria-checked={value === e}
          onClick={() => setValue(value === e ? null : e)}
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
