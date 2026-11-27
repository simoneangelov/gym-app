import { SetupNotice } from "@/components/setup-notice";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteWorkout, finishWorkout, updateWorkout } from "@/app/actions";
import { AddExerciseButton } from "@/components/add-exercise-button";
import { AddSetForm } from "@/components/add-set-form";
import { SetRow } from "@/components/set-row";
import { ChevronLeftIcon, LinkIcon } from "@/components/icons";
import { SupersetButton } from "@/components/superset-button";
import { LiveHero } from "@/components/live-cards";
import { SubmitButton } from "@/components/submit-button";
import { isOngoing } from "@/lib/live";
import { formatDate, formatWeight } from "@/lib/format";
import { getProfile, getViewer, getWeightUnit } from "@/lib/supabase/server";
import { groupSupersets, setBadges } from "@/lib/sets";
import { toUnit } from "@/lib/units";

type SetRow = {
  id: string;
  set_type?: string | null;
  reps: number;
  weight: number;
  exercise_id: string;
  exercises: { name: string } | null;
};

type PrevRow = {
  exercise_id: string;
  workout_id: string;
  reps: number;
  weight: number;
  workouts: { performed_on: string } | null;
};

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

export default async function WorkoutPage({ params }: PageProps<"/workouts/[id]">) {
  const { id } = await params;
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, isVisitor } = await getViewer();

  const [unit, { data: workout }, { data: sets }, { data: allExercises }, { data: recentSets }, { data: supersetRows }] =
    await Promise.all([
    getWeightUnit(),
    // "*" rather than named columns, so the page still works before finished_at exists.
    supabase.from("workouts").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("workout_sets")
      // "*" so this keeps working whether or not set_type exists yet.
      .select("*, exercises(name)")
      .eq("workout_id", id)
      .order("created_at")
      .returns<SetRow[]>(),
    // For the add-exercise picker: every exercise, plus recent sets to sort by last use.
    supabase.from("exercises").select("name").order("name"),
    supabase
      .from("workout_sets")
      .select("created_at, exercises(name)")
      .order("created_at", { ascending: false })
      .limit(300)
      .returns<{ exercises: { name: string } | null }[]>(),
    supabase.from("superset_members").select("exercise_id, superset_id").eq("workout_id", id),
  ]);
  if (!workout) notFound();

  // Which superset (if any) each exercise of this workout is in.
  const supersetOf = new Map((supersetRows ?? []).map((r) => [r.exercise_id as string, r.superset_id as string]));

  // Exercises for the picker, most recently used first, then the rest alphabetically.
  const exerciseChoices = [
    ...new Set([
      ...(recentSets ?? []).map((r) => r.exercises?.name).filter((n): n is string => !!n),
      ...(allExercises ?? []).map((e) => e.name),
    ]),
  ];

  // Group sets by exercise, in the order exercises were first logged.
  const blocks = new Map<string, { name: string; sets: SetRow[] }>();
  for (const s of sets ?? []) {
    const b = blocks.get(s.exercise_id) ?? { name: s.exercises?.name ?? "Exercise", sets: [] };
    b.sets.push(s);
    blocks.set(s.exercise_id, b);
  }

  // "Last time" for each exercise: the most recent earlier workout that had it.
  const lastTime = new Map<string, { date: string; sets: PrevRow[] }>();
  if (blocks.size) {
    const { data: prev } = await supabase
      .from("workout_sets")
      .select("exercise_id, workout_id, reps, weight, workouts!inner(performed_on)")
      .in("exercise_id", [...blocks.keys()])
      .neq("workout_id", id)
      .lte("workouts.performed_on", workout.performed_on)
      .order("created_at", { ascending: false })
      .limit(500)
      .returns<PrevRow[]>();
    const latestWorkout = new Map<string, { wid: string; date: string }>();
    for (const p of prev ?? []) {
      const date = p.workouts?.performed_on ?? "";
      const cur = latestWorkout.get(p.exercise_id);
      if (!cur || date > cur.date) latestWorkout.set(p.exercise_id, { wid: p.workout_id, date });
    }
    for (const [exId, { wid, date }] of latestWorkout) {
      lastTime.set(exId, {
        date,
        sets: (prev ?? []).filter((p) => p.exercise_id === exId && p.workout_id === wid).reverse(),
      });
    }
  }

  const totalSets = sets?.length ?? 0;
  const volume = (sets ?? []).reduce((v, s) => v + toUnit(s.weight, unit) * s.reps, 0);

  // Started and not finished yet: the page switches to its "live" look.
  const live = isOngoing(workout);
  const { showTimer } = await getProfile();

  const editForm = (
    <form action={updateWorkout} className="card mt-3 space-y-2 p-4">
      <input type="hidden" name="id" value={workout.id} />
      <input name="workout_name" autoComplete="off" defaultValue={workout.name} maxLength={80} aria-label="Workout name" className="field" />
      <input name="performed_on" type="date" defaultValue={workout.performed_on} aria-label="Date" className="field" />
      <textarea name="notes" defaultValue={workout.notes ?? ""} placeholder="Notes" rows={2} className="field" />
      <SubmitButton className="btn-primary w-full" pendingText="Saving…">Save</SubmitButton>
    </form>
  );

  const liveHero = (
    <LiveHero
      id={workout.id}
      editable={!isVisitor}
      name={workout.name}
      date={workout.performed_on}
      startedAt={workout.created_at}
      sets={totalSets}
      volume={volume}
      unit={unit}
      notes={workout.notes}
      showTimer={showTimer}
    />
  );

  const heading = (
    <div className="min-w-0">
      <h1 className="text-2xl font-bold tracking-tight break-words">{workout.name}</h1>
      <p className="text-sm text-zinc-500">
        {formatDate(workout.performed_on)} · {totalSets} sets · {formatWeight(Math.round(volume))} {unit} volume
      </p>
      {workout.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-400">{workout.notes}</p>}
    </div>
  );

  const renderCard = (exId: string) => {
    const block = blocks.get(exId)!;
    const last = block.sets[block.sets.length - 1];
    const badges = setBadges(block.sets.map((x) => x.set_type));
    const prev = lastTime.get(exId);
    return (
      <section
        key={exId}
        className={`card p-4 ${live ? "border-l-4 border-l-accent shadow-[0_8px_30px_-12px_var(--color-accent)]" : ""}`}
      >
        <div className="flex items-start justify-between gap-2">
          <h2 className="min-w-0 text-lg font-semibold break-words">{block.name}</h2>
          {!isVisitor && (
            <SupersetButton
              workoutId={workout.id}
              exerciseId={exId}
              exerciseName={block.name}
              inSuperset={supersetOf.has(exId)}
              others={[...blocks]
                .filter(([id]) => id !== exId)
                .map(([id, b]) => ({
                  id,
                  name: b.name,
                  sameSuperset: !!supersetOf.get(id) && supersetOf.get(id) === supersetOf.get(exId),
                }))}
            />
          )}
        </div>
        {prev && (
          <p className="mt-0.5 text-xs text-zinc-500">
            Last time ({formatDate(prev.date)}):{" "}
            <span className="tabular-nums text-zinc-400">
              {prev.sets.map((s) => `${formatWeight(toUnit(s.weight, unit))}×${s.reps}`).join(", ")}
            </span>
          </p>
        )}
        <ol className="mt-2 divide-y divide-zinc-800/80">
          {block.sets.map((s, i) => (
            <SetRow
              key={s.id}
              id={s.id}
              workoutId={workout.id}
              badge={badges[i]}
              setType={s.set_type}
              reps={s.reps}
              weight={toUnit(s.weight, unit)}
              unit={unit}
              readOnly={isVisitor}
            />
          ))}
        </ol>
        {!isVisitor && (
          <div className="mt-3 border-t border-zinc-800/80 pt-3">
            <AddSetForm
              key={block.sets.length}
              workoutId={workout.id}
              unit={unit}
              exercise={block.name}
              defaultReps={last?.reps}
              defaultWeight={last ? Number(formatWeight(toUnit(last.weight, unit))) : undefined}
            />
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-4">
      {live && (
        // A wash of the accent color down the page while the workout is live.
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[70vh] bg-[radial-gradient(ellipse_at_top,var(--color-accent),transparent_70%)] opacity-25"
        />
      )}
      {!live && (
        <Link
          href="/"
          className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl pr-3 pl-1 text-sm text-zinc-400 hover:text-zinc-200 active:bg-zinc-900"
        >
          <ChevronLeftIcon className="h-5 w-5" /> All workouts
        </Link>
      )}

      {live ? (
        liveHero
      ) : isVisitor ? (
        heading
      ) : (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
            {heading}
            <span className="btn-ghost shrink-0 px-4 group-open:hidden">Edit</span>
          </summary>
          {editForm}
        </details>
      )}

      {isVisitor && blocks.size === 0 && (
        <p className="card p-6 text-center text-zinc-400">No sets logged in this workout.</p>
      )}

      {groupSupersets([...blocks.keys()], supersetOf).map((run) =>
        run.group ? (
          // A superset: its exercises sit together under one accent bracket.
          <div key={run.group} className="relative rounded-[1.75rem] border-2 border-accent/50 p-2 pt-9">
            <span className="absolute top-2.5 left-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-accent">
              <LinkIcon className="h-3.5 w-3.5" /> Superset · alternate sets
            </span>
            <div className="space-y-2">{run.ids.map(renderCard)}</div>
          </div>
        ) : (
          renderCard(run.ids[0])
        ),
      )}

      {!isVisitor && (
        <>
          <AddExerciseButton workoutId={workout.id} unit={unit} exercises={exerciseChoices} />

          {live && (
            <form action={finishWorkout}>
              <input type="hidden" name="id" value={workout.id} />
              <SubmitButton
                className="btn h-14 w-full rounded-2xl bg-accent text-lg font-bold text-zinc-950 animate-live-glow active:scale-[0.98]"
                pendingText="Finishing…"
              >
                Finish workout
              </SubmitButton>
            </form>
          )}

          <form action={deleteWorkout} className="pt-4 text-center">
            <input type="hidden" name="id" value={workout.id} />
            <SubmitButton
              className="btn text-zinc-500 hover:text-red-400 active:text-red-400"
              pendingText="Deleting…"
              confirmText="Delete this workout and all its sets?"
            >
              Delete workout
            </SubmitButton>
          </form>
        </>
      )}
    </div>
  );
}
