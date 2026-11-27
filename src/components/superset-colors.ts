/**
 * Each exercise in a superset gets its own color (instead of A/B letters): a swatch in the
 * card's key, and a tinted strip with a colored edge behind each of its sets. Kept to hues
 * that read on every theme; the first is the theme's accent.
 */
export const SUPERSET_COLORS = [
  { swatch: "bg-accent", row: "border-accent bg-accent/10", slot: "border-accent/50 text-accent" },
  { swatch: "bg-sky-500", row: "border-sky-500 bg-sky-500/10", slot: "border-sky-500/50 text-sky-500" },
  { swatch: "bg-violet-500", row: "border-violet-500 bg-violet-500/10", slot: "border-violet-500/50 text-violet-500" },
  { swatch: "bg-orange-500", row: "border-orange-500 bg-orange-500/10", slot: "border-orange-500/50 text-orange-500" },
] as const;

export function supersetColor(index: number) {
  return SUPERSET_COLORS[index % SUPERSET_COLORS.length];
}
