export type WeightUnit = "lb" | "kg";

// Weights are stored in pounds in the database. These helpers convert to and
// from the unit the user prefers.
export const LB_PER_KG = 2.20462262;

export function isWeightUnit(v: unknown): v is WeightUnit {
  return v === "lb" || v === "kg";
}

/** Stored pounds → number in the user's unit. */
export function toUnit(lb: number | string, unit: WeightUnit) {
  const n = Number(lb);
  return unit === "kg" ? n / LB_PER_KG : n;
}

/** Number typed in the user's unit → pounds to store (2 decimals, like the column). */
export function fromUnit(value: number, unit: WeightUnit) {
  const lb = unit === "kg" ? value * LB_PER_KG : value;
  return Math.round(lb * 100) / 100;
}

/** The smallest common plate jump: 5 lb or 2.5 kg. */
export const plateStep = (unit: WeightUnit) => (unit === "kg" ? 2.5 : 5);

/** A drop set's weight: about 20% lighter than `weight`, rounded down to a plate step (never below 0). */
export function dropSetWeight(weight: number, unit: WeightUnit) {
  const step = plateStep(unit);
  return Math.max(0, Math.floor((weight * 0.8) / step) * step);
}
