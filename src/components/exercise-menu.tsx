"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { addSet, removeExerciseFromWorkout } from "@/app/actions";
import { dropSetWeight, type WeightUnit } from "@/lib/units";
import { EditExerciseDialog } from "./edit-exercise-button";
import { DropSetIcon, LinkIcon, PencilIcon, TrashIcon } from "./icons";
import { SupersetDialog, type SupersetProps } from "./superset-button";

function DotsIcon(p: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}

/**
 * The ⋯ menu on an exercise card: Edit exercise, Add drop set, Superset with…, and Remove
 * from workout (which asks first).
 */
export function ExerciseMenu({
  unit,
  last,
  setCount,
  equipment,
  ...superset
}: SupersetProps & {
  /** The exercise's equipment, for Edit exercise. */
  equipment: string | null;
  unit: WeightUnit;
  /** The last set logged for this exercise, weight in the user's unit (for the drop set). */
  last: { weight: number; reps: number } | null;
  setCount: number;
}) {
  const { workoutId, exerciseId, exerciseName } = superset;
  const [menu, setMenu] = useState(false);
  const [supersetOpen, setSupersetOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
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

  const addDropSet = () => {
    if (!last) return;
    setMenu(false);
    const fd = new FormData();
    fd.set("workout_id", workoutId);
    fd.set("exercise", exerciseName);
    fd.set("exercise_id", exerciseId);
    fd.set("reps", String(last.reps));
    fd.set("weight", String(dropSetWeight(last.weight, unit)));
    fd.set("set_type", "drop");
    start(async () => {
      await addSet(undefined, fd);
    });
  };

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
        className={`grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:text-zinc-100 active:scale-95 ${
          pending ? "animate-pulse" : ""
        }`}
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
              setEditOpen(true);
            }}
          >
            <PencilIcon className="h-[18px] w-[18px] text-zinc-400" />
            Edit exercise
          </button>
          <button type="button" role="menuitem" className={item} onClick={addDropSet} disabled={!last}>
            <DropSetIcon className="h-[18px] w-[18px] text-zinc-400" />
            Add drop set
          </button>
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

      <EditExerciseDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        id={exerciseId}
        name={exerciseName}
        equipment={equipment}
      />
      <SupersetDialog {...superset} open={supersetOpen} onClose={() => setSupersetOpen(false)} />

      {/* "Are you sure?" before removing the exercise and its sets from this workout. */}
      <dialog
        ref={confirm}
        aria-label="Remove exercise"
        onClick={(e) => e.target === e.currentTarget && confirm.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-xs rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <form
          action={(fd) =>
            start(async () => {
              confirm.current?.close();
              await removeExerciseFromWorkout(fd);
            })
          }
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
            <button type="button" autoFocus onClick={() => confirm.current?.close()} className="btn-ghost h-12">
              No
            </button>
            <button className="btn h-12 bg-red-400 font-semibold text-zinc-950 hover:brightness-110">Yes, remove</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
