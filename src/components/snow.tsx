/**
 * Falling snow for the Christmas themes: a fixed layer of small flakes drifting down over the
 * page. Hidden by CSS unless data-theme is "christmas" or "white-christmas" (and for reduced motion); it
 * never takes taps. Flake sizes and timings come from a fixed hash, not Math.random, so
 * server and browser render the same thing.
 */
const FLAKES = Array.from({ length: 36 }, (_, i) => {
  // A classic shader-style hash: deterministic but well scattered.
  const r = (n: number) => {
    const x = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    left: r(1) * 100,
    size: 2 + r(2) * 4,
    duration: 9 + r(3) * 10,
    delay: -r(4) * 19,
    drift: (r(5) - 0.5) * 80,
    opacity: 0.35 + r(6) * 0.5,
  };
});

export function Snow() {
  return (
    <div aria-hidden className="snow pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
