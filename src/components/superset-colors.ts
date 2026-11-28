import type { CSSProperties } from "react";

/**
 * Each exercise in a superset gets its own color: a tinted strip with a colored edge behind
 * each of its sets, and the text inside tinted to match (via --set-ink / --set-muted, which
 * SetRow reads), so a lavender strip has lavender text rather than the theme's. The tints mix
 * the hue with the theme's own text colors, so they read on every theme.
 */
const tint = (hue: string): CSSProperties =>
  ({
    "--set-ink": `color-mix(in oklab, ${hue} 45%, var(--color-zinc-100))`,
    "--set-muted": `color-mix(in oklab, ${hue} 75%, var(--color-zinc-500))`,
  }) as CSSProperties;

// The hues themselves are CSS variables (--ss-1…4 in globals.css), so each theme can pick its
// own: berry, lavender, peach and teal by default; red, gold, mint and silver for Christmas;
// red, pine, gold and ice blue for White Christmas.
export const SUPERSET_COLORS = [
  {
    swatch: "bg-(--ss-1)",
    row: "border-(--ss-1) bg-(--ss-1)/12",
    slot: "border-(--ss-1)/50 text-(--set-muted)",
    vars: tint("var(--ss-1)"),
  },
  {
    swatch: "bg-(--ss-2)",
    row: "border-(--ss-2) bg-(--ss-2)/12",
    slot: "border-(--ss-2)/50 text-(--set-muted)",
    vars: tint("var(--ss-2)"),
  },
  {
    swatch: "bg-(--ss-3)",
    row: "border-(--ss-3) bg-(--ss-3)/12",
    slot: "border-(--ss-3)/50 text-(--set-muted)",
    vars: tint("var(--ss-3)"),
  },
  {
    swatch: "bg-(--ss-4)",
    row: "border-(--ss-4) bg-(--ss-4)/12",
    slot: "border-(--ss-4)/50 text-(--set-muted)",
    vars: tint("var(--ss-4)"),
  },
];

export function supersetColor(index: number) {
  return SUPERSET_COLORS[index % SUPERSET_COLORS.length];
}
