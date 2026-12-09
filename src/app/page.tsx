import { connection } from "next/server";
import { SetupNotice } from "@/components/setup-notice";
import { TodayStart } from "@/components/today-start";
import { daysAgoISO, localISODate } from "@/lib/format";
import { isOngoing } from "@/lib/live";
import { distanceUnitFor } from "@/lib/cardio";
import { workoutStats, type SummaryCardio } from "@/lib/workout-summary";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getCalendarItems, getPlanChanges, getProfile, getViewer, getWorkoutTypes } from "@/lib/supabase/server";
import { VisitorHome } from "./visitor-home";
import { WorkoutView } from "./workouts/[id]/workout-view";

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

/**
 * Today is about today's workout: with one in progress, this whole tab is that workout;
 * otherwise it's the start screen, or, once you've trained today, a calm "done for today"
 * screen. The bigger picture (calendar, this week's progress, every workout) is on History.
 * Visitors can't train: they get the visitor home instead (visitor-home.tsx).
 */
export default async function TodayPage({ searchParams }: PageProps<"/">) {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, isVisitor } = await getViewer();
  // Visitors get their own home: pick a member, see their week and workouts.
  if (isVisitor) {
    const { member } = await searchParams;
    return <VisitorHome member={typeof member === "string" ? member : undefined} />;
  }

  // The start screen's data, asked for at the same time as the recent workouts rather than
  // after them (with a workout in progress only the profile is used, by the workout view).
  const startScreen = Promise.all([
    supabase
      .from("workouts")
      .select("name, performed_on, created_at, finished_at, workout_type_id")
      .gte("performed_on", daysAgoISO(8)),
    getWorkoutTypes(),
    getPlanChanges(),
    getProfile(),
    getCalendarItems(),
  ]);

  const { data: recent } = await supabase
    .from("workouts")
    // "*" so this still works before finished_at exists.
    // Cardio entries too, so a run shows its distance and time instead of "0 sets".
    .select("*, workout_sets(id), cardio_entries(distance_m, duration_seconds)")
    .order("created_at", { ascending: false })
    .limit(20)
    .returns<
      {
        id: string;
        name: string;
        performed_on: string;
        created_at: string;
        finished_at?: string | null;
        workout_sets: { id: string }[];
        cardio_entries?: SummaryCardio[];
      }[]
    >();

  const ongoing = (recent ?? []).find((w) => isOngoing(w));
  if (ongoing) return <WorkoutView id={ongoing.id} onToday />;

  // Finished workouts of the last week or so, for "Done Tuesday" on the choices (the browser
  // works out which of these are this week). Custom ones fill whatever was planned that day.
  const [{ data: lastWeek }, types, changes, profile, calendarItems] = await startScreen;
  const distanceUnit = distanceUnitFor(profile.weightUnit);
  const doneThisWeek = (lastWeek ?? [])
    .filter((w) => !isOngoing(w))
    .map((w) => ({ typeId: (w.workout_type_id as string | null) ?? null, date: w.performed_on, name: w.name }));

  // The server's guess at the viewer's date (the browser corrects it if its time zone differs).
  await connection();
  const serverToday = localISODate(new Date());

  return (
    <TodayStart
      types={types}
      doneThisWeek={doneThisWeek}
      serverToday={serverToday}
      changes={changes}
      inOrder={profile.splitInOrder}
      calendarItems={calendarItems}
      recent={(recent ?? [])
        .filter((w) => !isOngoing(w))
        .map((w) => ({
          id: w.id,
          name: w.name,
          performed_on: w.performed_on,
          stats: workoutStats({ sets: w.workout_sets.length, cardio: w.cardio_entries ?? [], distanceUnit }).join(" · "),
        }))}
    />
  );
}
