import Link from "next/link";
import { deleteWorkout } from "@/app/actions";
import { TrashIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { OngoingCard } from "@/components/live-cards";
import { Removable, RemoveForm } from "@/components/removable";
import { SetupNotice } from "@/components/setup-notice";
import { StartWorkout } from "@/components/start-workout";
import { WeekStrip } from "@/components/week-strip";
import { CALENDAR_MONTHS, CALENDAR_MONTHS_AHEAD, daysAgoISO, formatDate } from "@/lib/format";
import { isOngoing } from "@/lib/live";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getMemberActivity, getProfile, getViewer, getWorkoutTypes } from "@/lib/supabase/server";

type WorkoutRow = {
  id: string;
  name: string;
  performed_on: string;
  created_at: string;
  finished_at?: string | null;
  workout_sets: { exercise_id: string; exercises: { name: string } | null }[];
};

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

export default async function Home() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, isVisitor } = await getViewer();

  const since = daysAgoISO(CALENDAR_MONTHS * 31 + 7);
  const until = daysAgoISO(-(CALENDAR_MONTHS_AHEAD * 31 + 7));
  const [{ data, error }, { data: calendarData }, types, profile, members] = await Promise.all([
    supabase
      .from("workouts")
      // "*" rather than named columns, so this still works before finished_at exists.
      .select("*, workout_sets(exercise_id, exercises(name))")
      .order("performed_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<WorkoutRow[]>(),
    // Just dates and names for the calendar, which scrolls back a year.
    supabase
      .from("workouts")
      .select("id, name, performed_on")
      .gte("performed_on", since)
      .order("performed_on")
      .order("created_at"),
    getWorkoutTypes(),
    getProfile(),
    // Empty unless "Show other members" is on (the database checks the setting too).
    isVisitor ? Promise.resolve([]) : getMemberActivity(since, until),
  ]);

  // Live workouts get their own glowing card under the calendar; Recent lists the rest.
  const ongoing = (data ?? []).filter((w) => isOngoing(w));
  const workouts = (data ?? []).filter((w) => !isOngoing(w));

  return (
    <div className="space-y-6">
      {!isVisitor && (
        <div className="hidden sm:block">
          <StartWorkout types={types} />
        </div>
      )}

      <WeekStrip workouts={calendarData ?? []} others={profile.showMembers ? members : undefined} />

      {ongoing.length > 0 && (
        <section aria-label="Ongoing workout" className="space-y-2">
          {ongoing.map((w) => (
            <OngoingCard
              key={w.id}
              id={w.id}
              name={w.name}
              startedAt={w.created_at}
              sets={w.workout_sets.length}
              exercises={[...new Set(w.workout_sets.map((s) => s.exercises?.name).filter((n): n is string => !!n))]}
              showTimer={profile.showTimer}
            />
          ))}
        </section>
      )}

      {error && <p className="text-sm text-amber-400">{error.message}</p>}

      <section className="space-y-2">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Recent</h2>
        {workouts.length === 0 && ongoing.length > 0 && (
          <p className="card p-6 text-center text-zinc-400">Finished workouts show up here.</p>
        )}
        {workouts.length === 0 && ongoing.length === 0 && isVisitor && (
          <p className="card p-6 text-center text-zinc-400">No workouts to show yet.</p>
        )}
        {workouts.length === 0 && ongoing.length === 0 && !isVisitor && (
          <p className="card p-6 text-center text-zinc-400">No workouts yet.{" "}
            <span className="sm:hidden">Tap + below to start your first one.</span>
            <span className="hidden sm:inline">Start your first one above.</span></p>
        )}
        {workouts.map((w) => {
          const names = [...new Set(w.workout_sets.map((s) => s.exercises?.name).filter(Boolean))];
          return (
            // Removable: the card disappears as soon as the delete is confirmed.
            <Removable key={w.id}>
            <div className="card relative transition hover:border-zinc-700">
              <Link href={`/workouts/${w.id}`} className="block rounded-2xl p-4 pr-14 active:bg-zinc-900">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate font-semibold">{w.name}</span>
                  <span className="shrink-0 text-sm text-zinc-500">{formatDate(w.performed_on)}</span>
                </div>
                <p className="mt-1 truncate text-sm text-zinc-400">
                  {names.length ? names.join(" · ") : "No sets yet"}
                </p>
                <p className="mt-2 text-xs text-zinc-500">
                  {names.length} exercise{names.length === 1 ? "" : "s"} · {w.workout_sets.length} set
                  {w.workout_sets.length === 1 ? "" : "s"}
                </p>
              </Link>
              {!isVisitor && (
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
      </section>
    </div>
  );
}
