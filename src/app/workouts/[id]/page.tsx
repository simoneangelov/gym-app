import { WorkoutView } from "./workout-view";

// Everything here is the signed-in user's own data, read per request, so this route renders
// on the server at navigation time (loading.tsx shows meanwhile) instead of prerendering.
export const instant = false;

export default async function WorkoutPage({ params, searchParams }: PageProps<"/workouts/[id]">) {
  const [{ id }, { from, member, edit }] = await Promise.all([params, searchParams]);
  // Opened from Today: back and delete return there instead of to History. A visitor goes
  // back to the member they were looking at.
  return (
    <WorkoutView
      id={id}
      fromToday={from === "today"}
      // ?edit=1: a finished workout opened for editing (sets, exercises, equipment, cardio).
      editing={edit === "1"}
      member={typeof member === "string" ? member : undefined}
    />
  );
}
