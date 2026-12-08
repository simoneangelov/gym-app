// ---------- Muscles ----------
// The main muscles an exercise works (up to 2), picked when you make or edit it. Optional; used
// to search and filter exercises. Keep in sync with exercises_muscles_check in the migrations.

export const MUSCLES = [
  "chest",
  "back",
  "shoulders",
  "biceps",
  "triceps",
  "forearms",
  "core",
  "glutes",
  "quads",
  "hamstrings",
  "calves",
  "full_body",
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const MUSCLE_LABELS: Record<Muscle, string> = {
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  biceps: "Biceps",
  triceps: "Triceps",
  forearms: "Forearms",
  core: "Core",
  glutes: "Glutes",
  quads: "Quads",
  hamstrings: "Hamstrings",
  calves: "Calves",
  full_body: "Full body",
};

/** Other words people search with: "abs" finds Core, "legs" finds Quads, "delts" Shoulders. */
const MUSCLE_ALIASES: Record<Muscle, string> = {
  chest: "pecs pec",
  back: "lats lat traps",
  shoulders: "delts delt",
  biceps: "arms",
  triceps: "arms",
  forearms: "arms grip",
  core: "abs",
  glutes: "legs butt",
  quads: "legs quadriceps",
  hamstrings: "legs hams",
  calves: "legs calf",
  full_body: "",
};

export const MAX_MUSCLES = 2;

export function isMuscle(v: unknown): v is Muscle {
  return typeof v === "string" && (MUSCLES as readonly string[]).includes(v);
}

/** Known muscles only, no repeats, at most 2, in the order given. */
export function cleanMuscles(values: unknown): Muscle[] {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.filter(isMuscle))].slice(0, MAX_MUSCLES);
}

/** "Chest · Triceps", or "" with none. */
export function musclesLabel(values: unknown) {
  return cleanMuscles(values)
    .map((m) => MUSCLE_LABELS[m])
    .join(" · ");
}

/** Searchable words for an exercise's muscles, aliases included ("Core abs"). */
export function muscleSearchText(values: unknown) {
  return cleanMuscles(values)
    .map((m) => `${MUSCLE_LABELS[m]} ${MUSCLE_ALIASES[m]}`)
    .join(" ");
}
