/**
 * Doomsday theme decorations, shown only with data-theme="doom" (see .doom-only in globals.css):
 * an iron mask under a hood in place of the header emoji, a riveted steel plate under the
 * header, the mask and an arcane sigil on the big green cards, and a castle on a crag behind
 * the page with green energy glowing up from below. Everything here is drawn from scratch (a
 * generic hooded iron mask, made-up runes, a made-up castle), not any studio's artwork.
 * Only the sigil moves, slowly, and not with reduced motion.
 */

/**
 * A hooded iron mask: a hood around a riveted faceplate with eye slits and a slotted mouth
 * grille. Hood and plate in the current text color; the slits are cut out so the background
 * (or the glow behind them) shows through.
 */
export function IronMask({ className = "", glow = false }: { className?: string; glow?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 48 52" className={className}>
      <defs>
        <mask id={glow ? "doom-mask-cut-glow" : "doom-mask-cut"}>
          <rect width="48" height="52" fill="#fff" />
          {/* Eye slits, slanting down toward the nose. */}
          <path d="M13 21.5 L21.5 23 L21 25.2 L13.6 24.4 Z" fill="#000" />
          <path d="M35 21.5 L26.5 23 L27 25.2 L34.4 24.4 Z" fill="#000" />
          {/* Mouth grille: four slots. */}
          <rect x="18.2" y="34" width="1.8" height="6" rx="0.6" fill="#000" />
          <rect x="21.6" y="34" width="1.8" height="6.6" rx="0.6" fill="#000" />
          <rect x="24.6" y="34" width="1.8" height="6.6" rx="0.6" fill="#000" />
          <rect x="28" y="34" width="1.8" height="6" rx="0.6" fill="#000" />
          {/* Seams between the plates. */}
          <path d="M24 9.5 L24 21" stroke="#000" strokeWidth="0.9" />
          <path d="M14 29.5 C18 28 30 28 34 29.5" stroke="#000" strokeWidth="0.9" fill="none" />
        </mask>
      </defs>
      {/* Hood: a pointed cowl falling to the shoulders. */}
      <path
        d="M24 1 C12 4 5 13 4.5 26 C4 36 3 44 1 51 L9 51 C10 46 10.5 42 10.5 38 L10 20 C10 13 16 8 24 8 C32 8 38 13 38 20 L37.5 38 C37.5 42 38 46 39 51 L47 51 C45 44 44 36 43.5 26 C43 13 36 4 24 1 Z"
        fill="var(--doom-hood, currentColor)"
        opacity="0.75"
      />
      {/* The iron faceplate. */}
      <path
        d="M24 9 C17 9 12 13.5 12 20 L12 33 C12 39 17 45 24 46.5 C31 45 36 39 36 33 L36 20 C36 13.5 31 9 24 9 Z"
        fill="currentColor"
        mask={`url(#${glow ? "doom-mask-cut-glow" : "doom-mask-cut"})`}
      />
      {/* Rivets along the brow and cheeks. */}
      <g fill="var(--color-bg)" opacity="0.45">
        <circle cx="15" cy="17" r="0.9" />
        <circle cx="33" cy="17" r="0.9" />
        <circle cx="14.4" cy="33" r="0.9" />
        <circle cx="33.6" cy="33" r="0.9" />
      </g>
      {glow && (
        <g className="doom-eyes" fill="var(--doom-glow)">
          <path d="M13 21.5 L21.5 23 L21 25.2 L13.6 24.4 Z" />
          <path d="M35 21.5 L26.5 23 L27 25.2 L34.4 24.4 Z" />
        </g>
      )}
    </svg>
  );
}

/**
 * An arcane sigil: two rings of made-up runes around a hexagram, in the current text color.
 * Original glyphs: short strokes and hooks, not any real alphabet or symbol set.
 */
export function Sigil({ className = "" }: { className?: string }) {
  const runes = Array.from({ length: 16 }, (_, i) => i);
  // A few rune shapes, picked in turn around the ring.
  const shapes = [
    "M-2 -3 L0 3 L2 -3",
    "M-2 -3 L-2 3 M-2 0 L2 -3 M-2 0 L2 3",
    "M0 -3 L0 3 M-2 -1 L2 -1",
    "M-2 3 L0 -3 L2 3 M-1 1 L1 1",
    "M-2 -3 L2 -3 L-2 3 L2 3",
    "M0 -3 L0 3 M0 -3 L2 -1 M0 0 L-2 2",
  ];
  return (
    <svg aria-hidden viewBox="-50 -50 100 100" className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <circle r="47" strokeWidth="1.4" />
      <circle r="39" strokeWidth="0.9" />
      <circle r="27" strokeWidth="1.1" />
      {runes.map((i) => {
        const a = (i / runes.length) * Math.PI * 2;
        const x = Math.round(Math.cos(a) * 43 * 100) / 100;
        const y = Math.round(Math.sin(a) * 43 * 100) / 100;
        const deg = Math.round((a * 180) / Math.PI + 90);
        return <path key={i} d={shapes[i % shapes.length]} transform={`translate(${x} ${y}) rotate(${deg})`} strokeWidth="1" />;
      })}
      {/* Hexagram inside the inner ring, and small ticks between the rings. */}
      <path d="M0 -27 L23.4 13.5 L-23.4 13.5 Z M0 27 L-23.4 -13.5 L23.4 -13.5 Z" strokeWidth="1" />
      <circle r="8" strokeWidth="1" />
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const r = (n: number) => Math.round(n * 100) / 100;
        return <path key={i} d={`M${r(c * 28.5)} ${r(s * 28.5)} L${r(c * 31)} ${r(s * 31)}`} strokeWidth="0.8" />;
      })}
    </svg>
  );
}

/** The mask under a cloak-green hood, in the header in place of the account's emoji. */
export function HeaderDoom() {
  return (
    <span className="doom-only shrink-0 text-zinc-300 [--doom-hood:#2f8a55]">
      <IronMask className="h-7 w-7" glow />
    </span>
  );
}

/** A riveted steel plate along the bottom of the header, with a thin green seam of light. */
export function DoomPlate() {
  return <div aria-hidden className="doom-only doom-plate pointer-events-none absolute inset-x-0 top-full h-3" />;
}

/**
 * For the big green cards (Today's workout, the live banner, the visitor comment box): the
 * sigil turning slowly behind a big faint mask. The card must be relative and overflow-hidden.
 */
export function CardDoom() {
  return (
    <span aria-hidden className="doom-only pointer-events-none absolute inset-0 text-zinc-950">
      <span className="absolute -right-4 -bottom-14 w-44 opacity-[0.13]">
        <Sigil className="doom-spin" />
      </span>
      <IronMask className="absolute right-[31%] -bottom-1 h-[4.5rem] w-16 opacity-[0.2]" />
    </span>
  );
}

// A made-up castle on a crag: a rocky ridge with a keep, towers with pointed roofs and
// battlements. Fixed numbers, so server and client draw the same thing.
const CASTLE = (() => {
  // The crag, left to right, along the bottom.
  const crag = "M0 200 L0 168 L40 160 L70 150 L110 146 L150 138 L190 134 L230 128 L250 120 L290 118 L330 112 L370 110 L410 112 L450 118 L480 124 L520 130 L560 138 L600 142 L650 152 L700 158 L760 162 L800 166 L800 200 Z";
  // Battlements along a flat top from x to x+w at height y.
  const crenel = (x: number, y: number, w: number, m = 6) => {
    let d = "";
    for (let cx = x; cx < x + w - 0.1; cx += m * 2) {
      const r = Math.min(cx + m, x + w);
      d += `L${cx} ${y - 5} L${r} ${y - 5} L${r} ${y} `;
      if (r < x + w) d += `L${Math.min(r + m, x + w)} ${y} `;
    }
    return d;
  };
  // A round-ish tower with a pointed roof.
  const tower = (x: number, w: number, top: number, roof: number) =>
    `M${x} 140 L${x} ${top} L${x - 3} ${top} L${x + w / 2} ${top - roof} L${x + w + 3} ${top} L${x + w} ${top} L${x + w} 140 Z `;
  let walls = `M262 140 L262 92 ${crenel(262, 92, 46)}L308 92 L308 140 Z `; // west wall
  walls += `M480 140 L480 96 ${crenel(480, 96, 44)}L524 96 L524 140 Z `; // east wall
  walls += `M330 140 L330 62 ${crenel(330, 62, 140, 7)}L470 62 L470 140 Z `; // the keep
  const towers =
    tower(240, 24, 70, 34) + tower(306, 26, 50, 42) + tower(386, 28, 30, 58) + tower(466, 26, 48, 40) + tower(522, 22, 72, 30);
  const windows = [
    { x: 250, y: 84 },
    { x: 316, y: 64 },
    { x: 396, y: 44 },
    { x: 408, y: 44 },
    { x: 350, y: 80 },
    { x: 446, y: 80 },
    { x: 398, y: 100 },
    { x: 476, y: 62 },
    { x: 530, y: 86 },
    { x: 282, y: 108 },
    { x: 500, y: 112 },
  ];
  return { crag, walls, towers, windows };
})();

/**
 * Behind the page: faint riveted iron plates, green energy glowing up from below, the castle on
 * its crag along the bottom with lit windows, and a big faint sigil turning in the sky.
 */
export function DoomBackdrop() {
  return (
    <div aria-hidden className="doom-backdrop">
      <svg className="doom-plates h-full w-full">
        <defs>
          <pattern id="doom-plates" width="120" height="80" patternUnits="userSpaceOnUse">
            {/* Plate seams, offset every other row like brickwork. */}
            <path d="M0 0.5 H120 M0 40.5 H120 M0.5 0 V40 M60.5 40 V80" stroke="#9fb3ac" strokeWidth="1" fill="none" />
            <g fill="#9fb3ac">
              <circle cx="6" cy="6" r="1.3" />
              <circle cx="114" cy="6" r="1.3" />
              <circle cx="6" cy="35" r="1.3" />
              <circle cx="114" cy="35" r="1.3" />
              <circle cx="66" cy="46" r="1.3" />
              <circle cx="54" cy="46" r="1.3" />
              <circle cx="66" cy="75" r="1.3" />
              <circle cx="54" cy="75" r="1.3" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#doom-plates)" />
      </svg>
      <div className="doom-sky-sigil">
        <Sigil className="doom-spin h-full w-full" />
      </div>
      <svg className="absolute inset-x-0 bottom-0 h-52 w-full" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice">
        <path d={CASTLE.walls + CASTLE.towers} fill="#0a110d" />
        <path d={CASTLE.crag} fill="#070b09" />
        {CASTLE.windows.map((w, i) => (
          <rect key={i} x={w.x} y={w.y} width="3" height="6" rx="1.5" fill="#46e08a" opacity={0.45 + (i % 3) * 0.15} />
        ))}
      </svg>
    </div>
  );
}
