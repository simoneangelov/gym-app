import { Monogram } from "./monogram";

/**
 * Barbie theme background: the monogram sticker tiled faintly behind everything, rows offset
 * like brickwork and each one tilted a little differently. Static (no animation), hidden by
 * CSS unless data-theme="pink" (see .barbie-pattern in globals.css), and never takes taps.
 */
const ROWS = 12;
const COLS = 5;

export function MonogramPattern({ letter = "S" }: { letter?: string }) {
  return (
    <div aria-hidden className="barbie-pattern pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-[0.13]">
      {Array.from({ length: ROWS }, (_, r) => (
        <div
          key={r}
          className="flex justify-around"
          style={{ height: `${100 / ROWS + 2}vh`, transform: r % 2 ? "translateX(10vw)" : undefined }}
        >
          {Array.from({ length: COLS }, (_, c) => (
            <span key={c} style={{ transform: `rotate(${((r * 7 + c * 13) % 5) * 6 - 12}deg)` }}>
              <Monogram letter={letter} size={34} sparkle={false} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
