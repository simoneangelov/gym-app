import { SetupNotice } from "@/components/setup-notice";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import Link from "next/link";
import { notFound } from "next/navigation";
import { removeExerciseFromWorkout, updateWorkout } from "@/app/actions";
import { AddExerciseButton } from "@/components/add-exercise-button";
import { AddSetButton } from "@/components/add-set-button";
import { DropSetButton } from "@/components/drop-set-button";
import { EditExerciseButton } from "@/components/edit-exercise-button";
import { CollapsibleCard } from "@/components/collapsible-card";
import { EquipmentTag } from "@/components/equipment";
import { SetRow } from "@/components/set-row";
import { ChevronLeftIcon, LinkIcon, TrashIcon } from "@/components/icons";
import { SupersetButton } from "@/components/superset-button";
import { FinishBar, LiveHero } from "@/components/live-cards";
import { SubmitButton } from "@/components/submit-button";
import { isOngoing } from "@/lib/live";
import { formatDate, formatWeight } from "@/lib/format";
import { getProfile, getViewer, getWeightUnit } from "@/lib/supabase/server";
import { groupSupersets, setBadges } from "@/lib/sets";
import { toUnit } from "@/lib/units";

type SetRow = {
  id: string;
  created_at: string;
  set_type?: string | null;
  reps: number;
  weight: number;
  exercise_id: string;
  exercises: { name: string; equipment?: string | null } | null;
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

  const [unit, { data: workout }, { data: sets }, { data: allExercises }, { data: recentSets }, { data: supersetRows }, { data: added }] =
    await Promise.all([
    getWeightUnit(),
    // "*" rather than named columns, so the page still works before finished_at exists.
    supabase.from("workouts").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("workout_sets")
      // "*" so this keeps working whether or not set_type exists yet.
      .select("*, exercises(*)")
      .eq("workout_id", id)
      .order("created_at")
      .returns<SetRow[]>(),
    // For the add-exercise picker: every exercise, plus recent sets to sort by last use.
    supabase.from("exercises").select("*").order("name"),
    supabase
      .from("workout_sets")
      .select("created_at, exercise_id")
      .order("created_at", { ascending: false })
      .limit(300)
      .returns<{ exercise_id: string }[]>(),
    supabase.from("superset_members").select("exercise_id, superset_id").eq("workout_id", id),
    // Exercises added to the workout by name, which may not have any sets yet.
    supabase
      .from("workout_exercises")
      .select("exercise_id, created_at, exercises(*)")
      .eq("workout_id", id)
      .returns<{ exercise_id: string; created_at: string; exercises: { name: string; equipment?: string | null } | null }[]>(),
  ]);
  if (!workout) notFound();

  // Which superset (if any) each exercise of this workout is in.
  const supersetOf = new Map((supersetRows ?? []).map((r) => [r.exercise_id as string, r.superset_id as string]));

  // Exercises for the picker, most recently used first, then the rest alphabetically.
  const byId = new Map(
    (allExercises ?? []).map((e) => [e.id as string, { id: e.id as string, name: e.name as string, equipment: (e.equipment ?? null) as string | null }]),
  );
  const exerciseChoices = [
    ...new Set([...(recentSets ?? []).map((r) => r.exercise_id), ...byId.keys()]),
  ].flatMap((id) => byId.get(id) ?? []);

  // One card per exercise, in the order each was added or first logged. Exercises added by
  // name start with no sets.
  const events = [
    ...(added ?? []).map((a) => ({ at: a.created_at, exerciseId: a.exercise_id, ex: a.exercises, set: null })),
    ...(sets ?? []).map((s) => ({ at: s.created_at, exerciseId: s.exercise_id, ex: s.exercises, set: s })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const blocks = new Map<string, { name: string; equipment: string | null; sets: SetRow[] }>();
  for (const e of events) {
    const b = blocks.get(e.exerciseId) ?? {
      name: e.ex?.name ?? "Exercise",
      equipment: e.ex?.equipment ?? null,
      sets: [],
    };
    if (e.set) b.sets.push(e.set);
    blocks.set(e.exerciseId, b);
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

  // "＋ Add exercise" lives in the header: on the live banner, or under a finished workout's title.
  const addExercise = isVisitor ? null : (
    <AddExerciseButton
      workoutId={workout.id}
      exercises={exerciseChoices}
      round={live}
      className={
        live ? "bg-zinc-950 text-accent shadow-lg shadow-black/20 hover:brightness-110" : "bg-accent text-zinc-950"
      }
    />
  );

  const liveHero = (
    <LiveHero
      id={workout.id}
      editable={!isVisitor}
      name={workout.name}
      date={workout.performed_on}
      startedAt={workout.created_at}
      notes={workout.notes}
      showTimer={showTimer}
      action={addExercise}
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
    const best = block.sets.reduce<SetRow | null>(
      (b, x) => (!b || x.weight > b.weight || (x.weight === b.weight && x.reps > b.reps) ? x : b),
      null,
    );
    const summary = block.sets.length
      ? `${block.sets.length} set${block.sets.length === 1 ? "" : "s"} · best ${formatWeight(toUnit(best!.weight, unit))} ${unit} × ${best!.reps}`
      : "No sets yet";
    return (
      <CollapsibleCard
        key={exId}
        className={`card p-4 ${live ? "border-l-4 border-l-accent shadow-[0_8px_30px_-12px_var(--color-accent)]" : ""}`}
        summary={summary}
        title={
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-lg font-semibold break-words">
            {block.name}
            <EquipmentTag equipment={block.equipment} />
          </span>
        }
        actions={
          !isVisitor && (
              // Icon actions grouped together at the right of the title.
              <div className="-mr-1 flex shrink-0 items-center gap-0.5">
              <EditExerciseButton id={exId} name={block.name} equipment={block.equipment} />
              <DropSetButton
                workoutId={workout.id}
                exercise={block.name}
                exerciseId={exId}
                unit={unit}
                last={last ? { weight: toUnit(last.weight, unit), reps: last.reps } : null}
              />
              <SupersetButton
                workoutId={workout.id}
                exerciseId={exId}
                exerciseName={block.name}
                inSuperset={supersetOf.has(exId)}
                inWorkout={[...blocks]
                  .filter(([id]) => id !== exId)
                  .map(([id, b]) => ({
                    id,
                    name: b.name,
                    equipment: b.equipment,
                    sameSuperset: !!supersetOf.get(id) && supersetOf.get(id) === supersetOf.get(exId),
                  }))}
                library={exerciseChoices}
              />
              <form action={removeExerciseFromWorkout}>
                <input type="hidden" name="workout_id" value={workout.id} />
                <input type="hidden" name="exercise_id" value={exId} />
                <SubmitButton
                  className="grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:text-red-400 active:scale-95"
                  confirmText={
                    block.sets.length
                      ? `Remove ${block.name} and its ${block.sets.length} set${block.sets.length === 1 ? "" : "s"} from this workout?`
                      : `Remove ${block.name} from this workout?`
                  }
                  confirmLabel="Yes, remove"
                  aria-label={`Remove ${block.name} from this workout`}
                >
                  <TrashIcon className="h-[18px] w-[18px]" />
                </SubmitButton>
              </form>
              </div>
          )
        }
      >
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
          <div className={block.sets.length ? "mt-2" : "mt-3"}>
            <AddSetButton
              // A fresh button after each new set, so its hints update and it starts closed.
              key={block.sets.length}
              workoutId={workout.id}
              unit={unit}
              exercise={block.name}
              exerciseId={exId}
              // Hints: the last set here, or for a new card the last set from last time.
              hintReps={(last ?? prev?.sets.at(-1))?.reps}
              hintWeight={
                (last ?? prev?.sets.at(-1))
                  ? Number(formatWeight(toUnit((last ?? prev!.sets.at(-1)!).weight, unit)))
                  : undefined
              }
            />
          </div>
        )}
      </CollapsibleCard>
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
        <div className="space-y-3">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
              {heading}
              <span className="btn-ghost shrink-0 px-4 group-open:hidden">Edit</span>
            </summary>
            {editForm}
          </details>
          {addExercise}
        </div>
      )}

      {isVisitor && blocks.size === 0 && (
        <p className="card p-6 text-center text-zinc-400">No sets logged in this workout.</p>
      )}

      {groupSupersets([...blocks.keys()], supersetOf).map((run) =>
        run.group ? (
          // A superset (2), triset (3) or giant set (4+): its exercises sit together under one accent bracket.
          <div key={run.group} className="relative rounded-[1.75rem] border-2 border-accent/50 p-2 pt-9">
            <span className="absolute top-2.5 left-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-accent">
              <LinkIcon className="h-3.5 w-3.5" />
              {run.ids.length === 2 ? "Superset" : run.ids.length === 3 ? "Triset" : `Giant set · ${run.ids.length}`} · alternate sets
            </span>
            <div className="space-y-2">{run.ids.map(renderCard)}</div>
          </div>
        ) : (
          renderCard(run.ids[0])
        ),
      )}

      {/* Finishing is the quiet bar pinned at the bottom; deleting is on the workout's card in Recent. */}
      {live && !isVisitor && <FinishBar id={workout.id} />}
    </div>
  );
}
