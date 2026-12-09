"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { switchEquipment } from "@/app/actions";
import { EQUIPMENT_LABELS, SWITCHABLE_EQUIPMENT, equipmentLabel, sameEquipment } from "@/lib/sets";
import { loadCustomEquipment } from "./equipment";
import { CheckIcon } from "./icons";

/** A short sheet up from the bottom on phones (a centered card on wider screens). */
const SHEET =
  "picker-sheet mx-auto mt-auto mb-0 w-full max-w-full rounded-t-3xl border border-b-0 border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-sm sm:rounded-3xl sm:border-b";

/**
 * "What are you using today?": the equipment for one exercise in this workout. Picking one
 * switches it right away (this workout, and what it starts with next time).
 */
export function EquipmentSheet({
  open,
  onClose,
  workoutId,
  exerciseId,
  exerciseName,
  equipment,
  custom,
}: {
  open: boolean;
  onClose: () => void;
  workoutId: string;
  exerciseId: string;
  exerciseName: string;
  equipment: string | null;
  custom: string | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mine, setMine] = useState<string[]>(custom ? [custom] : []);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // Shown as picked straight away, while it saves.
  const [picked, setPicked] = useState<{ equipment: string | null; custom: string | null }>({ equipment, custom });

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      setError(null);
      setPicked({ equipment, custom });
      d.showModal();
      loadCustomEquipment().then((names) =>
        setMine((m) => [...new Set([...names, ...m])].sort((a, b) => a.localeCompare(b))),
      );
    }
    if (!open && d.open) d.close();
  }, [open, equipment, custom]);

  const choose = (next: { equipment: string; custom: string | null }) => {
    if (sameEquipment(next, { equipment, custom })) return onClose();
    setPicked(next);
    start(async () => {
      const result = await switchEquipment(workoutId, exerciseId, next.equipment, next.custom);
      if (result?.error) {
        setError(result.error);
        setPicked({ equipment, custom });
      } else onClose();
    });
  };

  const choices = [
    ...SWITCHABLE_EQUIPMENT.map((e) => ({ equipment: e as string, custom: null as string | null, label: EQUIPMENT_LABELS[e] })),
    ...mine.map((name) => ({ equipment: "other", custom: name, label: name })),
  ];

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`equipment-${workoutId}-${exerciseId}`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={SHEET}
    >
      <div className="px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] before:mx-auto before:mb-3 before:block before:h-1 before:w-10 before:rounded-full before:bg-zinc-700 before:content-[''] sm:p-5 sm:before:hidden">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">Equipment today</p>
        <h2 id={`equipment-${workoutId}-${exerciseId}`} className="mt-0.5 text-xl font-bold tracking-tight break-words">
          {exerciseName}
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Same exercise, same history. Last time shows what you used before.
        </p>
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {choices.map((c) => {
            const on = sameEquipment(c, picked);
            return (
              <li key={`${c.equipment}:${c.custom ?? ""}`}>
                <button
                  type="button"
                  onClick={() => choose(c)}
                  disabled={pending}
                  aria-pressed={on}
                  className={`flex h-12 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-sm font-semibold transition active:scale-[0.98] ${
                    on ? "border-accent bg-accent/12 text-accent" : "border-zinc-800 text-zinc-200 hover:bg-zinc-800/40"
                  }`}
                >
                  <span className="truncate">{c.label}</span>
                  {on && <CheckIcon className="h-4 w-4 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
        {error && <p className="mt-3 text-sm text-amber-400">{error}</p>}
      </div>
    </dialog>
  );
}

/**
 * The equipment pill on an exercise card. While logging it's a button: tap to switch what
 * you're using today (say, dumbbells to a barbell); otherwise it's just the label.
 */
export function EquipmentSwitch({
  workoutId,
  exerciseId,
  exerciseName,
  equipment,
  custom,
  editable,
  className,
}: {
  workoutId: string;
  exerciseId: string;
  exerciseName: string;
  equipment: string | null;
  custom: string | null;
  editable: boolean;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const label = equipmentLabel(equipment, custom);
  if (!editable) return label ? <span className={className}>{label}</span> : null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${exerciseName}: ${label ?? "no equipment"}. Change equipment`}
        className={`${className} inline-flex items-center gap-1 transition active:scale-95`}
      >
        {label ?? "Equipment"}
        <svg aria-hidden viewBox="0 0 12 12" className="h-2.5 w-2.5 opacity-70" fill="none" stroke="currentColor" strokeWidth={2}>
          <path d="M3 4.5 6 7.5 9 4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <EquipmentSheet
        open={open}
        onClose={() => setOpen(false)}
        workoutId={workoutId}
        exerciseId={exerciseId}
        exerciseName={exerciseName}
        equipment={equipment}
        custom={custom}
      />
    </>
  );
}
