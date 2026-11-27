/**
 * The Barbie theme's monogram: the name's first letter in Lobster as a glossy sticker. A pink
 * outer ring, a white outline, the hot-pink letter, a shine across its top half, a curly
 * flourish off its tail, a slight tilt and a little sparkle. Original artwork (a standard
 * script font and our own swirl, not a brand logo).
 * Layers are stacked in one grid cell so they line up exactly.
 */
export function Monogram({ letter, size = 32, sparkle = true }: { letter: string; size?: number; sparkle?: boolean }) {
  const layer = "col-start-1 row-start-1 px-[0.14em] leading-none";
  return (
    <span
      aria-hidden
      className="relative inline-grid shrink-0 -rotate-6 font-monogram"
      style={{ fontSize: size }}
    >
      {/* Pink outer ring */}
      <span className={`${layer} text-accent [-webkit-text-stroke:0.36em_var(--color-accent)] [paint-order:stroke_fill]`}>
        {letter}
      </span>
      {/* White outline and the letter */}
      <span className={`${layer} text-accent [-webkit-text-stroke:0.2em_#fff] [paint-order:stroke_fill]`}>{letter}</span>
      {/* Shine */}
      <span
        className={`${layer} bg-[linear-gradient(to_bottom,rgb(255_255_255/0.7),rgb(255_255_255/0)_50%)] bg-clip-text text-transparent`}
      >
        {letter}
      </span>
      {/* A curly flourish off the bottom of the letter, in the same ring / outline / pink layers. */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        strokeLinecap="round"
        className="pointer-events-none absolute bottom-[0.02em] left-[-0.16em] h-[0.5em] w-[0.5em]"
      >
        {[
          ["var(--color-accent)", 7.5],
          ["#fff", 4.5],
          ["var(--color-accent)", 2],
        ].map(([color, width], i) => (
          <path
            key={i}
            d="M21 9.5C15 7 7.5 8.5 5 13.5c-2 4 1.5 7.5 5 6.5 3-.9 3.2-4.6.8-5.4-1.8-.6-3.2 1-2.3 2.4"
            stroke={color as string}
            strokeWidth={width as number}
          />
        ))}
      </svg>
      {sparkle && (
        <svg
          viewBox="0 0 24 24"
          fill="#fff"
          className="absolute -top-[0.08em] -right-[0.18em] h-[0.34em] w-[0.34em] drop-shadow-[0_0_1px_var(--color-accent)]"
        >
          <path d="M12 1.5c.6 4.8 2.7 7.9 9 9.6v1.8c-6.3 1.7-8.4 4.8-9 9.6h-.1c-.6-4.8-2.7-7.9-9-9.6v-1.8c6.3-1.7 8.4-4.8 9-9.6z" />
        </svg>
      )}
    </span>
  );
}
