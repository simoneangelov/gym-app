import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SetupNotice } from "@/components/setup-notice";
import { TodayStart } from "@/components/today-start";
import { daysAgoISO, localISODate } from "@/lib/format";
import { isOngoing } from "@/lib/live";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getPlanChanges, getViewer, getWorkoutTypes } from "@/lib/supabase/server";
import { WorkoutView } from "./workouts/[id]/workout-view";

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

/**
 * Today is about today's workout: with one in progress, this whole tab is that workout;
 * otherwise it's the start screen, or, once you've trained today, a calm "done for today"
 * screen. The bigger picture (calendar, this week's progress, every workout) is on History.
 * Visitors can't train, so they go to History.
 */
export default async function TodayPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, isVisitor } = await getViewer();
  if (isVisitor) redirect("/history");

  const { data: recent } = await supabase
    .from("workouts")
    // "*" so this still works before finished_at exists.
    .select("*, workout_sets(id)")
    .order("created_at", { ascending: false })
    .limit(20)
    .returns<
      { id: string; name: string; performed_on: string; created_at: string; finished_at?: string | null; workout_sets: { id: string }[] }[]
    >();

  const ongoing = (recent ?? []).find((w) => isOngoing(w));
  if (ongoing) return <WorkoutView id={ongoing.id} onToday />;

  // Finished split workouts of the last week or so, for "Done Tuesday" on the choices (the
  // browser works out which of these are this week).
  const [{ data: lastWeek }, types, { data: templateRows }, changes] = await Promise.all([
    supabase
      .from("workouts")
      .select("performed_on, created_at, finished_at, workout_type_id")
      .gte("performed_on", daysAgoISO(8))
      .not("workout_type_id", "is", null),
    getWorkoutTypes(),
    // What each split workout starts with, for the Up next card.
    supabase
      .from("workout_type_exercises")
      .select("workout_type_id, position, exercises(name)")
      .order("position")
      .returns<{ workout_type_id: string; exercises: { name: string } | null }[]>(),
    getPlanChanges(),
  ]);
  const templates: Record<string, string[]> = {};
  for (const r of templateRows ?? []) {
    if (r.exercises) (templates[r.workout_type_id] ??= []).push(r.exercises.name);
  }
  const doneThisWeek = (lastWeek ?? [])
    .filter((w) => !isOngoing(w))
    .map((w) => ({ typeId: w.workout_type_id as string, date: w.performed_on }));

  // The server's guess at the viewer's date (the browser corrects it if its time zone differs).
  await connection();
  const serverToday = localISODate(new Date());

  return (
    <TodayStart
      types={types}
      doneThisWeek={doneThisWeek}
      serverToday={serverToday}
      templates={templates}
      changes={changes}
      recent={(recent ?? [])
        .filter((w) => !isOngoing(w))
        .map((w) => ({ id: w.id, name: w.name, performed_on: w.performed_on, sets: w.workout_sets.length }))}
    />
  );
}
