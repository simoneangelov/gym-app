// ---------- Muscles ----------
// The muscles an exercise works, picked when you make or edit it. Optional; used to search and
// filter exercises and for Analytics → Sets per muscle.
//
// Each tag is a path: a main muscle ("shoulders"), or one of its parts ("shoulders/side_delts").
// Built-in muscles and parts use the keys below; your own use their name ("Brachialis",
// "biceps/Brachialis", "Neck/Front neck"), so a tag can be shown without looking anything up.
// Your own are kept in the custom_muscles table (parent '' for a main muscle).
//
// An exercise works up to 2 main muscles; the first counts as a full set, the second half.
// Picking parts is optional: "shoulders/side_delts" counts toward Shoulders and Side delts,
// while plain "shoulders" counts toward Shoulders only.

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
/** A built-in main muscle. */
export type BuiltInMuscle = (typeof MUSCLES)[number];
/** Any muscle tag: a main muscle or a part of one, built in or your own. */
export type Muscle = string;

export const MUSCLE_LABELS: Record<BuiltInMuscle, string> = {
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

/**
 * Built-in parts of each main muscle: key, chip label (shown under the muscle), and a full
 * label when the chip label doesn't make sense on its own ("Long head" → "Triceps long head").
 */
export const SUBGROUPS: Record<BuiltInMuscle, [key: string, chip: string, full?: string][]> = {
  chest: [
    ["upper_chest", "Upper chest"],
    ["mid_chest", "Mid chest"],
    ["lower_chest", "Lower chest"],
  ],
  back: [
    ["lats", "Lats"],
    ["upper_back", "Upper back"],
    ["traps", "Traps"],
    ["lower_back", "Lower back"],
  ],
  shoulders: [
    ["front_delts", "Front delts"],
    ["side_delts", "Side delts"],
    ["rear_delts", "Rear delts"],
  ],
  biceps: [
    ["long_head", "Long head", "Biceps long head"],
    ["short_head", "Short head", "Biceps short head"],
  ],
  triceps: [
    ["long_head", "Long head", "Triceps long head"],
    ["lateral_head", "Lateral head", "Triceps lateral head"],
    ["medial_head", "Medial head", "Triceps medial head"],
  ],
  forearms: [
    ["flexors", "Wrist flexors"],
    ["extensors", "Wrist extensors"],
    ["brachioradialis", "Brachioradialis"],
  ],
  core: [
    ["abs", "Abs"],
    ["obliques", "Obliques"],
  ],
  glutes: [
    ["glute_max", "Glute max"],
    ["glute_med", "Glute med"],
  ],
  quads: [],
  hamstrings: [],
  calves: [
    ["gastrocs", "Gastrocs"],
    ["soleus", "Soleus"],
  ],
  full_body: [],
};

/** Other words people search with: "abs" finds Core, "legs" finds Quads, "delts" Shoulders. */
const MUSCLE_ALIASES: Record<BuiltInMuscle, string> = {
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

/** Main muscles per exercise. */
export const MAX_MUSCLES = 2;
/** Tags per exercise, parts included (keep in sync with exercises_muscles_check). */
export const MAX_MUSCLE_TAGS = 8;
/** Longest name for your own muscle or part. */
export const MAX_MUSCLE_NAME = 30;

export function isMuscle(v: unknown): v is BuiltInMuscle {
  return typeof v === "string" && (MUSCLES as readonly string[]).includes(v);
}

/** "shoulders/side_delts" → "shoulders"; "Brachialis" → "Brachialis". */
export const rootOf = (tag: string) => tag.split("/")[0];
/** Is it a part of a muscle ("shoulders/side_delts"), not a main muscle? */
export const isPart = (tag: string) => tag.includes("/");
/** The tag for a part of a muscle, or the muscle itself when part is empty. */
export const muscleTag = (root: string, part = "") => (part ? `${root}/${part}` : root);

const builtInPart = (tag: string) => {
  const [root, part] = tag.split("/");
  return isMuscle(root) ? SUBGROUPS[root].find(([k]) => k === part) : undefined;
};

/** Built-in parts of a main muscle, as tags. */
export const builtInParts = (root: string): string[] => (isMuscle(root) ? SUBGROUPS[root].map(([k]) => `${root}/${k}`) : []);

/** Tidy a typed name: trimmed, single spaces, no slashes, capped. */
export function normalizeMuscleName(raw: unknown) {
  return String(raw ?? "")
    .replace(/\//g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_MUSCLE_NAME)
    .trim();
}

/** A tag that could be valid: a main muscle, or muscle/part, each a non-empty name. */
function validTag(v: unknown): v is string {
  if (typeof v !== "string") return false;
  const parts = v.split("/");
  return parts.length <= 2 && parts.every((p) => p.length > 0 && p.length <= 40 && p === p.trim());
}

/**
 * The name of a muscle or part on its own, for lists and the card: "Chest", "Side delts",
 * "Triceps long head", "Brachialis".
 */
export function muscleLabel(tag: string): string {
  if (!isPart(tag)) return isMuscle(tag) ? MUSCLE_LABELS[tag] : tag;
  const built = builtInPart(tag);
  if (built) return built[2] ?? built[1];
  return tag.split("/")[1];
}

/** A part's short name as a chip under its muscle ("Long head"); a main muscle's name. */
export function muscleChipLabel(tag: string): string {
  if (!isPart(tag)) return muscleLabel(tag);
  return builtInPart(tag)?.[1] ?? tag.split("/")[1];
}

/** An exercise's muscles grouped by main muscle, main one first, with any parts picked. */
export function muscleGroups(values: unknown): { root: string; parts: string[] }[] {
  const groups: { root: string; parts: string[] }[] = [];
  for (const tag of cleanMuscles(values)) {
    const root = rootOf(tag);
    let g = groups.find((x) => x.root === root);
    if (!g) groups.push((g = { root, parts: [] }));
    if (isPart(tag)) g.parts.push(tag);
  }
  return groups;
}

/**
 * Tidy tags: valid ones, no repeats, at most 2 main muscles (the first ones given), grouped
 * by main muscle in the order given. A muscle with parts picked is stored as just its parts.
 */
export function cleanMuscles(values: unknown): Muscle[] {
  if (!Array.isArray(values)) return [];
  const groups: { root: string; tags: string[] }[] = [];
  for (const v of values) {
    if (!validTag(v)) continue;
    const root = rootOf(v);
    let g = groups.find((x) => x.root === root);
    if (!g) {
      if (groups.length >= MAX_MUSCLES) continue;
      groups.push((g = { root, tags: [] }));
    }
    if (!g.tags.includes(v)) g.tags.push(v);
  }
  return groups
    .flatMap((g) => (g.tags.some(isPart) ? g.tags.filter(isPart) : [g.root]))
    .slice(0, MAX_MUSCLE_TAGS);
}

/** Main muscles of an exercise, main one first. */
export const muscleRoots = (values: unknown) => muscleGroups(values).map((g) => g.root);

/** "Chest · Triceps", "Side delts · Rear delts · Triceps", or "" with none. */
export function musclesLabel(values: unknown) {
  return musclesList(values).join(" · ");
}

/** The names shown for an exercise's muscles, one per pill: a muscle's parts when picked, else the muscle. */
export function musclesList(values: unknown): string[] {
  return muscleGroups(values).flatMap((g) => (g.parts.length ? g.parts.map(muscleLabel) : [muscleLabel(g.root)]));
}

/** Searchable words for an exercise's muscles, main muscles and aliases included ("Core abs"). */
export function muscleSearchText(values: unknown) {
  return muscleGroups(values)
    .flatMap((g) => [muscleLabel(g.root), isMuscle(g.root) ? MUSCLE_ALIASES[g.root] : "", ...g.parts.map(muscleLabel)])
    .filter(Boolean)
    .join(" ");
}

/**
 * Head-to-toe order for a list of tags: built-in muscles first, then your own A to Z, each
 * followed by its parts (built-in ones in their usual order, then your own A to Z).
 */
export function sortMuscles(tags: Iterable<string>): string[] {
  const rank = (tag: string): [number, number, string] => {
    const root = rootOf(tag);
    const r = isMuscle(root) ? MUSCLES.indexOf(root) : MUSCLES.length;
    if (!isPart(tag)) return [r, -1, ""];
    const p = isMuscle(root) ? SUBGROUPS[root].findIndex(([k]) => `${root}/${k}` === tag) : -1;
    return [r, p >= 0 ? p : 999, muscleLabel(tag).toLowerCase()];
  };
  return [...new Set(tags)].sort((a, b) => {
    const [ra, pa, la] = rank(a);
    const [rb, pb, lb] = rank(b);
    if (ra !== rb) return ra - rb;
    if (rootOf(a) !== rootOf(b)) return rootOf(a).localeCompare(rootOf(b), undefined, { sensitivity: "base" });
    return pa - pb || la.localeCompare(lb);
  });
}

/** One of your own muscles (parent "") or parts (parent = its muscle's tag). */
export type CustomMuscle = { parent: string; name: string };
export const customTag = (c: CustomMuscle) => muscleTag(c.parent, c.name);

// ---------- Guessing from the name ----------
// Most exercises never get muscles picked, so the muscle filters would find nothing. For those,
// guess from common words in the name ("Bench Press" → Chest). Only used to filter; an
// exercise's own picked muscles always win, and guesses are never saved or shown as tags
// (except as the starting point when you first add muscles to an exercise).
// Checked in order, first match wins, so specific phrases come before general words.
const GUESSES: [RegExp, Muscle[]][] = [
  [/\b(leg|hamstring|lying|seated) curls?\b|\bnordic|\brdls?\b|romanian|stiff[- ]?leg|good ?mornings?|hamstring/, ["hamstrings"]],
  [/\b(wrist|reverse) curls?\b|farmers?'?s? (walk|carry)|\bgrip\b|forearm/, ["forearms"]],
  [/\bcalf|calves\b/, ["calves"]],
  [/rear delts?|face ?pulls?|reverse (pec deck|fl(y|ies|yes))/, ["shoulders/rear_delts"]],
  [/upright rows?|lateral raises?|side raises?|side delts?/, ["shoulders/side_delts"]],
  [/front raises?|\barnold|overhead press|shoulder press|military|\bohp\b|front delts?/, ["shoulders/front_delts"]],
  [/\bdelts?\b|shoulder/, ["shoulders"]],
  [/hip thrusts?|glute|bridges?\b|abduct|kickbacks?.*(glute|cable)|donkey kick/, ["glutes"]],
  [/close[- ]grip bench|tricep|skull ?crush|push ?downs?|press ?downs?|kickbacks?|overhead extension|\bjm press/, ["triceps"]],
  [/\bdips?\b/, ["chest", "triceps"]],
  [/leg extensions?|leg press|hack squat|split squat|step[- ]?ups?|lunges?|sissy|\bquads?\b|squats?\b|goblet/, ["quads", "glutes"]],
  [/back extensions?|hyperextension|deadlifts?|\bdl\b/, ["back/lower_back", "hamstrings"]],
  [/chin[- ]?ups?/, ["back", "biceps"]],
  [/\bcurls?\b|bicep|hammer|preacher/, ["biceps"]],
  [/\bclean|snatch|burpee|thruster|kettlebell swing|\bkb swing|turkish|man ?makers?/, ["full_body"]],
  [/crunch|plank|sit[- ]?ups?|\babs?\b|leg raises?|knee raises?|russian twist|wood ?chop|hollow|dead ?bugs?|pallof|ab wheel|rollouts?|v[- ]ups?|\bcore\b|oblique/, ["core"]],
  [/pull ?downs?|pull[- ]?ups?|\blats?\b|pullovers?/, ["back/lats"]],
  [/shrugs?/, ["back/traps"]],
  [/\brows?\b|row(ing)? machine|\bback\b|t[- ]bar/, ["back"]],
  [/bench|chest|\bpecs?\b|fl(y|ies|yes)\b|push[- ]?ups?|press ups?|crossovers?|\bincline|\bdecline|pec deck/, ["chest"]],
];

/** Muscles guessed from an exercise's name, or none. */
export function guessMuscles(name: string | null | undefined): Muscle[] {
  const n = (name ?? "").toLowerCase();
  if (!n) return [];
  for (const [re, muscles] of GUESSES) if (re.test(n)) return muscles;
  return [];
}
