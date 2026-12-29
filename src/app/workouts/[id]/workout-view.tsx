import { SetupNotice } from "@/components/setup-notice";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteWorkout, resumeWorkout } from "@/app/actions";
import { EditWorkoutDialog } from "@/components/edit-workout-dialog";
import { AddExerciseButton } from "@/components/add-exercise-button";
import { CommentBox } from "@/components/comment-box";
import { AddSetButton } from "@/components/add-set-button";
import { CardioLog, type CardioEntry } from "@/components/cardio";
import { CollapsibleCard } from "@/components/collapsible-card";
import { SetRow } from "@/components/set-row";
import { CheckIcon, ChevronLeftIcon, PencilIcon, PlayIcon, TrashIcon } from "@/components/icons";
import { ExerciseMenu } from "@/components/exercise-menu";
import { oneRepMax } from "@/lib/calculator";
import { ExerciseNote } from "@/components/exercise-note";
import { Removable } from "@/components/removable";
import { supersetColor } from "@/components/superset-colors";
import { SupersetMenu } from "@/components/superset-menu";
import { DragHandle, ReorderCards } from "@/components/reorder-cards";
import { FinishBar, LiveHero } from "@/components/live-cards";
import { SubmitButton } from "@/components/submit-button";
import { currentCard, isOngoing } from "@/lib/live";
import { formatDate, formatWeight } from "@/lib/format";
import { createAnonClient, getProfile, getViewer, getWeightUnit } from "@/lib/supabase/server";
import { equipmentLabel, groupSupersets, handWeights, sameEquipment, setBadges, setRounds, weightMoved } from "@/lib/sets";
import { EquipmentSwitch } from "@/components/equipment-switch";
import { isWeightUnit, toUnit, type WeightUnit } from "@/lib/units";
import { distanceUnitFor } from "@/lib/cardio";
import { workoutStats } from "@/lib/workout-summary";

/** The exercise columns this page reads (selected with "*"). */
type ExerciseFields = {
  name: string;
  equipment?: string | null;
  custom_equipment?: string | null;
  muscles?: string[] | null;
  description?: string | null;
  unit?: string | null;
};

type SetRow = {
  id: string;
  created_at: string;
  set_type?: string | null;
  reps: number;
  weight: number;
  /** A dumbbell set's dumbbells (pounds), if it recorded them. */
  hand_weights?: number[] | null;
  exercise_id: string;
  exercises: ExerciseFields | null;
};

/** The equipment an exercise was done with in one workout (its card). */
type CardRow = {
  workout_id: string;
  exercise_id: string;
  equipment?: string | null;
  custom_equipment?: string | null;
};

type PrevRow = {
  exercise_id: string;
  workout_id: string;
  reps: number;
  weight: number;
  set_type?: string | null;
  hand_weights?: number[] | null;
  workouts: { performed_on: string } | null;
};

/** One earlier session of an exercise, for "Last time". */
type PrevSession = {
  date: string;
  sets: PrevRow[];
  equipment: string | null;
  custom: string | null;
  note?: string;
};

/**
 * One workout: the live banner and logging tools while it's in progress, or its summary
 * once finished. Shown at /workouts/[id], and as the whole Today tab ("/") while a workout
 * is in progress there (`onToday`, which drops the back link).
 */
export async function WorkoutView({
  id,
  onToday = false,
  fromToday = false,
  member,
  browsing = false,
  editing = false,
}: {
  /** A finished workout opened for editing (?edit=1): everything can be changed, as while live. */
  editing?: boolean;
  /** A signed-in member looking at someone else's workout (Settings → See other members): read
      as a visitor, read-only, back to that member. */
  browsing?: boolean;
  id: string;
  onToday?: boolean;
  /** A visitor's member (user id), for the back link to the visitor home. */
  member?: string;
  /** Opened from the Today tab: the back link and delete go back to Today, not History. */
  fromToday?: boolean;
}) {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const viewer = await getViewer();
  // Browsing someone else's workout reads as a visitor (no session) and is read-only.
  const supabase = browsing ? createAnonClient() : viewer.supabase;
  const isVisitor = browsing || viewer.isVisitor;

  const [
    unit,
    { data: workout },
    { data: sets },
    { data: allExercises },
    { data: recentSets },
    { data: supersetRows },
    { data: added },
    { data: cardioRows },
    { data: noteRows },
  ] = await Promise.all([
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
    // "*" so this works whether or not the cards record their equipment yet.
    supabase
      .from("workout_exercises")
      .select("*, exercises(*)")
      .eq("workout_id", id)
      .returns<(CardRow & { created_at: string; exercises: ExerciseFields | null })[]>(),
    // Cardio entries (runs, rides…); none until the table exists.
    supabase
      .from("cardio_entries")
      .select("*, exercises(*)")
      .eq("workout_id", id)
      .order("created_at")
      .returns<
        (CardioEntry & {
          exercise_id: string;
          created_at: string;
          exercises: ExerciseFields | null;
        })[]
      >(),
    // Notes on exercises in this workout only; none until the table exists.
    supabase
      .from("workout_exercise_notes")
      .select("exercise_id, note")
      .eq("workout_id", id)
      .returns<{ exercise_id: string; note: string }[]>(),
  ]);
  if (!workout) notFound();
  /** Each exercise's note in this workout. */
  const noteOf = new Map((noteRows ?? []).map((n) => [n.exercise_id, n.note]));

  // Which superset (if any) each exercise of this workout is in.
  const supersetOf = new Map((supersetRows ?? []).map((r) => [r.exercise_id as string, r.superset_id as string]));

  // Exercises for the picker, most recently used first, then the rest alphabetically.
  const byId = new Map(
    (allExercises ?? []).map((e) => [
      e.id as string,
      {
        id: e.id as string,
        name: e.name as string,
        equipment: (e.equipment ?? null) as string | null,
        custom_equipment: (e.custom_equipment ?? null) as string | null,
        muscles: (e.muscles ?? null) as string[] | null,
      },
    ]),
  );
  const exerciseChoices = [
    ...new Set([...(recentSets ?? []).map((r) => r.exercise_id), ...byId.keys()]),
  ].flatMap((id) => byId.get(id) ?? []);

  // The equipment each exercise is done with in this workout (picked on its card), else the
  // exercise's own (what it starts with).
  const cardOf = new Map((added ?? []).filter((a) => a.equipment).map((a) => [a.exercise_id, a]));

  // One card per exercise, in the order each was added or first logged. Exercises added by
  // name start with no sets.
  const events = [
    ...(added ?? []).map((a) => ({ at: a.created_at, exerciseId: a.exercise_id, ex: a.exercises, set: null, cardio: null })),
    ...(sets ?? []).map((s) => ({ at: s.created_at, exerciseId: s.exercise_id, ex: s.exercises, set: s, cardio: null })),
    ...(cardioRows ?? []).map((c) => ({ at: c.created_at, exerciseId: c.exercise_id, ex: c.exercises, set: null, cardio: c })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const blocks = new Map<
    string,
    {
      name: string;
      equipment: string | null;
      /** Your own equipment's name, if it uses one. */
      customEquipment: string | null;
      muscles: string[] | null;
      description: string | null;
      /** Its own lb/kg (⋯ menu), if set; otherwise the account's. */
      unit: WeightUnit | null;
      sets: SetRow[];
      cardio: CardioEntry[];
    }
  >();
  for (const e of events) {
    const b = blocks.get(e.exerciseId) ?? {
      name: e.ex?.name ?? "Exercise",
      equipment: cardOf.get(e.exerciseId)?.equipment ?? e.ex?.equipment ?? null,
      customEquipment: cardOf.has(e.exerciseId)
        ? (cardOf.get(e.exerciseId)?.custom_equipment ?? null)
        : (e.ex?.custom_equipment ?? null),
      muscles: e.ex?.muscles ?? null,
      description: e.ex?.description ?? null,
      unit: isWeightUnit(e.ex?.unit) ? e.ex.unit : null,
      sets: [],
      cardio: [],
    };
    if (e.set) b.sets.push(e.set);
    if (e.cardio) b.cardio.push(e.cardio);
    blocks.set(e.exerciseId, b);
  }

  /** The unit an exercise's weights are shown and typed in: its own, else the account's. */
  const unitOf = (exId: string): WeightUnit => blocks.get(exId)?.unit ?? unit;

  // "Last time" for each exercise: the most recent earlier workout that had it, whatever it
  // was done with, and (when that was different equipment) the last time with this one.
  const lastTime = new Map<string, PrevSession>();
  const lastSame = new Map<string, PrevSession>();
  if (blocks.size) {
    // Earlier sets of these exercises, the equipment each workout used, and the notes left on
    // them, fetched together.
    const [{ data: prev }, { data: prevCards }, { data: prevNotes }] = await Promise.all([
      supabase
        .from("workout_sets")
        // "*" so this keeps working whether or not hand_weights exists yet.
        .select("*, workouts!inner(performed_on)")
        .in("exercise_id", [...blocks.keys()])
        .neq("workout_id", id)
        .lte("workouts.performed_on", workout.performed_on)
        .order("created_at", { ascending: false })
        .limit(800)
        .returns<PrevRow[]>(),
      supabase
        .from("workout_exercises")
        .select("*")
        .in("exercise_id", [...blocks.keys()])
        .neq("workout_id", id)
        .limit(2000)
        .returns<CardRow[]>(),
      supabase
        .from("workout_exercise_notes")
        .select("workout_id, exercise_id, note")
        .in("exercise_id", [...blocks.keys()])
        .neq("workout_id", id)
        .returns<{ workout_id: string; exercise_id: string; note: string }[]>(),
    ]);
    const cardKey = (wid: string, exId: string) => `${wid}:${exId}`;
    const prevCard = new Map((prevCards ?? []).map((c) => [cardKey(c.workout_id, c.exercise_id), c]));
    // Each exercise's earlier sessions, newest first.
    const sessions = new Map<string, Map<string, PrevSession>>();
    for (const p of prev ?? []) {
      const byWorkout = sessions.get(p.exercise_id) ?? new Map<string, PrevSession>();
      const card = prevCard.get(cardKey(p.workout_id, p.exercise_id));
      const ex = byId.get(p.exercise_id);
      const session = byWorkout.get(p.workout_id) ?? {
        date: p.workouts?.performed_on ?? "",
        sets: [],
        equipment: card?.equipment ?? ex?.equipment ?? null,
        custom: card ? (card.custom_equipment ?? null) : (ex?.custom_equipment ?? null),
      };
      session.sets.unshift(p);
      byWorkout.set(p.workout_id, session);
      sessions.set(p.exercise_id, byWorkout);
    }
    for (const [exId, byWorkout] of sessions) {
      const newestFirst = [...byWorkout.entries()].sort((a, b) => b[1].date.localeCompare(a[1].date));
      const block = blocks.get(exId)!;
      const now = { equipment: block.equipment, custom: block.customEquipment };
      const [wid, last] = newestFirst[0];
      // The note you left on it last time, shown by "Last time" (not carried over).
      last.note = prevNotes?.find((n) => n.exercise_id === exId && n.workout_id === wid)?.note;
      lastTime.set(exId, last);
      if (!sameEquipment(last, now)) {
        const same = newestFirst.find(([, s]) => sameEquipment(s, now))?.[1];
        if (same) lastSame.set(exId, same);
      }
    }
  }

  const totalSets = sets?.length ?? 0;
  const volume = (sets ?? []).reduce((v, s) => v + toUnit(s.weight, unit) * s.reps, 0);
  // "12 sets · 4,200 lb volume", plus distance and time for cardio; stats that are zero are left out.
  const stats = workoutStats({
    sets: totalSets,
    volume: { value: volume, unit, format: formatWeight },
    cardio: cardioRows ?? [],
    distanceUnit: distanceUnitFor(unit),
  });

  // Started and not finished yet: the page switches to its "live" look.
  const live = isOngoing(workout);
  const { showTimer } = await getProfile();
  // Logging (add sets and exercises, edit or remove them) while it's live. A finished workout
  // is for looking back at; Edit opens it for changes (without making it live again), and
  // Continue reopens it as your live workout.
  const fixing = !isVisitor && !live && editing;
  const canEdit = !isVisitor && (live || fixing);
  // This page with and without ?edit=1 (keeping where it was opened from).
  const pageHref = `/workouts/${id}${fromToday ? "?from=today" : ""}`;
  const editHref = `${pageHref}${fromToday ? "&" : "?"}edit=1`;
  // A visitor's comment box says whose workout it is.
  let visitorMemberName: string | null = null;
  if (isVisitor && !browsing) {
    const { data: owner } = await supabase.from("profiles").select("*").eq("user_id", workout.user_id).maybeSingle();
    visitorMemberName = typeof owner?.display_name === "string" && owner.display_name.trim() ? owner.display_name.trim() : null;
  }
  // Where the back link goes: Today, the Log, or (a visitor) the member on the visitor home.
  const back = browsing
    ? { href: member ? `/members?member=${member}` : "/members", label: "Back" }
    : isVisitor
    ? { href: member ? `/?member=${member}` : "/", label: "Back" }
    : fromToday
      ? { href: "/", label: "Today" }
      : { href: "/history", label: "Log" };

  // "＋ Add exercise": a dashed box under the last exercise card, like a superset's Add set.
  const addExercise = !canEdit ? null : (
    <AddExerciseButton workoutId={workout.id} exercises={exerciseChoices} outlined />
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
      backHref={onToday ? undefined : back.href}
    />
  );

  const heading = (
    <div className="min-w-0">
      <div className="flex items-start justify-between gap-2">
        <h1 className="min-w-0 text-2xl font-bold tracking-tight break-words">{workout.name}</h1>
        {/* Editing: the name, date and notes are in this dialog. */}
        {fixing && (
          <EditWorkoutDialog
            id={workout.id}
            name={workout.name}
            date={workout.performed_on}
            notes={workout.notes ?? null}
            className="-mt-1.5 -mr-2 shrink-0 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          />
        )}
      </div>
      <p className="text-sm text-zinc-500">
        {formatDate(workout.performed_on)}
        {/* Counts are for you; visitors just get the date. */}
        {!isVisitor && stats.length > 0 && <> · {stats.join(" · ")}</>}
      </p>
      {workout.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-400">{workout.notes}</p>}
    </div>
  );

  // Cards in order, with supersets kept together. During a live workout one of them (the
  // exercise you're on, or the whole superset you're alternating) is "current": open and
  // highlighted: see currentCard. Done ones above it fold and step back; upcoming ones below
  // it stay folded but look normal.
  const runs = groupSupersets([...blocks.keys()], supersetOf);
  const logged = (exId: string) => {
    const b = blocks.get(exId)!;
    return b.sets.length > 0 || b.cardio.length > 0;
  };
  const addedAt = new Map((added ?? []).map((a) => [a.exercise_id, Date.parse(a.created_at)]));
  const currentIndex = currentCard(
    runs.map((r) => ({
      addedAt: Math.max(...r.ids.map((exId) => addedAt.get(exId) ?? 0)),
      loggedAt: events
        .filter((e) => (e.set || e.cardio) && r.ids.includes(e.exerciseId))
        .map((e) => Date.parse(e.at)),
    })),
  );
  const current = new Set(live ? (runs[currentIndex]?.ids ?? []) : []);
  /** "current", "done" (logged in, not current) or "upcoming" (nothing logged yet). */
  const stateOf = (exId: string) =>
    current.has(exId) ? "current" : logged(exId) ? "done" : "upcoming";

  // Styled after the live banner. The current card stands out; done ones step back.
  const cardClass = (state: "current" | "done" | "upcoming") =>
    `rounded-2xl border p-4 transition-colors ${
      state === "current"
        ? "border-accent bg-zinc-900 shadow-[0_14px_34px_-14px_var(--color-accent)]"
        : live && state === "done"
          ? "done-card border-zinc-800/60 bg-zinc-900/40 opacity-75"
          : "border-zinc-800/80 bg-zinc-900"
    }`;

  // With 2+ cards, a live workout's cards can be dragged into a new order.
  const reorderable = canEdit && runs.length > 1;

  // The equipment pill: while logging, tap it to switch what you're using today (not cardio).
  const equipmentPill = (exId: string) => {
    const block = blocks.get(exId)!;
    return (
      <EquipmentSwitch
        workoutId={workout.id}
        exerciseId={exId}
        exerciseName={block.name}
        equipment={block.equipment}
        custom={block.customEquipment}
        editable={canEdit && block.equipment !== "cardio"}
        className="shrink-0 rounded-full bg-(--pill-bg) px-2.5 py-1.5 text-[11px] leading-none font-bold uppercase tracking-[0.14em] text-(--pill-fg)"
      />
    );
  };

  /** A set's dumbbells in an exercise's unit, if it recorded them. */
  const handsIn = (set: { hand_weights?: unknown }, exId: string) =>
    handWeights(set.hand_weights)?.map((h) => toUnit(h, unitOf(exId))) ?? null;

  /** "45+45×10 · 45+45×8": a session's sets, compactly. */
  const setsText = (exId: string, list: PrevRow[]) =>
    list
      .map((x) => {
        const hands = handsIn(x, exId);
        const w = hands && hands.length === 2 ? hands.map(formatWeight).join("+") : formatWeight(toUnit(x.weight, unitOf(exId)));
        return `${w}×${x.reps}`;
      })
      .join(" · ");

  /** "1,800 lb moved", or nothing for bodyweight (only the added weight is logged) or none. */
  const movedText = (exId: string, session: PrevSession) => {
    if (session.equipment === "bodyweight") return null;
    const moved = weightMoved(session.sets.map((x) => ({ ...x, weight: toUnit(x.weight, unitOf(exId)) })));
    return moved > 0 ? `${Math.round(moved).toLocaleString("en-US")} ${unitOf(exId)} moved` : null;
  };

  /**
   * "Last time" under an exercise's name: when, with what, the sets and the weight moved.
   * In a superset (its spot there given) the box also has the exercise's color and name.
   */
  const lastTimeFor = (exId: string, supersetIndex?: number) => {
    const prev = lastTime.get(exId);
    if (!prev || isVisitor) return null;
    const same = lastSame.get(exId);
    // One earlier session: a small heading (when, with what, the weight moved), then its sets.
    const session = (label: string, x: PrevSession, showGear = true) => {
      const moved = movedText(exId, x);
      const gear = showGear && equipmentLabel(x.equipment, x.custom);
      return (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
            {label} · {formatDate(x.date)}
            {gear && <> · {gear}</>}
          </p>
          <p className="mt-0.5 text-sm tabular-nums text-zinc-300">{setsText(exId, x.sets)}</p>
          {/* On its own line, so "6,955 lb moved" never wraps between the number and "lb". */}
          {moved && <p className="whitespace-nowrap text-xs tabular-nums text-zinc-500">{moved}</p>}
        </div>
      );
    };
    const color = supersetIndex === undefined ? null : supersetColor(supersetIndex);
    return (
      <div className={`${color ? "" : "mt-3 "}space-y-2 rounded-xl bg-zinc-800/40 px-3 py-2.5`}>
        {color && (
          <p className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
            <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-sm ${color.swatch}`} style={color.vars} />
            <span className="min-w-0 break-words">{blocks.get(exId)!.name}</span>
          </p>
        )}
        {session("Last time", prev)}
        {/* Last time's note on it, as a reminder. */}
        {prev.note && <p className="text-xs text-zinc-400 italic">“{prev.note}”</p>}
        {/* Switched equipment: the last time with this one too. */}
        {same && (
          <div className="border-t border-zinc-700/50 pt-2">
            {session(`Last with ${equipmentLabel(same.equipment, same.custom)}`, same, false)}
          </div>
        )}
      </div>
    );
  };

  /** A card's ⠿ drag handle, for its top left corner (only with 2+ cards). */
  const handleFor = (cardKey: string, label: string) =>
    reorderable ? <DragHandle cardKey={cardKey} label={label} /> : undefined;

  /** Its best working set here so far (by estimated 1RM, no warm-ups or drops), in its unit. */
  const bestSetOf = (exId: string) => {
    let best: { weight: number; reps: number } | null = null;
    for (const s of blocks.get(exId)?.sets ?? []) {
      if (s.set_type === "warmup" || s.set_type === "drop" || s.reps <= 0 || s.weight <= 0) continue;
      const weight = Math.round(toUnit(s.weight, unitOf(exId)) * 100) / 100;
      if (!best || oneRepMax(weight, s.reps) > oneRepMax(best.weight, best.reps)) best = { weight, reps: s.reps };
    }
    return best;
  };

  const menuFor = (exId: string) => {
    const block = blocks.get(exId)!;
    return (
      canEdit && (
        <ExerciseMenu
          workoutId={workout.id}
          exerciseId={exId}
          exerciseName={block.name}
          equipment={block.equipment}
          customEquipment={block.customEquipment}
          muscles={block.muscles}
          description={block.description}
          unit={unitOf(exId)}
          setCount={block.sets.length}
          note={noteOf.get(exId) ?? null}
          bestSet={bestSetOf(exId)}
          inSuperset={supersetOf.has(exId)}
          inWorkout={[...blocks]
            .filter(([id]) => id !== exId)
            .map(([id, b]) => ({
              id,
              name: b.name,
              equipment: b.equipment,
              custom_equipment: b.customEquipment,
              muscles: b.muscles,
              sameSuperset: !!supersetOf.get(id) && supersetOf.get(id) === supersetOf.get(exId),
            }))}
          library={exerciseChoices}
        />
      )
    );
  };

  // Faded hints for a new set: the last set here, or for a fresh exercise the last set from
  // last time (with this equipment, if you've used it before).
  const hintsFor = (exId: string) => {
    const block = blocks.get(exId)!;
    const earlier = lastSame.get(exId) ?? lastTime.get(exId);
    const from = block.sets.at(-1) ?? earlier?.sets.at(-1);
    const dumbbells = block.equipment === "dumbbell";
    const round = (n: number) => Number(formatWeight(n));
    let hintHands = from ? handsIn(from, exId)?.map(round) : undefined;
    // Coming from other equipment to dumbbells: the same total, split across two dumbbells.
    const fromOther = !block.sets.length && earlier && earlier.equipment !== "dumbbell";
    if (dumbbells && from && !hintHands && fromOther) {
      const half = round(toUnit(from.weight, unitOf(exId)) / 2);
      hintHands = [half, half];
    }
    return {
      hintReps: from?.reps,
      hintWeight: from ? round(toUnit(from.weight, unitOf(exId))) : undefined,
      dumbbells,
      hintHands: dumbbells ? hintHands : undefined,
    };
  };

  const renderCard = (exId: string) => {
    const block = blocks.get(exId)!;
    const badges = setBadges(block.sets.map((x) => x.set_type));
    return (
      <Removable key={exId}>
      <CollapsibleCard
        className={cardClass(stateOf(exId))}
        // The name, with the equipment (tap to switch it) on its own row under it.
        below={equipmentPill(exId)}
        title={<span className="min-w-0 text-xl leading-tight font-black tracking-tight break-words">{block.name}</span>}
        subtitle={
          (block.description || noteOf.has(exId)) && (
            <>
              {block.description && <p className="mt-1 text-sm text-zinc-500">{block.description}</p>}
              {/* This workout's note on it (⋯ → Add note); tap to edit while live. */}
              {noteOf.has(exId) && (
                <ExerciseNote
                  workoutId={workout.id}
                  exerciseId={exId}
                  exerciseName={block.name}
                  note={noteOf.get(exId)!}
                  editable={canEdit}
                  className="mt-1.5"
                />
              )}
            </>
          )
        }
        current={live ? current.has(exId) : undefined}
        handle={handleFor(exId, block.name)}
        actions={menuFor(exId)}
      >
        {block.equipment === "cardio" ? (
          // Cardio (runs, rides…): entries with time, distance, effort and notes, not sets.
          <CardioLog
            workoutId={workout.id}
            exerciseId={exId}
            exerciseName={block.name}
            unit={distanceUnitFor(unit)}
            entries={block.cardio}
            readOnly={!canEdit}
          />
        ) : (
        <>
        {/* "Last time" helps while you log; visitors just see this workout. */}
        {lastTimeFor(exId)}
        <ol className="mt-3 space-y-1">
          {block.sets.map((s, i) => (
            <Removable key={s.id}>
            <SetRow
              id={s.id}
              workoutId={workout.id}
              exercise={block.name}
              exerciseId={exId}
              badge={badges[i]}
              setType={s.set_type}
              reps={s.reps}
              weight={toUnit(s.weight, unitOf(exId))}
              unit={unitOf(exId)}
              readOnly={!canEdit}
              bodyweight={block.equipment === "bodyweight"}
              hands={handsIn(s, exId)}
            />
            </Removable>
          ))}
        </ol>
        {canEdit && (
          <div className="mt-3">
            <AddSetButton
              // A fresh button after each new set, so its hints update and it starts closed.
              key={block.sets.length}
              outlined
              workoutId={workout.id}
              unit={unitOf(exId)}
              exercise={block.name}
              exerciseId={exId}
              {...hintsFor(exId)}
              ghostBadge={String(badges.filter((b) => /^\d+$/.test(b)).length + 1)}
            />
          </div>
        )}
        </>
        )}
      </CollapsibleCard>
      </Removable>
    );
  };

  /**
   * A superset (2), triset (3) or giant set (4+) as one card. Each exercise has a color: a
   * tinted strip behind each of its sets, with its name at the end of the row. Each set lists
   * one strip per exercise, always in the same order. Every exercise still to log in a round
   * gets an "＋ Add" slot (dashed, in its color) there, so a new round shows one per exercise.
   */
  const renderSuperset = (run: { group: string; ids: string[] }) => {
    const per = run.ids.map((id) => ({ id, block: blocks.get(id)!, rounds: setRounds(blocks.get(id)!.sets) }));
    const count = Math.max(0, ...per.map((p) => p.rounds.length));
    const complete = per.every((p) => p.rounds.length === count);
    // While logging, once every exercise has its set in the latest round (or before the
    // first), the next round is shown too, with an Add slot for each exercise.
    const shown = canEdit && complete ? count + 1 : count;
    const notes = per.flatMap((p, i) => (noteOf.has(p.id) ? [{ ...p, i, note: noteOf.get(p.id)! }] : []));
    const isCurrent = current.has(run.ids[0]);
    const label = run.ids.length === 2 ? "Superset" : run.ids.length === 3 ? "Triset" : `Giant set · ${run.ids.length}`;

    return (
      <CollapsibleCard
        key={run.group}
        className={cardClass(isCurrent ? "current" : run.ids.some(logged) ? "done" : "upcoming")}
        title={<span className="text-xs font-bold uppercase tracking-[0.18em] text-accent">{label}</span>}
        handle={handleFor(run.group, label)}
        actions={
          canEdit && (
            <SupersetMenu
              workoutId={workout.id}
              members={per.map((p) => ({
                id: p.id,
                name: p.block.name,
                equipment: p.block.equipment,
                customEquipment: p.block.customEquipment,
                muscles: p.block.muscles,
                description: p.block.description,
                setCount: p.block.sets.length,
                note: noteOf.get(p.id) ?? null,
                unit: unitOf(p.id),
                bestSet: bestSetOf(p.id),
              }))}
              inWorkout={[...blocks]
                .filter(([id]) => id !== run.ids[0])
                .map(([id, b]) => ({
                  id,
                  name: b.name,
                  equipment: b.equipment,
                  custom_equipment: b.customEquipment,
                  muscles: b.muscles,
                  sameSuperset: supersetOf.get(id) === run.group,
                }))}
              library={exerciseChoices}
            />
          )
        }
        // This workout's notes on its exercises, each by its color.
        subtitle={
          notes.length > 0 && (
            <ul className="mt-2 space-y-1">
              {notes.map((n) => (
                <li key={n.id} className="flex items-start gap-2">
                  <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-sm ${supersetColor(n.i).swatch}`} style={supersetColor(n.i).vars} />
                  <ExerciseNote
                    workoutId={workout.id}
                    exerciseId={n.id}
                    exerciseName={n.block.name}
                    note={n.note}
                    prefix={n.block.name}
                    editable={canEdit}
                  />
                </li>
              ))}
            </ul>
          )
        }
        // Folded, the card still says which exercises it holds.
        collapsedSubtitle={
          <p className="mt-1 truncate text-sm font-semibold text-zinc-400">
            {per.map((p) => p.block.name).join(" · ")}
          </p>
        }
        current={live ? isCurrent : undefined}
      >
        {/* "Last time" for each exercise that has one, in the superset's order. */}
        {!isVisitor && run.ids.some((exId) => lastTime.has(exId)) && (
          <div className="mt-3 space-y-2">
            {run.ids.map((exId, i) => (
              <Fragment key={exId}>{lastTimeFor(exId, i)}</Fragment>
            ))}
          </div>
        )}
        <ol className="mt-4 space-y-4">
          {Array.from({ length: shown }, (_, r) => (
            <li key={r}>
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">Set {r + 1}</p>
              <ul className="space-y-1">
                {per.map((p, i) => {
                  const round = p.rounds[r];
                  const color = supersetColor(i);
                  if (round)
                    return (
                      // This exercise's set (and any drop sets after it) on its color.
                      <li
                        key={p.id}
                        className={`rounded-lg border-l-[3px] px-2 ${color.row}`}
                        style={color.vars}
                        aria-label={p.block.name}
                      >
                        <ul>
                          {round.map(({ set, badge }) => (
                            <Removable key={set.id}>
                              <SetRow
                                id={set.id}
                                workoutId={workout.id}
                                exercise={p.block.name}
                                exerciseId={p.id}
                                badge={badge}
                                setType={set.set_type}
                                reps={set.reps}
                                weight={toUnit(set.weight, unitOf(p.id))}
                                unit={unitOf(p.id)}
                                readOnly={!canEdit}
                                // The set number is the round. A drop set gets its "Drop set" header, lined up
                                // under its set (no arrow or indent, which squeezed the row off screen).
                                tag={null}
                                indentDrop={false}
                                bodyweight={p.block.equipment === "bodyweight"}
                                hands={handsIn(set, p.id)}
                                note={
                                  // A drop set belongs to the set above it, so it doesn't repeat the name.
                                  set.set_type !== "drop" && (
                                  <>
                                    {equipmentLabel(p.block.equipment, p.block.customEquipment) && (
                                      <span className="shrink-0 rounded-full bg-current/10 px-2 py-1 text-[11px] leading-none font-bold uppercase tracking-[0.12em]">
                                        {equipmentLabel(p.block.equipment, p.block.customEquipment)}
                                      </span>
                                    )}
                                    <span className="truncate">{p.block.name}</span>
                                  </>
                                  )
                                }
                              />
                            </Removable>
                          ))}
                        </ul>
                      </li>
                    );
                  if (!canEdit || r !== p.rounds.length) return null;
                  return (
                    <li
                      key={`${p.id}-add`}
                      className={`rounded-lg border border-dashed px-2 ${color.slot}`}
                      style={color.vars}
                    >
                      <AddSetButton
                        key={p.block.sets.length}
                        compact
                        workoutId={workout.id}
                        unit={unitOf(p.id)}
                        exercise={p.block.name}
                        exerciseId={p.id}
                        {...hintsFor(p.id)}
                        label="Add"
                        // Equipment and name at the end, like the logged rows.
                        trailing={
                          <>
                            {equipmentLabel(p.block.equipment, p.block.customEquipment) && (
                              <span className="shrink-0 rounded-full bg-current/10 px-2 py-1 text-[11px] leading-none font-bold uppercase tracking-[0.12em]">
                                {equipmentLabel(p.block.equipment, p.block.customEquipment)}
                              </span>
                            )}
                            <span className="truncate">{p.block.name}</span>
                          </>
                        }
                        tone="text-current"
                      />
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
      </CollapsibleCard>
    );
  };

  const cards = runs.map((run) => ({
    key: run.group || run.ids[0],
    ids: run.ids,
    card: run.group ? renderSuperset({ group: run.group, ids: run.ids }) : renderCard(run.ids[0]),
  }));

  return (
    // Live: at least a screen tall (above the tab bar), so Finish workout sits at the bottom.
    <div
      className={`space-y-4 ${
        live ? "flex min-h-[calc(100dvh-2.5rem-var(--tabbar-h)-env(safe-area-inset-bottom))] flex-col sm:min-h-0" : ""
      }`}
    >
      {live && (
        // A wash of the accent color down the page while the workout is live.
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[70vh] bg-[radial-gradient(ellipse_at_top,var(--color-accent),transparent_70%)] opacity-25"
        />
      )}
      {!live && fixing && (
        // Editing a finished workout: what's going on, and Done to go back to the summary.
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-accent">
            <PencilIcon className="h-4 w-4" /> Editing
          </p>
          <Link
            href={pageHref}
            className="btn-primary -mr-1 inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm"
          >
            <CheckIcon className="h-4 w-4" /> Done
          </Link>
        </div>
      )}
      {!live && !fixing && (
        // Back to History (or Today); for your own finished workout, continue, edit and delete on the right.
        <div className="flex items-center justify-between">
          <Link
            href={back.href}
            className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl pr-3 pl-1 text-sm text-zinc-400 hover:text-zinc-200 active:bg-zinc-900"
          >
            <ChevronLeftIcon className="h-5 w-5" /> {back.label}
          </Link>
          {!isVisitor && (
            <div className="-mr-2 flex items-center gap-1 text-zinc-400">
              {/* Reopen it: live again on Today, to keep going. */}
              <form action={resumeWorkout}>
                <input type="hidden" name="id" value={workout.id} />
                <SubmitButton
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-800 px-3.5 text-sm font-semibold text-zinc-200 transition hover:border-accent hover:text-accent active:scale-95"
                  confirmText={`Continue ${workout.name}? It goes back to being your live workout on Today.`}
                  confirmLabel="Yes, continue"
                  confirmTone="accent"
                >
                  <PlayIcon className="h-3.5 w-3.5" /> Continue
                </SubmitButton>
              </form>
              {/* Edit everything in it: sets, exercises, equipment, cardio, name and notes. */}
              <Link
                href={editHref}
                aria-label="Edit workout"
                className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
              >
                <PencilIcon className="h-[18px] w-[18px]" />
              </Link>
              <form action={deleteWorkout}>
                <input type="hidden" name="id" value={workout.id} />
                {fromToday && <input type="hidden" name="return_to" value="/" />}
                <SubmitButton
                  className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-zinc-800 hover:text-red-400 active:scale-95"
                  confirmText={`Delete ${workout.name} and everything logged in it?`}
                  aria-label="Delete workout"
                >
                  <TrashIcon className="h-[18px] w-[18px]" />
                </SubmitButton>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Visitors: a comment box for the member, at the very top. */}
      {isVisitor && !browsing && <CommentBox member={workout.user_id} workout={workout.id} memberName={visitorMemberName ?? "them"} />}

      {live ? liveHero : heading}

      {isVisitor && blocks.size === 0 && (
        <p className="card p-6 text-center text-zinc-400">No sets logged in this workout.</p>
      )}

      {reorderable ? (
        // Drag a card's ⠿ handle to move it (this workout only).
        <ReorderCards workoutId={workout.id} items={cards} />
      ) : (
        cards.map((c) => c.card)
      )}

      {addExercise}

      {/* Finishing is the quiet button at the end of the page. */}
      {live && !isVisitor && <FinishBar id={workout.id} />}

      {/* Editing a finished workout: Done at the end too, after the last change. */}
      {fixing && (
        <Link href={pageHref} className="btn-primary mt-2 inline-flex h-12 w-full items-center justify-center gap-1.5 text-base">
          <CheckIcon className="h-5 w-5" /> Done editing
        </Link>
      )}

    </div>
  );
}
