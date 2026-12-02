import { formatDistance, type DistanceUnit } from "./cardio";

// The short stats line under a workout (History's Recent, the workout page, Today's done
// screen). Strength work counts sets (and volume); cardio adds up distance and time instead,
// so a run-only workout reads "1 exercise · 3.1 mi · 30 min" rather than "0 sets".
// Stats that don't apply (zero sets, no distance…) are left out.

export type SummaryCardio = { distance_m: number | string | null; duration_seconds: number | null };

/** Total distance (meters) and time (seconds) across cardio entries. */
export function cardioTotals(entries: SummaryCardio[]) {
  let distance = 0;
  let duration = 0;
  for (const e of entries) {
    distance += Number(e.distance_m) || 0;
    duration += Number(e.duration_seconds) || 0;
  }
  return { distance, duration };
}

/** 1800 → "30 min", 3900 → "1 h 5 min", 3600 → "1 h", 45 → "45 s". */
export function formatMinutes(seconds: number) {
  const s = Math.round(seconds);
  if (s < 60) return `${s} s`;
  const totalMin = Math.round(s / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * The parts of a workout's stats line, to join with " · ". Pass `exercises` to lead with the
 * exercise count, and `volume` (already in the viewer's unit) to show it after the sets.
 */
export function workoutStats({
  exercises,
  sets,
  volume,
  cardio,
  distanceUnit,
}: {
  exercises?: number;
  sets: number;
  volume?: { value: number; unit: string; format?: (n: number) => string };
  cardio: SummaryCardio[];
  distanceUnit: DistanceUnit;
}): string[] {
  const parts: string[] = [];
  if (exercises) parts.push(plural(exercises, "exercise"));
  if (sets) parts.push(plural(sets, "set"));
  if (sets && volume && Math.round(volume.value) > 0) {
    const v = Math.round(volume.value);
    parts.push(`${volume.format ? volume.format(v) : v} ${volume.unit} volume`);
  }
  const { distance, duration } = cardioTotals(cardio);
  if (distance) parts.push(`${formatDistance(distance, distanceUnit)} ${distanceUnit}`);
  if (duration) parts.push(formatMinutes(duration));
  return parts;
}
