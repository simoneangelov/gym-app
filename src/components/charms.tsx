/**
 * Floating charms for the Barbie theme: hearts, sparkles and script "S" monograms drifting
 * up the screen. Hidden by CSS unless data-theme="pink" (and for reduced motion); it never
 * takes taps and only animates transform, like the Christmas snow.
 */
const KINDS = ["heart", "sparkle", "monogram"] as const;

const CHARMS = Array.from({ length: 18 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    kind: KINDS[i % KINDS.length],
    left: r(1) * 100,
    size: 12 + r(2) * 14,
    duration: 14 + r(3) * 14,
    delay: -r(4) * 28,
    drift: (r(5) - 0.5) * 60,
    opacity: 0.18 + r(6) * 0.3,
  };
});

function Heart({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.6 5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.6 4.2 6.9C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

function Sparkle({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 1.5c.6 4.8 2.7 7.9 9 9.6v1.8c-6.3 1.7-8.4 4.8-9 9.6h-.1c-.6-4.8-2.7-7.9-9-9.6v-1.8c6.3-1.7 8.4-4.8 9-9.6z" />
    </svg>
  );
}

export function Charms({ initial = "S" }: { initial?: string }) {
  return (
    <div aria-hidden className="charms pointer-events-none fixed inset-0 z-30 overflow-hidden text-accent">
      {CHARMS.map((c, i) => (
        <span
          key={i}
          className="charm"
          style={
            {
              left: `${c.left}%`,
              opacity: c.opacity,
              animationDuration: `${c.duration}s`,
              animationDelay: `${c.delay}s`,
              "--drift": `${c.drift}px`,
            } as React.CSSProperties
          }
        >
          {c.kind === "heart" ? (
            <Heart size={c.size} />
          ) : c.kind === "sparkle" ? (
            <Sparkle size={c.size} />
          ) : (
            <span className="monogram-sticker font-script leading-none" style={{ fontSize: c.size * 1.4 }}>
              {initial}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
