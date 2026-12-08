/**
 * Batman theme decorations, shown only with data-theme="batman" (see .bat-only in globals.css):
 * a bat in place of the header emoji, a bat-signal bat and a jet-car silhouette on the big
 * yellow cards, and Gotham at night behind the page (skyline, searchlight beam, the signal in
 * the clouds). All drawings are original (a generic bat, a made-up car), not any studio's
 * artwork. Only the beam moves, slowly, and not with reduced motion.
 */

/** A bat with spread, scalloped wings, in the current text color. */
export function BatEmblem({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 56" className={className} fill="currentColor">
      <path d="M60 14 L56.5 6 L54.5 15 C51 15.5 48.5 17.5 47 20 C42 14 30 8 4 10 C14 14 18 20 17 27 C24 23 31 25 33 32 C38 28 45 29 47 35 C51 37 55 41 60 50 C65 41 69 37 73 35 C75 29 82 28 87 32 C89 25 96 23 103 27 C102 20 106 14 116 10 C90 8 78 14 73 20 C71.5 17.5 69 15.5 65.5 15 L63.5 6 Z" />
    </svg>
  );
}

/** The bat, faint, in the header in place of the account's emoji. */
export function HeaderBat() {
  return (
    <span className="bat-only shrink-0 text-accent">
      <BatEmblem className="h-5 w-11" />
    </span>
  );
}

/** A long, low jet car with a tail fin and a bubble canopy, facing right. */
export function JetCar({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 240 60" className={className} fill="currentColor">
      {/* Body: tall tail fin at the back, canopy mid-way, long hood, sharp nose. */}
      <path d="M8 47 L6 36 L10 12 L18 12 L36 30 L78 28 C88 20 98 17 112 17 L128 18 C138 20 146 25 152 30 L206 34 C218 36 228 39 236 44 L232 48 L196 50 L64 50 Z" />
      {/* Canopy glass, see-through. */}
      <path d="M86 28 C94 22 102 20 112 20 L126 21 C134 23 140 26 144 30 Z" fill="var(--color-bg)" opacity="0.35" />
      {/* Afterburner and a side intake line. */}
      <path d="M2 40 L8 38 L8 46 L2 44 Z" opacity="0.6" />
      <path d="M160 40 L204 41" stroke="var(--color-bg)" strokeOpacity="0.35" strokeWidth="1.5" />
      {/* Wheels and hubs. */}
      <circle cx="56" cy="48" r="11" />
      <circle cx="188" cy="48" r="11" />
      <circle cx="56" cy="48" r="4.5" fill="var(--color-bg)" opacity="0.45" />
      <circle cx="188" cy="48" r="4.5" fill="var(--color-bg)" opacity="0.45" />
    </svg>
  );
}

/**
 * For the big yellow cards (Today's workout, the live banner, the visitor comment box): the
 * card is the bat-signal's light, so a big dark bat sits on it, with the car along the bottom.
 * The card must be relative and overflow-hidden.
 */
export function CardBat() {
  return (
    <>
      <span aria-hidden className="bat-only pointer-events-none absolute right-[4%] bottom-2 w-36 rotate-[-6deg] text-zinc-950/15">
        <BatEmblem />
      </span>
      <span aria-hidden className="bat-only pointer-events-none absolute -bottom-1.5 left-2 w-44 text-zinc-950/10">
        <JetCar />
      </span>
    </>
  );
}

// A made-up skyline: stepped towers, a few gothic spires and antennas. Fixed seed, so server
// and client draw the same city.
const SKYLINE = (() => {
  const r = (n: number) => {
    const x = Math.sin(n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  let d = "M0 200 ";
  const windows: { x: number; y: number }[] = [];
  let x = 0;
  let i = 1;
  while (x < 800) {
    const w = 22 + Math.round(r(i) * 34);
    const h = 50 + Math.round(r(i + 100) * 110);
    const top = 200 - h;
    const kind = Math.floor(r(i + 200) * 5);
    d += `L${x} ${top} `;
    if (kind === 0) {
      // Gothic spire.
      d += `L${x + w / 2 - 3} ${top - 6} L${x + w / 2} ${top - 34} L${x + w / 2 + 3} ${top - 6} `;
    } else if (kind === 1) {
      // Stepped top.
      d += `L${x + 5} ${top} L${x + 5} ${top - 10} L${x + w - 5} ${top - 10} L${x + w - 5} ${top} `;
    } else if (kind === 2) {
      // Antenna.
      d += `L${x + w / 2 - 1} ${top} L${x + w / 2 - 1} ${top - 22} L${x + w / 2 + 1} ${top - 22} L${x + w / 2 + 1} ${top} `;
    }
    d += `L${x + w} ${top} `;
    // A few lit windows.
    for (let k = 0; k < 3; k++) {
      if (r(i * 7 + k) > 0.55) {
        windows.push({ x: x + 4 + Math.round(r(i * 3 + k) * (w - 10)), y: top + 10 + Math.round(r(i * 5 + k) * (h - 20)) });
      }
    }
    x += w;
    i++;
  }
  d += "L800 200 Z";
  return { d, windows };
})();

/** Gotham at night, fixed behind the page: the signal in the clouds, its beam, the skyline. */
export function GothamSky() {
  return (
    <div aria-hidden className="gotham-sky">
      {/* The searchlight on a rooftop: its beam, and the signal where it hits the clouds. */}
      <div className="gotham-beam">
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(247_198_19/0.26),rgb(247_198_19/0.08))] [clip-path:polygon(46%_100%,54%_100%,100%_8%,0_8%)]" />
        <div className="absolute -top-8 left-1/2 flex h-28 w-44 -translate-x-1/2 items-center justify-center rounded-[50%] bg-[radial-gradient(closest-side,rgb(247_198_19/0.32),rgb(247_198_19/0.12)_65%,transparent)]">
          <BatEmblem className="w-28 text-[#07090f]/85" />
        </div>
      </div>
      {/* The city along the bottom, behind the tab bar. */}
      <svg className="absolute inset-x-0 bottom-0 h-56 w-full" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice">
        <path d={SKYLINE.d} fill="#05070c" />
        {SKYLINE.windows.map((w, i) => (
          <rect key={i} x={w.x} y={w.y} width="3" height="4" fill="#f7c613" opacity={0.35 + (i % 3) * 0.15} />
        ))}
      </svg>
    </div>
  );
}
