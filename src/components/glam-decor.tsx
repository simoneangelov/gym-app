/**
 * Getting Ready theme decorations (key "glam"), shown only with data-theme="glam" (see
 * .glam-only in globals.css): a lipstick in place of the header emoji, a strip of vanity bulbs
 * under the header, a bulb-lit vanity mirror with a lipstick, perfume bottle and makeup brush on
 * the big lipstick-rose cards, and a faint scatter of beauty things (lipsticks, brushes,
 * compacts, hair dryers, curling irons, perfume, kisses and sparkles) behind the page. All
 * drawings are original and generic (no brand bottles or logos). Only the mirror bulbs twinkle,
 * and they stay still with reduced motion.
 */

/** A lipstick: a slanted bullet rising out of a tube. viewBox 0 0 20 48. */
function LipstickShapes({ tube = "currentColor", bullet = "currentColor" }: { tube?: string; bullet?: string }) {
  return (
    <>
      <path d="M5.5 17 V8.4 Q5.5 6.6 7.2 5.7 L12.6 2.4 Q14.5 1.3 14.5 3.5 V17 Z" fill={bullet} />
      <rect x="5" y="16" width="10" height="9" rx="0.8" fill={tube} opacity="0.8" />
      <rect x="2" y="24" width="16" height="4" rx="1" fill={tube} />
      <rect x="3" y="27.5" width="14" height="20.5" rx="1.6" fill={tube} />
    </>
  );
}

/** A fluffy makeup brush, tip up. viewBox 0 0 16 64. */
function BrushShapes() {
  return (
    <>
      <path d="M8 0 C15.5 3 16.5 14 12.6 22 L3.4 22 C-0.5 14 0.5 3 8 0 Z" />
      <rect x="3.8" y="21.5" width="8.4" height="9" rx="1" />
      <path d="M4.6 31 L11.4 31 L9.8 61.5 Q8 64 6.2 61.5 Z" />
    </>
  );
}

/** A round powder compact with a pressed-powder pan. viewBox 0 0 48 48. */
function CompactShapes() {
  return (
    <>
      <circle cx="24" cy="24" r="22" />
      <circle cx="24" cy="24" r="15.5" fill="none" stroke="var(--glam-cut, var(--color-bg))" strokeOpacity="0.55" strokeWidth="2" />
      <path d="M24 16.5 L25.6 22.4 L31.5 24 L25.6 25.6 L24 31.5 L22.4 25.6 L16.5 24 L22.4 22.4 Z" fill="var(--glam-cut, var(--color-bg))" fillOpacity="0.55" />
    </>
  );
}

/** A hair dryer facing right, with its handle and a curl of cord. viewBox 0 0 64 60. */
function HairDryerShapes() {
  return (
    <>
      <path d="M17 4 A14 14 0 0 0 17 32 H46 L48 28.5 H57 Q59.5 28.5 59.5 26 V10 Q59.5 7.5 57 7.5 H48 L46 4 Z" />
      <path d="M13 30 H25 L28.5 51 Q29 55 25 55 H20 Q16.5 55 16.3 51.5 Z" />
      <path d="M22 55 C22 59 15 59.5 10 57.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="17" cy="18" r="7" fill="none" stroke="var(--glam-cut, var(--color-bg))" strokeOpacity="0.55" strokeWidth="2" />
      <path d="M36 9 V27 M41 9 V27" stroke="var(--glam-cut, var(--color-bg))" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
    </>
  );
}

/** A curling iron lying flat, barrel to the right, clamp on top. viewBox 0 0 96 20. */
function CurlingIronShapes() {
  return (
    <>
      <rect x="0" y="5" width="34" height="10" rx="5" />
      <rect x="33" y="3.5" width="4.5" height="13" rx="1" />
      <rect x="37" y="6.5" width="52" height="7" rx="3.5" />
      <rect x="41" y="2.6" width="44" height="3" rx="1.5" />
      <path d="M41.5 3 L33.5 0.4 L32.8 2.2 L40.5 5.4 Z" />
      <circle cx="90.5" cy="10" r="3.5" />
    </>
  );
}

/** A faceted perfume bottle with a squeeze-bulb atomizer. viewBox 0 0 48 56. */
function PerfumeShapes() {
  return (
    <>
      <path d="M9 22 H31 L36 28 V49 Q36 54 31 54 H9 Q4 54 4 49 V28 Z" />
      <rect x="15.5" y="16" width="9" height="7" rx="1" />
      <rect x="12.5" y="8" width="15" height="9" rx="2" />
      <path d="M27 12 C33 12 35 10.5 37 8.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="41" cy="6.5" rx="5.5" ry="5" />
      <path d="M11 32 L29 32 M11 44 L29 44" stroke="var(--glam-cut, var(--color-bg))" strokeOpacity="0.45" strokeWidth="1.4" />
    </>
  );
}

/** A kiss mark: two lips with a soft parting line. viewBox 0 0 40 24. */
function KissShapes() {
  return (
    <>
      <path d="M2 11.5 C8 4 14 1.5 20 6.5 C26 1.5 32 4 38 11.5 C30 13 10 13 2 11.5 Z" />
      <path d="M2 12.6 C10 15 30 15 38 12.6 C33 21.5 26 23.5 20 23.5 C14 23.5 7 21.5 2 12.6 Z" />
    </>
  );
}

/** A four-point sparkle. viewBox 0 0 20 20. */
function SparkleShape() {
  return <path d="M10 0 C10.8 6 14 9.2 20 10 C14 10.8 10.8 14 10 20 C9.2 14 6 10.8 0 10 C6 9.2 9.2 6 10 0 Z" />;
}

/** Small lipstick in the header, in place of the account's emoji: gold tube, lipstick-rose bullet. */
export function HeaderLipstick() {
  return (
    <span className="glam-only shrink-0">
      <svg aria-hidden viewBox="0 0 20 48" className="h-7 w-3 rotate-[14deg]">
        <LipstickShapes tube="#c99a6e" bullet="var(--color-accent)" />
        <rect x="4.5" y="29" width="1.6" height="17" rx="0.8" fill="#fff3e6" opacity="0.6" />
      </svg>
    </span>
  );
}

/** A rose-gold bar of round vanity bulbs, glowing softly, under the header. */
export function VanityBulbs() {
  return (
    <div aria-hidden className="glam-only glam-bulbs pointer-events-none absolute inset-x-0 top-full h-3.5" />
  );
}

/**
 * For the big lipstick-rose cards (Today's workout, the live banner, the visitor comment box): a
 * Hollywood vanity mirror ringed with bulbs on the right, with a lipstick, a perfume bottle and a
 * makeup brush in front of it. The card must be relative and overflow-hidden.
 */
export function CardVanity() {
  // Bulbs around the mirror frame (viewBox 0 0 120 96).
  const bulbs = [
    ...[18, 39, 60, 81, 102].map((x) => [x, 6]),
    ...[28, 50, 72].map((y) => [6, y]),
    ...[28, 50, 72].map((y) => [114, y]),
  ];
  return (
    <span aria-hidden className="glam-only pointer-events-none absolute inset-0 text-zinc-950" style={{ ["--glam-cut" as string]: "var(--color-accent)" }}>
      <svg viewBox="0 0 120 96" className="absolute -right-3 -bottom-4 w-36 opacity-25">
        <rect x="6" y="6" width="108" height="94" rx="8" fill="none" stroke="currentColor" strokeWidth="4" />
        <path d="M24 30 L44 14 M28 44 L60 18" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" />
        {bulbs.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5.2" fill="currentColor" className="glam-bulb" style={{ animationDelay: `${(i % 4) * 0.7}s` }} />
        ))}
      </svg>
      <svg viewBox="0 0 20 48" className="absolute right-[42%] -bottom-1 w-5 rotate-[-10deg] opacity-25" fill="currentColor">
        <LipstickShapes />
      </svg>
      <svg viewBox="0 0 48 56" className="absolute right-[30%] -bottom-1.5 w-11 opacity-20" fill="currentColor">
        <PerfumeShapes />
      </svg>
      <svg viewBox="0 0 16 64" className="absolute right-[6%] -top-3 w-4 rotate-[28deg] opacity-20" fill="currentColor">
        <BrushShapes />
      </svg>
    </span>
  );
}

/**
 * Behind the page: a faint scatter of lipsticks, brushes, compacts, hair dryers, curling irons,
 * perfume, kisses and sparkles in nude, blush and rose gold.
 */
export function GlamBackdrop() {
  return (
    <div aria-hidden className="glam-backdrop">
      <svg className="h-full w-full">
        <defs>
          <pattern id="glam-scatter" width="220" height="220" patternUnits="userSpaceOnUse">
            <g fill="#e3a9a6" style={{ ["--glam-cut" as string]: "#fbeee8" }}>
              <svg x="18" y="14" width="11" height="26" viewBox="0 0 20 48">
                <g transform="rotate(-18 10 24)">
                  <LipstickShapes />
                </g>
              </svg>
              <svg x="150" y="150" width="38" height="24" viewBox="0 0 40 24">
                <KissShapes />
              </svg>
            </g>
            <g fill="#d9b49c" style={{ ["--glam-cut" as string]: "#fbeee8" }}>
              <svg x="74" y="20" width="44" height="40" viewBox="0 0 64 60">
                <HairDryerShapes />
              </svg>
              <svg x="20" y="150" width="30" height="30" viewBox="0 0 48 48">
                <CompactShapes />
              </svg>
            </g>
            <g fill="#ccaab0" style={{ ["--glam-cut" as string]: "#fbeee8" }}>
              <svg x="148" y="34" width="14" height="48" viewBox="0 0 16 64">
                <g transform="rotate(22 8 32)">
                  <BrushShapes />
                </g>
              </svg>
              <svg x="18" y="92" width="80" height="17" viewBox="0 0 96 20">
                <g transform="rotate(-8 48 10)">
                  <CurlingIronShapes />
                </g>
              </svg>
              <svg x="110" y="94" width="30" height="35" viewBox="0 0 48 56">
                <PerfumeShapes />
              </svg>
            </g>
            <g fill="#e6bf8f">
              <svg x="186" y="104" width="12" height="12" viewBox="0 0 20 20">
                <SparkleShape />
              </svg>
              <svg x="62" y="64" width="9" height="9" viewBox="0 0 20 20">
                <SparkleShape />
              </svg>
              <svg x="96" y="186" width="11" height="11" viewBox="0 0 20 20">
                <SparkleShape />
              </svg>
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#glam-scatter)" />
      </svg>
    </div>
  );
}
