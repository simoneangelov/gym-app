import { redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";
import { WorkoutView } from "../../../workouts/[id]/workout-view";

// Read per request.
export const instant = false;

/** Another member's workout, read-only, from See other members. */
export default async function MemberWorkoutPage({ params, searchParams }: PageProps<"/members/workouts/[id]">) {
  const { userId } = await getViewer();
  if (!userId) redirect("/");
  const [{ id }, { member }] = await Promise.all([params, searchParams]);
  return <WorkoutView id={id} browsing member={typeof member === "string" ? member : undefined} />;
}
