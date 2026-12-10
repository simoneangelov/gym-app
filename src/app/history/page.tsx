import { redirect } from "next/navigation";
import Link from "next/link";
import { deleteWorkout } from "@/app/actions";
import { ChevronDownIcon, TrashIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { Removable, RemoveForm } from "@/components/removable";
import { SetupNotice } from "@/components/setup-notice";
import { ShowMore } from "@/components/show-more";
import { HistoryTabs } from "@/components/history-tabs";
import { ThisWeek } from "@/components/this-week";
import { CALENDAR_MONTHS, daysAgoISO, formatDate } from "@/lib/format";
import { isOngoing } from "@/lib/live";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getCalendarItems, getCommentCounts, getPlanChanges, getViewer, getWeightUnit, getWorkoutTypes } from "@/lib/supabase/server";
import { distanceUnitFor } from "@/lib/cardio";
import { workoutStats, type SummaryCardio } from "@/lib/workout-summary";

type WorkoutRow = {
  id: string;
  name: string;
  performed_on: string;
  created_at: string;
  finished_at?: string | null;
  workout_sets: { exercise_id: string; exercises: { name: string } | null }[];
  cardio_entries: (SummaryCardio & { exercise_id: string; exercises: { name: string } | null })[];
};

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

/**
 * Log → Workouts: this week (split progress and plan; move or skip a workout), the
 * calendar (full screen from its caret, a month at a time; planned days marked), and
 * Recent: the 3 newest workouts, with More to see older ones. A workout still in progress is marked and opens on Today.
 */
export default async function HistoryPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, isVisitor } = await getViewer();
  // Visitors only get the visitor home.
  if (isVisitor) redirect("/");

  const since = daysAgoISO(CALENDAR_MONTHS * 31 + 7);
  const [{ data, error }, { data: calendarData }, types, changes, comments, calendarItems, unit] = await Promise.all([
    supabase
      .from("workouts")
      // "*" rather than named columns, so this still works before finished_at exists.
      // Cardio entries too, so a run shows its distance and time instead of "0 sets".
      .select(
        "*, workout_sets(exercise_id, exercises(name)), cardio_entries(exercise_id, distance_m, duration_seconds, exercises(name))",
      )
      .order("performed_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<WorkoutRow[]>(),
    // Just dates and names for the calendar, which scrolls back a year.
    supabase
      .from("workouts")
      .select("id, name, performed_on, created_at, finished_at, workout_type_id")
      .gte("performed_on", since)
      .order("performed_on")
      .order("created_at"),
    isVisitor ? Promise.resolve([]) : getWorkoutTypes(),
    isVisitor ? Promise.resolve([]) : getPlanChanges(),
    getCommentCounts(),
    getCalendarItems(),
    getWeightUnit(),
  ]);
  const distanceUnit = distanceUnitFor(unit);
  // Finished split workouts of the last week or so, for this week's progress under the calendar.
  const doneThisWeek = (calendarData ?? [])
    .filter((w) => w.workout_type_id && !isOngoing(w) && w.performed_on >= daysAgoISO(9))
    .map((w) => ({ typeId: w.workout_type_id as string, date: w.performed_on }));

  const workouts = data ?? [];

  return (
    // Wide desktop: two columns, this week and the calendar on the left (staying in view),
    // Recent on the right.
    <div data-wide className="space-y-6 xl:grid xl:grid-cols-2 xl:items-start xl:gap-x-8 xl:gap-y-6 xl:space-y-0">
      <div className="xl:col-span-2">
        <HistoryTabs active="workouts" />
      </div>

      {/* New comments from visitors: a small pill, only while there are unseen ones. */}
      {comments.unread > 0 && (
        <Link
          href="/comments"
          className="wc-solid flex min-h-11 items-center xl:col-span-2 justify-between gap-3 rounded-2xl border border-accent/40 bg-accent/10 px-4 text-sm font-semibold transition active:scale-[0.99]"
        >
          <span>
            {comments.unread} new comment{comments.unread === 1 ? "" : "s"} from visitors
          </span>
          <ChevronDownIcon className="h-4 w-4 -rotate-90 text-zinc-400" />
        </Link>
      )}

      {/* This week first (progress and plan), then the calendar, then every workout. */}
      <div className="space-y-6 xl:sticky xl:top-8">
        <ThisWeek
          types={types}
          changes={changes}
          done={doneThisWeek}
          calendarItems={calendarItems}
          calendar={(calendarData ?? []).map((w) => ({ ...w, ongoing: isOngoing(w) }))}
        />
      </div>

      {error && <p className="text-sm text-amber-400 xl:col-span-2">{error.message}</p>}

      <section className="space-y-2">
        {/* Newest first (by date, then by when it was started). */}
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Recent</h2>
        {workouts.length === 0 && (
          <p className="card p-6 text-center text-zinc-400">
            {isVisitor ? "No workouts to show yet." : "No workouts yet. Start one from Today."}
          </p>
        )}
        {/* The 3 newest; More shows more. */}
        <ShowMore>
        {workouts.map((w) => {
          const cardio = w.cardio_entries ?? [];
          // Strength and cardio exercises alike (lifts first, then cardio).
          const names = [
            ...new Set([...w.workout_sets, ...cardio].map((s) => s.exercises?.name).filter(Boolean)),
          ];
          const exerciseCount = new Set([...w.workout_sets, ...cardio].map((s) => s.exercise_id)).size;
          const stats = workoutStats({ exercises: exerciseCount, sets: w.workout_sets.length, cardio, distanceUnit });
          const live = isOngoing(w);
          return (
            // Removable: the card disappears as soon as the delete is confirmed.
            <Removable key={w.id}>
            <div className="card relative transition hover:border-zinc-700">
              {/* The workout in progress is the Today tab. */}
              <Link href={live && !isVisitor ? "/" : `/workouts/${w.id}`} className="block rounded-2xl p-4 pr-14 active:bg-zinc-900">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate font-semibold">{w.name}</span>
                  <span className="shrink-0 text-sm text-zinc-500">{formatDate(w.performed_on)}</span>
                </div>
                <p className="mt-1 truncate text-sm text-zinc-400">
                  {names.length ? names.join(" · ") : "Nothing logged yet"}
                </p>
                {(live || stats.length > 0) && (
                <p className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
                  {live && (
                    <span className="rounded-full border border-dashed border-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                      In progress
                    </span>
                  )}
                  {stats.length > 0 && <span>{stats.join(" · ")}</span>}
                </p>
                )}
              </Link>
              {/* Delete once it's finished; one in progress is finished (or edited) on Today. */}
              {!isVisitor && !live && (
                <RemoveForm action={deleteWorkout} className="absolute top-1/2 right-2 -translate-y-1/2">
                  <input type="hidden" name="id" value={w.id} />
                  <SubmitButton
                    className="grid h-10 w-10 place-items-center rounded-full text-zinc-500 transition hover:text-red-400 active:scale-95 active:bg-zinc-800"
                    confirmText={`Delete ${w.name} and all its sets?`}
                    aria-label={`Delete ${w.name}`}
                  >
                    <TrashIcon className="h-[18px] w-[18px]" />
                  </SubmitButton>
                </RemoveForm>
              )}
            </div>
            </Removable>
          );
        })}
        </ShowMore>
      </section>
    </div>
  );
}
