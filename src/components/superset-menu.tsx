"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { breakUpSuperset, removeExerciseFromWorkout } from "@/app/actions";
import { EditExerciseDialog } from "./edit-exercise-button";
import { EquipmentSheet } from "./equipment-switch";
import { equipmentLabel } from "@/lib/sets";
import { ExerciseNoteDialog } from "./exercise-note";
import { UnitSwitchItem } from "./unit-switch-item";
import type { WeightUnit } from "@/lib/units";
import type { ExerciseChoice } from "./exercise-picker";
import { CalculatorSheet } from "./calculator-sheet";
import { CalculatorIcon, ChartIcon, DotsIcon, DumbbellIcon, NoteIcon, PencilIcon, PlusIcon, SwapIcon, TrashIcon, UnlinkIcon } from "./icons";
import { SwapExerciseDialog } from "./swap-exercise";
import { supersetColor } from "./superset-colors";
import { SupersetDialog } from "./superset-button";
import { TrendsDialog } from "./trends-dialog";

type Member = {
  id: string;
  name: string;
  equipment: string | null;
  customEquipment: string | null;
  muscles: string[] | null;
  description: string | null;
  setCount: number;
  /** Its note in this workout, if any. */
  note?: string | null;
  /** The unit its weights are in (its own or the account's); the menu can switch it. */
  unit?: WeightUnit;
  /** Its best working set in this workout so far (in `unit`), for the Calculator. */
  bestSet?: { weight: number; reps: number } | null;
};

/**
 * The one ⋯ menu on a superset card. Superset-wide items first (add an exercise, break it
 * up), then each exercise's trends, Edit, lb/kg, Calculator, Swap and Remove under its name, so it's clear what
 * each affects.
 */
export function SupersetMenu({
  workoutId,
  members,
  inWorkout,
  library,
}: {
  workoutId: string;
  members: Member[];
  /** The workout's other exercises, as seen from the first member (its partners marked sameSuperset). */
  inWorkout: (ExerciseChoice & { sameSuperset: boolean })[];
  library: ExerciseChoice[];
}) {
  const [menu, setMenu] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [trends, setTrends] = useState<number | null>(null);
  const [noting, setNoting] = useState<number | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [swapping, setSwapping] = useState<number | null>(null);
  const [gear, setGear] = useState<number | null>(null);
  const [calc, setCalc] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const wrap = useRef<HTMLDivElement>(null);
  const confirm = useRef<HTMLDialogElement>(null);

  // Close the menu on a tap outside it or Escape.
  useEffect(() => {
    if (!menu) return;
    const outside = (e: Event) => !wrap.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  // "Are you sure?" opens once an exercise is picked for removal.
  useEffect(() => {
    if (removing !== null && !confirm.current?.open) confirm.current?.showModal();
  }, [removing]);

  const pick = (action: () => void) => () => {
    setMenu(false);
    action();
  };

  const breakUp = () => {
    const fd = new FormData();
    fd.set("workout_id", workoutId);
    fd.set("exercise_id", members[0].id);
    start(async () => {
      await breakUpSuperset(fd);
    });
  };

  const item =
    "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition hover:bg-zinc-800 active:bg-zinc-800";
  const doomed = removing === null ? null : members[removing];

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={() => setMenu((m) => !m)}
        aria-haspopup="menu"
        aria-expanded={menu}
        aria-label="Superset options"
        className={`grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:text-zinc-100 active:scale-95 ${
          pending ? "animate-pulse" : ""
        }`}
      >
        <DotsIcon className="h-5 w-5" />
      </button>

      {menu && (
        <div
          role="menu"
          className="card absolute top-full right-0 z-30 mt-1 w-64 bg-zinc-900 p-1 shadow-xl shadow-black/20"
        >
          <button type="button" role="menuitem" className={item} onClick={pick(() => setAdding(true))}>
            <PlusIcon className="h-[18px] w-[18px] text-zinc-400" />
            Add exercise to superset…
          </button>
          <button type="button" role="menuitem" className={item} onClick={pick(breakUp)}>
            <UnlinkIcon className="h-[18px] w-[18px] text-zinc-400" />
            Break up superset
          </button>
          {members.map((m, i) => (
            <div key={m.id} className="mt-1 border-t border-zinc-800 pt-1">
              <p className="flex items-center gap-2 px-3 pt-1.5 pb-1 text-xs font-semibold text-zinc-500">
                <span aria-hidden className={`h-3 w-3 shrink-0 rounded-sm ${supersetColor(i).swatch}`} />
                <span className="truncate">{m.name}</span>
              </p>
              {/* What it's done with today (not cardio). */}
              {m.equipment !== "cardio" && (
                <button type="button" role="menuitem" className={item} onClick={pick(() => setGear(i))}>
                  <DumbbellIcon className="h-[18px] w-[18px] text-zinc-400" />
                  <span className="min-w-0 flex-1 truncate">Equipment</span>
                  <span className="shrink-0 text-xs text-zinc-500">{equipmentLabel(m.equipment, m.customEquipment) ?? "None"}</span>
                </button>
              )}
              <button type="button" role="menuitem" className={item} onClick={pick(() => setNoting(i))}>
                <NoteIcon className="h-[18px] w-[18px] text-zinc-400" />
                {m.note ? "Edit note" : "Add note"}
              </button>
              <button type="button" role="menuitem" className={item} onClick={pick(() => setTrends(i))}>
                <ChartIcon className="h-[18px] w-[18px] text-zinc-400" />
                See trends
              </button>
              <button type="button" role="menuitem" className={item} onClick={pick(() => setEditing(i))}>
                <PencilIcon className="h-[18px] w-[18px] text-zinc-400" />
                Edit
              </button>
              {/* Pounds or kilograms for this exercise only. */}
              {m.unit && m.equipment !== "cardio" && (
                <UnitSwitchItem exerciseId={m.id} unit={m.unit} className={item} onDone={() => setMenu(false)} />
              )}
              {m.equipment !== "cardio" && (
                <button type="button" role="menuitem" className={item} onClick={pick(() => setCalc(i))}>
                  <CalculatorIcon className="h-[18px] w-[18px] text-zinc-400" />
                  Calculator
                </button>
              )}
              <button type="button" role="menuitem" className={item} onClick={pick(() => setSwapping(i))}>
                <SwapIcon className="h-[18px] w-[18px] text-zinc-400" />
                Swap exercise
              </button>
              <button
                type="button"
                role="menuitem"
                className={`${item} text-red-400`}
                onClick={pick(() => setRemoving(i))}
              >
                <TrashIcon className="h-[18px] w-[18px]" />
                Remove from workout
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Dialogs stay mounted outside the menu, which unmounts when it closes. */}
      <SupersetDialog
        open={adding}
        onClose={() => setAdding(false)}
        workoutId={workoutId}
        exerciseId={members[0].id}
        exerciseName={members.map((m) => m.name).join(" + ")}
        inWorkout={inWorkout}
        library={library}
        inSuperset={false}
      />
      {members.map((m, i) => (
        <EquipmentSheet
          key={`gear-${m.id}`}
          open={gear === i}
          onClose={() => setGear(null)}
          workoutId={workoutId}
          exerciseId={m.id}
          exerciseName={m.name}
          equipment={m.equipment}
          custom={m.customEquipment}
        />
      ))}
      {members.map((m, i) => (
        <ExerciseNoteDialog
          key={`note-${m.id}`}
          open={noting === i}
          onClose={() => setNoting(null)}
          workoutId={workoutId}
          exerciseId={m.id}
          exerciseName={m.name}
          note={m.note ?? null}
        />
      ))}
      {members.map((m, i) => (
        <TrendsDialog
          key={`trends-${m.id}`}
          open={trends === i}
          onClose={() => setTrends(null)}
          exerciseId={m.id}
          exerciseName={m.name}
          workoutId={workoutId}
          bodyweight={m.equipment === "bodyweight"}
        />
      ))}
      {members.map((m, i) => (
        <EditExerciseDialog
          key={m.id}
          open={editing === i}
          onClose={() => setEditing(null)}
          id={m.id}
          name={m.name}
          equipment={m.equipment}
          customEquipment={m.customEquipment}
          muscles={m.muscles}
          description={m.description}
          workoutId={workoutId}
        />
      ))}
      {members.map((m, i) => (
        <CalculatorSheet
          key={`calc-${m.id}`}
          open={calc === i}
          onClose={() => setCalc(null)}
          exerciseName={m.name}
          equipment={m.equipment}
          customEquipment={m.customEquipment}
          unit={m.unit ?? "lb"}
          bestSet={m.bestSet}
        />
      ))}
      {/* Swapping keeps the new one in this superset, in the same spot. */}
      {members.map((m, i) => (
        <SwapExerciseDialog
          key={`swap-${m.id}`}
          open={swapping === i}
          onClose={() => setSwapping(null)}
          workoutId={workoutId}
          exerciseId={m.id}
          exerciseName={m.name}
          setCount={m.setCount}
          inWorkout={[...inWorkout, ...members]}
          library={library}
        />
      ))}
      <dialog
        ref={confirm}
        aria-label="Remove exercise"
        onClose={() => setRemoving(null)}
        onClick={(e) => e.target === e.currentTarget && confirm.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-xs rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        {doomed && (
          <form
            action={async (fd) => {
              confirm.current?.close();
              await removeExerciseFromWorkout(fd);
            }}
            className="space-y-4 p-5"
          >
            <input type="hidden" name="workout_id" value={workoutId} />
            <input type="hidden" name="exercise_id" value={doomed.id} />
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold tracking-tight">Are you sure?</h2>
              <p className="text-sm text-zinc-400">
                {doomed.setCount
                  ? `Remove ${doomed.name} and its ${doomed.setCount} set${doomed.setCount === 1 ? "" : "s"} from this workout?`
                  : `Remove ${doomed.name} from this workout?`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" autoFocus onClick={() => confirm.current?.close()} className="btn-ghost h-12">
                No
              </button>
              <button className="btn h-12 bg-red-400 font-semibold text-zinc-950 hover:brightness-110">
                Yes, remove
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
