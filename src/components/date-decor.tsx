/**
 * Date Night theme decorations (key "date"), shown only with data-theme="date" (see .date-only
 * in globals.css): two hearts in place of the header emoji, a garland of little hearts under the
 * header, clinking wine glasses, a rose and a candle on the big rose cards, and a candlelit
 * burgundy backdrop scattered with faint hearts and petals. All drawings are original. Only the
 * candle flames flicker, gently, and they stay still with reduced motion.
 */

const HEART = "M12 21 C5 15 1 11 1 6.5 C1 3 3.7 1 6.7 1 C9 1 11 2.3 12 4.2 C13 2.3 15 1 17.3 1 C20.3 1 23 3 23 6.5 C23 11 19 15 12 21 Z";

export function Heart({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 22" className={className} fill="currentColor">
      <path d={HEART} />
    </svg>
  );
}

/** A wine glass with wine in it: an outlined bowl, the wine filled, a stem and a foot. */
function WineGlass({ x = 0, y = 0, rotate = 0 }: { x?: number; y?: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate} 15 32)`}>
      <path d="M4 2 H26 C27 14 25 26 15 30 C5 26 3 14 4 2 Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M4.6 13 H25.4 C24.8 21 21.5 27 15 29 C8.5 27 5.2 21 4.6 13 Z" />
      <rect x="13.9" y="29" width="2.2" height="24" rx="1" />
      <ellipse cx="15" cy="55" rx="9" ry="2.6" />
    </g>
  );
}

/** Two glasses tipped toward each other, rims touching, with a little sparkle where they clink. */
export function ClinkingGlasses({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 80 70" className={className} fill="currentColor">
      <WineGlass x={8} y={8} rotate={-14} />
      <WineGlass x={42} y={8} rotate={14} />
      {/* Sparkle above the clink. */}
      <path d="M40 0 L41.4 4.6 L46 6 L41.4 7.4 L40 12 L38.6 7.4 L34 6 L38.6 4.6 Z" />
      <circle cx="31" cy="3" r="1.3" />
      <circle cx="50" cy="2.5" r="1" />
    </svg>
  );
}

/** A long-stemmed rose: a cupped bloom with a swirl, a thorny stem and two leaves. */
export function Rose({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 32 70" className={className} fill="currentColor">
      <path d="M5 14 C3 6 9 1.5 16 3.5 C23 1.5 29 6 27 14 C25.5 20.5 21 23 16 23 C11 23 6.5 20.5 5 14 Z" />
      <path d="M5 9 C2 7 2 3 4 1.5 C6 4 7 6 8.5 7 Z" />
      <path d="M27 9 C30 7 30 3 28 1.5 C26 4 25 6 23.5 7 Z" />
      {/* The petals' swirl, cut out of the bloom. */}
      <path
        d="M11 11 C12 6 20 6 21 10.5 C22 15 15 16.5 13.8 12.8 C13 10.5 16 9.6 17.4 11.2 M8 15 C10 19.5 22 19.5 24 15"
        fill="none"
        stroke="var(--color-accent)"
        strokeOpacity="0.9"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M16 22 C16.5 34 15 44 16 68" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 38 C10 32 5 34 3.5 37.5 C8 39.5 12.5 39.5 16 38 Z" />
      <path d="M16 48 C22 42 27 44 28.5 47.5 C24 49.5 19.5 49.5 16 48 Z" />
      <path d="M15.6 30 L13.6 28.6 L15.8 28.4 Z M16.2 56 L18.4 54.8 L16.4 54.2 Z" />
    </svg>
  );
}

/** A pillar candle with a flame and a soft halo; the flame flickers (see .date-flame). */
export function Candle({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 56" className={className} fill="currentColor">
      <circle cx="12" cy="11" r="10" opacity="0.18" />
      <path className="date-flame" d="M12 2 C15 7 17 10.5 15.2 13.8 C14 16 10 16 8.8 13.8 C7 10.5 9 7 12 2 Z" />
      <rect x="11.3" y="15" width="1.4" height="4" rx="0.6" />
      <path d="M5 21 C5 19.6 19 19.6 19 21 V54 C19 55.4 5 55.4 5 54 Z" />
      {/* A drip of wax down the side. */}
      <path d="M15 20.5 C15 24 16.5 25 16.5 27 C16.5 28.6 14 28.6 14 27 V20.5 Z" fill="var(--color-accent)" opacity="0.35" />
    </svg>
  );
}

/** In the header, in place of the account's emoji: a rose heart with a little champagne one. */
export function HeaderHearts() {
  return (
    <span className="date-only relative h-7 w-8 shrink-0">
      <Heart className="absolute left-0 top-0.5 h-6 w-6 -rotate-12 text-accent" />
      <Heart className="absolute right-0 bottom-0 h-3.5 w-3.5 rotate-12 text-done" />
    </span>
  );
}

/** A garland of tiny hearts strung under the header. */
export function HeartGarland() {
  return <div aria-hidden className="date-only date-garland pointer-events-none absolute inset-x-0 top-full h-4" />;
}

/**
 * For the big rose cards (Today's workout, the live banner, the visitor comment box): clinking
 * wine glasses with a candle beside them, and a rose leaning in from the right edge. The card
 * must be relative and overflow-hidden.
 */
export function CardDate() {
  return (
    <span aria-hidden className="date-only pointer-events-none absolute inset-0 text-zinc-950">
      <ClinkingGlasses className="absolute right-[30%] -bottom-1 w-24 opacity-20" />
      <Candle className="absolute right-[57%] -bottom-1 h-16 w-7 opacity-15" />
      <Rose className="absolute -right-1 -bottom-3 h-24 w-11 rotate-[-18deg] opacity-20" />
      <Heart className="absolute top-3 right-4 h-4 w-4 rotate-12 opacity-25" />
    </span>
  );
}

/**
 * Behind the page: deep burgundy with a warm candle glow rising from the bottom, and a faint
 * scatter of hearts, rose petals, little glasses and sparkles.
 */
export function DateNightBackdrop() {
  return (
    <div aria-hidden className="date-backdrop">
      <svg className="h-full w-full">
        <defs>
          <pattern id="date-scatter" width="170" height="170" patternUnits="userSpaceOnUse">
            <g fill="#6b2440">
              <svg x="18" y="20" width="20" height="18" viewBox="0 0 24 22">
                <path d={HEART} />
              </svg>
              <svg x="112" y="112" width="15" height="14" viewBox="0 0 24 22">
                <path d={HEART} transform="rotate(14 12 11)" />
              </svg>
            </g>
            {/* Rose petals. */}
            <g fill="#7a2a45">
              <path d="M120 34 C128 26 140 30 138 40 C134 44 124 44 120 34 Z" />
              <path d="M40 124 C44 114 56 114 58 122 C55 130 46 132 40 124 Z" />
            </g>
            {/* A little toast of glasses. */}
            <g fill="#5e2238" transform="translate(68 66) scale(0.36)">
              <WineGlass x={8} y={8} rotate={-14} />
              <WineGlass x={42} y={8} rotate={14} />
            </g>
            {/* Candlelight sparkles. */}
            <g fill="#c99a5b">
              <circle cx="92" cy="18" r="1.4" />
              <circle cx="150" cy="84" r="1.1" />
              <circle cx="14" cy="88" r="1.2" />
              <circle cx="96" cy="150" r="1.4" />
              <path d="M150 140 L151 143 L154 144 L151 145 L150 148 L149 145 L146 144 L149 143 Z" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#date-scatter)" />
      </svg>
    </div>
  );
}
