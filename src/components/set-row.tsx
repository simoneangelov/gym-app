"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { addSet, deleteSet, updateSet } from "@/app/actions";
import { formatWeight } from "@/lib/format";
import { isSetType, SET_TYPE_LABELS } from "@/lib/sets";
import { dropSetWeight, type WeightUnit } from "@/lib/units";
import { WeightTimesReps } from "./number-field";
import { CheckIcon, DropSetIcon, TrashIcon } from "./icons";
import { RemoveForm } from "./removable";
import { SubmitButton } from "./submit-button";
import { useAutoSubmit } from "./use-auto-submit";

type Props = {
  id: string;
  workoutId: string;
  /** The exercise's name and id, for adding a drop set after this set. */
  exercise: string;
  exerciseId: string;
  /** "1", "2"… for working sets, "W" for a warm-up (see setBadges). Drop sets show DropSetIcon instead. */
  badge: string;
  /** normal | warmup | drop | failure */
  setType?: string | null;
  reps: number;
  /** Already converted to the user's unit. */
  weight: number;
  unit: WeightUnit;
  /** Visitors see the set but can't tap to edit it. */
  readOnly?: boolean;
  /** Shown in place of the set-number badge; null for none (a superset card's set rows). */
  tag?: React.ReactNode;
  /** In a superset card: the exercise (equipment and name), shown small at the end of the row. */
  note?: React.ReactNode;
  /** A bodyweight exercise: the weight is what's added, shown as "BW" or "BW + 10 lb". */
  bodyweight?: boolean;
  /**
   * A dumbbell set's dumbbells (one or two), in the user's unit; `weight` is their total.
   * Shown as "45 + 45 lb" (or "45 lb · 1 DB"), and edited a box per dumbbell.
   */
  hands?: number[] | null;
  /** Drop sets sit indented under their set (off in supersets, where rows are already narrow). */
  indentDrop?: boolean;
};

/**
 * One logged set. Tap it to edit weight and reps in place, add a drop set right after it,
 * or delete it.
 * Warm-ups show "W"; drop sets show a stepping-down arrow and sit indented under the set before them;
 * sets taken to failure get a small "F" mark.
 */
export function SetRow({
  id,
  workoutId,
  exercise,
  exerciseId,
  badge: label,
  setType,
  reps,
  weight,
  unit,
  readOnly = false,
  tag,
  note,
  bodyweight = false,
  hands = null,
  indentDrop = true,
}: Props) {
  const type = isSetType(setType) ? setType : "normal";
  const typeName =
    type === "normal"
      ? `Set ${label}`
      : type === "failure"
        ? `Set ${label} (to failure)`
        : SET_TYPE_LABELS[type];
  // Open the editor: "weight"/"reps" when that number was tapped (that box opens empty and
  // focused), "row" for the rest of the row.
  const [editing, setEditing] = useState<false | "weight" | "reps" | "row">(false);
  // Changes save by themselves as you type (see useAutoSubmit); Done just closes the editor.
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const [, startDrop] = useTransition();
  // The drop set shows under this set right away while it saves (see addDropSet).
  const [pendingDrop, showPendingDrop] = useOptimistic<{
    weight: number;
    reps: number;
  } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const tappingInside = useRef(false);
  const autoSave = useAutoSubmit((data) =>
    start(async () => {
      const result = await updateSet(undefined, data);
      setError(result?.error ?? null);
      setSaved(!result?.error);
    }),
  );

  const badge = (
    <span
      className={`relative grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-bold ${
        type === "warmup"
          ? "bg-amber-400/15 text-amber-400"
          : type === "drop"
            ? "border border-accent/50 text-accent"
            : "bg-accent/12 text-accent"
      }`}
    >
      {/* Drop sets show the same stepping-down arrow as the button that adds them. */}
      {type === "drop" ? <DropSetIcon className="h-4 w-4" strokeWidth={2.5} aria-hidden /> : label}
      {type === "failure" && (
        <span className="absolute -top-1 -right-1 grid h-3.5 w-3.5 place-items-center rounded-full bg-red-400 text-[8px] font-bold text-zinc-950">
          F
        </span>
      )}
    </span>
  );
  const mark = tag === undefined ? badge : tag;
  const noteEl = note && (
    <span className="flex max-w-[55%] min-w-0 shrink-0 items-center justify-end gap-1.5 text-xs text-(--set-muted,var(--color-zinc-500))">
      {note}
    </span>
  );

  // A drop set right after this one: about 20% lighter, same reps (from what's in the boxes now).
  const addDropSet = () => {
    const current = form.current ? new FormData(form.current) : null;
    const r = Number(current?.get("reps") || reps);
    const fd = new FormData();
    fd.set("workout_id", workoutId);
    fd.set("exercise", exercise);
    fd.set("exercise_id", exerciseId);
    fd.set("after_set_id", id);
    fd.set("set_type", "drop");
    let dropped: number;
    if (hands) {
      // Each dumbbell about 20% lighter.
      const typed = [current?.get("weight"), current?.get("weight2")].map((v) => String(v ?? "").trim());
      const each = hands.map((h, i) => dropSetWeight(Number(typed[i] || h), unit));
      fd.set("dumbbells", "1");
      fd.set("weight", String(each[0]));
      fd.set("weight2", each[1] === undefined ? "" : String(each[1]));
      dropped = each.reduce((a, b) => a + b, 0);
    } else {
      dropped = dropSetWeight(Number(current?.get("weight") || weight), unit);
      fd.set("weight", String(dropped));
    }
    fd.set("reps", String(r));
    setEditing(false);
    startDrop(async () => {
      showPendingDrop({ weight: dropped, reps: r });
      const result = await addSet(undefined, fd);
      if (result?.error) {
        setError(result.error);
        setEditing("row");
      }
    });
  };

  // Drop sets hang off the set before them.
  const indent = type === "drop" && indentDrop ? "ml-6" : "";

  if (editing) {
    return (
      <li
        className={`space-y-2 py-3 ${indent}`}
        // Tapping anywhere outside the editor closes it: anything typed saves right away, and a
        // box left empty keeps the set's original number (an empty box never saves).
        // Taps on the editor's own buttons don't count as leaving (Safari doesn't focus
        // buttons, so the blur alone can't tell).
        onPointerDownCapture={() => {
          tappingInside.current = true;
          setTimeout(() => (tappingInside.current = false), 0);
        }}
        onBlur={(e) => {
          if (tappingInside.current || e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          if (form.current) autoSave.flush(form.current);
          setEditing(false);
        }}
      >
        {/* Top row: which set, save status, then delete (trash) and done (check). */}
        <div className="flex items-center gap-2">
          {mark}
          <span className="text-sm font-medium text-zinc-300">{typeName}</span>
          <span className="text-xs text-zinc-500" aria-live="polite">
            {pending ? "Saving…" : saved && !error ? "Saved" : ""}
          </span>
          <span className="flex-1" />
          <button
            type="button"
            onClick={addDropSet}
            aria-label="Add drop set after this set"
            className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:text-accent active:scale-95"
          >
            <DropSetIcon className="h-[18px] w-[18px]" />
          </button>
          <RemoveForm action={deleteSet}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="workout_id" value={workoutId} />
            <SubmitButton
              className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:text-red-400 active:scale-95"
              confirmText="Delete this set?"
              aria-label="Delete set"
            >
              <TrashIcon className="h-[18px] w-[18px]" />
            </SubmitButton>
          </RemoveForm>
          <button
            type="button"
            onClick={() => setEditing(false)}
            aria-label="Done editing"
            className="grid h-9 w-9 place-items-center rounded-full bg-accent text-zinc-950 transition active:scale-95"
          >
            <CheckIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
        <form
          ref={form}
          onInput={(e) => {
            setSaved(false);
            autoSave.onInput(e);
          }}
          onSubmit={(e) => e.preventDefault()}
        >
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="workout_id" value={workoutId} />
          {hands ? (
            <WeightTimesReps
              unit={unit}
              dumbbells
              weight={Number(formatWeight(hands[0]))}
              weight2={hands[1] === undefined ? undefined : Number(formatWeight(hands[1]))}
              reps={reps}
              labels={false}
              focus={editing === "row" ? undefined : editing}
            />
          ) : (
            <WeightTimesReps
              unit={unit}
              weight={Number(formatWeight(weight))}
              reps={reps}
              labels={false}
              focus={editing === "row" ? undefined : editing}
            />
          )}
        </form>
        {error && <p className="text-sm text-amber-400">{error}</p>}
      </li>
    );
  }

  // Weight and reps are separate tap targets (see data-field), so a tap edits that number.
  // A superset strip can tint the text to its color through --set-ink / --set-muted.
  const numbers = (
    <span className="flex flex-1 items-center self-stretch text-base text-(--set-ink,inherit)">
      <span data-field="weight" className="flex items-center self-stretch">
        {bodyweight ? (
          <>
            <span className="font-bold">BW</span>
            {weight > 0 && (
              <>
                <span className="font-bold">&nbsp;+ {formatWeight(weight)}</span>
                <span className="text-(--set-muted,var(--color-zinc-500))">&nbsp;{unit}</span>
              </>
            )}
          </>
        ) : hands ? (
          <>
            <span className="font-bold">{hands.map(formatWeight).join(" + ")}</span>
            <span className="text-(--set-muted,var(--color-zinc-500))">&nbsp;{unit}</span>
            {hands.length === 1 && (
              <span className="ml-1.5 rounded-md bg-current/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-(--set-muted,var(--color-zinc-500))">
                1 DB
              </span>
            )}
          </>
        ) : (
          <>
            <span className="font-bold">{formatWeight(weight)}</span>
            <span className="text-(--set-muted,var(--color-zinc-500))">&nbsp;{unit}</span>
          </>
        )}
        <span className="px-1.5 text-(--set-muted,var(--color-zinc-600))">×</span>
      </span>
      <span data-field="reps" className="flex flex-1 items-center self-stretch">
        <span className="font-bold">{reps}</span>
        <span className="text-(--set-muted,var(--color-zinc-500))">&nbsp;reps</span>
      </span>
    </span>
  );
  // Drop sets also get a tiny "Drop set" header over their numbers, so the arrow is never a guess.
  const summary =
    type === "drop" ? (
      <span className="flex flex-1 flex-col justify-center self-stretch">
        <DropSetLabel />
        {numbers}
      </span>
    ) : (
      numbers
    );

  if (readOnly) {
    return (
      <li className={`flex min-h-11 items-center gap-3 tabular-nums ${indent}`}>
        {mark}
        {summary}
        {noteEl}
      </li>
    );
  }

  return (
    <>
      <li className={indent}>
        <button
          type="button"
          onClick={(e) => {
            const field = (e.target as HTMLElement).closest("[data-field]")?.getAttribute("data-field");
            setEditing(field === "weight" || field === "reps" ? field : "row");
          }}
          className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 text-left tabular-nums transition hover:bg-zinc-800/30 active:bg-zinc-800/50"
          aria-label={`${typeName}: ${
            hands
              ? hands.length === 2
                ? `two dumbbells, ${hands.map(formatWeight).join(" and ")} ${unit}`
                : `one ${formatWeight(hands[0])} ${unit} dumbbell`
              : `${formatWeight(weight)} ${unit}`
          } for ${reps} reps. Tap to edit.`}
        >
          {mark}
          {summary}
          {noteEl}
        </button>
      </li>
      {pendingDrop && (
        // The drop set being saved, shown in place until the real one arrives.
        <li
          aria-hidden
          className={`${indentDrop ? "ml-6" : ""} flex min-h-11 items-center gap-3 tabular-nums opacity-60`}
        >
          {indentDrop && (
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-accent/50 text-xs font-bold text-accent">
              <DropSetIcon className="h-4 w-4" strokeWidth={2.5} />
            </span>
          )}
          <span className="flex flex-1 flex-col justify-center">
            <DropSetLabel />
            <span className="text-base">
              <span className="font-bold">
                {formatWeight(pendingDrop.weight)}
              </span>
              <span className="text-zinc-500"> {unit}</span>
              <span className="px-1.5 text-zinc-600">×</span>
              <span className="font-bold">{pendingDrop.reps}</span>
              <span className="text-zinc-500"> reps</span>
            </span>
          </span>
        </li>
      )}
    </>
  );
}

/** The tiny header over a drop set's weight and reps. */
function DropSetLabel() {
  return (
    <span className="text-[10px] leading-none font-bold tracking-wider text-accent uppercase">
      Drop set
    </span>
  );
}
