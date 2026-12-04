"use client";

import { useTransition } from "react";
import { setExerciseUnit } from "@/app/actions";
import type { WeightUnit } from "@/lib/units";

/**
 * A menu item that switches one exercise between pounds and kilograms ("Use kg instead" /
 * "Use lb instead"). Only that exercise changes; the account's unit stays.
 */
export function UnitSwitchItem({
  exerciseId,
  unit,
  className,
  onDone,
  label,
}: {
  exerciseId: string;
  /** The unit it's in now. */
  unit: WeightUnit;
  className: string;
  onDone: () => void;
  /** Shown before the switch, e.g. the exercise's name in a superset's menu. */
  label?: string;
}) {
  const [pending, start] = useTransition();
  const next: WeightUnit = unit === "lb" ? "kg" : "lb";
  return (
    <button
      type="button"
      role="menuitem"
      className={className}
      disabled={pending}
      onClick={() =>
        {
          // Closes the menu at once; the card switches units when it has saved.
          onDone();
          start(async () => {
            await setExerciseUnit(exerciseId, next);
          });
        }
      }
    >
      <span className="grid h-[18px] w-[18px] place-items-center text-[10px] font-black text-zinc-400 uppercase">{next}</span>
      {label ? `${label}: use ${next}` : `Use ${next === "kg" ? "kilograms" : "pounds"}`}
    </button>
  );
}
