"use server";

// Every page is per-user data rendered at request time (nothing is cached on the server), so
// a save only needs refresh(): it re-renders the current page in the action's response and
// drops the browser's copies of visited pages. revalidatePath() also threw away every page's
// prerendered shell, which made each save rebuild them and re-download every tab.
import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, getWeightUnit, requireUser, toCalendarItem } from "@/lib/supabase/server";
import { createAdminClient, hasAdminKey } from "@/lib/supabase/admin";
import {
  buildSetRows,
  escapeLike,
  isEquipment,
  isSetType,
  isUniqueViolation,
  normalizeEquipmentName,
  normalizeExerciseName,
  parseDumbbells,
  parseSetInput,
  type Equipment,
} from "@/lib/sets";
import {
  MUSCLES,
  MUSCLE_LABELS,
  SUBGROUPS,
  cleanMuscles,
  isMuscle,
  isPart,
  muscleTag,
  normalizeMuscleName,
  rootOf,
  sortMuscles,
  type CustomMuscle,
  type Muscle,
} from "@/lib/muscles";
import { isTheme, THEME_COOKIE } from "@/lib/theme";
import { fromUnit, isWeightUnit, toUnit, type WeightUnit } from "@/lib/units";
import type { TrendSession } from "@/lib/trends";
import { distanceUnitFor, parseDuration, toMeters, type DistanceUnit } from "@/lib/cardio";
import { cleanDays } from "@/lib/schedule";
import { addDays, daysBetween, planShift } from "@/lib/shift";
import { canMoveTo, isWorkout, mergeNotes, sameWeek, whyNot, type MoveItem } from "@/lib/move-day";
import { localISODate } from "@/lib/format";
import { isOngoing } from "@/lib/live";
import { VISITOR_COOKIE } from "@/lib/visitor";
import { CELEBRATE_COOKIE } from "@/lib/celebrate";

export type FormState = { error?: string; message?: string } | undefined;

function str(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

// ---------- Auth ----------

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: str(formData, "email"),
    password: str(formData, "password"),
  });
  if (error) return { error: error.message };
  (await cookies()).delete(VISITOR_COOKIE);
  redirect("/");
}

/** "View as a visitor": browse read-only without an account. */
export async function viewAsVisitor() {
  (await cookies()).set(VISITOR_COOKIE, "1", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/");
}

/** Leaves visitor mode for the sign-in page. */
export async function leaveVisitorMode() {
  (await cookies()).delete(VISITOR_COOKIE);
  redirect("/login");
}

async function requestOrigin() {
  const h = await headers();
  return h.get("origin") ?? (h.get("host") ? `https://${h.get("host")}` : "");
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const email = str(formData, "email");
  if (!email) return { error: "Enter your email." };
  const supabase = await createClient();
  const origin = await requestOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: origin ? `${origin}/auth/confirm?next=/reset-password` : undefined,
  });
  // Rate limits are worth surfacing; anything else gets the same reply so the
  // form doesn't reveal which emails have accounts.
  if (error?.status === 429) return { error: "Too many requests. Wait a minute and try again." };
  return { message: "If that email has an account, a reset link is on its way. Check your inbox." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "Your reset link expired. Request a new one." };
  const password = str(formData, "password");
  if (password.length < 6) return { error: "Use at least 6 characters." };
  if (password !== str(formData, "confirm")) return { error: "Passwords don't match." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect("/");
}

/**
 * "Invite a friend": emails someone an invite to make their own account (sign-ups are
 * closed, so this is how new members join). The link signs them in and sends them to
 * choose a password (see AuthLinkHandler and /auth/confirm).
 */
export async function inviteFriend(_: FormState, formData: FormData): Promise<FormState> {
  const { userId } = await requireUser();
  if (!userId) return { error: "Sign in to send invites." };
  const email = str(formData, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email." };
  if (!hasAdminKey) return { error: "Invites aren't set up yet: the server's Supabase secret key is missing." };

  const origin = await requestOrigin();
  const { error } = await createAdminClient().auth.admin.inviteUserByEmail(email, {
    redirectTo: origin ? `${origin}/` : undefined,
  });
  if (error) {
    if (error.code === "email_exists" || /already been registered/i.test(error.message)) {
      return { error: "That email already has an account." };
    }
    if (error.status === 429 || error.code === "over_email_send_rate_limit") {
      return { error: "Too many emails sent for now. Try again in an hour." };
    }
    return { error: error.message };
  }
  return { message: `Invite sent to ${email}.` };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete(VISITOR_COOKIE);
  redirect("/login");
}

// ---------- Workouts ----------

export async function createWorkout(formData: FormData) {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login");

  const performed_on = str(formData, "performed_on") || undefined;
  // Either one of the user's split types (named after it) or "Other" with a typed name.
  const typeId = str(formData, "workout_type_id") || null;
  let name = str(formData, "workout_name") || "Workout";

  // The type's name, a note left on its plan for that day (History → This week), and its
  // template, all looked up at once.
  const none = Promise.resolve({ data: null });
  const [{ data: type }, { data: planned }, { data: template }] = await Promise.all([
    typeId ? supabase.from("workout_types").select("name").eq("id", typeId).maybeSingle() : none,
    typeId && performed_on
      ? supabase
          .from("week_plan")
          .select("*")
          .eq("workout_type_id", typeId)
          .eq("planned_on", performed_on)
          .limit(1)
          .maybeSingle()
      : none,
    typeId
      ? supabase
          .from("workout_type_exercises")
          // "*" so this works before superset_key exists.
          .select("*")
          .eq("workout_type_id", typeId)
          .order("position")
          .returns<{ exercise_id: string; superset_key?: string | null }[]>()
      : Promise.resolve({ data: null as { exercise_id: string; superset_key?: string | null }[] | null }),
  ]);
  if (typeId) {
    if (!type) throw new Error("That workout type no longer exists.");
    name = (type as { name: string }).name;
  }
  // The plan's note for that day becomes the workout's notes, else the note on a workout
  // scheduled that day from the calendar (same type, or same name for a custom one).
  let notes = ((planned as { note?: string | null } | null)?.note as string | null | undefined) ?? null;
  if (!notes && performed_on) {
    const { data: scheduled } = await supabase
      .from("calendar_items")
      .select("workout_type_id, name, note")
      .eq("day", performed_on)
      .eq("kind", "workout")
      .not("note", "is", null);
    const match = (scheduled ?? []).find((s) =>
      typeId ? s.workout_type_id === typeId : (s.name ?? "").trim().toLowerCase() === name.trim().toLowerCase(),
    );
    notes = match?.note ?? null;
  }

  const { data: workout, error } = await supabase
    .from("workouts")
    .insert({ name, performed_on, ...(typeId ? { workout_type_id: typeId } : {}), ...(notes ? { notes } : {}) })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  // Start from the type's template: its exercises as empty cards, in order (each a
  // millisecond apart, since cards are ordered by when they were added).
  if (template?.length) {
    const start = Date.now();
    // The template's supersets become the workout's (a new superset id per group of 2+).
    const groups = new Map<string, string[]>();
    for (const t of template) if (t.superset_key) groups.set(t.superset_key, [...(groups.get(t.superset_key) ?? []), t.exercise_id]);
    const members = [...groups.values()]
      .filter((ids) => ids.length > 1)
      .flatMap((ids) => {
        const superset_id = crypto.randomUUID();
        return ids.map((exercise_id) => ({ workout_id: workout.id, exercise_id, superset_id }));
      });
    // Both saved at once.
    await Promise.all([
      supabase.from("workout_exercises").insert(
        template.map((t, i) => ({
          workout_id: workout.id,
          exercise_id: t.exercise_id,
          created_at: new Date(start + i).toISOString(),
        })),
      ),
      members.length ? supabase.from("superset_members").insert(members) : null,
    ]);
  }

  refresh();
  // Today shows the workout in progress.
  redirect("/");
}

export async function updateWorkout(formData: FormData) {
  const { supabase } = await requireUser();
  const id = str(formData, "id");
  const { error } = await supabase
    .from("workouts")
    .update({
      name: str(formData, "workout_name") || "Workout",
      performed_on: str(formData, "performed_on") || undefined,
      notes: str(formData, "notes") || null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  refresh();
}

/** Ends a live workout: it stops glowing and moves to Recent. */
export async function finishWorkout(formData: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("workouts")
    .update({ finished_at: new Date().toISOString() })
    .eq("id", str(formData, "id"));
  if (error) throw new Error(error.message);
  // Confetti on the next page (<Celebrate /> on Today reads and clears it).
  (await cookies()).set(CELEBRATE_COOKIE, "1", { path: "/", maxAge: 60, sameSite: "lax" });
  refresh();
  redirect("/");
}

/** "Continue workout" on a finished one: it's live again (Today shows it) until finished again. */
export async function resumeWorkout(formData: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("workouts").update({ finished_at: null }).eq("id", str(formData, "id"));
  if (error) throw new Error(error.message);
  refresh();
  redirect("/");
}

export async function deleteWorkout(formData: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("workouts").delete().eq("id", str(formData, "id"));
  if (error) throw new Error(error.message);
  refresh();
  // Back where you opened it from: Today, or History (the default).
  redirect(str(formData, "return_to") === "/" ? "/" : "/history");
}

// ---------- Sets ----------

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** The optional one-sentence description from a form, tidied; null when blank. */
function descriptionFrom(formData: FormData) {
  return str(formData, "description").replace(/\s+/g, " ").trim().slice(0, 160) || null;
}

/**
 * The unit an exercise's weights are shown and typed in: its own (set from its ⋯ menu) or the
 * account's. Weights are stored in pounds either way.
 */
async function exerciseUnit(supabase: Supabase, exerciseId: string | null | undefined): Promise<WeightUnit> {
  if (!exerciseId) return getWeightUnit();
  // Both at once (the account's unit is the fallback), rather than one after the other.
  const [{ data }, accountUnit] = await Promise.all([
    // "*" so this keeps working before the unit column exists.
    supabase.from("exercises").select("*").eq("id", exerciseId).maybeSingle(),
    getWeightUnit(),
  ]);
  return isWeightUnit(data?.unit) ? data.unit : accountUnit;
}

/**
 * An exercise's equipment and muscles from a form: `equipment` (a built-in type), optional
 * `custom_equipment` (your own equipment's name, which goes with equipment "other") and
 * `muscles` (up to 2; only read when `muscles_set` is there, so forms without the muscle
 * chips leave them alone).
 */
function exerciseFieldsFrom(
  formData: FormData,
): { equipment: Equipment; custom_equipment: string | null; muscles?: Muscle[] } | { error: string } {
  const equipment = str(formData, "equipment");
  if (!isEquipment(equipment)) return { error: "Choose the equipment." };
  const custom = normalizeEquipmentName(str(formData, "custom_equipment")) || null;
  if (custom && equipment !== "other") return { error: "Choose the equipment." };
  return {
    equipment,
    custom_equipment: custom,
    ...(formData.has("muscles_set") ? { muscles: cleanMuscles(formData.getAll("muscles")) } : {}),
  };
}

/** For a name that's taken: the equipment isn't part of an exercise any more. */
function alreadyHave(name: string) {
  return `You already have ${name}. Pick its equipment each time you log it.`;
}

/**
 * The user's exercise with this name (case-insensitive), created with the form's equipment,
 * muscles and description (see exerciseFieldsFrom) if it doesn't exist yet. One exercise per
 * name: the form's equipment is what it's done with this time (`card`), not a different
 * exercise. Only cardio is kept apart: a cardio "Rowing" and a weighted one are two exercises.
 */
async function findOrCreateExercise(
  supabase: Supabase,
  name: string,
  formData?: FormData,
): Promise<{ id: string; card: CardEquipment | null } | { error: string }> {
  const fields = formData ? exerciseFieldsFrom(formData) : null;
  if (fields && "error" in fields) return fields;
  const card = fields ? { equipment: fields.equipment, custom_equipment: fields.custom_equipment } : null;
  let query = supabase.from("exercises").select("id").ilike("name", escapeLike(name));
  if (fields) query = fields.equipment === "cardio" ? query.eq("equipment", "cardio") : query.neq("equipment", "cardio");
  const { data: existing } = await query.limit(1).maybeSingle();
  if (existing) return { id: existing.id, card };
  const description = formData ? descriptionFrom(formData) : null;
  const { data: created, error } = await supabase
    .from("exercises")
    .insert({ name, ...(fields ?? {}), ...(description ? { description } : {}) })
    .select("id")
    .single();
  if (error) return { error: error.message };
  return { id: created.id, card };
}

/** The equipment an exercise was done with in one workout (its card). */
type CardEquipment = { equipment: Equipment; custom_equipment: string | null };

/**
 * Sets what an exercise is done with in one workout, and makes it what the exercise starts
 * with next time. Leaving dumbbells, its sets there drop their per-dumbbell weights (the
 * total stays). Cardio can't switch, either way.
 */
async function setCardEquipment(supabase: Supabase, workoutId: string, exerciseId: string, card: CardEquipment) {
  const { data: exercise } = await supabase.from("exercises").select("equipment").eq("id", exerciseId).maybeSingle();
  if (!exercise) return { message: "That exercise no longer exists." };
  if ((exercise.equipment === "cardio") !== (card.equipment === "cardio")) return { message: "Cardio can't switch equipment." };
  const [{ error }, { error: defaultError }, { error: setsError }] = await Promise.all([
    supabase
      .from("workout_exercises")
      .upsert({ workout_id: workoutId, exercise_id: exerciseId, ...card }, { onConflict: "workout_id,exercise_id" }),
    supabase.from("exercises").update(card).eq("id", exerciseId),
    card.equipment === "dumbbell"
      ? Promise.resolve({ error: null })
      : supabase
          .from("workout_sets")
          .update({ hand_weights: null })
          .eq("workout_id", workoutId)
          .eq("exercise_id", exerciseId)
          .not("hand_weights", "is", null),
  ]);
  return error ?? defaultError ?? setsError ?? null;
}

/**
 * Switches the equipment of an exercise in one workout (its card's equipment pill), e.g.
 * Squat from dumbbells to a barbell. Its sets stay; "Last time" and its history show which
 * equipment each workout used.
 */
export async function switchEquipment(workoutId: string, exerciseId: string, equipment: string, custom: string | null): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isEquipment(equipment) || equipment === "cardio") return { error: "Choose the equipment." };
  const customName = normalizeEquipmentName(custom ?? "") || null;
  if (customName && equipment !== "other") return { error: "Choose the equipment." };
  const error = await setCardEquipment(supabase, workoutId, exerciseId, { equipment, custom_equipment: customName });
  if (error) return { error: error.message };
  refresh();
}

/**
 * Adds an exercise to a workout with no sets yet: an existing one by `exercise_id`, or a new
 * one by name and (optional) equipment.
 */
export async function addExerciseToWorkout(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const workoutId = str(formData, "workout_id");
  let exerciseId = str(formData, "exercise_id");
  // Typed by name: the equipment picked with it is what it's done with this time.
  let card: CardEquipment | null = null;
  if (!exerciseId) {
    const name = normalizeExerciseName(str(formData, "exercise")).slice(0, 80);
    if (!name) return { error: "Type the exercise's name." };
    const found = await findOrCreateExercise(supabase, name, formData);
    if ("error" in found) return { error: found.error };
    exerciseId = found.id;
    card = found.card;
  }
  const { error } = await supabase
    .from("workout_exercises")
    .upsert(
      { workout_id: workoutId, exercise_id: exerciseId, ...(card ?? {}) },
      { onConflict: "workout_id,exercise_id", ignoreDuplicates: true },
    );
  if (error) return { error: error.message };
  refresh();
  return undefined;
}

/**
 * Deletes everything an exercise has in one workout: its sets and cardio entries, superset
 * place, card, and note. Returns the first error (none on the note, whose table may not
 * exist yet).
 */
async function clearExerciseFromWorkout(supabase: Supabase, workoutId: string, exerciseId: string) {
  const [results] = await Promise.all([
    Promise.all(
      (["workout_sets", "cardio_entries", "superset_members", "workout_exercises"] as const).map((table) =>
        supabase.from(table).delete().eq("workout_id", workoutId).eq("exercise_id", exerciseId),
      ),
    ),
    supabase.from("workout_exercise_notes").delete().eq("workout_id", workoutId).eq("exercise_id", exerciseId),
  ]);
  return results.find((r) => r.error)?.error ?? null;
}

/** Takes an exercise out of a workout, with all of its sets in that workout. */
export async function removeExerciseFromWorkout(formData: FormData) {
  const { supabase } = await requireUser();
  const workoutId = str(formData, "workout_id");
  const exerciseId = str(formData, "exercise_id");
  const error = await clearExerciseFromWorkout(supabase, workoutId, exerciseId);
  if (error) throw new Error(error.message);
  refresh();
}

/**
 * Swaps an exercise in a workout for another (one of yours by `other_exercise_id`, or a new one
 * by name and equipment), in the same spot: the new card takes the old one's place in the
 * order and in its superset. The old one leaves with its sets in this workout. Only this
 * workout changes, never the split's template.
 */
export async function swapExerciseInWorkout(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const workoutId = str(formData, "workout_id");
  const oldId = str(formData, "exercise_id");
  let newId = str(formData, "other_exercise_id");
  let card: CardEquipment | null = null;
  if (!newId) {
    const name = normalizeExerciseName(str(formData, "exercise")).slice(0, 80);
    if (!name) return { error: "Type the exercise's name." };
    const found = await findOrCreateExercise(supabase, name, formData);
    if ("error" in found) return { error: found.error };
    newId = found.id;
    card = found.card;
  }
  if (newId === oldId) return { error: "Pick a different exercise." };

  // Where the old card sits (cards are ordered by when each exercise was added or first
  // logged), its superset, and whether the new one is already in this workout.
  const first = (table: "workout_exercises" | "workout_sets" | "cardio_entries", exerciseId: string) =>
    supabase
      .from(table)
      .select("created_at")
      .eq("workout_id", workoutId)
      .eq("exercise_id", exerciseId)
      .order("created_at")
      .limit(1)
      .returns<{ created_at: string }[]>();
  const [added, firstSet, firstCardio, superset, ...already] = await Promise.all([
    first("workout_exercises", oldId),
    first("workout_sets", oldId),
    first("cardio_entries", oldId),
    supabase
      .from("superset_members")
      .select("superset_id")
      .eq("workout_id", workoutId)
      .eq("exercise_id", oldId)
      .maybeSingle(),
    first("workout_exercises", newId),
    first("workout_sets", newId),
    first("cardio_entries", newId),
  ]);
  if (already.some((r) => r.data?.length)) return { error: "That one is already in this workout." };
  const spot = [added, firstSet, firstCardio]
    .flatMap((r) => r.data ?? [])
    .map((r) => r.created_at)
    .sort()[0];

  const clearError = await clearExerciseFromWorkout(supabase, workoutId, oldId);
  if (clearError) return { error: clearError.message };
  const { error } = await supabase
    .from("workout_exercises")
    .insert({ workout_id: workoutId, exercise_id: newId, ...(card ?? {}), ...(spot ? { created_at: spot } : {}) });
  if (error) return { error: error.message };
  const supersetId = (superset.data as { superset_id: string } | null)?.superset_id;
  if (supersetId) {
    const { error: linkError } = await supabase
      .from("superset_members")
      .insert({ workout_id: workoutId, exercise_id: newId, superset_id: supersetId });
    if (linkError) return { error: linkError.message };
  }
  refresh();
  return undefined;
}

/**
 * Puts a workout's exercises in this order (dragged on its page), for this workout only. Cards
 * are ordered by when each exercise was added, so they get new "added" times a millisecond
 * apart from the workout's start, before anything was logged in them.
 */
export async function reorderWorkoutExercises(workoutId: string, exerciseIds: string[]) {
  const { supabase } = await requireUser();
  const { data: workout } = await supabase.from("workouts").select("created_at").eq("id", workoutId).maybeSingle();
  if (!workout || !exerciseIds.length) return;
  const start = Date.parse(workout.created_at as string);
  const { error } = await supabase.from("workout_exercises").upsert(
    [...new Set(exerciseIds)].map((exercise_id, i) => ({
      workout_id: workoutId,
      exercise_id,
      created_at: new Date(start + i).toISOString(),
    })),
    { onConflict: "workout_id,exercise_id" },
  );
  if (error) throw new Error(error.message);
  refresh();
}

export async function addSet(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };

  const workoutId = str(formData, "workout_id");
  // Weight comes in the exercise's unit (its own lb/kg, or the account's).
  const unit = await exerciseUnit(supabase, str(formData, "exercise_id"));
  // Dumbbells: one box per dumbbell; the set's weight is their total.
  const dumbbells = formData.has("dumbbells") ? parseDumbbells(str(formData, "weight"), str(formData, "weight2")) : null;
  if (dumbbells && "error" in dumbbells) return { error: dumbbells.error };
  const parsed = parseSetInput(
    {
      exercise: str(formData, "exercise"),
      reps: str(formData, "reps"),
      weight: dumbbells ? String(dumbbells.weight) : str(formData, "weight"),
      count: str(formData, "count"),
    },
    { maxWeight: maxWeightFor(unit) },
  );
  if (!parsed.ok) return { error: parsed.error };
  // The form takes weight in the user's unit; the column stores pounds.
  const input = { ...parsed.value, weight: fromUnit(parsed.value.weight, unit) };

  // Cards send the exact exercise; otherwise find (or create) it by name.
  let exerciseId = str(formData, "exercise_id");
  if (!exerciseId) {
    const found = await findOrCreateExercise(supabase, input.exerciseName);
    if ("error" in found) return { error: found.error };
    exerciseId = found.id;
  }

  // Normal sets leave set_type to its column default; warm-up, drop and failure sets say so.
  const setType = str(formData, "set_type");

  // A drop set added from a set's editor goes right after that set (sets are ordered by
  // created_at), between it and whatever was logged next. Otherwise it's the newest set.
  let createdAt: string | undefined;
  const afterId = str(formData, "after_set_id");
  if (afterId) {
    // One query for the workout's sets in order, then the gap after that set.
    const { data: ordered } = await supabase
      .from("workout_sets")
      .select("id, created_at")
      .eq("workout_id", workoutId)
      .order("created_at");
    const at = ordered?.findIndex((r) => r.id === afterId) ?? -1;
    const after = at >= 0 ? ordered![at] : null;
    const next = at >= 0 ? ordered![at + 1] : null;
    if (after && next) {
      const a = Date.parse(after.created_at);
      const b = Date.parse(next.created_at);
      // Halfway between the two (they're normally seconds apart); with nothing after it, now.
      if (Number.isFinite(a) && Number.isFinite(b) && b - a >= 2) {
        createdAt = new Date(Math.floor((a + b) / 2)).toISOString();
      }
    }
  }

  const rows = buildSetRows(workoutId, exerciseId, input).map((r) => ({
    ...r,
    ...(isSetType(setType) && setType !== "normal" ? { set_type: setType } : {}),
    ...(createdAt ? { created_at: createdAt } : {}),
    ...(dumbbells ? { hand_weights: dumbbells.hands.map((w) => fromUnit(w, unit)) } : {}),
  }));
  const { error } = await supabase.from("workout_sets").insert(rows);
  if (error) return { error: error.message };

  refresh();
  return undefined;
}

export async function updateSet(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };

  const id = str(formData, "id");
  // Weight comes in the set's exercise's unit.
  // The set's exercise (its own unit, if set) and the account's unit, in one go.
  const [{ data: setRow }, accountUnit] = await Promise.all([
    supabase.from("workout_sets").select("exercise_id, exercises(*)").eq("id", id).maybeSingle(),
    getWeightUnit(),
  ]);
  const ownUnit = (setRow?.exercises as { unit?: unknown } | null | undefined)?.unit;
  const unit: WeightUnit = isWeightUnit(ownUnit) ? ownUnit : accountUnit;
  const reps = Number(str(formData, "reps"));
  // Dumbbells: one box per dumbbell; the set's weight is their total.
  const dumbbells = formData.has("dumbbells") ? parseDumbbells(str(formData, "weight"), str(formData, "weight2")) : null;
  if (dumbbells && "error" in dumbbells) return { error: dumbbells.error };
  const weightInput = dumbbells ? dumbbells.weight : Number(str(formData, "weight") || 0);

  if (!Number.isInteger(reps) || reps < 0 || reps > 1000) return { error: "Reps must be a whole number." };
  const weightError = checkWeight(weightInput, unit);
  if (weightError) return { error: weightError };

  const { data, error } = await supabase
    .from("workout_sets")
    .update({
      reps,
      weight: fromUnit(weightInput, unit),
      ...(dumbbells ? { hand_weights: dumbbells.hands.map((w) => fromUnit(w, unit)) } : {}),
      ...(isSetType(str(formData, "set_type")) ? { set_type: str(formData, "set_type") } : {}),
    })
    .eq("id", id)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "That set no longer exists." };

  refresh();
  return undefined;
}

export async function deleteSet(formData: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("workout_sets").delete().eq("id", str(formData, "id"));
  if (error) throw new Error(error.message);
  refresh();
}

// ---------- Supersets ----------

/**
 * Puts two exercises of a workout in the same superset. If either is already in one, the
 * other joins that group; if they're in different groups, the groups merge.
 */
async function linkExercises(supabase: Supabase, workoutId: string, a: string, b: string) {
  if (!a || !b || a === b) return null;
  const { data: existing } = await supabase
    .from("superset_members")
    .select("exercise_id, superset_id")
    .eq("workout_id", workoutId);
  const groupOf = new Map((existing ?? []).map((r) => [r.exercise_id, r.superset_id]));
  const target = groupOf.get(a) ?? groupOf.get(b) ?? crypto.randomUUID();
  // Everyone already grouped with either exercise moves to the target group too.
  const merging = new Set([groupOf.get(a), groupOf.get(b)].filter(Boolean));
  const members = new Set([
    a,
    b,
    ...(existing ?? []).filter((r) => merging.has(r.superset_id)).map((r) => r.exercise_id),
  ]);
  const { error } = await supabase.from("superset_members").upsert(
    [...members].map((exercise_id) => ({ workout_id: workoutId, exercise_id, superset_id: target })),
    { onConflict: "workout_id,exercise_id" },
  );
  return error;
}

/**
 * Supersets an exercise of the workout with another: one already in the workout, any of
 * yours (`other_exercise_id`), or a new one (name and equipment). Adds it to the workout too.
 */
export async function supersetWith(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const workoutId = str(formData, "workout_id");
  const anchor = str(formData, "exercise_id");
  let other = str(formData, "other_exercise_id");
  let card: CardEquipment | null = null;
  if (!other) {
    const name = normalizeExerciseName(str(formData, "exercise")).slice(0, 80);
    if (!name) return { error: "Type the exercise's name." };
    const found = await findOrCreateExercise(supabase, name, formData);
    if ("error" in found) return { error: found.error };
    other = found.id;
    card = found.card;
  }
  if (other === anchor) return { error: "Pick a different exercise." };
  const { error: addError } = await supabase
    .from("workout_exercises")
    .upsert({ workout_id: workoutId, exercise_id: other, ...(card ?? {}) }, { onConflict: "workout_id,exercise_id", ignoreDuplicates: true });
  if (addError) return { error: addError.message };
  const linkError = await linkExercises(supabase, workoutId, anchor, other);
  if (linkError) return { error: linkError.message };
  refresh();
  return undefined;
}

/** Takes an exercise out of its superset; a group left with one exercise is dissolved. */
export async function unlinkSuperset(formData: FormData) {
  const { supabase } = await requireUser();
  const workoutId = str(formData, "workout_id");
  const exerciseId = str(formData, "exercise_id");
  const { data: row } = await supabase
    .from("superset_members")
    .select("superset_id")
    .eq("workout_id", workoutId)
    .eq("exercise_id", exerciseId)
    .maybeSingle();
  if (!row) return;
  await supabase.from("superset_members").delete().eq("workout_id", workoutId).eq("exercise_id", exerciseId);
  const { data: rest } = await supabase
    .from("superset_members")
    .select("exercise_id")
    .eq("superset_id", row.superset_id);
  if ((rest ?? []).length < 2) await supabase.from("superset_members").delete().eq("superset_id", row.superset_id);
  refresh();
}

/** Undoes a whole superset (given any of its exercises): its exercises go back to separate cards. */
export async function breakUpSuperset(formData: FormData) {
  const { supabase } = await requireUser();
  const workoutId = str(formData, "workout_id");
  const { data: row } = await supabase
    .from("superset_members")
    .select("superset_id")
    .eq("workout_id", workoutId)
    .eq("exercise_id", str(formData, "exercise_id"))
    .maybeSingle();
  if (row) await supabase.from("superset_members").delete().eq("superset_id", row.superset_id);
  refresh();
}

// The column holds up to 9999.99 lb.
function maxWeightFor(unit: WeightUnit) {
  return unit === "kg" ? 4500 : 9999;
}

function checkWeight(value: number, unit: WeightUnit) {
  if (!Number.isFinite(value) || value < 0 || value > maxWeightFor(unit)) return "Weight looks off.";
  return null;
}

// ---------- Settings ----------

export async function setWeightUnit(formData: FormData) {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login");
  const unit = str(formData, "unit");
  if (!isWeightUnit(unit)) return;
  const { error } = await supabase
    .from("profiles")
    .upsert({ user_id: userId, weight_unit: unit, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  refresh();
}

export async function setTheme(formData: FormData) {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login");
  const theme = str(formData, "theme");
  if (!isTheme(theme)) return;
  // The cookie lets the pre-paint script pick the theme on the next load.
  (await cookies()).set(THEME_COOKIE, theme, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const { error } = await supabase
    .from("profiles")
    .upsert({ user_id: userId, theme, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  refresh();
}

/** The name shown in the header as "<name>'s workouts". Empty clears it. */
export async function setDisplayName(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login");
  const name = str(formData, "display_name").replace(/\s+/g, " ").slice(0, 40);
  const { error } = await supabase
    .from("profiles")
    .upsert({ user_id: userId, display_name: name || null, updated_at: new Date().toISOString() });
  if (error) return { error: error.message };
  refresh();
  return { message: "Saved." };
}

/** The emoji shown next to your name. Empty clears it. */
export async function setEmoji(formData: FormData) {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login");
  const emoji = str(formData, "emoji");
  // An emoji (even with skin tone or ZWJ sequence) is a few code units; refuse anything long.
  if (emoji.length > 16) return;
  const { error } = await supabase
    .from("profiles")
    .upsert({ user_id: userId, emoji: emoji || null, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  refresh();
}

// ---------- Split (workout types) ----------

function perWeek(formData: FormData) {
  const n = Math.round(Number(str(formData, "per_week")));
  return Number.isFinite(n) ? Math.min(7, Math.max(1, n)) : 1;
}

export async function addWorkoutType(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login");
  const name = normalizeExerciseName(str(formData, "type_name")).slice(0, 40);
  if (!name) return { error: "Give it a name, like Upper body or Running." };
  const { count } = await supabase.from("workout_types").select("id", { count: "exact", head: true });
  const { error } = await supabase
    .from("workout_types")
    .insert({ name, per_week: perWeek(formData), position: count ?? 0 });
  if (error) return { error: error.message };
  refresh();
  return { message: `Added ${name}.` };
}

/** Changes a type's times per week (and its name, when one is sent). */
export async function updateWorkoutType(formData: FormData) {
  const { supabase } = await requireUser();
  const name = normalizeExerciseName(str(formData, "type_name")).slice(0, 40);
  const { error } = await supabase
    .from("workout_types")
    .update({ per_week: perWeek(formData), ...(name ? { name } : {}) })
    .eq("id", str(formData, "id"));
  if (error) throw new Error(error.message);
  refresh();
}

/**
 * The default weekdays of a split workout (0 = Sunday … 6 = Saturday). With days picked,
 * times per week follows them.
 */
export async function setWorkoutDays(typeId: string, days: number[]): Promise<FormState> {
  const { supabase } = await requireUser();
  const clean = cleanDays(days);
  const { error } = await supabase
    .from("workout_types")
    .update({ days: clean, ...(clean.length ? { per_week: clean.length } : {}) })
    .eq("id", typeId);
  if (error) return { error: error.message };
  refresh();
}

/**
 * Changes this week's plan for one workout (History → This week): move its slot to another
 * day of the week, skip it this week (`plannedOn` null), or "reset" it to the default day.
 */
export async function planWorkout(input: {
  typeId: string;
  weekStart: string;
  slot: number;
  plannedOn: string | null | "reset";
  /** With "reset" on a workout that has a note: its usual day, so the row (and note) stays. */
  keepOn?: string | null;
}): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const { typeId, weekStart, slot, keepOn } = input;
  const plannedOn = input.plannedOn === "reset" && keepOn ? keepOn : input.plannedOn;
  const key = { workout_type_id: typeId, week_start: weekStart, slot };
  // Only planned_on is written, so a note on the row stays.
  const { error } =
    plannedOn === "reset"
      ? await supabase.from("week_plan").delete().match(key)
      : await supabase
          .from("week_plan")
          .upsert({ user_id: userId, ...key, planned_on: plannedOn }, { onConflict: "user_id,workout_type_id,week_start,slot" });
  if (error) return { error: error.message };
  refresh();
}

/**
 * A note on one planned workout (History → This week or a planned day on the calendar). It
 * shows on Today's card that day and goes into the workout's notes when it's started. An
 * empty note on a workout that's on its usual day removes the row.
 */
export async function setPlanNote(input: {
  typeId: string;
  weekStart: string;
  slot: number;
  plannedOn: string | null;
  defaultOn: string | null;
  skipped: boolean;
  note: string;
}): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const note = input.note.replace(/\s+$/, "").slice(0, 500) || null;
  const key = { workout_type_id: input.typeId, week_start: input.weekStart, slot: input.slot };
  const onUsualDay = !input.skipped && input.plannedOn === input.defaultOn;
  const { error } =
    !note && onUsualDay
      ? await supabase.from("week_plan").delete().match(key)
      : await supabase
          .from("week_plan")
          .upsert(
            { user_id: userId, ...key, planned_on: input.skipped ? null : input.plannedOn, note },
            { onConflict: "user_id,workout_type_id,week_start,slot" },
          );
  if (error) return { error: error.message };
  refresh();
}

// ---------- Calendar days (History → calendar → +) ----------

const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);

/** The note on a calendar day. An empty note removes it. */
export async function setDayNote(day: string, text: string): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  if (!isDay(day)) return { error: "Pick a day first." };
  const note = text.trim().slice(0, 500) || null;
  const { data: existing } = await supabase.from("calendar_items").select("id").eq("day", day).eq("kind", "note").maybeSingle();
  const { error } = !note
    ? existing
      ? await supabase.from("calendar_items").delete().eq("id", existing.id)
      : { error: null }
    : existing
      ? await supabase.from("calendar_items").update({ note }).eq("id", existing.id)
      : await supabase.from("calendar_items").insert({ user_id: userId, day, kind: "note", note });
  if (error) return { error: error.message };
  refresh();
}

/** Marks a calendar day as a rest day, or unmarks it. */
export async function setRestDay(day: string, rest: boolean): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  if (!isDay(day)) return { error: "Pick a day first." };
  // A rest day replaces the workouts scheduled on it.
  if (rest) {
    const { error } = await supabase.from("calendar_items").delete().eq("day", day).eq("kind", "workout");
    if (error) return { error: error.message };
  }
  const { error } = rest
    ? await supabase.from("calendar_items").insert({ user_id: userId, day, kind: "rest" })
    : await supabase.from("calendar_items").delete().eq("day", day).eq("kind", "rest");
  // 23505: it's already a rest day.
  if (error && error.code !== "23505") return { error: error.message };
  refresh();
}

/** Schedules a workout on a day: one of the split's types, or a custom one by name, with an optional note. */
export async function scheduleWorkout(input: {
  day: string;
  typeId?: string | null;
  name?: string | null;
  note?: string | null;
}): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  if (!isDay(input.day)) return { error: "Pick a day first." };
  const typeId = input.typeId || null;
  const name = typeId ? null : input.name?.trim().slice(0, 80) || null;
  if (!typeId && !name) return { error: "Pick a workout or name one." };
  const note = input.note?.trim().slice(0, 500) || null;
  // Scheduling a workout on a rest day makes it a workout day.
  const { error: restError } = await supabase.from("calendar_items").delete().eq("day", input.day).eq("kind", "rest");
  if (restError) return { error: restError.message };
  const { error } = await supabase
    .from("calendar_items")
    .insert({ user_id: userId, day: input.day, kind: "workout", workout_type_id: typeId, name, note });
  if (error) return { error: error.message };
  refresh();
}

/** Changes the note on a scheduled workout. */
export async function setScheduledNote(id: string, text: string): Promise<FormState> {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("calendar_items")
    .update({ note: text.trim().slice(0, 500) || null })
    .eq("id", id)
    .eq("kind", "workout");
  if (error) return { error: error.message };
  refresh();
}

/** Takes something off the calendar (a note, a rest day or a scheduled workout). */
export async function removeCalendarItem(id: string): Promise<FormState> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("calendar_items").delete().eq("id", id);
  if (error) return { error: error.message };
  refresh();
}

/**
 * Catches up after a missed workout (Log → This week): the earliest one missed this week lands
 * `days` later (on today, or a week on) and every workout still to do after it moves by the
 * same amount, rest days too. See planShift. `today` is the phone's own date.
 */
export async function shiftSchedule(input: { today: string; days: number }): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const { today, days } = input;
  // The phone's date can differ from the server's by a day either way (time zones).
  if (!isDay(today) || Math.abs(daysBetween(localISODate(new Date()), today)) > 1) return { error: "Check your phone's date." };
  if (!Number.isInteger(days) || days < 1 || days > 7) return { error: "Pick a day or a week." };

  const since = addDays(today, -14);
  const [types, changes, workouts, items] = await Promise.all([
    supabase.from("workout_types").select("*"),
    supabase.from("week_plan").select("*").gte("week_start", since),
    supabase
      .from("workouts")
      .select("name, performed_on, created_at, finished_at, workout_type_id")
      .gte("performed_on", since),
    supabase.from("calendar_items").select("*").gte("day", since).order("created_at"),
  ]);
  const error = types.error ?? changes.error ?? workouts.error ?? items.error;
  if (error) return { error: error.message };
  const logged = workouts.data ?? [];
  const split = logged.filter((w) => w.workout_type_id);
  const plan = planShift(
    {
      types: (types.data ?? []).map((t) => ({ id: t.id, name: t.name, per_week: t.per_week, days: t.days ?? [] })),
      changes: (changes.data ?? []).map((r) => ({
        typeId: r.workout_type_id,
        weekStart: r.week_start,
        slot: r.slot,
        plannedOn: r.planned_on ?? null,
        note: r.note ?? null,
      })),
      done: split.filter((w) => !isOngoing(w)).map((w) => ({ typeId: w.workout_type_id, date: w.performed_on })),
      live: split.filter((w) => isOngoing(w)).map((w) => ({ typeId: w.workout_type_id, date: w.performed_on })),
      items: (items.data ?? []).map(toCalendarItem),
      workouts: logged,
      today,
    },
    days,
  );
  if (!plan) return { error: "Nothing to move: no missed workout this week." };

  // Split workouts first (one upsert), then calendar moves one by one, in order (rest days
  // latest first, so two never share a day), then ones pushed into next week.
  if (plan.plan.length) {
    const { error } = await supabase.from("week_plan").upsert(
      plan.plan.map((p) => ({
        user_id: userId,
        workout_type_id: p.typeId,
        week_start: p.weekStart,
        slot: p.slot,
        planned_on: p.plannedOn,
        note: p.note,
      })),
      { onConflict: "user_id,workout_type_id,week_start,slot" },
    );
    if (error) return { error: error.message };
  }
  for (const m of plan.moves) {
    const { error } = await supabase.from("calendar_items").update({ day: m.day }).eq("id", m.id);
    if (error) return { error: error.message };
  }
  if (plan.inserts.length) {
    const { error } = await supabase.from("calendar_items").insert(
      plan.inserts.map((i) => ({ user_id: userId, day: i.day, kind: "workout", workout_type_id: i.typeId, note: i.note })),
    );
    if (error) return { error: error.message };
  }
  if (plan.restDays.length) {
    // The missed day becomes a rest day (anything still scheduled on it has just moved off).
    // An old rest mark still on it (one a later workout had replaced) would block the new one.
    const { error: clearError } = await supabase.from("calendar_items").delete().in("day", plan.restDays).eq("kind", "rest");
    if (clearError) return { error: clearError.message };
    const { error } = await supabase
      .from("calendar_items")
      .insert(plan.restDays.map((day) => ({ user_id: userId, day, kind: "rest" })));
    if (error) return { error: error.message };
  }
  refresh();
}

/**
 * Moves things from one calendar day to another (dragged on Log's calendar, then confirmed):
 * finished workouts (their date changes), workouts scheduled from the calendar, the split's
 * planned workouts, a rest day, the day's note. A workout landing on a rest day replaces the
 * rest; a rest day landing on scheduled workouts replaces them. See src/lib/move-day.ts.
 */
export async function moveToDay(input: { to: string; today: string; items: MoveItem[] }): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const { to, today, items } = input;
  if (!isDay(to) || !isDay(today) || Math.abs(daysBetween(localISODate(new Date()), today)) > 1)
    return { error: "Check your phone's date." };
  if (!items.length) return { error: "Pick something to move." };
  const bad = items.find((i) => !canMoveTo(i, to, today));
  if (bad) return { error: whyNot(bad, to, today) ?? "Can't move that there." };

  const fail = (e: { message: string }) => ({ error: e.message });
  // Make room: a rest day replaces what's scheduled there, a workout replaces the rest day.
  if (items.some((i) => i.kind === "rest")) {
    const r = await supabase
      .from("calendar_items")
      .delete()
      .eq("day", to)
      .in("kind", ["rest", "workout"]);
    if (r.error) return fail(r.error);
  } else if (items.some(isWorkout)) {
    const r = await supabase.from("calendar_items").delete().eq("day", to).eq("kind", "rest");
    if (r.error) return fail(r.error);
  }

  for (const item of items) {
    if (item.kind === "note") {
      // One note a day: it joins the one already there.
      const { data: there } = await supabase
        .from("calendar_items")
        .select("id, note")
        .eq("day", to)
        .eq("kind", "note")
        .neq("id", item.id)
        .maybeSingle();
      const r = there
        ? await supabase.from("calendar_items").update({ note: mergeNotes(there.note, item.text) }).eq("id", there.id)
        : await supabase.from("calendar_items").update({ day: to }).eq("id", item.id).eq("kind", "note");
      if (r.error) return fail(r.error);
      if (there) {
        const d = await supabase.from("calendar_items").delete().eq("id", item.id);
        if (d.error) return fail(d.error);
      }
    } else if (item.kind === "rest" || item.kind === "scheduled") {
      const r = await supabase
        .from("calendar_items")
        .update({ day: to })
        .eq("id", item.id)
        .eq("kind", item.kind === "rest" ? "rest" : "workout");
      if (r.error) return fail(r.error);
    } else if (item.kind === "done") {
      const r = await supabase.from("workouts").update({ performed_on: to }).eq("id", item.id);
      if (r.error) return fail(r.error);
    } else {
      // A split workout: moved within its week, or off its week and scheduled on the new day.
      const inWeek = sameWeek(item.weekStart, to);
      const r = await supabase.from("week_plan").upsert(
        {
          user_id: userId,
          workout_type_id: item.typeId,
          week_start: item.weekStart,
          slot: item.slot,
          planned_on: inWeek ? to : null,
        },
        { onConflict: "user_id,workout_type_id,week_start,slot" },
      );
      if (r.error) return fail(r.error);
      if (!inWeek) {
        const i = await supabase
          .from("calendar_items")
          .insert({ user_id: userId, day: to, kind: "workout", workout_type_id: item.typeId, note: item.note || null });
        if (i.error) return fail(i.error);
      }
    }
  }
  refresh();
}

/** Removes a type from the split. Workouts already logged with it keep their name. */
export async function deleteWorkoutType(formData: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("workout_types").delete().eq("id", str(formData, "id"));
  if (error) throw new Error(error.message);
  refresh();
}

/** "Workout timer" in Settings: a running timer on live workouts. */
export async function setShowTimer(formData: FormData) {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login");
  const { error } = await supabase.from("profiles").upsert({
    user_id: userId,
    show_timer: str(formData, "value") === "true",
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  refresh();
}

/** "Do them in order" in Settings → Your split: Today recommends the next one in split order. */
export async function setSplitInOrder(formData: FormData) {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login");
  const { error } = await supabase.from("profiles").upsert({
    user_id: userId,
    split_in_order: str(formData, "value") === "true",
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  refresh();
}

/** Analytics → Sets per muscle: the muscles to show (any order; saved head to toe). */
export async function setPinnedMuscles(muscles: string[]) {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login");
  const { error } = await supabase.from("profiles").upsert({
    user_id: userId,
    pinned_muscles: sortMuscles(muscles.filter((m) => typeof m === "string" && m.length <= 81)).slice(0, 100),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  refresh();
}

/** Saves the split's order (workout type ids, top to bottom), e.g. after dragging in Settings. */
export async function reorderWorkoutTypes(typeIds: string[]) {
  const { supabase } = await requireUser();
  const results = await Promise.all(
    typeIds.map((id, position) => supabase.from("workout_types").update({ position }).eq("id", id)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
  refresh();
}

/**
 * A note on one exercise in this workout only (⋯ → Add note). An empty note removes it.
 * It shows on the exercise's card, and next to "Last time" the next time you do it.
 */
export async function setExerciseNote(workoutId: string, exerciseId: string, note: string) {
  const { supabase } = await requireUser();
  const text = note.trim().slice(0, 500);
  const { error } = text
    ? await supabase
        .from("workout_exercise_notes")
        .upsert({ workout_id: workoutId, exercise_id: exerciseId, note: text, updated_at: new Date().toISOString() })
    : await supabase.from("workout_exercise_notes").delete().eq("workout_id", workoutId).eq("exercise_id", exerciseId);
  if (error) throw new Error(error.message);
  refresh();
}

// ---------- Exercises ----------

/** Your own equipment types (Settings → Equipment, and the equipment chips), A to Z. */
export async function listCustomEquipment(): Promise<string[]> {
  const { supabase, userId } = await requireUser();
  if (!userId) return [];
  const { data } = await supabase.from("custom_equipment").select("name").order("name");
  return (data ?? []).map((r) => r.name as string).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

/**
 * Adds your own equipment type. Returns its saved name (an existing one with the same name is
 * fine), or `builtIn` when you typed a built-in one ("barbell").
 */
export async function addCustomEquipment(raw: string): Promise<{ name?: string; builtIn?: Equipment; error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const name = normalizeEquipmentName(raw);
  if (!name) return { error: "Type the equipment's name." };
  const lower = name.toLowerCase();
  if (isEquipment(lower)) return { builtIn: lower };
  const { data: existing } = await supabase.from("custom_equipment").select("name").ilike("name", escapeLike(name)).maybeSingle();
  if (existing) return { name: existing.name as string };
  const { error } = await supabase.from("custom_equipment").insert({ name });
  if (isUniqueViolation(error)) return { name };
  if (error) return { error: error.message };
  refresh();
  return { name };
}

/** Renames your own equipment; its exercises follow (the foreign key cascades). */
export async function renameCustomEquipment(from: string, raw: string): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const name = normalizeEquipmentName(raw);
  if (!name) return { error: "Type the equipment's name." };
  if (isEquipment(name.toLowerCase())) return { error: `${name} is already built in.` };
  const { error } = await supabase.from("custom_equipment").update({ name }).eq("name", from);
  if (isUniqueViolation(error)) return { error: `You already have ${name}, or an exercise that would clash with it.` };
  if (error) return { error: error.message };
  refresh();
}

/** Deletes your own equipment; its exercises become plain "Other". */
export async function deleteCustomEquipment(name: string): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const { error } = await supabase.from("custom_equipment").delete().eq("name", name);
  if (isUniqueViolation(error)) {
    return { error: `An exercise with ${name} has the same name as one with "Other". Rename one of them first.` };
  }
  if (error) return { error: error.message };
  refresh();
}

// ---------- Your own muscles ----------

/** Your own muscles and parts (Settings → Muscles, and the muscle chips). */
export async function listCustomMuscles(): Promise<CustomMuscle[]> {
  const { supabase, userId } = await requireUser();
  if (!userId) return [];
  // Empty until the table exists.
  const { data } = await supabase.from("custom_muscles").select("parent, name");
  return (data ?? [])
    .map((r) => ({ parent: r.parent as string, name: r.name as string }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

/** A built-in muscle (parent "") or built-in part of `parent` with this name, as a tag. */
function builtInMuscleNamed(parent: string, name: string) {
  const lower = name.toLowerCase();
  if (!parent) return MUSCLES.find((m) => m === lower.replace(/ /g, "_") || MUSCLE_LABELS[m].toLowerCase() === lower);
  if (!isMuscle(parent)) return undefined;
  const hit = SUBGROUPS[parent].find(
    ([k, chip, full]) => k === lower.replace(/ /g, "_") || chip.toLowerCase() === lower || full?.toLowerCase() === lower,
  );
  return hit && muscleTag(parent, hit[0]);
}

/**
 * Adds your own main muscle (parent "") or a part of a muscle. Returns its tag; one that
 * already exists with that name (built in or yours) is fine and returns that one's tag.
 */
export async function addCustomMuscle(parent: string, raw: string): Promise<{ tag?: string; error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const name = normalizeMuscleName(raw);
  if (!name) return { error: "Type the muscle's name." };
  if (parent && isPart(parent)) return { error: "Parts can't have parts." };
  const builtIn = builtInMuscleNamed(parent, name);
  if (builtIn) return { tag: builtIn };
  if (parent && !isMuscle(parent)) {
    const { data: own } = await supabase.from("custom_muscles").select("name").eq("parent", "").eq("name", parent).maybeSingle();
    if (!own) return { error: "That muscle is gone. Reload and try again." };
  }
  const { data: existing } = await supabase
    .from("custom_muscles")
    .select("name")
    .eq("parent", parent)
    .ilike("name", escapeLike(name))
    .maybeSingle();
  if (existing) return { tag: muscleTag(parent, existing.name as string) };
  const { error } = await supabase.from("custom_muscles").insert({ parent, name });
  if (error && !isUniqueViolation(error)) return { error: error.message };
  refresh();
  return { tag: muscleTag(parent, name) };
}

/**
 * Rewrites the muscle tags on your exercises and Analytics pins: `change` returns a tag's new
 * value, or null to drop it.
 */
async function rewriteMuscleTags(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  userId: string,
  change: (tag: string) => string | null,
) {
  const apply = (tags: unknown) => {
    const list = Array.isArray(tags) ? (tags as string[]) : [];
    const next = list.map(change).filter((t): t is string => !!t);
    return next.length === list.length && next.every((t, i) => t === list[i]) ? null : next;
  };
  const [{ data: exercises, error }, { data: profile }] = await Promise.all([
    supabase.from("exercises").select("id, muscles").eq("user_id", userId).neq("muscles", "{}"),
    supabase.from("profiles").select("pinned_muscles").eq("user_id", userId).maybeSingle(),
  ]);
  if (error) return error.message;
  const updates = (exercises ?? []).flatMap((e) => {
    const next = apply(e.muscles);
    return next ? [supabase.from("exercises").update({ muscles: cleanMuscles(next) }).eq("id", e.id)] : [];
  });
  const pins = profile?.pinned_muscles ? apply(profile.pinned_muscles) : null;
  if (pins) updates.push(supabase.from("profiles").update({ pinned_muscles: sortMuscles(pins) }).eq("user_id", userId));
  const failed = (await Promise.all(updates)).find((r) => r.error);
  return failed?.error?.message ?? null;
}

/** Renames one of your own muscles or parts; exercises, pins and its own parts follow. */
export async function renameCustomMuscle(parent: string, from: string, raw: string): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const name = normalizeMuscleName(raw);
  if (!name) return { error: "Type the muscle's name." };
  if (name === from) return;
  if (builtInMuscleNamed(parent, name)) return { error: `${name} is already built in.` };
  const { error } = await supabase.from("custom_muscles").update({ name }).eq("parent", parent).eq("name", from);
  if (isUniqueViolation(error)) return { error: `You already have ${name}.` };
  if (error) return { error: error.message };
  const oldTag = muscleTag(parent, from);
  const newTag = muscleTag(parent, name);
  if (!parent) {
    const { error: partsError } = await supabase.from("custom_muscles").update({ parent: name }).eq("parent", from);
    if (partsError) return { error: partsError.message };
  }
  const failed = await rewriteMuscleTags(supabase, userId, (t) =>
    t === oldTag ? newTag : !parent && rootOf(t) === from ? newTag + t.slice(from.length) : t,
  );
  if (failed) return { error: failed };
  refresh();
}

/** Deletes one of your own muscles (with its parts) or parts; it comes off every exercise. */
export async function deleteCustomMuscle(parent: string, name: string): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const tag = muscleTag(parent, name);
  // A part comes off and leaves its muscle; a whole muscle of your own goes with its parts.
  const failed = await rewriteMuscleTags(supabase, userId, (t) =>
    t === tag ? (parent ? parent : null) : !parent && rootOf(t) === name ? null : t,
  );
  if (failed) return { error: failed };
  if (!parent) {
    const { error: partsError } = await supabase.from("custom_muscles").delete().eq("parent", name);
    if (partsError) return { error: partsError.message };
  }
  const { error } = await supabase.from("custom_muscles").delete().eq("parent", parent).eq("name", name);
  if (error) return { error: error.message };
  refresh();
}

/**
 * A new exercise in your library (History → Exercises → +), not added to any workout.
 * Returns its id, or an error if you already have one with that name and equipment.
 */
export async function createExercise(_: unknown, formData: FormData): Promise<{ error?: string; id?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const name = normalizeExerciseName(str(formData, "exercise_name")).slice(0, 80);
  if (!name) return { error: "Type the exercise's name." };
  const fields = exerciseFieldsFrom(formData);
  if ("error" in fields) return fields;
  // One exercise per name (cardio apart): the equipment is picked each time you do it.
  let query = supabase.from("exercises").select("id").ilike("name", escapeLike(name));
  query = fields.equipment === "cardio" ? query.eq("equipment", "cardio") : query.neq("equipment", "cardio");
  const { data: existing } = await query.limit(1).maybeSingle();
  if (existing) return { error: alreadyHave(name) };
  const description = descriptionFrom(formData);
  const { data, error } = await supabase
    .from("exercises")
    .insert({ name, ...fields, ...(description ? { description } : {}) })
    .select("id")
    .single();
  if (isUniqueViolation(error)) return { error: alreadyHave(name) };
  if (error) return { error: error.message };
  refresh();
  return { id: data.id };
}

export async function renameExercise(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const name = normalizeExerciseName(str(formData, "exercise_name"));
  if (!name) return { error: "Name can't be empty." };
  // Every exercise has equipment ("other" when none of the listed ones fit).
  const fields: ReturnType<typeof exerciseFieldsFrom> | Record<string, never> = formData.has("equipment")
    ? exerciseFieldsFrom(formData)
    : {};
  if ("error" in fields) return { error: fields.error };
  const id = str(formData, "id");
  const { error } = await supabase
    .from("exercises")
    .update({
      name,
      ...fields,
      ...(formData.has("description") ? { description: descriptionFrom(formData) } : {}),
    })
    .eq("id", id);
  if (isUniqueViolation(error)) {
    return { error: `You already have "${name}". Pick another name, or delete one of them.` };
  }
  if (error) return { error: error.message };
  // Edited from a workout's card: its equipment there changes too (elsewhere it's only what
  // the exercise starts with next time).
  const workoutId = str(formData, "workout_id");
  if (workoutId && "equipment" in fields && fields.equipment) {
    const cardError = await setCardEquipment(supabase, workoutId, id, {
      equipment: fields.equipment,
      custom_equipment: fields.custom_equipment,
    });
    if (cardError) return { error: cardError.message };
  }
  // The name shows on workouts, Exercises and Analytics, so refresh them all.
  refresh();
  return { message: "Renamed." };
}

/**
 * Switches one exercise between pounds and kilograms (from its ⋯ menu in a workout). Only
 * changes how its weights are shown and typed; the account's setting stays as it is. Picking
 * the account's own unit clears the override.
 */
export async function setExerciseUnit(exerciseId: string, unit: WeightUnit): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isWeightUnit(unit)) return { error: "Pick lb or kg." };
  const accountUnit = await getWeightUnit();
  const { error } = await supabase
    .from("exercises")
    .update({ unit: unit === accountUnit ? null : unit })
    .eq("id", exerciseId);
  if (error) return { error: error.message };
  refresh();
}

export async function deleteExercise(formData: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("exercises").delete().eq("id", str(formData, "id"));
  if (error) throw new Error(error.message);
  refresh();
}

/** Delete from the exercise's own page, then back to the Exercises list. */
export async function deleteExerciseAndReturn(formData: FormData) {
  await deleteExercise(formData);
  redirect("/history/exercises");
}

/**
 * Past sessions of one exercise for "See trends": each workout's sets (weights in the user's
 * unit), leaving out `excludeWorkoutId` (the workout you're in). Read-only.
 */
export async function getExerciseTrend(
  exerciseId: string,
  excludeWorkoutId?: string,
): Promise<{ unit: WeightUnit; sessions: TrendSession[]; bodyWeights: { date: string; weight: number }[] }> {
  const { supabase } = await requireUser();
  let query = supabase
    .from("workout_sets")
    .select("workout_id, reps, weight, set_type, created_at, workouts!inner(performed_on)")
    .eq("exercise_id", exerciseId)
    .order("created_at")
    .limit(2000);
  if (excludeWorkoutId) query = query.neq("workout_id", excludeWorkoutId);
  // The unit, the body-weight log (for relative strength and bodyweight exercises; empty if
  // none yet) and the sets, all at once.
  const [unit, { data: bw }, { data }] = await Promise.all([
    exerciseUnit(supabase, exerciseId),
    supabase.from("body_weights").select("measured_on, weight").order("measured_on"),
    query.returns<
      { workout_id: string; reps: number; weight: number; set_type: string | null; workouts: { performed_on: string } }[]
    >(),
  ]);
  const bodyWeights = (bw ?? []).map((r) => ({ date: r.measured_on as string, weight: Math.round(toUnit(r.weight, unit) * 10) / 10 }));

  const byWorkout = new Map<string, TrendSession>();
  for (const r of data ?? []) {
    const session = byWorkout.get(r.workout_id) ?? { date: r.workouts.performed_on, workoutId: r.workout_id, sets: [] };
    session.sets.push({ weight: Math.round(toUnit(r.weight, unit) * 100) / 100, reps: r.reps, set_type: r.set_type });
    byWorkout.set(r.workout_id, session);
  }
  return { unit, sessions: [...byWorkout.values()], bodyWeights };
}

export type CardioTrendEntry = {
  workoutId: string;
  date: string;
  duration_seconds: number | null;
  distance_m: number | null;
};

/** Every logged run (ride, row…) of one cardio exercise, oldest first, for its "See trends". */
export async function getCardioTrend(exerciseId: string): Promise<{ unit: DistanceUnit; entries: CardioTrendEntry[] }> {
  const { supabase } = await requireUser();
  const unit = distanceUnitFor(await exerciseUnit(supabase, exerciseId));
  const { data } = await supabase
    .from("cardio_entries")
    .select("workout_id, duration_seconds, distance_m, created_at, workouts!inner(performed_on)")
    .eq("exercise_id", exerciseId)
    .order("created_at")
    .limit(2000)
    .returns<
      { workout_id: string; duration_seconds: number | null; distance_m: number | null; workouts: { performed_on: string } }[]
    >();
  const entries = (data ?? [])
    .map((r) => ({
      workoutId: r.workout_id,
      date: r.workouts.performed_on,
      duration_seconds: r.duration_seconds,
      distance_m: r.distance_m,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return { unit, entries };
}

// ---------- Workout templates (Settings → split) ----------

/** Adds an exercise (existing, or new by name and equipment) to the end of a split workout's template. */
export async function addTemplateExercise(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const typeId = str(formData, "workout_type_id");
  let exerciseId = str(formData, "exercise_id");
  if (!exerciseId) {
    const name = normalizeExerciseName(str(formData, "exercise")).slice(0, 80);
    if (!name) return { error: "Type the exercise's name." };
    const found = await findOrCreateExercise(supabase, name, formData);
    if ("error" in found) return { error: found.error };
    exerciseId = found.id;
  }
  const { data: last } = await supabase
    .from("workout_type_exercises")
    .select("position")
    .eq("workout_type_id", typeId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase
    .from("workout_type_exercises")
    .upsert(
      { workout_type_id: typeId, exercise_id: exerciseId, position: (last?.position ?? -1) + 1 },
      { onConflict: "workout_type_id,exercise_id", ignoreDuplicates: true },
    );
  if (error) return { error: error.message };
  refresh();
  return undefined;
}

export async function removeTemplateExercise(formData: FormData) {
  const { supabase } = await requireUser();
  await supabase
    .from("workout_type_exercises")
    .delete()
    .eq("workout_type_id", str(formData, "workout_type_id"))
    .eq("exercise_id", str(formData, "exercise_id"));
  refresh();
}

/** Moves a template exercise one place up or down (`direction` "up" | "down"). */
export async function moveTemplateExercise(formData: FormData) {
  const { supabase } = await requireUser();
  const typeId = str(formData, "workout_type_id");
  const exerciseId = str(formData, "exercise_id");
  const { data: rows } = await supabase
    .from("workout_type_exercises")
    .select("exercise_id")
    .eq("workout_type_id", typeId)
    .order("position");
  const ids = (rows ?? []).map((r) => r.exercise_id);
  const i = ids.indexOf(exerciseId);
  const j = str(formData, "direction") === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  // Renumber everything, so positions stay 0, 1, 2… whatever they were before.
  await Promise.all(
    ids.map((id, position) =>
      supabase.from("workout_type_exercises").update({ position }).eq("workout_type_id", typeId).eq("exercise_id", id),
    ),
  );
  refresh();
}

// ---------- Body weight ----------

/** Logs today's body weight (in the user's unit; one entry per day, a second save replaces it). */
export async function logBodyWeight(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const unit = await getWeightUnit();
  const value = Number(str(formData, "body_weight"));
  if (!Number.isFinite(value) || value <= 0) return { error: "Type your body weight." };
  const lb = fromUnit(value, unit);
  if (lb >= 1500) return { error: "That's more than this app can store." };
  const measured_on = str(formData, "measured_on") || undefined;
  const { error } = await supabase
    .from("body_weights")
    .upsert({ user_id: userId, weight: lb, ...(measured_on ? { measured_on } : {}) }, { onConflict: "user_id,measured_on" });
  if (error) return { error: error.message };
  refresh();
  return { message: "Saved." };
}

/** Saves a template's order (exercise ids, first to last), e.g. after dragging. */
export async function reorderTemplate(typeId: string, exerciseIds: string[]) {
  const { supabase } = await requireUser();
  await Promise.all(
    exerciseIds.map((id, position) =>
      supabase.from("workout_type_exercises").update({ position }).eq("workout_type_id", typeId).eq("exercise_id", id),
    ),
  );
  refresh();
}

/**
 * Supersets two template exercises: `other` joins `anchor`'s group (or they start one), and
 * moves to sit right after that group so the superset stays together.
 */
async function linkInTemplate(supabase: Supabase, typeId: string, anchor: string, other: string) {
  const { data: rows } = await supabase
    .from("workout_type_exercises")
    .select("exercise_id, superset_key")
    .eq("workout_type_id", typeId)
    .order("position");
  const list = rows ?? [];
  const anchorRow = list.find((r) => r.exercise_id === anchor);
  const otherRow = list.find((r) => r.exercise_id === other);
  if (!anchorRow || !otherRow) return;
  const key = anchorRow.superset_key ?? crypto.randomUUID();
  // Everything already grouped with either one ends up in the same superset.
  const joining = new Set(
    list
      .filter(
        (r) =>
          r.exercise_id === anchor ||
          r.exercise_id === other ||
          (anchorRow.superset_key && r.superset_key === anchorRow.superset_key) ||
          (otherRow.superset_key && r.superset_key === otherRow.superset_key),
      )
      .map((r) => r.exercise_id),
  );
  // New order: the group together, where the anchor's group was.
  const ids = list.map((r) => r.exercise_id);
  const firstAt = ids.findIndex((id) => joining.has(id));
  const group = ids.filter((id) => joining.has(id));
  const rest = ids.filter((id) => !joining.has(id));
  const ordered = [...rest.slice(0, firstAt), ...group, ...rest.slice(firstAt)];
  const results = await Promise.all(
    ordered.map((id, position) =>
      supabase
        .from("workout_type_exercises")
        .update({ position, ...(joining.has(id) ? { superset_key: key } : {}) })
        .eq("workout_type_id", typeId)
        .eq("exercise_id", id),
    ),
  );
  return results.find((r) => r.error)?.error ?? null;
}

/**
 * "Superset with…" on a template exercise: another exercise of the template, any of yours
 * (`other_exercise_id`), or a new one (name and equipment). One not yet in the template is
 * added to it, then they're linked.
 */
export async function supersetTemplateExercise(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const typeId = str(formData, "workout_type_id");
  const anchor = str(formData, "exercise_id");
  let other = str(formData, "other_exercise_id");
  if (!other) {
    const name = normalizeExerciseName(str(formData, "exercise")).slice(0, 80);
    if (!name) return { error: "Type the exercise's name." };
    const found = await findOrCreateExercise(supabase, name, formData);
    if ("error" in found) return { error: found.error };
    other = found.id;
  }
  if (other === anchor) return { error: "Pick a different exercise." };
  const { error } = await supabase
    .from("workout_type_exercises")
    .upsert(
      { workout_type_id: typeId, exercise_id: other, position: 9999 },
      { onConflict: "workout_type_id,exercise_id", ignoreDuplicates: true },
    );
  if (error) return { error: error.message };
  const linkError = await linkInTemplate(supabase, typeId, anchor, other);
  refresh();
  // Surface a failed link (e.g. before the superset_key column exists) instead of failing quietly.
  if (linkError) return { error: `Couldn't link them: ${linkError.message}` };
  return undefined;
}

/** Takes a template exercise out of its superset; a group left with one is dissolved. */
export async function unlinkTemplateExercise(formData: FormData) {
  const { supabase } = await requireUser();
  const typeId = str(formData, "workout_type_id");
  const exerciseId = str(formData, "exercise_id");
  const { data: row } = await supabase
    .from("workout_type_exercises")
    .select("superset_key")
    .eq("workout_type_id", typeId)
    .eq("exercise_id", exerciseId)
    .maybeSingle();
  if (!row?.superset_key) return;
  await supabase
    .from("workout_type_exercises")
    .update({ superset_key: null })
    .eq("workout_type_id", typeId)
    .eq("exercise_id", exerciseId);
  const { data: rest } = await supabase
    .from("workout_type_exercises")
    .select("exercise_id")
    .eq("workout_type_id", typeId)
    .eq("superset_key", row.superset_key);
  if ((rest ?? []).length < 2) {
    await supabase.from("workout_type_exercises").update({ superset_key: null }).eq("workout_type_id", typeId).eq("superset_key", row.superset_key);
  }
  refresh();
}

/** Deletes a split workout from its template page, then goes back to Settings. */
export async function deleteWorkoutTypeAndReturn(formData: FormData) {
  await deleteWorkoutType(formData);
  redirect("/settings");
}

// ---------- Visitor comments ----------

/**
 * A visitor's comment for a member who shares (on one of their workouts, or on their page).
 * Goes through leave_visitor_comment(), which checks the member shares, the lengths and a
 * flood limit. Signed-in members can't use it (it's for visitors).
 */
export async function leaveComment(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (userId) return { error: "Comments are for visitors." };
  if ((await cookies()).get(VISITOR_COOKIE)?.value !== "1") return { error: "View as a visitor to comment." };
  const body = str(formData, "body").trim().slice(0, 500);
  if (!body) return { error: "Write a comment first." };
  const { error } = await supabase.rpc("leave_visitor_comment", {
    member: str(formData, "member"),
    workout: str(formData, "workout") || null,
    name: str(formData, "name").trim().slice(0, 40) || null,
    body,
  });
  if (error) return { error: error.message };
  return { message: "Sent" };
}

/** Marks one comment (`id`) as seen, or all of them (no id). */
export async function markCommentsSeen(formData: FormData) {
  const { supabase, userId } = await requireUser();
  if (!userId) return;
  const id = str(formData, "id");
  let query = supabase.from("visitor_comments").update({ seen_at: new Date().toISOString() }).is("seen_at", null);
  if (id) query = query.eq("id", id);
  await query;
  refresh();
}

/** Deletes one of your comments. */
export async function deleteComment(formData: FormData) {
  const { supabase, userId } = await requireUser();
  if (!userId) return;
  await supabase.from("visitor_comments").delete().eq("id", str(formData, "id"));
  refresh();
}

// ---------- Cardio ----------

/** The optional cardio fields from a form; at least duration or distance is required. */
async function cardioFields(formData: FormData) {
  const unit = distanceUnitFor(await getWeightUnit());
  const durationText = str(formData, "duration");
  const duration = durationText ? parseDuration(durationText) : null;
  if (durationText && duration === null) return { error: "Type the time like 28:40 or 1:02:03." };
  const distanceText = str(formData, "distance");
  const distance = distanceText ? Number(distanceText) : null;
  if (distanceText && (!Number.isFinite(distance) || distance! <= 0)) return { error: "Distance must be a positive number." };
  if (!duration && !distance) return { error: "Add a time or a distance." };
  const hrText = str(formData, "avg_heart_rate");
  const hr = hrText ? Math.round(Number(hrText)) : null;
  if (hrText && (!hr || hr < 30 || hr > 250)) return { error: "Heart rate should be between 30 and 250." };
  const effortText = str(formData, "effort");
  const effort = effortText ? Number(effortText) : null;
  return {
    fields: {
      duration_seconds: duration,
      distance_m: distance ? Math.round(toMeters(distance, unit) * 10) / 10 : null,
      avg_heart_rate: hr,
      effort: effort && effort >= 1 && effort <= 10 ? effort : null,
      notes: str(formData, "notes").trim().slice(0, 500) || null,
    },
  };
}

export async function addCardioEntry(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You are signed out." };
  const parsed = await cardioFields(formData);
  if ("error" in parsed) return { error: parsed.error };
  const workoutId = str(formData, "workout_id");
  const { error } = await supabase
    .from("cardio_entries")
    .insert({ workout_id: workoutId, exercise_id: str(formData, "exercise_id"), ...parsed.fields });
  if (error) return { error: error.message };
  refresh();
  return undefined;
}

export async function updateCardioEntry(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const parsed = await cardioFields(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { error } = await supabase.from("cardio_entries").update(parsed.fields).eq("id", str(formData, "id"));
  if (error) return { error: error.message };
  refresh();
  return undefined;
}

export async function deleteCardioEntry(formData: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("cardio_entries").delete().eq("id", str(formData, "id"));
  refresh();
}
