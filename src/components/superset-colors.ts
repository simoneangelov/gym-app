import type { CSSProperties } from "react";

/**
 * Each exercise in a superset gets its own color: a tinted strip with a colored edge behind
 * each of its sets, and the text inside tinted to match (via --set-ink / --set-muted, which
 * SetRow reads), so a blue strip has blue text rather than the theme's. The tints mix the hue
 * with the theme's own text colors, so they read on every theme. The first is the accent,
 * which the theme's text already suits.
 */
const tint = (hue: string): CSSProperties =>
  ({
    "--set-ink": `color-mix(in oklab, ${hue} 45%, var(--color-zinc-100))`,
    "--set-muted": `color-mix(in oklab, ${hue} 75%, var(--color-zinc-500))`,
  }) as CSSProperties;

export const SUPERSET_COLORS = [
  { swatch: "bg-accent", row: "border-accent bg-accent/10", slot: "border-accent/50 text-accent", vars: undefined },
  {
    swatch: "bg-sky-500",
    row: "border-sky-500 bg-sky-500/10",
    slot: "border-sky-500/50 text-sky-500",
    vars: tint("var(--color-sky-500)"),
  },
  {
    swatch: "bg-violet-500",
    row: "border-violet-500 bg-violet-500/10",
    slot: "border-violet-500/50 text-violet-500",
    vars: tint("var(--color-violet-500)"),
  },
  {
    swatch: "bg-orange-500",
    row: "border-orange-500 bg-orange-500/10",
    slot: "border-orange-500/50 text-orange-500",
    vars: tint("var(--color-orange-500)"),
  },
];

export function supersetColor(index: number) {
  return SUPERSET_COLORS[index % SUPERSET_COLORS.length];
}
