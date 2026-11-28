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

// White Christmas also gets bigger ❄ flakes, mixed in with the dots.
const GLYPHS = Array.from({ length: 14 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin((i + 41) * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    left: r(1) * 100,
    size: 11 + r(2) * 9,
    duration: 12 + r(3) * 10,
    delay: -r(4) * 22,
    drift: (r(5) - 0.5) * 90,
    opacity: 0.45 + r(6) * 0.45,
  };
});

export function Snow() {
  return (
    <div aria-hidden className="snow pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {GLYPHS.map((g, i) => (
        <span
          key={`g${i}`}
          className="snowflake-glyph"
          style={
            {
              left: `${g.left}%`,
              fontSize: g.size,
              opacity: g.opacity,
              animationDuration: `${g.duration}s`,
              animationDelay: `${g.delay}s`,
              "--drift": `${g.drift}px`,
            } as React.CSSProperties
          }
        >
          ❄
        </span>
      ))}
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
