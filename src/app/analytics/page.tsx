import { redirect } from "next/navigation";
import { AnalyticsView } from "@/components/analytics-view";
import { SetupNotice } from "@/components/setup-notice";
import { summarize, type AnalyticsSet, type AnalyticsWorkout } from "@/lib/analytics";
import { muscleSetsByDay, type MuscleSetRow } from "@/lib/muscle-sets";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getProfile, getViewer, getWeightUnit, getWorkoutTypes } from "@/lib/supabase/server";

// Built from the viewer's own (or, for visitors, the shared) data, read per request.
export const instant = false;

const PAGE = 1000; // Supabase returns at most 1000 rows per request, so read in pages.

async function readAll<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error || !data) break;
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  return rows;
}

export default async function AnalyticsPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, isVisitor } = await getViewer();
  // Visitors only get the visitor home.
  if (isVisitor) redirect("/");

  const [unit, profile, types, workouts, sets] = await Promise.all([
    getWeightUnit(),
    getProfile(),
    getWorkoutTypes(),
    readAll<AnalyticsWorkout>((from, to) =>
      supabase.from("workouts").select("id, performed_on, workout_type_id").order("performed_on").range(from, to),
    ),
    readAll<AnalyticsSet & MuscleSetRow>((from, to) =>
      supabase
        .from("workout_sets")
        .select("workout_id, exercise_id, reps, weight, set_type, exercises(name, equipment, muscles)")
        .order("created_at")
        .range(from, to)
        .returns<(AnalyticsSet & MuscleSetRow)[]>(),
    ),
  ]);

  const muscleDays = muscleSetsByDay(new Map(workouts.map((w) => [w.id, w.performed_on])), sets);

  return (
    <AnalyticsView
      stats={summarize(workouts, sets, unit)}
      types={types}
      unit={unit}
      muscleDays={muscleDays}
      pinnedMuscles={profile.pinnedMuscles}
    />
  );
}
