import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { SetupNotice } from "@/components/setup-notice";
import { localISODate } from "@/lib/format";
import { isWeightUnit } from "@/lib/units";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getViewer, getWeightUnit } from "@/lib/supabase/server";
import { ExerciseDetail, type CardioRow, type CardEquipment, type ExerciseInfo, type SetRow } from "./exercise-detail";

// The signed-in user's own data, read per request.
export const instant = false;

/** One exercise's page in History → Exercises: stats, next-time suggestion, records, chart and history. */
export default async function ExercisePage({ params, searchParams }: PageProps<"/history/exercises/[id]">) {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { id } = await params;
  // ?equipment=barbell: only the workouts done with that equipment.
  const { equipment: only } = await searchParams;
  await connection();
  const { supabase, isVisitor } = await getViewer();
  // Visitors only get the visitor home.
  if (isVisitor) redirect("/");

  const [unit, { data: exercise }, { data: rows }, { data: bwRows }, { data: cardioRows }, { data: cards }] = await Promise.all([
    getWeightUnit(),
    supabase
      .from("exercises")
      .select("*")
      .eq("id", id)
      .maybeSingle<ExerciseInfo>(),
    supabase
      .from("workout_sets")
      .select("workout_id, reps, weight, set_type, workouts!inner(performed_on, name)")
      .eq("exercise_id", id)
      .order("created_at")
      .limit(5000)
      .returns<SetRow[]>(),
    supabase.from("body_weights").select("measured_on, weight").order("measured_on"),
    // Runs, rides…; none until the cardio table exists.
    supabase
      .from("cardio_entries")
      .select("id, workout_id, duration_seconds, distance_m, avg_heart_rate, incline, effort, workouts!inner(performed_on, name)")
      .eq("exercise_id", id)
      .order("created_at")
      .returns<CardioRow[]>(),
    // The equipment each workout did it with ("*" so this works before cards record it).
    supabase.from("workout_exercises").select("*").eq("exercise_id", id).returns<CardEquipment[]>(),
  ]);
  if (!exercise) notFound();

  return (
    <ExerciseDetail
      exercise={exercise}
      rows={rows ?? []}
      bwRows={bwRows ?? []}
      cardioRows={cardioRows ?? []}
      cards={cards ?? []}
      only={typeof only === "string" ? only : null}
      // Its own lb/kg if it has one (set from its ⋯ menu), else the account's.
      unit={isWeightUnit(exercise.unit) ? exercise.unit : unit}
      today={localISODate(new Date())}
      isVisitor={isVisitor}
    />
  );
}
