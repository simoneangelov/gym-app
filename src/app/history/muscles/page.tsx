import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/setup-notice";
import { HistoryTabs } from "@/components/history-tabs";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getViewer } from "@/lib/supabase/server";
import { MuscleLibrary, type MuscleExercise } from "./muscle-library";

// The signed-in user's own data, read per request (see the Exercises page).
export const instant = false;

/**
 * Log → Muscles: every muscle (built in and your own) with its parts and the exercises that
 * work it. Tap one to see its exercises, and to add, rename or delete your own parts; add
 * your own muscles at the bottom.
 */
export default async function MusclesPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { supabase, isVisitor } = await getViewer();
  if (isVisitor) redirect("/");
  const [{ data: exercises, error }, { data: custom }] = await Promise.all([
    supabase.from("exercises").select("id, name, equipment, muscles").order("name"),
    // Empty until the table exists.
    supabase.from("custom_muscles").select("parent, name"),
  ]);
  const rows: MuscleExercise[] = (exercises ?? []).map((e) => ({
    id: e.id as string,
    name: e.name as string,
    equipment: (e.equipment as string | null) ?? null,
    muscles: (e.muscles as string[] | null) ?? null,
  }));

  return (
    <div className="space-y-4">
      <HistoryTabs active="muscles" />
      {error && <p className="text-sm text-amber-400">{error.message}</p>}
      <MuscleLibrary
        exercises={rows}
        custom={(custom ?? []).map((c) => ({ parent: c.parent as string, name: c.name as string }))}
      />
    </div>
  );
}
