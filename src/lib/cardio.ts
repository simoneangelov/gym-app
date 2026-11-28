import type { WeightUnit } from "./units";

// Cardio entries (runs, rides, rows…): optional duration, distance, heart rate, effort and
// notes. Distance is stored in meters and shown in miles (lb users) or kilometers (kg users).

export type DistanceUnit = "mi" | "km";
export const distanceUnitFor = (unit: WeightUnit): DistanceUnit => (unit === "kg" ? "km" : "mi");
const METERS: Record<DistanceUnit, number> = { mi: 1609.344, km: 1000 };

export const toMeters = (value: number, unit: DistanceUnit) => value * METERS[unit];
export const fromMeters = (meters: number, unit: DistanceUnit) => meters / METERS[unit];

/**
 * "28:40" → 1720 s, "1:02:03" → 3723 s, "28" → 1680 s (plain minutes), "28.5" → 1710 s.
 * Returns null for anything else.
 */
export function parseDuration(input: string): number | null {
  const t = input.trim();
  if (!t) return null;
  if (/^\d+(\.\d+)?$/.test(t)) {
    const s = Math.round(Number(t) * 60);
    return s > 0 ? s : null;
  }
  const parts = t.split(":");
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  const nums = parts.map(Number);
  if (nums.slice(1).some((n) => n >= 60)) return null;
  const s = nums.length === 3 ? nums[0] * 3600 + nums[1] * 60 + nums[2] : nums[0] * 60 + nums[1];
  return s > 0 ? s : null;
}

/** 1720 → "28:40", 3723 → "1:02:03". */
export function formatDuration(seconds: number) {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** "3.1" style: up to 2 decimals, no trailing zeros. */
export const formatDistance = (meters: number, unit: DistanceUnit) =>
  String(Math.round(fromMeters(meters, unit) * 100) / 100);

/** Pace (time per mile/km) and speed (per hour), when both duration and distance are known. */
export function paceAndSpeed(durationSeconds: number | null, distanceMeters: number | null, unit: DistanceUnit) {
  if (!durationSeconds || !distanceMeters) return null;
  const distance = fromMeters(distanceMeters, unit);
  return {
    /** Seconds per mile/km. */
    pace: durationSeconds / distance,
    /** Miles/km per hour. */
    speed: distance / (durationSeconds / 3600),
  };
}

/** One-line summary: "3.1 mi · 28:40 · 9:15 /mi". */
export function cardioSummary(
  e: { duration_seconds: number | null; distance_m: number | null },
  unit: DistanceUnit,
) {
  const parts: string[] = [];
  if (e.distance_m) parts.push(`${formatDistance(e.distance_m, unit)} ${unit}`);
  if (e.duration_seconds) parts.push(formatDuration(e.duration_seconds));
  const ps = paceAndSpeed(e.duration_seconds, e.distance_m, unit);
  if (ps) parts.push(`${formatDuration(ps.pace)} /${unit}`);
  return parts.join(" · ");
}
