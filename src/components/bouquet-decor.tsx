/**
 * Bouquet theme decorations (key "bouquet"), shown only with data-theme="bouquet" (see
 * .bouquet-only in globals.css): an upscale florist's bouquet. A garden rose in place of the
 * header emoji, a eucalyptus garland under the header, a hand-tied bouquet of peonies, garden
 * roses and ranunculus wrapped in kraft paper and tissue with a satin bow on the big accent
 * cards, and faint scattered blooms, eucalyptus and petals behind the page. All drawings are
 * original. Nothing moves.
 *
 * Colors come from --bq-* variables so the art matches the palette in globals.css.
 */

/** A garden rose seen from above: rings of cupped petals spiralling into a tight center. */
function GardenRose({ x, y, r, tone = "rose" }: { x: number; y: number; r: number; tone?: "rose" | "blush" | "cream" }) {
  const fill = `var(--bq-${tone})`;
  const deep = `var(--bq-${tone}-deep)`;
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 20})`}>
      {/* Outer petals: five soft scallops. */}
      <path
        d="M0 -20 C9 -21 16 -15 18 -7 C22 1 18 11 11 16 C4 21 -6 21 -12 16 C-19 11 -21 1 -18 -7 C-15 -15 -9 -20 0 -20 Z"
        fill={fill}
      />
      <g fill="none" stroke={deep} strokeWidth="1.4" strokeLinecap="round" opacity="0.75">
        <path d="M-14 -4 C-12 -13 -3 -17 5 -15" />
        <path d="M14 -3 C15 6 9 13 0 14" />
        <path d="M-12 8 C-8 14 -2 15 3 14" />
      </g>
      {/* Middle ring. */}
      <path d="M0 -12 C7 -12 12 -7 12 0 C12 7 6 11 0 11 C-7 11 -11 6 -11 0 C-11 -7 -7 -12 0 -12 Z" fill={deep} opacity="0.35" />
      <g fill="none" stroke={deep} strokeWidth="1.5" strokeLinecap="round">
        <path d="M-8 -3 C-6 -10 4 -11 8 -5" />
        <path d="M8 2 C6 8 -2 9 -6 5" />
        {/* The tight spiral at the heart of the bloom. */}
        <path d="M-1 -5 C4 -6 6 -1 3 2 C0 5 -4 2 -3 -1 C-2 -3 1 -3 1 -1" />
      </g>
    </g>
  );
}

/** A peony: a big ruffled pom of petals with a few loose ones around the edge. */
function Peony({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 24})`}>
      <path
        d="M-22 2 C-25 -8 -17 -15 -11 -13 C-11 -22 -2 -25 3 -20 C8 -26 18 -22 17 -14 C25 -14 27 -4 21 1 C27 8 21 18 13 16 C12 24 1 26 -3 19 C-9 25 -19 20 -17 12 C-25 12 -27 4 -22 2 Z"
        fill="var(--bq-blush)"
      />
      <g fill="none" stroke="var(--bq-blush-deep)" strokeWidth="1.5" strokeLinecap="round" opacity="0.8">
        <path d="M-16 -3 C-13 -11 -5 -14 1 -12" />
        <path d="M5 -13 C12 -12 16 -6 15 0" />
        <path d="M14 6 C11 12 4 14 -2 13" />
        <path d="M-6 13 C-12 11 -16 6 -16 2" />
      </g>
      {/* Ruffled center. */}
      <path
        d="M-9 -2 C-10 -8 -4 -10 0 -8 C4 -11 10 -7 8 -2 C12 2 8 8 3 7 C0 11 -6 9 -6 5 C-11 5 -12 0 -9 -2 Z"
        fill="var(--bq-blush-deep)"
        opacity="0.45"
      />
      <g fill="none" stroke="var(--bq-blush-deep)" strokeWidth="1.3" strokeLinecap="round">
        <path d="M-5 -3 C-3 -6 2 -6 3 -3" />
        <path d="M-4 2 C-1 4 3 4 5 1" />
        <path d="M-1 -1 C0 0 1 0 1.5 -1" />
      </g>
    </g>
  );
}

/** A ranunculus: tight concentric rings of tissue-thin petals. */
function Ranunculus({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 14})`}>
      <circle r="14" fill="var(--bq-peach)" />
      <g fill="none" stroke="var(--bq-peach-deep)" strokeWidth="1.2" opacity="0.85">
        <circle r="11" />
        <circle r="8" cx="0.5" cy="0.3" />
        <circle r="5" cx="0.8" cy="0.5" />
      </g>
      <circle r="2.4" cx="1" cy="0.6" fill="var(--bq-sage-deep)" />
    </g>
  );
}

/** A sprig of silver-dollar eucalyptus: round leaves alternating along a curved stem. */
function Eucalyptus({ d, leaves }: { d: string; leaves: Array<[number, number, number]> }) {
  return (
    <g>
      <path d={d} fill="none" stroke="var(--bq-sage-deep)" strokeWidth="1.3" strokeLinecap="round" />
      {leaves.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="var(--bq-sage)" stroke="var(--bq-sage-deep)" strokeWidth="0.6" strokeOpacity="0.5" />
      ))}
    </g>
  );
}

/**
 * A hand-tied bouquet: peonies, garden roses and a ranunculus with eucalyptus, wrapped in kraft
 * paper over blush tissue, tied with a satin bow. Viewbox 120 x 150.
 */
export function Bouquet({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 150" className={className}>
      {/* Eucalyptus fanning out behind the blooms. */}
      <Eucalyptus
        d="M58 70 C46 50 30 36 10 30"
        leaves={[
          [16, 27, 5],
          [22, 37, 5.5],
          [30, 32, 5],
          [37, 44, 5.5],
          [44, 40, 4.5],
        ]}
      />
      <Eucalyptus
        d="M62 68 C76 46 92 32 112 26"
        leaves={[
          [106, 22, 5],
          [100, 33, 5.5],
          [92, 28, 5],
          [86, 41, 5],
          [78, 38, 4.5],
        ]}
      />
      <Eucalyptus d="M60 62 C59 40 62 20 66 4" leaves={[[66, 8, 4.5], [59, 16, 4.5], [67, 24, 4.5]]} />
      {/* Blush tissue peeking out of the wrap. */}
      <path d="M22 66 L34 52 L42 66 L52 50 L60 66 L70 50 L78 66 L88 52 L98 66 L88 96 L32 96 Z" fill="var(--bq-tissue)" />
      {/* The blooms. */}
      <Peony x={40} y={52} r={20} />
      <GardenRose x={79} y={50} r={17} tone="cream" />
      <GardenRose x={60} y={34} r={15} tone="rose" />
      <Ranunculus x={26} y={34} r={10} />
      <Ranunculus x={98} y={36} r={9} />
      <GardenRose x={62} y={64} r={11} tone="blush" />
      {/* Kraft paper cone, folded over at the top. */}
      <path d="M18 70 C40 64 80 64 102 70 L68 140 L52 140 Z" fill="var(--bq-kraft)" />
      <path d="M18 70 C40 64 80 64 102 70 L96 80 C76 75 44 75 24 80 Z" fill="var(--bq-kraft-deep)" opacity="0.45" />
      <path d="M60 78 L60 138" stroke="var(--bq-kraft-deep)" strokeWidth="1" opacity="0.5" />
      {/* Satin ribbon around the stems with a bow and long tails. */}
      <rect x="44" y="104" width="32" height="6" rx="1.5" fill="var(--bq-ribbon)" />
      <path d="M60 107 C52 98 40 98 40 104 C40 111 52 111 60 107 Z" fill="var(--bq-ribbon)" />
      <path d="M60 107 C68 98 80 98 80 104 C80 111 68 111 60 107 Z" fill="var(--bq-ribbon)" />
      <path d="M58 108 C54 120 50 130 44 140 L49 141 C54 132 58 122 61 110 Z" fill="var(--bq-ribbon)" />
      <path d="M62 108 C66 120 71 128 78 136 L74 139 C67 130 62 121 59 110 Z" fill="var(--bq-ribbon)" />
      <circle cx="60" cy="107" r="3.2" fill="var(--bq-ribbon-deep)" />
    </svg>
  );
}

/** One garden rose, for the header and small spots. */
export function RoseBloom({ className = "", tone = "rose" }: { className?: string; tone?: "rose" | "blush" | "cream" }) {
  return (
    <svg aria-hidden viewBox="-24 -24 48 48" className={className}>
      <path d="M-4 14 C-14 16 -22 12 -23 6 C-16 4 -10 6 -6 10 Z" fill="var(--bq-sage)" />
      <path d="M6 14 C15 17 22 13 23 8 C16 5 10 7 7 11 Z" fill="var(--bq-sage)" />
      <GardenRose x={0} y={-1} r={18} tone={tone} />
    </svg>
  );
}

/** Small garden rose in the header, in place of the account's emoji. */
export function HeaderRose() {
  return (
    <span className="bouquet-only shrink-0">
      <RoseBloom className="h-8 w-8" />
    </span>
  );
}

/** A garland of eucalyptus with little rosebuds, hanging under the header. */
export function EucalyptusGarland() {
  return (
    <div aria-hidden className="bouquet-only bouquet-garland pointer-events-none absolute inset-x-0 top-full h-4">
      <svg className="h-full w-full" preserveAspectRatio="none">
        <defs>
          <pattern id="bq-garland" width="56" height="16" patternUnits="userSpaceOnUse">
            <path d="M0 4 C14 9 28 9 42 5 C48 3.5 52 3.5 56 4" fill="none" stroke="var(--bq-sage-deep)" strokeWidth="1" />
            <circle cx="7" cy="8.5" r="3.6" fill="var(--bq-sage)" />
            <circle cx="17" cy="4.2" r="3.4" fill="var(--bq-sage)" />
            <circle cx="27" cy="9.6" r="3.8" fill="var(--bq-sage)" />
            <circle cx="47" cy="7.2" r="3.4" fill="var(--bq-sage)" />
            <circle cx="37" cy="6.6" r="3.4" fill="var(--bq-blush)" />
            <circle cx="37" cy="6.6" r="1.4" fill="var(--bq-blush-deep)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bq-garland)" />
      </svg>
    </div>
  );
}

/**
 * For the big accent cards (Today's workout, the live banner, the visitor comment box): a
 * wrapped bouquet tucked into the bottom-right corner, plus a loose stem of eucalyptus. The card
 * must be relative and overflow-hidden.
 */
export function CardBouquet() {
  return (
    <span aria-hidden className="bouquet-only bouquet-card pointer-events-none absolute inset-0">
      <Bouquet className="absolute -bottom-12 right-[26%] w-20 -rotate-[8deg]" />
    </span>
  );
}

/** Behind the page: faint scattered roses, peonies, ranunculus, eucalyptus and loose petals. */
export function BouquetBackdrop() {
  return (
    <div aria-hidden className="bouquet-backdrop">
      <svg className="h-full w-full">
        <defs>
          <pattern id="bq-scatter" width="220" height="240" patternUnits="userSpaceOnUse">
            <GardenRose x={36} y={40} r={14} tone="blush" />
            <Peony x={160} y={130} r={17} />
            <Ranunculus x={70} y={190} r={9} />
            <GardenRose x={186} y={26} r={9} tone="cream" />
            <Eucalyptus
              d="M90 100 C104 84 118 74 138 70"
              leaves={[
                [96, 90, 4],
                [106, 86, 4],
                [112, 76, 4],
                [124, 76, 4],
                [132, 66, 3.6],
              ]}
            />
            <Eucalyptus
              d="M196 214 C204 200 210 192 218 186"
              leaves={[
                [200, 204, 3.6],
                [208, 200, 3.6],
                [212, 190, 3.4],
              ]}
            />
            {/* Loose petals. */}
            <path d="M120 24 C126 18 134 20 133 27 C128 30 122 29 120 24 Z" fill="var(--bq-blush)" />
            <path d="M22 140 C26 133 34 134 35 140 C30 145 25 145 22 140 Z" fill="var(--bq-rose)" opacity="0.7" />
            <path d="M118 218 C123 212 131 214 130 221 C125 224 119 223 118 218 Z" fill="var(--bq-peach)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bq-scatter)" />
      </svg>
    </div>
  );
}
