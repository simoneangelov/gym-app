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

export function LetterTag({ index }: { index: number }) {
  return (
    <span
      aria-label={`Exercise ${String.fromCharCode(65 + index)}`}
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-bold ${STYLES[Math.min(index, STYLES.length - 1)]}`}
    >
      {String.fromCharCode(65 + index)}
    </span>
  );
}
