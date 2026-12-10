import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/setup-notice";
import { HistoryTabs } from "@/components/history-tabs";
import { distanceUnitFor, formatDistance, formatDuration, fromMeters } from "@/lib/cardio";
import { sessionPoints } from "@/lib/exercise-stats";
import { formatWeight } from "@/lib/format";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getViewer, getWeightUnit } from "@/lib/supabase/server";
import { e1rm, topSet, withBodyWeight, workingSets, type TrendSession } from "@/lib/trends";
import { isWeightUnit, toUnit } from "@/lib/units";
import { equipmentKey, equipmentLabel } from "@/lib/sets";
import { ExerciseList, type ExerciseListRow } from "./exercise-list";

type ExerciseRow = {
  id: string;
  name: string;
  equipment?: string | null;
  custom_equipment?: string | null;
  muscles?: string[] | null;
  /** Its own lb/kg, if set. */
  unit?: string | null;
  /** Each workout's equipment for it (equipment can change per workout). */
  workout_exercises?: { equipment: string | null; custom_equipment: string | null }[];
  workout_sets: {
    reps: number;
    weight: number;
    set_type: string | null;
    workout_id: string;
    workouts: { performed_on: string } | null;
  }[];
};
type CardioRow = {
  exercise_id: string;
  distance_m: number | null;
  duration_seconds: number | null;
  workouts: { performed_on: string } | null;
};

/** Each equipment (filter key and label) once, in the order given. */
function equipmentUsed(list: { equipment: string | null; custom_equipment: string | null }[]) {
  const seen = new Map<string, string>();
  for (const e of list) {
    const key = equipmentKey(e.equipment, e.custom_equipment);
    if (key && !seen.has(key)) seen.set(key, equipmentLabel(e.equipment, e.custom_equipment)!);
  }
  return [...seen].map(([key, label]) => ({ key, label }));
}

const SPARK = 12; // sessions in each row's trend line

/** "Nov 20" ("Nov 20, 2025" in another year): short enough to sit next to the equipment pill. */
function shortDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: new Date().getFullYear() === y ? undefined : "numeric",
  });
}

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

export default async function ExercisesPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, isVisitor } = await getViewer();
  // Visitors only get the visitor home.
  if (isVisitor) redirect("/");
  // In parallel: each is a round trip to Supabase.
  const [unit, { data, error }, { data: bwRows }, { data: cardio }] = await Promise.all([
    getWeightUnit(),
    supabase
      .from("exercises")
      // "*" so this keeps working whether or not newer columns exist yet.
      .select(
        "*, workout_exercises(equipment, custom_equipment), workout_sets(reps, weight, set_type, workout_id, workouts(performed_on))",
      )
      .order("name")
      .returns<ExerciseRow[]>(),
    supabase.from("body_weights").select("measured_on, weight").order("measured_on"),
    // Runs, rides…; none until the cardio table exists.
    supabase
      .from("cardio_entries")
      .select("exercise_id, distance_m, duration_seconds, workouts(performed_on)")
      .order("created_at")
      .returns<CardioRow[]>(),
  ]);

  const bwLog = (bwRows ?? []).map((r) => ({ date: r.measured_on as string, weight: toUnit(r.weight, unit) }));
  const distanceUnit = distanceUnitFor(unit);

  const rows: ExerciseListRow[] = (data ?? []).map((ex) => {
    const equipment = ex.equipment ?? null;
    // Its own lb/kg if set (⋯ menu in a workout), else the account's.
    const exUnit = isWeightUnit(ex.unit) ? ex.unit : unit;
    const base = {
      id: ex.id,
      name: ex.name,
      equipment,
      custom_equipment: ex.custom_equipment ?? null,
      muscles: ex.muscles ?? null,
      // Every equipment it's been done with, and what it starts with next time.
      equipmentUsed: equipmentUsed([
        { equipment, custom_equipment: ex.custom_equipment ?? null },
        ...(ex.workout_exercises ?? []),
      ]),
      last: null, lastLabel: null, best: null, spark: [], sessions: 0 };

    if (equipment === "cardio") {
      const entries = (cardio ?? []).filter((c) => c.exercise_id === ex.id && c.workouts);
      const last = entries.at(-1);
      if (!last) return base;
      const longest = entries.reduce((b, e) => ((e.distance_m ?? 0) > (b.distance_m ?? 0) ? e : b));
      return {
        ...base,
        last: last.workouts!.performed_on,
        sessions: new Set(entries.map((e) => e.workouts!.performed_on)).size,
        lastLabel: shortDate(last.workouts!.performed_on),
        best: longest.distance_m
          ? `${formatDistance(longest.distance_m, distanceUnit)} ${distanceUnit}`
          : last.duration_seconds
            ? formatDuration(last.duration_seconds)
            : null,
        spark: entries.filter((e) => e.distance_m).slice(-SPARK).map((e) => fromMeters(e.distance_m!, distanceUnit)),
      };
    }

    const byWorkout = new Map<string, TrendSession>();
    for (const s of ex.workout_sets) {
      if (!s.workouts) continue;
      const session = byWorkout.get(s.workout_id) ?? { date: s.workouts.performed_on, workoutId: s.workout_id, sets: [] };
      session.sets.push({ weight: toUnit(s.weight, exUnit), reps: s.reps, set_type: s.set_type });
      byWorkout.set(s.workout_id, session);
    }
    const sessions = [...byWorkout.values()];
    const sets = sessions.flatMap((s) => workingSets(s.sets));
    if (!sets.length) return base;

    const bodyweight = equipment === "bodyweight";
    const weighted = bodyweight ? bwLog.length > 0 : sets.some((s) => s.weight > 0);
    // Headline: the set with the best est. 1RM; reps-only exercises: the heaviest, then most reps.
    const best = weighted && !bodyweight
      ? sets.reduce((b, s) => (e1rm(s.weight, s.reps) > e1rm(b.weight, b.reps) ? s : b))
      : topSet(sets)!;
    const weight = bodyweight ? (best.weight > 0 ? `BW+${formatWeight(best.weight)}` : "BW") : weighted ? formatWeight(best.weight) : "";
    const points = sessionPoints(bodyweight ? withBodyWeight(sessions, bwLog) : sessions);
    const last = points.at(-1)!.date;

    return {
      ...base,
      last,
      lastLabel: shortDate(last),
      sessions: points.length,
      best: weight ? `${weight} × ${best.reps}` : `${best.reps} reps`,
      spark: points.slice(-SPARK).map((p) => (weighted ? p.e1rm : p.reps)),
    };
  });
  // Most recently done first; never-logged ones last, by name.
  rows.sort((a, b) => (b.last ?? "").localeCompare(a.last ?? "") || a.name.localeCompare(b.name));

  return (
    <div className="space-y-4">
      <HistoryTabs active="exercises" />
      {error && <p className="text-sm text-amber-400">{error.message}</p>}
      <ExerciseList rows={rows} canAdd={!isVisitor} empty={isVisitor ? "No exercises to show yet." : "No exercises yet."} />
    </div>
  );
}
