import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/setup-notice";
import { ThisWeek } from "@/components/this-week";
import { CALENDAR_MONTHS, daysAgoISO } from "@/lib/format";
import { isOngoing } from "@/lib/live";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getCalendarItems, getPlanChanges, getViewer, getWorkoutTypes } from "@/lib/supabase/server";

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

/**
 * The Calendar tab: this week (split progress and plan; move or skip a workout), then the
 * calendar a month at a time. Tap any day to see it above the calendar; + schedules a workout,
 * logs one, makes it a rest day or adds a note. Every past workout is on the Log tab.
 */
export default async function CalendarPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, isVisitor } = await getViewer();
  // Visitors only get the visitor home.
  if (isVisitor) redirect("/");

  const since = daysAgoISO(CALENDAR_MONTHS * 31 + 7);
  const [{ data: calendarData }, types, changes, calendarItems] = await Promise.all([
    // Just dates and names, a year back.
    supabase
      .from("workouts")
      .select("id, name, performed_on, created_at, finished_at, workout_type_id")
      .gte("performed_on", since)
      .order("performed_on")
      .order("created_at"),
    getWorkoutTypes(),
    getPlanChanges(),
    getCalendarItems(),
  ]);
  // Finished split workouts of the last week or so, for this week's progress.
  const doneThisWeek = (calendarData ?? [])
    .filter((w) => w.workout_type_id && !isOngoing(w) && w.performed_on >= daysAgoISO(8))
    .map((w) => ({ typeId: w.workout_type_id as string, date: w.performed_on }));

  return (
    <div className="space-y-6">
      <ThisWeek
        types={types}
        changes={changes}
        done={doneThisWeek}
        calendarItems={calendarItems}
        calendarLayout="month"
        calendar={(calendarData ?? []).map((w) => ({ ...w, ongoing: isOngoing(w) }))}
      />
    </div>
  );
}
