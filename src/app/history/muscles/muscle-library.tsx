"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CustomMuscleRow } from "@/components/custom-muscle-row";
import { filterMuscles, worksMuscle } from "@/components/exercise-picker";
import { ChevronLeftIcon, XIcon } from "@/components/icons";
import { AddMuscle, loadCustomMuscles, partChoices, rootChoices } from "@/components/muscle-chips";
import { PICKER_SHEET, PICKER_SHEET_BODY } from "@/components/sheet";
import {
  builtInParts,
  cleanMuscles,
  muscleChipLabel,
  muscleGroups,
  muscleLabel,
  type CustomMuscle,
} from "@/lib/muscles";

/** The picker sheet, but only as tall as what's in it. */
// sm:h-fit, not h-auto: a modal dialog with height auto stretches to the viewport's height.
const AUTO_SHEET = PICKER_SHEET.replace("h-[90dvh] ", "").replace("sm:h-auto", "sm:h-fit");
const AUTO_SHEET_BODY = PICKER_SHEET_BODY.replace("h-full ", "");

export type MuscleExercise = { id: string; name: string; equipment: string | null; muscles: string[] | null };

/** Your own exercises' tags, plus any parts they use, so every part in use shows up. */
const tagsIn = (exercises: MuscleExercise[]) => exercises.flatMap((e) => cleanMuscles(e.muscles));

/**
 * The muscle list on Log → Muscles: one row per muscle with its parts and how many exercises
 * work it. Tapping a row opens that muscle (parts, exercises). "Add your own muscle" at the end.
 */
export function MuscleLibrary({ exercises, custom }: { exercises: MuscleExercise[]; custom: CustomMuscle[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const used = tagsIn(exercises);
  const roots = rootChoices(custom, used);
  // After a change: the page refreshes itself; the exercise forms' muscle list too.
  const changed = () => void loadCustomMuscles(true);

  return (
    <div className="space-y-3">
      <p className="px-1 text-sm text-zinc-400">Tap a muscle to see its parts and exercises.</p>
      <ul className="card divide-y divide-zinc-800/70 px-4">
        {roots.map((root) => {
          const parts = partChoices(root, custom, used);
          const n = exercises.filter((e) => worksMuscle(e, root)).length;
          const mine = custom.some((c) => !c.parent && c.name === root);
          return (
            <li key={root}>
              <button
                type="button"
                onClick={() => setOpen(root)}
                className="-mx-2 flex min-h-16 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-3 text-left transition hover:bg-zinc-800/30 active:bg-zinc-800/50"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{muscleLabel(root)}</span>
                    {mine && (
                      <span className="shrink-0 rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        Yours
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block truncate text-xs text-zinc-500">
                    {parts.length ? parts.map(muscleChipLabel).join(" · ") : "No parts"}
                  </span>
                </span>
                <span className="shrink-0 text-xs tabular-nums text-zinc-400">
                  {n} {n === 1 ? "exercise" : "exercises"}
                </span>
                <ChevronLeftIcon className="h-4 w-4 shrink-0 rotate-180 text-zinc-600" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="card p-4">
        <p className="mb-2 text-sm text-zinc-400">Missing one? Add your own, like Brachialis or Neck.</p>
        <AddMuscle parent="" onAdded={(tag) => (changed(), setOpen(tag))} label="Add your own muscle" />
      </div>
      <MuscleSheet
        root={open}
        exercises={exercises}
        custom={custom}
        used={used}
        onChange={changed}
        onClose={() => setOpen(null)}
      />
    </div>
  );
}

/**
 * One muscle: its parts (built in, then your own with rename/delete, then "Add part"), and
 * the exercises that work it, each with the parts it's tagged with.
 */
function MuscleSheet({
  root,
  exercises,
  custom,
  used,
  onChange,
  onClose,
}: {
  root: string | null;
  exercises: MuscleExercise[];
  custom: CustomMuscle[];
  used: string[];
  onChange: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (root && !d.open) d.showModal();
    if (!root && d.open) d.close();
  }, [root]);

  const mineRoot = root ? custom.find((c) => !c.parent && c.name === root) : undefined;
  const builtIn = root ? builtInParts(root) : [];
  const mineParts = root ? custom.filter((c) => c.parent === root) : [];
  // Parts used on exercises that aren't built in or saved (shouldn't happen, but show them).
  const otherParts = root
    ? partChoices(root, custom, used).filter((p) => !builtIn.includes(p) && !mineParts.some((c) => `${root}/${c.name}` === p))
    : [];
  const working = root ? exercises.filter((e) => worksMuscle(e, root)) : [];

  return (
    <dialog
      ref={dialog}
      aria-label={root ? muscleLabel(root) : "Muscle"}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={AUTO_SHEET}
    >
      {root && (
        <div className={AUTO_SHEET_BODY}>
          <div className="mb-3 flex items-start justify-between gap-3">
            <h2 className="min-w-0 truncate text-xl font-bold tracking-tight">{muscleLabel(root)}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="no-scrollbar -mx-1 min-h-0 space-y-5 overflow-y-auto px-1 pb-1">
            {mineRoot && (
              <section>
                <h3 className="mb-1 text-xs font-medium uppercase tracking-wider text-zinc-500">Your muscle</h3>
                <CustomMuscleRow muscle={mineRoot} onChange={() => (onChange(), onClose())} />
              </section>
            )}

            <section>
              <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">Parts</h3>
              {builtIn.length + otherParts.length > 0 && (
                <div className="mb-1 flex flex-wrap gap-1.5">
                  {[...builtIn, ...otherParts].map((p) => (
                    <span key={p} className="rounded-full border border-zinc-800 px-3 py-1 text-sm text-zinc-300">
                      {muscleChipLabel(p)}
                    </span>
                  ))}
                </div>
              )}
              {mineParts.map((c) => (
                <CustomMuscleRow key={c.name} muscle={c} onChange={onChange} />
              ))}
              <div className="mt-2">
                <AddMuscle parent={root} onAdded={onChange} label="Add a part" />
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                Parts are optional. Tag an exercise with one (like Side delts) and its sets count for the part and
                for {muscleLabel(root)}.
              </p>
            </section>

            <section>
              <h3 className="mb-1 text-xs font-medium uppercase tracking-wider text-zinc-500">
                Exercises · {working.length}
              </h3>
              {working.length ? (
                <ul className="divide-y divide-zinc-800/70">
                  {working.map((e) => {
                    const picked = cleanMuscles(e.muscles).length > 0;
                    const g = muscleGroups(filterMuscles(e));
                    const i = g.findIndex((x) => x.root === root);
                    const parts = g[i]?.parts ?? [];
                    const note = [
                      ...parts.map(muscleChipLabel),
                      g.length > 1 ? (i === 0 ? "main muscle" : "second muscle") : "",
                      picked ? "" : "guessed from the name",
                    ].filter(Boolean);
                    return (
                      <li key={e.id}>
                        <Link
                          href={`/history/exercises/${e.id}`}
                          className="flex min-h-12 items-center gap-3 py-2 text-sm hover:text-accent"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">{e.name}</span>
                            {note.length > 0 && <span className="block truncate text-xs text-zinc-500">{note.join(" · ")}</span>}
                          </span>
                          <ChevronLeftIcon className="h-4 w-4 shrink-0 rotate-180 text-zinc-600" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="py-2 text-sm text-zinc-400">
                  No exercises yet. Pick {muscleLabel(root)} when you make or edit an exercise.
                </p>
              )}
            </section>
          </div>
        </div>
      )}
    </dialog>
  );
}

