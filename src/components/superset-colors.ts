import type { CSSProperties } from "react";

/**
 * Each exercise in a superset gets its own color: a tinted strip with a colored edge behind
 * each of its sets, and the text inside tinted to match (via --set-ink / --set-muted, which
 * SetRow reads), so a lavender strip has lavender text rather than the theme's. The tints mix
 * the hue with the theme's own text colors, so they read on every theme. Berry and lavender
 * first (picked to sit well with the pink theme), then peach and teal for trisets and up.
 */
const tint = (hue: string): CSSProperties =>
  ({
    "--set-ink": `color-mix(in oklab, ${hue} 45%, var(--color-zinc-100))`,
    "--set-muted": `color-mix(in oklab, ${hue} 75%, var(--color-zinc-500))`,
  }) as CSSProperties;

export const SUPERSET_COLORS = [
  {
    // Berry
    swatch: "bg-fuchsia-700",
    row: "border-fuchsia-700 bg-fuchsia-700/10",
    slot: "border-fuchsia-700/50 text-fuchsia-700",
    vars: tint("var(--color-fuchsia-700)"),
  },
  {
    // Lavender
    swatch: "bg-violet-400",
    row: "border-violet-400 bg-violet-400/15",
    slot: "border-violet-400/60 text-violet-500",
    vars: tint("var(--color-violet-500)"),
  },
  {
    // Peach
    swatch: "bg-orange-300",
    row: "border-orange-300 bg-orange-300/20",
    slot: "border-orange-300/70 text-orange-500",
    vars: tint("var(--color-orange-500)"),
  },
  {
    // Teal
    swatch: "bg-teal-500",
    row: "border-teal-500 bg-teal-500/10",
    slot: "border-teal-500/50 text-teal-600",
    vars: tint("var(--color-teal-600)"),
  },
];

export function supersetColor(index: number) {
  return SUPERSET_COLORS[index % SUPERSET_COLORS.length];
}
