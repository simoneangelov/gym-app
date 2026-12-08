"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EquipmentTag, MuscleText } from "@/components/equipment";
import { ExerciseFilters, exerciseSearchText, passesFilters } from "@/components/exercise-picker";
import type { Muscle } from "@/lib/muscles";
import { ChevronDownIcon } from "@/components/icons";
import { exerciseMatches } from "@/lib/sets";
import { NewExerciseButton } from "./new-exercise-button";

export type ExerciseListRow = {
  id: string;
  name: string;
  equipment: string | null;
  custom_equipment: string | null;
  muscles: string[] | null;
  /** Date of the last session (YYYY-MM-DD), null if never logged. */
  last: string | null;
  lastLabel: string | null;
  /** The headline number, e.g. "185 × 5" or "3.1 mi". */
  best: string | null;
  /** Recent sessions' est. 1RM (or reps, distance), oldest first, for the little trend line. */
  spark: number[];
};

/** A tiny trend line: no axes, just the shape of the last few sessions. */
function Sparkline({ values }: { values: number[] }) {
  const W = 64;
  const H = 18;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (W - 4) + 2, H - 3 - ((v - min) / span) * (H - 6)]);
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden className="shrink-0 overflow-visible">
      <polyline
        points={pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
        opacity={0.85}
      />
      <circle cx={lx} cy={ly} r={2.5} fill="var(--color-accent)" />
    </svg>
  );
}

/**
 * History → Exercises: one row per exercise (name, equipment, last time, a small trend line
 * and the best set), most recent first. Each opens the exercise's own page. The + adds a new
 * exercise to your library; a search box shows up once the list gets long.
 */
export function ExerciseList({
  rows,
  canAdd,
  empty,
}: {
  rows: ExerciseListRow[];
  /** Show the + for a new exercise (not for visitors). */
  canAdd: boolean;
  /** Shown when there are no exercises at all. */
  empty: string;
}) {
  const [query, setQuery] = useState("");
  // A just-added exercise: scrolled to and briefly highlighted once it shows up in the list.
  const [added, setAdded] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const filtering = !!query.trim() || !!equipment || !!muscle;
  const shown = rows.filter((r) => passesFilters(r, equipment, muscle) && exerciseMatches(exerciseSearchText(r), query));

  useEffect(() => {
    if (added) list.current?.querySelector(`[data-id="${added}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [added, rows]);

  function onCreated(id: string) {
    setQuery("");
    setAdded(id);
    setTimeout(() => setAdded((a) => (a === id ? null : a)), 2500);
  }

  return (
    <div className="space-y-3">
      {(canAdd || rows.length > 8) && (
        <div className="flex items-center gap-2">
          {rows.length > 8 && (
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search exercises"
              autoComplete="off"
              className="field"
            />
          )}
          {canAdd && (
            <div className="ml-auto">
              <NewExerciseButton onCreated={onCreated} />
            </div>
          )}
        </div>
      )}
      {rows.length > 3 && (
        <ExerciseFilters
          exercises={rows}
          equipment={equipment}
          muscle={muscle}
          onEquipment={setEquipment}
          onMuscle={setMuscle}
          bleed="-mx-4 px-4"
        />
      )}
      {rows.length === 0 && <p className="card p-6 text-center text-zinc-400">{empty}</p>}
      {shown.length > 0 && (
        <ul ref={list} className="card divide-y divide-zinc-800/70 px-4">
          {shown.map((r) => (
            <li key={r.id} data-id={r.id}>
              <Link
                href={`/history/exercises/${r.id}`}
                className={`-mx-2 flex min-h-16 items-center gap-3 rounded-xl px-2 py-3 transition duration-700 hover:bg-zinc-800/30 active:bg-zinc-800/50 ${
                  added === r.id ? "bg-accent/15" : ""
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.name}</span>
                  <span className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
                    <EquipmentTag equipment={r.equipment} custom={r.custom_equipment} />
                    {r.lastLabel && <span className="truncate">{r.lastLabel}</span>}
                  </span>
                  <MuscleText muscles={r.muscles} className="mt-1 block" />
                </span>
                {/* Best set, with the trend line under it. */}
                {r.best && (
                  <span className="flex w-20 shrink-0 flex-col items-end gap-1">
                    <span className="text-sm font-semibold whitespace-nowrap tabular-nums text-zinc-200">{r.best}</span>
                    {r.spark.length >= 3 && <Sparkline values={r.spark} />}
                  </span>
                )}
                <ChevronDownIcon className="h-4 w-4 shrink-0 -rotate-90 text-zinc-600" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {filtering && shown.length === 0 && <p className="px-1 text-sm text-zinc-500">No matches.</p>}
    </div>
  );
}
