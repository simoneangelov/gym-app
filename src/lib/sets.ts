// Pure helpers for logging sets. Kept free of Supabase/Next imports so they
// can be unit tested.

export const MAX_SETS_PER_ADD = 20;
export const MAX_REPS = 1000;
export const MAX_WEIGHT = 9999;

/** Trim and collapse internal whitespace: "  Bench   Press " -> "Bench Press". */
export function normalizeExerciseName(raw: string) {
  return raw.trim().replace(/\s+/g, " ");
}

/** Escape LIKE/ILIKE wildcards so a name matches literally. */
export function escapeLike(value: string) {
  return value.replace(/[%_\\]/g, "\\$&");
}

export type SetInput = {
  exerciseName: string;
  reps: number;
  weight: number;
  count: number;
};

export type ParseResult = { ok: true; value: SetInput } | { ok: false; error: string };

/**
 * Validate the raw "add set" form fields. Empty weight means bodyweight (0);
 * empty count means 1, and count is clamped to 1..MAX_SETS_PER_ADD.
 * `maxWeight` is in whatever unit the weight was typed in (default MAX_WEIGHT).
 */
export function parseSetInput(fields: {
  exercise: string;
  reps: string;
  weight: string;
  count: string;
}, { maxWeight = MAX_WEIGHT }: { maxWeight?: number } = {}): ParseResult {
  const exerciseName = normalizeExerciseName(fields.exercise);
  const reps = fields.reps.trim() === "" ? NaN : Number(fields.reps);
  const weight = Number(fields.weight.trim() || 0);
  const rawCount = Number(fields.count.trim() || 1);
  const count = Number.isFinite(rawCount)
    ? Math.min(Math.max(Math.floor(rawCount), 1), MAX_SETS_PER_ADD)
    : 1;

  if (!exerciseName) return { ok: false, error: "Pick or type an exercise." };
  if (!Number.isInteger(reps) || reps < 0 || reps > MAX_REPS)
    return { ok: false, error: "Reps must be a whole number." };
  if (!Number.isFinite(weight) || weight < 0 || weight > maxWeight)
    return { ok: false, error: "Weight looks off." };

  return { ok: true, value: { exerciseName, reps, weight, count } };
}

/** Build `count` identical rows for the workout_sets insert. */
export function buildSetRows(workoutId: string, exerciseId: string, input: SetInput) {
  return Array.from({ length: input.count }, () => ({
    workout_id: workoutId,
    exercise_id: exerciseId,
    reps: input.reps,
    weight: input.weight,
  }));
}

/** Postgres unique_violation, e.g. the (user_id, lower(name)) index on exercises. */
export function isUniqueViolation(error: { code?: string } | null | undefined) {
  return error?.code === "23505";
}

// ---------- Set types ----------

export const SET_TYPES = ["normal", "warmup", "drop", "failure"] as const;
export type SetType = (typeof SET_TYPES)[number];

export const SET_TYPE_LABELS: Record<SetType, string> = {
  normal: "Normal",
  warmup: "Warm-up",
  drop: "Drop set",
  failure: "To failure",
};

export function isSetType(v: unknown): v is SetType {
  return typeof v === "string" && (SET_TYPES as readonly string[]).includes(v);
}

/**
 * The badge for each set, in order: warm-ups show "W", drop sets "D", and working sets
 * (normal or to failure) are numbered 1, 2, 3… Unknown types count as normal.
 */
export function setBadges(types: (string | null | undefined)[]) {
  let n = 0;
  return types.map((t) => (t === "warmup" ? "W" : t === "drop" ? "D" : String(++n)));
}

// ---------- Supersets ----------

/**
 * One superset exercise's sets in rounds, for the paired superset card: each normal or
 * warm-up set starts a round and its drop sets ride along with it. Badges as in setBadges.
 */
export function setRounds<T extends { set_type?: string | null }>(sets: T[]) {
  const badges = setBadges(sets.map((s) => s.set_type));
  const rounds: { set: T; badge: string }[][] = [];
  sets.forEach((set, i) => {
    if (set.set_type === "drop" && rounds.length) rounds[rounds.length - 1].push({ set, badge: badges[i] });
    else rounds.push([{ set, badge: badges[i] }]);
  });
  return rounds;
}

/**
 * Orders a workout's exercise cards so each superset's exercises sit together, at the spot
 * of its first exercise. `ids` is the exercises in logged order; `groupOf` maps an exercise
 * to its superset. Returns runs: a superset (group id + its exercises) or a lone exercise.
 */
export function groupSupersets(ids: string[], groupOf: Map<string, string>) {
  const runs: { group: string | null; ids: string[] }[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const group = groupOf.get(id) ?? null;
    if (!group) {
      runs.push({ group: null, ids: [id] });
      continue;
    }
    if (seen.has(group)) continue;
    seen.add(group);
    const members = ids.filter((x) => groupOf.get(x) === group);
    // A group with only one exercise left on the page shows as a normal card.
    runs.push(members.length > 1 ? { group, ids: members } : { group: null, ids: members });
  }
  return runs;
}

// ---------- Exercise search ----------

/** Common gym shorthand, expanded on both sides so "BB squat" and "barbell squats" meet. */
const ABBREVIATIONS: Record<string, string> = {
  bb: "barbell",
  db: "dumbbell",
  kb: "kettlebell",
  bw: "bodyweight",
  ohp: "overhead press",
  rdl: "romanian deadlift",
  sldl: "stiff leg deadlift",
  sl: "single leg",
  ghr: "glute ham raise",
};

/** Lowercase words with shorthand expanded and plurals made singular: "BB Squats" → ["barbell", "squat"]. */
export function exerciseWords(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .flatMap((w) => (ABBREVIATIONS[w] ?? w).split(" "))
    .map(singular);
}

/** "squats" → "squat", "presses" → "press"; leaves "press", "gluteus" and short words alone. */
function singular(w: string) {
  if (w.length <= 3 || /(ss|us)$/.test(w)) return w;
  if (/(sh|ch|x|ss)es$/.test(w)) return w.slice(0, -2);
  return w.endsWith("s") ? w.slice(0, -1) : w;
}

/** Same exercise once case, plurals and shorthand are ignored ("BB squats" = "barbell squat"). */
export function sameExerciseName(a: string, b: string) {
  return exerciseWords(a).join(" ") === exerciseWords(b).join(" ");
}

/** Equipment words: a preference when searching, not a requirement ("BB squat" still finds "Squats"). */
const EQUIPMENT = new Set(["barbell", "dumbbell", "kettlebell", "bodyweight", "machine", "cable", "smith", "band", "ez", "trap"]);

/**
 * Does this exercise name match what's typed? Every typed word must start some word of the
 * name, ignoring case, plurals and shorthand, except equipment words (BB, DB, cable…), which
 * only rank results. So "squats" finds "Squat", "BB squats" and "Front squat", and
 * "bb squa" still finds plain "Squats".
 */
export function exerciseMatches(name: string, query: string) {
  const want = exerciseWords(query);
  const core = want.filter((w) => !EQUIPMENT.has(w));
  const required = core.length ? core : want;
  if (!required.length) return true;
  const have = exerciseWords(name);
  return required.every((q) => have.some((h) => h.startsWith(q)));
}

/**
 * How well a matching name fits what's typed, for ordering results: the same exercise
 * first, then names with the typed equipment, then names that start with the typed text.
 */
export function exerciseRank(name: string, query: string) {
  const want = exerciseWords(query);
  const have = exerciseWords(name);
  let score = 0;
  if (want.join(" ") === have.join(" ")) score += 100;
  for (const w of want) if (EQUIPMENT.has(w) && have.includes(w)) score += 10;
  if (want.length && have[0]?.startsWith(want[0])) score += 1;
  return score;
}

// ---------- Equipment ----------

export const EQUIPMENT_TYPES = ["barbell", "dumbbell", "kettlebell", "machine", "cable", "bodyweight", "cardio", "other"] as const;
export type Equipment = (typeof EQUIPMENT_TYPES)[number];

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: "Barbell",
  dumbbell: "Dumbbell",
  kettlebell: "Kettlebell",
  machine: "Machine",
  cable: "Cable",
  bodyweight: "Bodyweight",
  cardio: "Cardio",
  other: "Other",
};

export function isEquipment(v: unknown): v is Equipment {
  return typeof v === "string" && (EQUIPMENT_TYPES as readonly string[]).includes(v);
}

/** Longest name for your own equipment (matches custom_equipment's check). */
export const MAX_CUSTOM_EQUIPMENT = 30;

/** Your own equipment's name, tidied ("  trx  straps " → "trx straps"); "" when blank. */
export function normalizeEquipmentName(raw: string) {
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_CUSTOM_EQUIPMENT);
}

/**
 * What an exercise's equipment pill says: your own equipment's name ("TRX") when it has one,
 * else the built-in label ("Barbell"), else null.
 */
export function equipmentLabel(equipment: string | null | undefined, custom?: string | null) {
  if (custom) return custom;
  return isEquipment(equipment) ? EQUIPMENT_LABELS[equipment] : null;
}

/**
 * One key per equipment for filtering: the built-in type ("barbell"), or "custom:" plus your
 * own equipment's name in lowercase. Null without equipment.
 */
export function equipmentKey(equipment: string | null | undefined, custom?: string | null) {
  if (custom) return `custom:${custom.toLowerCase()}`;
  return isEquipment(equipment) ? equipment : null;
}

/**
 * Splits equipment off a typed name for a new exercise: "BB squats" → Squats + barbell,
 * "Dumbbell row" → Row + dumbbell. Names without a leading equipment word are unchanged.
 */
export function splitEquipment(typed: string): { name: string; equipment: Equipment | null } {
  const name = normalizeExerciseName(typed);
  const [first, ...rest] = name.split(" ");
  const expanded = ABBREVIATIONS[first.toLowerCase()] ?? first.toLowerCase();
  if (rest.length && isEquipment(expanded) && expanded !== "other") {
    const movement = rest.join(" ");
    return { name: movement.charAt(0).toUpperCase() + movement.slice(1), equipment: expanded };
  }
  return { name, equipment: null };
}

// ---------- Equipment per workout ----------

/**
 * Can a card's equipment be switched? Every exercise but cardio, which is logged as runs and
 * rides rather than weight × reps (and can't become a lift either).
 */
export function canSwitchEquipment(equipment: string | null | undefined) {
  return equipment !== "cardio";
}

/** The equipment a card can switch to: the built-in ones but cardio. */
export const SWITCHABLE_EQUIPMENT = EQUIPMENT_TYPES.filter((e) => e !== "cardio");

/** Same equipment (your own ones compared by name, ignoring case)? */
export function sameEquipment(
  a: { equipment: string | null; custom: string | null },
  b: { equipment: string | null; custom: string | null },
) {
  return equipmentKey(a.equipment, a.custom) === equipmentKey(b.equipment, b.custom);
}

// ---------- Dumbbells ----------

/**
 * A dumbbell set's two weight boxes, one per dumbbell. Both filled: two dumbbells, and the
 * set's weight is their total (2 × 45 counts like a 90 lb bar). One filled: a single
 * dumbbell. `hands` is what was typed, in order, without empty boxes.
 */
export function parseDumbbells(first: string, second: string): { weight: number; hands: number[] } | { error: string } {
  const hands = [first, second].map((v) => v.trim()).filter((v) => v !== "").map(Number);
  if (!hands.length) return { error: "Type the dumbbell's weight." };
  if (hands.some((w) => !Number.isFinite(w) || w < 0)) return { error: "Weight looks off." };
  return { weight: hands.reduce((a, b) => a + b, 0), hands };
}

/**
 * A dumbbell set's weight as shown: "45 + 45" for two dumbbells, "45" for one (the caller adds
 * "1 DB"). Weights already in the shown unit.
 */
export function dumbbellLabel(hands: number[], format: (n: number) => string) {
  return hands.map(format).join(" + ");
}

/** The hand weights of a set, if it's a dumbbell set that recorded them. */
export function handWeights(value: unknown): number[] | null {
  if (!Array.isArray(value) || !value.length || value.length > 2) return null;
  const hands = value.map(Number);
  return hands.every((n) => Number.isFinite(n)) ? hands : null;
}

/**
 * Total weight moved in a session: weight × reps over every set but warm-ups (a dumbbell set's
 * weight is both dumbbells together).
 */
export function weightMoved(sets: { weight: number; reps: number; set_type?: string | null }[]) {
  return sets.reduce((n, s) => (s.set_type === "warmup" ? n : n + Number(s.weight) * s.reps), 0);
}
