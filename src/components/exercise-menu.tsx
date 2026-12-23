"use client";

import { useEffect, useRef, useState } from "react";
import { removeExerciseFromWorkout } from "@/app/actions";
import { EditExerciseDialog } from "./edit-exercise-button";
import { ExerciseNoteDialog } from "./exercise-note";
import { CardioTrendsDialog } from "./cardio-trends-dialog";
import { TrendsDialog } from "./trends-dialog";
import { CalculatorSheet } from "./calculator-sheet";
import { CalculatorIcon, ChartIcon, DotsIcon, LinkIcon, NoteIcon, PencilIcon, SwapIcon, TrashIcon } from "./icons";
import { SwapExerciseDialog } from "./swap-exercise";
import { RemoveForm } from "./removable";
import { SupersetDialog, type SupersetProps } from "./superset-button";
import { UnitSwitchItem } from "./unit-switch-item";
import type { WeightUnit } from "@/lib/units";

/**
 * The ⋯ menu on an exercise card: Add note (this workout only), See trends, Edit exercise, Use
 * kilograms/pounds (this exercise only), Calculator (plates and 1RM %), Superset with…, Swap exercise (another in its place,
 * this workout only), and Remove from workout (which asks first). Drop sets are added from a set's editor instead.
 */
export function ExerciseMenu({
  setCount,
  equipment,
  customEquipment,
  muscles,
  description,
  unit,
  note = null,
  bestSet = null,
  ...superset
}: SupersetProps & {
  /** Its note in this workout, if any. */
  note?: string | null;
  /** Its best working set in this workout so far (in `unit`), for the Calculator to start from. */
  bestSet?: { weight: number; reps: number } | null;
  /** The unit this exercise's weights are in (its own or the account's); the menu can switch it. */
  unit: WeightUnit;
  /** The exercise's equipment, for Edit exercise. */
  equipment: string | null;
  /** Its own equipment's name and its muscles, for Edit exercise. */
  customEquipment: string | null;
  muscles: string[] | null;
  /** The exercise's description, for Edit exercise. */
  description: string | null;
  setCount: number;
}) {
  const { workoutId, exerciseId, exerciseName } = superset;
  const [menu, setMenu] = useState(false);
  const [supersetOpen, setSupersetOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [trendsOpen, setTrendsOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const confirm = useRef<HTMLDialogElement>(null);

  // Close the menu on a tap outside it or Escape.
  useEffect(() => {
    if (!menu) return;
    const outside = (e: Event) =>
      !wrap.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const item =
    "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition hover:bg-zinc-800 active:bg-zinc-800 disabled:opacity-40";

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={() => setMenu((m) => !m)}
        aria-haspopup="menu"
        aria-expanded={menu}
        aria-label={`More for ${exerciseName}`}
        className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:text-zinc-100 active:scale-95"
      >
        <DotsIcon className="h-5 w-5" />
      </button>

      {menu && (
        <div
          role="menu"
          className="card absolute top-full right-0 z-30 mt-1 w-56 bg-zinc-900 p-1 shadow-xl shadow-black/20"
        >
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setMenu(false);
              setNoteOpen(true);
            }}
          >
            <NoteIcon className="h-[18px] w-[18px] text-zinc-400" />
            {note ? "Edit note" : "Add note"}
          </button>
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setMenu(false);
              setTrendsOpen(true);
            }}
          >
            <ChartIcon className="h-[18px] w-[18px] text-zinc-400" />
            See trends
          </button>
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setMenu(false);
              setEditOpen(true);
            }}
          >
            <PencilIcon className="h-[18px] w-[18px] text-zinc-400" />
            Edit exercise
          </button>
          {/* Pounds or kilograms for this exercise only (not for cardio). */}
          {equipment !== "cardio" && (
            <UnitSwitchItem exerciseId={exerciseId} unit={unit} className={item} onDone={() => setMenu(false)} />
          )}
          {/* Plates per side and 1RM percentages (not for cardio). */}
          {equipment !== "cardio" && (
            <button
              type="button"
              role="menuitem"
              className={item}
              onClick={() => {
                setMenu(false);
                setCalcOpen(true);
              }}
            >
              <CalculatorIcon className="h-[18px] w-[18px] text-zinc-400" />
              Calculator
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setMenu(false);
              setSupersetOpen(true);
            }}
          >
            <LinkIcon className="h-[18px] w-[18px] text-zinc-400" />
            {superset.inSuperset ? "Superset options…" : "Superset with…"}
          </button>
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setMenu(false);
              setSwapOpen(true);
            }}
          >
            <SwapIcon className="h-[18px] w-[18px] text-zinc-400" />
            Swap exercise
          </button>
          <button
            type="button"
            role="menuitem"
            className={`${item} text-red-400`}
            onClick={() => {
              setMenu(false);
              confirm.current?.showModal();
            }}
          >
            <TrashIcon className="h-[18px] w-[18px]" />
            Remove from workout
          </button>
        </div>
      )}

      {/* Cardio trends are distance and time; the rest are weight × reps. */}
      {equipment === "cardio" ? (
        <CardioTrendsDialog
          open={trendsOpen}
          onClose={() => setTrendsOpen(false)}
          exerciseId={exerciseId}
          exerciseName={exerciseName}
          workoutId={workoutId}
        />
      ) : (
        <TrendsDialog
          open={trendsOpen}
          onClose={() => setTrendsOpen(false)}
          exerciseId={exerciseId}
          exerciseName={exerciseName}
          workoutId={workoutId}
          bodyweight={equipment === "bodyweight"}
        />
      )}
      <EditExerciseDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        id={exerciseId}
        name={exerciseName}
        equipment={equipment}
        customEquipment={customEquipment}
        muscles={muscles}
        description={description}
        workoutId={workoutId}
      />
      <ExerciseNoteDialog
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        workoutId={workoutId}
        exerciseId={exerciseId}
        exerciseName={exerciseName}
        note={note}
      />
      <CalculatorSheet
        open={calcOpen}
        onClose={() => setCalcOpen(false)}
        exerciseName={exerciseName}
        equipment={equipment}
        customEquipment={customEquipment}
        unit={unit}
        bestSet={bestSet}
      />
      <SwapExerciseDialog
        open={swapOpen}
        onClose={() => setSwapOpen(false)}
        workoutId={workoutId}
        exerciseId={exerciseId}
        exerciseName={exerciseName}
        setCount={setCount}
        inWorkout={superset.inWorkout}
        library={superset.library}
      />
      <SupersetDialog
        {...superset}
        open={supersetOpen}
        onClose={() => setSupersetOpen(false)}
      />

      {/* "Are you sure?" before removing the exercise and its sets from this workout. */}
      <dialog
        ref={confirm}
        aria-label="Remove exercise"
        onClick={(e) =>
          e.target === e.currentTarget && confirm.current?.close()
        }
        className="m-auto w-[calc(100%-2rem)] max-w-xs rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        {/* Hides the card right away (see Removable) while the removal saves. */}
        <RemoveForm
          action={async (fd) => {
            confirm.current?.close();
            await removeExerciseFromWorkout(fd);
          }}
          className="space-y-4 p-5"
        >
          <input type="hidden" name="workout_id" value={workoutId} />
          <input type="hidden" name="exercise_id" value={exerciseId} />
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold tracking-tight">Are you sure?</h2>
            <p className="text-sm text-zinc-400">
              {setCount
                ? `Remove ${exerciseName} and its ${setCount} set${setCount === 1 ? "" : "s"} from this workout?`
                : `Remove ${exerciseName} from this workout?`}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => confirm.current?.close()}
              className="btn-ghost h-12"
            >
              No
            </button>
            <button className="btn h-12 bg-red-400 font-semibold text-zinc-950 hover:brightness-110">
              Yes, remove
            </button>
          </div>
        </RemoveForm>
      </dialog>
    </div>
  );
}
