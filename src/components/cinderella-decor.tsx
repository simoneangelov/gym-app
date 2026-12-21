/**
 * Cinderella theme decorations (key "cinderella"), shown only with data-theme="cinderella" (see
 * .cin-only in globals.css): a fan theme with a fairytale ball feel. A glass slipper in place of
 * the header emoji, a trail of fairy-dust sparkles under the header, a pumpkin coach and a clock
 * about to strike midnight on the big accent cards, and faint slippers, clocks, crowns and
 * sparkles behind the page. All drawings are original (no film logos or character likenesses).
 * Only the card's sparkles twinkle, and not with reduced motion.
 *
 * Colors come from --cin-* variables so the art matches the palette in globals.css.
 */

/** A four-pointed sparkle centered on (x, y). */
function Sparkle({ x, y, r, fill = "var(--cin-sparkle)", className }: { x: number; y: number; r: number; fill?: string; className?: string }) {
  const k = r * 0.22;
  return (
    <path
      className={className}
      d={`M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r} Z`}
      fill={fill}
    />
  );
}

/** A glass high-heeled slipper seen from the side, toe to the left. Drawn in a 64 x 40 box. */
function SlipperShape({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* The shoe: pointed toe, low vamp, high heel cup, slim heel. */}
      <path
        d="M3 31 C3 27 8 25 14 24 C22 22 28 17 34 15 C40 13 46 10 51 7 C55 5 58 8 57 13 L55 24 L53 37 L49 37 L49 27 C44 27 38 30 32 33 C24 36 12 37 6 35 C4 34 3 33 3 31 Z"
        fill="var(--cin-glass)"
        fillOpacity="0.85"
        stroke="var(--cin-glass-deep)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Opening of the shoe. */}
      <path d="M16 24 C24 23 32 19 38 17 C44 15 49 14 54 15" fill="none" stroke="var(--cin-glass-deep)" strokeWidth="1.1" strokeLinecap="round" />
      {/* Glassy highlights. */}
      <path d="M9 29 C16 28 24 26 30 23" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
      <path d="M53 18 L51.5 32" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
    </g>
  );
}

/** A glass slipper with a sparkle, for the header and small spots. */
export function GlassSlipper({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 44" className={className}>
      <SlipperShape y={4} />
      <Sparkle x={52} y={6} r={6} fill="var(--cin-gold)" />
      <Sparkle x={8} y={14} r={3.5} fill="var(--cin-glass-deep)" />
    </svg>
  );
}

/** Small glass slipper in the header, in place of the account's emoji. */
export function HeaderSlipper() {
  return (
    <span className="cin-only shrink-0">
      <GlassSlipper className="h-8 w-9" />
    </span>
  );
}

/** A trail of fairy dust (sparkles and specks) under the header. */
export function FairyDust() {
  return (
    <div aria-hidden className="cin-only cin-dust pointer-events-none absolute inset-x-0 top-full h-3.5">
      <svg className="h-full w-full" preserveAspectRatio="none">
        <defs>
          <pattern id="cin-dust" width="64" height="14" patternUnits="userSpaceOnUse">
            <path d="M0 6 C16 10 32 10 48 6 C54 4.5 60 4.5 64 6" fill="none" stroke="var(--cin-silver-deep)" strokeWidth="0.8" strokeDasharray="1.5 3" />
            <Sparkle x={10} y={7} r={4} fill="var(--cin-gold)" />
            <circle cx="21" cy="10" r="1.1" fill="var(--cin-glass-deep)" />
            <Sparkle x={32} y={5} r={3} fill="var(--cin-glass-deep)" />
            <circle cx="42" cy="9" r="1.3" fill="var(--cin-gold)" />
            <Sparkle x={53} y={8} r={3.4} fill="var(--cin-silver-deep)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cin-dust)" />
      </svg>
    </div>
  );
}

/** A clock face with roman-style ticks, hands at one minute to midnight. Centered on (x, y). */
function MidnightClock({ x, y, r }: { x: number; y: number; r: number }) {
  const ticks = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 20})`}>
      <circle r="20" fill="var(--cin-gold)" />
      <circle r="17" fill="var(--cin-face)" stroke="var(--cin-gold-deep)" strokeWidth="1" />
      {ticks.map((a) => (
        <line
          key={a}
          x1="0"
          y1={a % 90 === 0 ? -15.5 : -15}
          x2="0"
          y2={a % 90 === 0 ? -11 : -13}
          stroke="var(--cin-night)"
          strokeWidth={a % 90 === 0 ? 1.8 : 1.1}
          strokeLinecap="round"
          transform={`rotate(${a})`}
        />
      ))}
      {/* Hour hand nearly on twelve, minute hand a breath before it. */}
      <line x1="0" y1="1.5" x2="0" y2="-8.5" stroke="var(--cin-night)" strokeWidth="2" strokeLinecap="round" transform="rotate(-1)" />
      <line x1="0" y1="2" x2="0" y2="-13" stroke="var(--cin-night)" strokeWidth="1.3" strokeLinecap="round" transform="rotate(-6)" />
      <circle r="1.6" fill="var(--cin-gold-deep)" />
    </g>
  );
}

/** A wheel with gold spokes. */
function Wheel({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="none" stroke="var(--cin-gold)" strokeWidth={r * 0.2} />
      {[0, 45, 90, 135].map((a) => (
        <line key={a} x1={-r} y1="0" x2={r} y2="0" stroke="var(--cin-gold)" strokeWidth={r * 0.1} transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.22} fill="var(--cin-gold-deep)" />
    </g>
  );
}

/**
 * A pumpkin coach: a ribbed pumpkin with an arched window, gold scrollwork, a curly stem on top
 * and four gold wheels. Viewbox 120 x 104.
 */
export function PumpkinCoach({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 104" className={className}>
      {/* Undercarriage. */}
      <path d="M20 82 C40 90 80 90 100 82" fill="none" stroke="var(--cin-gold-deep)" strokeWidth="3" strokeLinecap="round" />
      {/* Back wheels peeking out behind. */}
      <Wheel x={30} y={84} r={11} />
      <Wheel x={92} y={84} r={11} />
      {/* The pumpkin. */}
      <path
        d="M60 22 C82 18 104 32 106 54 C108 74 92 86 60 86 C28 86 12 74 14 54 C16 32 38 18 60 22 Z"
        fill="var(--cin-pumpkin)"
      />
      <g fill="none" stroke="var(--cin-pumpkin-deep)" strokeWidth="1.8" strokeLinecap="round" opacity="0.75">
        <path d="M60 23 C48 36 46 70 58 85" />
        <path d="M60 23 C72 36 74 70 62 85" />
        <path d="M44 26 C30 40 30 70 40 83" />
        <path d="M76 26 C90 40 90 70 80 83" />
      </g>
      {/* Arched window with a pale glow and a curtain swag. */}
      <path d="M48 66 L48 50 C48 40 72 40 72 50 L72 66 Z" fill="var(--cin-window)" stroke="var(--cin-gold)" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M49 49 C54 55 66 55 71 49" fill="none" stroke="var(--cin-glass-deep)" strokeWidth="1.6" />
      <line x1="60" y1="42" x2="60" y2="66" stroke="var(--cin-gold)" strokeWidth="1.4" />
      {/* Gold scrollwork curling over the top. */}
      <g fill="none" stroke="var(--cin-gold)" strokeWidth="2" strokeLinecap="round">
        <path d="M40 30 C34 24 38 16 44 18 C48 19 47 24 44 24" />
        <path d="M80 30 C86 24 82 16 76 18 C72 19 73 24 76 24" />
        <path d="M22 60 C16 58 14 50 20 48" />
        <path d="M98 60 C104 58 106 50 100 48" />
      </g>
      {/* The pumpkin's stem, curled like a finial. */}
      <path d="M58 23 C57 16 58 10 62 6 C66 3 70 6 67 9" fill="none" stroke="var(--cin-stem)" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M62 14 C68 10 74 12 74 16 C70 17 66 16 62 14 Z" fill="var(--cin-stem)" />
      {/* Front wheels. */}
      <Wheel x={36} y={88} r={13} />
      <Wheel x={86} y={88} r={13} />
    </svg>
  );
}

/**
 * For the big accent cards (Today's workout, the live banner, the visitor comment box): a pumpkin
 * coach in the bottom-right corner, a clock about to strike midnight above it, and a few
 * twinkling sparkles. The card must be relative and overflow-hidden.
 */
export function CardCinderella() {
  return (
    <span aria-hidden className="cin-only pointer-events-none absolute inset-0">
      <PumpkinCoach className="absolute -bottom-6 right-[22%] w-[5.5rem] rotate-[-4deg] opacity-95" />
      <svg viewBox="0 0 100 60" className="absolute top-2 right-[26%] w-24 overflow-visible">
        <MidnightClock x={70} y={16} r={11} />
        <Sparkle className="cin-twinkle" x={18} y={14} r={5} fill="var(--cin-sparkle)" />
        <Sparkle className="cin-twinkle cin-twinkle-2" x={42} y={40} r={3.5} fill="var(--cin-gold)" />
        <Sparkle className="cin-twinkle cin-twinkle-3" x={94} y={44} r={4} fill="var(--cin-sparkle)" />
      </svg>
    </span>
  );
}

/** A little crown with jeweled points. Drawn around (x, y). */
function Crown({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-12 6 L-14 -6 L-6 0 L0 -10 L6 0 L14 -6 L12 6 Z" fill="var(--cin-silver)" stroke="var(--cin-silver-deep)" strokeWidth="1" strokeLinejoin="round" />
      <circle cx="0" cy="-10" r="2" fill="var(--cin-glass-deep)" />
      <circle cx="-14" cy="-6" r="1.6" fill="var(--cin-glass-deep)" />
      <circle cx="14" cy="-6" r="1.6" fill="var(--cin-glass-deep)" />
    </g>
  );
}

/** Behind the page: faint glass slippers, midnight clocks, crowns and sparkles. */
export function CinderellaBackdrop() {
  return (
    <div aria-hidden className="cin-backdrop">
      <svg className="h-full w-full">
        <defs>
          <pattern id="cin-scatter" width="230" height="250" patternUnits="userSpaceOnUse">
            <SlipperShape x={18} y={22} s={0.9} />
            <MidnightClock x={170} y={64} r={16} />
            <Crown x={70} y={160} s={1} />
            <SlipperShape x={150} y={180} s={0.7} />
            <Sparkle x={120} y={28} r={7} fill="var(--cin-glass-deep)" />
            <Sparkle x={36} y={110} r={5} fill="var(--cin-gold)" />
            <Sparkle x={208} y={140} r={5} fill="var(--cin-glass-deep)" />
            <Sparkle x={110} y={230} r={6} fill="var(--cin-gold)" />
            <circle cx="96" cy="92" r="2" fill="var(--cin-glass-deep)" />
            <circle cx="20" cy="214" r="2.4" fill="var(--cin-gold)" />
            <circle cx="214" cy="226" r="1.8" fill="var(--cin-glass-deep)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cin-scatter)" />
      </svg>
    </div>
  );
}
