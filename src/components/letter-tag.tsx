/**
 * A superset exercise's letter (A, B, C…), on its name and on each of its sets, each letter
 * styled differently so the rows of a round are easy to tell apart at a glance.
 */
const STYLES = [
  "bg-accent text-zinc-950",
  "bg-accent/15 text-accent",
  "border border-accent text-accent",
  "bg-zinc-800 text-zinc-300",
];

/** `empty`: a dashed outline, for a slot where that exercise's set hasn't been logged yet. */
export function LetterTag({ index, empty = false }: { index: number; empty?: boolean }) {
  return (
    <span
      aria-label={`Exercise ${String.fromCharCode(65 + index)}`}
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-bold ${
        empty ? "border border-dashed border-zinc-600 text-zinc-500" : STYLES[Math.min(index, STYLES.length - 1)]
      }`}
    >
      {String.fromCharCode(65 + index)}
    </span>
  );
}
