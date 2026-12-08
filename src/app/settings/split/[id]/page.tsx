import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "@/components/icons";
import { getViewer } from "@/lib/supabase/server";
import { TemplateEditor, type TemplateItem } from "./template-editor";

// The signed-in user's own data, read per request.
export const instant = false;

/** One workout of the split: its name, times per week, and template (the exercises it starts with). */
export default async function SplitWorkoutPage({ params }: PageProps<"/settings/split/[id]">) {
  const { id } = await params;
  const { supabase, isVisitor } = await getViewer();
  if (isVisitor) notFound();

  const [{ data: type }, { data: rows }, { data: exercises }, { data: recentSets }] = await Promise.all([
    // "*" so this keeps working before the days column exists.
    supabase.from("workout_types").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("workout_type_exercises")
      // "*" so this works before superset_key exists.
      .select("*, exercises(*)")
      .eq("workout_type_id", id)
      .order("position")
      .returns<
        {
          exercise_id: string;
          superset_key?: string | null;
          exercises: { name: string; equipment: string | null; custom_equipment?: string | null; muscles?: string[] | null; description?: string | null } | null;
        }[]
      >(),
    supabase.from("exercises").select("id, name, equipment, custom_equipment, muscles").order("name"),
    // Recently used exercises, to list them first.
    supabase
      .from("workout_sets")
      .select("exercise_id, created_at")
      .order("created_at", { ascending: false })
      .limit(300),
  ]);
  const byId = new Map((exercises ?? []).map((e) => [e.id, e]));
  const library = [...new Set([...(recentSets ?? []).map((r) => r.exercise_id as string), ...byId.keys()])].flatMap(
    (exId) => byId.get(exId) ?? [],
  );
  if (!type) notFound();

  const items: TemplateItem[] = (rows ?? []).map((r) => ({
    exerciseId: r.exercise_id,
    name: r.exercises?.name ?? "Exercise",
    equipment: r.exercises?.equipment ?? null,
    customEquipment: r.exercises?.custom_equipment ?? null,
    muscles: r.exercises?.muscles ?? null,
    description: r.exercises?.description ?? null,
    supersetKey: r.superset_key ?? null,
  }));

  return (
    <div className="space-y-4">
      <Link
        href="/settings"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl pr-3 pl-1 text-sm text-zinc-400 hover:text-zinc-200 active:bg-zinc-900"
      >
        <ChevronLeftIcon className="h-5 w-5" /> Settings
      </Link>
      <TemplateEditor
        type={{ id: type.id, name: type.name, per_week: type.per_week, days: type.days ?? [] }}
        items={items}
        exercises={library}
      />
    </div>
  );
}
