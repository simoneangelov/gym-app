"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EquipmentTag, MuscleText } from "@/components/equipment";
import { exerciseSearchText, filterMuscles, worksMuscle } from "@/components/exercise-picker";
import { isPart, muscleLabel, muscleRoots, sortMuscles } from "@/lib/muscles";
import { ChevronDownIcon } from "@/components/icons";
import { exerciseMatches } from "@/lib/sets";
import { MusclesSheet } from "./muscles-sheet";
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
  /** How many workouts it's been done in. */
  sessions: number;
  /** Every equipment it's been done with (filter key and label). */
  equipmentUsed: { key: string; label: string }[];
};

const WHEN = {
  any: "Any time",
  week: "Past week",
  month: "Past 30 days",
  stale: "Not in 30+ days",
  never: "Never done",
} as const;
type When = keyof typeof WHEN;

const SORTS = {
  recent: "Recent",
  most: "Most done",
  az: "A–Z",
} as const;
type Sort = keyof typeof SORTS;

/** Today in the phone's own time zone, YYYY-MM-DD. */
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Whole days from one YYYY-MM-DD to another. */
function daysBetween(from: string, to: string) {
  const ms = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  return Math.round((ms(to) - ms(from)) / 86_400_000);
}

function passesWhen(last: string | null, when: When, today: string) {
  if (when === "any") return true;
  if (when === "never") return !last;
  if (!last) return false;
  const ago = daysBetween(last, today);
  return when === "week" ? ago < 7 : when === "month" ? ago < 30 : ago >= 30;
}

/** The Muscle dropdown's last option, which opens the muscles sheet instead of filtering. */
const EDIT_MUSCLES = "__edit_muscles";

/** A small pill that opens the phone's own picker; shows the chosen option. */
function PillSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  on,
  display,
}: {
  label: string;
  /** What the pill says, if not the chosen option's text. */
  display?: string;
  value: T;
  options: Record<T, string>;
  onChange: (v: T) => void;
  /** Lit up (accent outline) when it's narrowing the list. */
  on?: boolean;
}) {
  return (
    <label
      className={`relative flex h-8 shrink-0 items-center gap-1 rounded-full border pr-2.5 pl-3 text-xs font-medium whitespace-nowrap transition ${
        on ? "border-accent bg-zinc-900 text-accent" : "border-zinc-800 bg-zinc-900 text-zinc-300"
      }`}
    >
      <span className="sr-only">{label}</span>
      <span className="max-w-36 truncate">{display ?? options[value]}</span>
      <ChevronDownIcon className="h-3.5 w-3.5 opacity-70" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="absolute inset-0 cursor-pointer appearance-none opacity-0"
      >
        {(Object.keys(options) as T[]).map((k) => (
          <option key={k} value={k}>
            {options[k]}
          </option>
        ))}
      </select>
    </label>
  );
}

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
 * exercise to your library; a search box shows up once the list gets long. Filters are small
 * dropdown pills: equipment (any it's been done with), muscle (picked, else guessed from the
 * name), when you last did it, and a sort (recent, most done, A–Z).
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
  const [equipment, setEquipment] = useState("all");
  const [muscle, setMuscle] = useState("all");
  const [when, setWhen] = useState<When>("any");
  const [sort, setSort] = useState<Sort>("recent");
  const narrowed = equipment !== "all" || muscle !== "all" || when !== "any";
  const filtering = !!query.trim() || narrowed;
  const today = localToday();

  // Dropdown choices: everything you've done exercises with (built-in and your own), and every
  // muscle (picked or guessed from the name), each with how many exercises have it.
  const equipmentCount = new Map<string, { label: string; n: number }>();
  for (const r of rows)
    for (const e of r.equipmentUsed) {
      const c = equipmentCount.get(e.key) ?? { label: e.label, n: 0 };
      c.n++;
      equipmentCount.set(e.key, c);
    }
  const equipmentOptions: Record<string, string> = { all: "All equipment" };
  for (const [key, c] of [...equipmentCount].sort((a, b) => a[1].label.localeCompare(b[1].label)))
    equipmentOptions[key] = `${c.label} (${c.n})`;
  if (equipment !== "all" && !equipmentOptions[equipment]) equipmentOptions[equipment] = "Equipment";
  const muscleOptions: Record<string, string> = { all: "All muscles" };
  // Each muscle, then the parts of it that exercises have ("Shoulders › Side delts").
  const tagged = rows.flatMap((r) => {
    const tags = filterMuscles(r);
    return [...muscleRoots(tags), ...tags.filter(isPart)];
  });
  for (const m of sortMuscles(tagged)) {
    const n = rows.filter((r) => worksMuscle(r, m)).length;
    if (n) muscleOptions[m] = `${isPart(m) ? "\u00a0\u00a0› " : ""}${muscleLabel(m)} (${n})`;
  }
  if (muscle !== "all" && !muscleOptions[muscle]) muscleOptions[muscle] = muscleLabel(muscle);
  // Last in the list: manage the muscles themselves (your own ones, parts).
  if (canAdd) muscleOptions[EDIT_MUSCLES] = "Edit muscles…";
  const [editingMuscles, setEditingMuscles] = useState(false);
  // The pill shows the name without the count.
  const pillLabel = (opts: Record<string, string>, v: string) => opts[v]?.replace(/ \(\d+\)$/, "").replace(/^\s*› /, "");

  const shown = rows.filter(
    (r) =>
      (equipment === "all" || r.equipmentUsed.some((e) => e.key === equipment)) &&
      (muscle === "all" || worksMuscle(r, muscle)) &&
      passesWhen(r.last, when, today) &&
      exerciseMatches(exerciseSearchText(r), query),
  );
  // Rows come most recent first; the other sorts fall back to that order on ties.
  if (sort === "az") shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "most") shown.sort((a, b) => b.sessions - a.sessions);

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
        <>
          {/* Swipes sideways if it doesn't fit. */}
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-0.5 lg:mx-0 lg:flex-wrap lg:px-0">
            <PillSelect
              label="Equipment"
              value={equipment}
              options={equipmentOptions}
              display={equipment === "all" ? "Equipment" : pillLabel(equipmentOptions, equipment)}
              onChange={setEquipment}
              on={equipment !== "all"}
            />
            <PillSelect
              label="Muscle"
              value={muscle}
              options={muscleOptions}
              display={muscle === "all" ? "Muscle" : pillLabel(muscleOptions, muscle)}
              onChange={(v) => (v === EDIT_MUSCLES ? setEditingMuscles(true) : setMuscle(v))}
              on={muscle !== "all"}
            />
            <PillSelect label="Last done" value={when} options={WHEN} onChange={setWhen} on={when !== "any"} />
            <PillSelect label="Sort by" value={sort} options={SORTS} onChange={setSort} />
          </div>
          <div className="flex min-h-5 items-center gap-3 px-1 text-xs text-zinc-500">
            <p className="tabular-nums" aria-live="polite">
              {shown.length} {shown.length === 1 ? "exercise" : "exercises"}
            </p>
            {narrowed && (
              <button
                type="button"
                onClick={() => (setEquipment("all"), setMuscle("all"), setWhen("any"))}
                className="font-semibold text-accent"
              >
                Clear filters
              </button>
            )}
          </div>
        </>
      )}
      <MusclesSheet open={editingMuscles} onClose={() => setEditingMuscles(false)} />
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
                    {sort === "most" && r.sessions > 0 && (
                      <span className="shrink-0 tabular-nums">{r.sessions === 1 ? "once" : `${r.sessions} times`}</span>
                    )}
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
