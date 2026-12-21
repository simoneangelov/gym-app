/**
 * Cinderella theme decorations (key "cinderella"), shown only with data-theme="cinderella" (see
 * .cin-only in globals.css): a fan theme with a fairytale ball feel. A glass slipper in place of
 * the header emoji, a trail of fairy-dust sparkles under the header, a ball gown, a glass
 * slipper and a clock about to strike midnight on the big accent cards, and an iridescent
 * ballroom of faint slippers, gowns, coaches, clocks, crowns and cut crystals with twinkling
 * sparkles behind the page. All drawings are original (no film logos or character likenesses).
 * Sparkles twinkle and a light sweeps the cards, but not with reduced motion.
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
 * A pumpkin coach (drawn into a 120 x 104 box): a ribbed pumpkin with an arched window, gold scrollwork, a curly stem on top
 * and four gold wheels.
 */
function CoachShape() {
  return (
    <g>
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
    </g>
  );
}

/**
 * A ball gown on an invisible form: a fitted, off-the-shoulder bodice and a huge, layered
 * crystal-blue skirt with a sheer overskirt and scattered sparkles. Viewbox 100 x 120.
 */
function BallGownShape({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-skirt`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4faff" />
          <stop offset="0.45" stopColor="var(--cin-glass)" />
          <stop offset="1" stopColor="var(--cin-glass-deep)" />
        </linearGradient>
        <linearGradient id={`${id}-sheer`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.15" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      {/* Underskirt: a wide, swirling bell. */}
      <path
        d="M42 46 C30 60 14 78 4 108 C18 116 34 118 50 118 C66 118 82 116 96 108 C86 78 70 60 58 46 Z"
        fill={`url(#${id}-skirt)`}
      />
      {/* Folds in the skirt. */}
      <g fill="none" stroke="var(--cin-glass-deep)" strokeWidth="1.2" strokeLinecap="round" opacity="0.55">
        <path d="M46 50 C40 70 30 92 22 114" />
        <path d="M50 50 C49 72 46 96 44 117" />
        <path d="M54 50 C60 70 70 92 78 114" />
      </g>
      {/* Sheer overskirt, gathered at the waist and swept to the sides. */}
      <path d="M42 46 C26 60 20 80 10 100 C26 92 38 70 50 52 C62 70 74 92 90 100 C80 80 74 60 58 46 Z" fill={`url(#${id}-sheer)`} />
      {/* Bodice. */}
      <path d="M40 24 C44 22 56 22 60 24 L58 36 C57 41 56 45 57 48 L43 48 C44 45 43 41 42 36 Z" fill="var(--cin-glass)" stroke="var(--cin-glass-deep)" strokeWidth="1" />
      {/* Off-the-shoulder sleeves, puffed. */}
      <ellipse cx="38" cy="26" rx="6" ry="3.6" fill="#f4faff" stroke="var(--cin-glass-deep)" strokeWidth="0.8" />
      <ellipse cx="62" cy="26" rx="6" ry="3.6" fill="#f4faff" stroke="var(--cin-glass-deep)" strokeWidth="0.8" />
      {/* A ribbon at the waist and a choker on the stand. */}
      <path d="M42 47 C46 49 54 49 58 47" fill="none" stroke="var(--cin-silver-deep)" strokeWidth="2" strokeLinecap="round" />
      <path d="M46 14 C46 10 54 10 54 14 L52 22 L48 22 Z" fill="var(--cin-silver)" opacity="0.7" />
      <circle cx="50" cy="12" r="1.6" fill="var(--cin-glass-deep)" />
      {/* Crystals sewn into the skirt. */}
      <Sparkle x={30} y={88} r={3.2} fill="#ffffff" />
      <Sparkle x={62} y={78} r={2.6} fill="#ffffff" />
      <Sparkle x={72} y={104} r={3.4} fill="#ffffff" />
      <Sparkle x={44} y={104} r={2.4} fill="#ffffff" />
      <circle cx="38" cy="70" r="0.9" fill="#ffffff" />
      <circle cx="56" cy="96" r="1" fill="#ffffff" />
      <circle cx="20" cy="104" r="0.9" fill="#ffffff" />
    </g>
  );
}

export function BallGown({ className = "", id = "cin-gown" }: { className?: string; id?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 120" className={className}>
      <BallGownShape id={id} />
    </svg>
  );
}

/**
 * For the big accent cards (Today's workout, the live banner, the visitor comment box): a ball
 * gown in the bottom-right corner, a glass slipper at its hem, a clock about to strike midnight,
 * twinkling sparkles, and a band of light sweeping across the card now and then. The card must
 * be relative and overflow-hidden.
 */
export function CardCinderella() {
  return (
    <span aria-hidden className="cin-only pointer-events-none absolute inset-0">
      <span className="cin-sheen" />
      <BallGown id="cin-card-gown" className="absolute -bottom-3 right-[23%] w-20 drop-shadow-[0_0_10px_rgb(214_235_253_/_0.55)]" />
      <svg viewBox="0 0 64 44" className="absolute bottom-1 right-[19%] w-8 drop-shadow-[0_0_6px_rgb(255_255_255_/_0.6)]">
        <SlipperShape y={4} />
      </svg>
      <svg viewBox="0 0 100 60" className="absolute top-2 right-[27%] w-24 overflow-visible">
        <MidnightClock x={86} y={14} r={10} />
        <Sparkle className="cin-twinkle" x={14} y={12} r={5} fill="var(--cin-sparkle)" />
        <Sparkle className="cin-twinkle cin-twinkle-2" x={40} y={30} r={3.5} fill="var(--cin-glass)" />
        <Sparkle className="cin-twinkle cin-twinkle-3" x={64} y={6} r={3} fill="var(--cin-sparkle)" />
        <Sparkle className="cin-twinkle cin-twinkle-2" x={104} y={46} r={4} fill="var(--cin-sparkle)" />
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

/** A cut crystal: a faceted diamond outline with light lines across its facets. */
function Crystal({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-10 -4 L-5 -10 L5 -10 L10 -4 L0 12 Z" fill="var(--cin-glass)" fillOpacity="0.7" stroke="var(--cin-glass-deep)" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M-10 -4 L10 -4 M-5 -10 L-3 -4 L0 12 L3 -4 L5 -10" fill="none" stroke="var(--cin-glass-deep)" strokeWidth="0.7" />
    </g>
  );
}

/** Where the twinkling sparkles sit over the page, as % of the screen, with size and delay. */
const STARS: Array<[number, number, number, number]> = [
  [8, 14, 9, 0],
  [86, 10, 12, 1.1],
  [22, 38, 7, 2.2],
  [92, 34, 8, 0.6],
  [6, 62, 10, 1.7],
  [78, 58, 7, 2.8],
  [40, 80, 9, 0.3],
  [94, 84, 11, 1.4],
  [16, 92, 7, 2.4],
  [60, 24, 6, 3.1],
];

/**
 * Behind the page: an iridescent ballroom (gradients in globals.css), faint glass slippers, ball
 * gowns, pumpkin coaches, midnight clocks, crowns and cut crystals, plus sparkles that twinkle.
 */
export function CinderellaBackdrop() {
  return (
    <div aria-hidden className="cin-backdrop">
      <svg className="cin-scatter h-full w-full">
        <defs>
          <pattern id="cin-scatter" width="260" height="300" patternUnits="userSpaceOnUse">
            <SlipperShape x={14} y={20} s={0.9} />
            <MidnightClock x={200} y={60} r={15} />
            <Crown x={70} y={150} s={0.9} />
            <Crystal x={130} y={34} s={1} />
            <Crystal x={232} y={170} s={0.8} />
            <Crystal x={28} y={256} s={0.7} />
            <svg x="120" y="96" width="62" height="74" viewBox="0 0 100 120">
              <BallGownShape id="cin-bg-gown" />
            </svg>
            <svg x="150" y="220" width="70" height="60" viewBox="0 0 120 104" opacity="0.8">
              <CoachShape />
            </svg>
            <SlipperShape x={40} y={196} s={0.6} />
            <Sparkle x={100} y={80} r={6} fill="var(--cin-glass-deep)" />
            <Sparkle x={36} y={110} r={5} fill="var(--cin-gold)" />
            <Sparkle x={240} y={120} r={5} fill="var(--cin-glass-deep)" />
            <Sparkle x={110} y={276} r={6} fill="var(--cin-gold)" />
            <circle cx="96" cy="200" r="2" fill="var(--cin-glass-deep)" />
            <circle cx="250" cy="270" r="1.8" fill="var(--cin-glass-deep)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cin-scatter)" />
      </svg>
      <div className="cin-stars">
        {STARS.map(([x, y, size, delay], i) => (
          <svg
            key={i}
            viewBox="-10 -10 20 20"
            className="cin-twinkle absolute"
            style={{ left: `${x}%`, top: `${y}%`, width: size * 2, height: size * 2, animationDelay: `-${delay}s` }}
          >
            <Sparkle x={0} y={0} r={9} fill={i % 3 === 0 ? "var(--cin-gold)" : "#ffffff"} />
          </svg>
        ))}
      </div>
    </div>
  );
}
