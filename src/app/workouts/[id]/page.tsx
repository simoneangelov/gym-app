import { WorkoutView } from "./workout-view";

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

export default async function WorkoutPage({ params, searchParams }: PageProps<"/workouts/[id]">) {
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  // Opened from Today: back and delete return there instead of to History.
  return <WorkoutView id={id} fromToday={from === "today"} />;
}
