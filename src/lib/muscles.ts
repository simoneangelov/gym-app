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

// ---------- Guessing from the name ----------
// Most exercises never get muscles picked, so the muscle filters would find nothing. For those,
// guess from common words in the name ("Bench Press" → Chest). Only used to filter; an
// exercise's own picked muscles always win, and guesses are never saved or shown as tags.
// Checked in order, first match wins, so specific phrases come before general words.
const GUESSES: [RegExp, Muscle[]][] = [
  [/\b(leg|hamstring|lying|seated) curls?\b|\bnordic|\brdls?\b|romanian|stiff[- ]?leg|good ?mornings?|hamstring/, ["hamstrings"]],
  [/\b(wrist|reverse) curls?\b|farmers?'?s? (walk|carry)|\bgrip\b|forearm/, ["forearms"]],
  [/\bcalf|calves\b/, ["calves"]],
  [/rear delts?|face ?pulls?|upright rows?|lateral raises?|side raises?|front raises?|\barnold|overhead press|shoulder press|military|\bohp\b|\bdelts?\b|shoulder/, ["shoulders"]],
  [/hip thrusts?|glute|bridges?\b|abduct|kickbacks?.*(glute|cable)|donkey kick/, ["glutes"]],
  [/close[- ]grip bench|tricep|skull ?crush|push ?downs?|press ?downs?|kickbacks?|overhead extension|\bjm press/, ["triceps"]],
  [/\bdips?\b/, ["chest", "triceps"]],
  [/leg extensions?|leg press|hack squat|split squat|step[- ]?ups?|lunges?|sissy|\bquads?\b|squats?\b|goblet/, ["quads", "glutes"]],
  [/back extensions?|hyperextension|deadlifts?|\bdl\b/, ["back", "hamstrings"]],
  [/chin[- ]?ups?/, ["back", "biceps"]],
  [/\bcurls?\b|bicep|hammer|preacher/, ["biceps"]],
  [/\bclean|snatch|burpee|thruster|kettlebell swing|\bkb swing|turkish|man ?makers?/, ["full_body"]],
  [/crunch|plank|sit[- ]?ups?|\babs?\b|leg raises?|knee raises?|russian twist|wood ?chop|hollow|dead ?bugs?|pallof|ab wheel|rollouts?|v[- ]ups?|\bcore\b|oblique/, ["core"]],
  [/\brows?\b|row(ing)? machine|pull ?downs?|pull[- ]?ups?|\blats?\b|shrugs?|pullovers?|\bback\b|t[- ]bar/, ["back"]],
  [/bench|chest|\bpecs?\b|fl(y|ies|yes)\b|push[- ]?ups?|press ups?|crossovers?|\bincline|\bdecline|pec deck/, ["chest"]],
];

/** Muscles guessed from an exercise's name, or none. */
export function guessMuscles(name: string | null | undefined): Muscle[] {
  const n = (name ?? "").toLowerCase();
  if (!n) return [];
  for (const [re, muscles] of GUESSES) if (re.test(n)) return muscles;
  return [];
}
