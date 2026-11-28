import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SetupNotice } from "@/components/setup-notice";
import { TodayStart } from "@/components/today-start";
import { SplitProgress } from "@/components/split-progress";
import { WeekStrip } from "@/components/week-strip";
import { CALENDAR_MONTHS, CALENDAR_MONTHS_AHEAD, daysAgoISO, localISODate } from "@/lib/format";
import { isOngoing } from "@/lib/live";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getMemberActivity, getProfile, getViewer, getWorkoutTypes } from "@/lib/supabase/server";
import { WorkoutView } from "./workouts/[id]/workout-view";

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

/**
 * Today: where you train. With a workout in progress, this whole tab is that workout.
 * Otherwise it's the start screen with this week's calendar and progress, or, once you've
 * trained today, a calm "done for today" screen. Visitors can't train, so they go to History.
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

  const since = daysAgoISO(CALENDAR_MONTHS * 31 + 7);
  const until = daysAgoISO(-(CALENDAR_MONTHS_AHEAD * 31 + 7));
  const [{ data: calendarData }, types, profile, members] = await Promise.all([
    supabase
      .from("workouts")
      .select("id, name, performed_on, created_at, finished_at, workout_type_id")
      .gte("performed_on", since)
      .order("performed_on")
      .order("created_at"),
    getWorkoutTypes(),
    getProfile(),
    // Empty unless "Show other members" is on (the database checks the setting too).
    getMemberActivity(since, until),
  ]);

  // Finished split workouts of the last week or so: "Done Tuesday" on the choices and the
  // week's progress bar (the browser works out which of these are this week).
  const doneThisWeek = (calendarData ?? [])
    .filter((w) => w.workout_type_id && !isOngoing(w) && w.performed_on >= daysAgoISO(8))
    .map((w) => ({ typeId: w.workout_type_id as string, date: w.performed_on }));

  // The server's guess at the viewer's date (the browser corrects it if its time zone differs).
  await connection();
  const serverToday = localISODate(new Date());

  return (
    <TodayStart
      types={types}
      doneThisWeek={doneThisWeek}
      serverToday={serverToday}
      recent={(recent ?? [])
        .filter((w) => !isOngoing(w))
        .map((w) => ({ id: w.id, name: w.name, performed_on: w.performed_on, sets: w.workout_sets.length }))}
      calendar={
        <WeekStrip
          workouts={(calendarData ?? []).map((w) => ({ ...w, ongoing: isOngoing(w) }))}
          others={profile.showMembers ? members : undefined}
          footer={<SplitProgress types={types} done={doneThisWeek} />}
          from="today"
        />
      }
    />
  );
}
