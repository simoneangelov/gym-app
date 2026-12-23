// Pure helpers for the exercise calculator (⋯ → Calculator): which plates go on each side of
// the bar for a weight, and what weights to use at a percentage of your one-rep max.

import { plateStep, type WeightUnit } from "./units";

/** Plates a gym usually has, heaviest first. */
export const PLATES: Record<WeightUnit, number[]> = {
  lb: [45, 35, 25, 10, 5, 2.5],
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
};

/** Bars to pick from (0 = no bar, e.g. a plate-loaded machine). See defaultBar for the default. */
export const BARS: Record<WeightUnit, number[]> = {
  lb: [45, 35, 25, 15, 0],
  kg: [20, 15, 10, 0],
};

/** The bar the calculator starts on: none for a leg press, otherwise the unit's standard bar. */
export const defaultBar = (exerciseName: string, unit: WeightUnit) =>
  /\bleg[\s-]*press/i.test(exerciseName) ? 0 : BARS[unit][0];

export type PlateLoad = {
  /** Plates on one side, heaviest first. */
  perSide: number[];
  /** What the bar weighs with those plates on. */
  loaded: number;
  /** How far `loaded` is under the target (0 when it's exact). */
  short: number;
  /** The target is lighter than the bar alone. */
  underBar: boolean;
};

/**
 * Plates per side for `target` on a `bar`, heaviest first, never going over the target. When
 * it can't be made exactly with `plates`, it loads the closest weight under it.
 */
export function plateLoad(target: number, bar: number, unit: WeightUnit, plates = PLATES[unit]): PlateLoad {
  const t = Math.max(0, target);
  if (t < bar) return { perSide: [], loaded: bar, short: 0, underBar: true };
  // Work in hundredths so 2.5 and 1.25 add up without float drift.
  let side = Math.round(((t - bar) / 2) * 100);
  const perSide: number[] = [];
  for (const p of [...plates].sort((a, b) => b - a)) {
    const c = Math.round(p * 100);
    if (c <= 0) continue;
    while (side >= c) {
      perSide.push(p);
      side -= c;
    }
  }
  const loaded = bar + 2 * perSide.reduce((s, p) => s + p, 0);
  return { perSide, loaded: round2(loaded), short: round2(t - loaded), underBar: false };
}

/** Rounded to the nearest plate jump (5 lb / 2.5 kg). */
export const roundToPlates = (w: number, unit: WeightUnit) => {
  const step = plateStep(unit);
  return Math.round(w / step) * step;
};

/** Epley one-rep max estimate from a set (same formula as Analytics). */
export const oneRepMax = (weight: number, reps: number) =>
  reps <= 1 ? weight : weight * (1 + reps / 30);

/** About how many reps you can do at `pct` (0–1) of your 1RM, by the same formula. */
export const repsAt = (pct: number) => Math.max(1, Math.round(30 * (1 / pct - 1)));

export type PercentRow = { pct: number; weight: number; reps: number };

/** 100% down to 50% of `max`, in 5% steps, each weight rounded to a plate jump. */
export function percentTable(max: number, unit: WeightUnit): PercentRow[] {
  const rows: PercentRow[] = [];
  for (let p = 100; p >= 50; p -= 5) {
    rows.push({ pct: p, weight: roundToPlates((max * p) / 100, unit), reps: repsAt(p / 100) });
  }
  return rows;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
