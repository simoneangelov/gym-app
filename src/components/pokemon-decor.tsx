/**
 * Pokémon theme decorations, shown only with data-theme="pokemon" (see .poke-only in
 * globals.css): a red-and-white capture ball in place of the header emoji (it gives a little
 * wobble now and then), a strip of type badges (bolt, flame, leaf, drop) under the header, a big
 * ball outline and a lightning bolt on the red accent cards, and a faint scatter of balls and
 * type badges behind the page. Every drawing here is original and simple (circles, bolts,
 * leaves), not official artwork, logos or fonts. Only the header ball moves, and not with
 * reduced motion.
 */

/** A capture ball: red top, white bottom, a dark band and a button in the middle. viewBox 0 0 40 40. */
export function CaptureBall({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={className}>
      <path d="M2.5 20 A17.5 17.5 0 0 1 37.5 20 Z" fill="#e3262b" />
      <path d="M2.5 20 A17.5 17.5 0 0 0 37.5 20 Z" fill="#ffffff" />
      {/* A shine on the red half. */}
      <path d="M9 13 C10.5 9.5 13.5 7 17 6" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="20" cy="20" r="17.5" fill="none" stroke="#1d1d24" strokeWidth="2.5" />
      <path d="M2.5 20 H37.5" stroke="#1d1d24" strokeWidth="3" />
      <circle cx="20" cy="20" r="5.6" fill="#ffffff" stroke="#1d1d24" strokeWidth="2.5" />
      <circle cx="20" cy="20" r="2.2" fill="none" stroke="#1d1d24" strokeOpacity="0.35" strokeWidth="1" />
    </svg>
  );
}

/** The ball drawn as an outline only, in the current color (for the red cards). viewBox 0 0 40 40. */
function BallOutline({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={className} fill="none" stroke="currentColor">
      <circle cx="20" cy="20" r="17.5" strokeWidth="2.4" />
      <path d="M2.5 20 H14.4 M25.6 20 H37.5" strokeWidth="2.4" />
      <circle cx="20" cy="20" r="5.6" strokeWidth="2.4" />
      <circle cx="20" cy="20" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

/* Type badges, each drawn in a 24×24 box. */
function BoltShape() {
  return <path d="M14 1.5 L4.5 13.5 H11 L8.5 22.5 L19.5 9.5 H12.8 Z" />;
}
function FlameShape() {
  return (
    <path d="M12 1.5 C13 6 18.5 8.5 18.5 14.5 C18.5 19 15.6 22.5 12 22.5 C8.4 22.5 5.5 19.4 5.5 15.4 C5.5 12.2 7.3 10.3 8.6 9 C8.6 11.4 9.6 12.8 11 13.4 C10 9.4 10.8 5.2 12 1.5 Z" />
  );
}
function LeafShape() {
  return (
    <>
      <path d="M20.5 3.5 C11 3 4 8.5 4 15.5 C4 17.6 4.6 19.2 5.6 20.4 C7 19 9.5 16.6 13 14 C10.2 16.8 8 19.4 6.8 21.4 C8 22 9.4 22.4 11 22.4 C18 22.4 21.4 13.8 20.5 3.5 Z" />
    </>
  );
}
function DropShape() {
  return <path d="M12 1.5 C14.5 6.5 19 10.6 19 15.4 C19 19.4 15.9 22.5 12 22.5 C8.1 22.5 5 19.4 5 15.4 C5 10.6 9.5 6.5 12 1.5 Z" />;
}

/** In the header, in place of the account's emoji. */
export function HeaderBall() {
  return (
    <span className="poke-only shrink-0">
      <CaptureBall className="poke-wobble h-7 w-7" />
    </span>
  );
}

/** A strip of little type badges under the header: bolt, flame, leaf, drop, repeating. */
export function TypeStrip() {
  return (
    <div aria-hidden className="poke-only pointer-events-none absolute inset-x-0 top-full h-5 overflow-hidden">
      <svg className="h-full w-full">
        <defs>
          <pattern id="poke-strip" width="88" height="20" patternUnits="userSpaceOnUse">
            <svg x="6" y="3" width="14" height="14" viewBox="0 0 24 24" className="poke-bolt">
              <BoltShape />
            </svg>
            <svg x="28" y="3" width="14" height="14" viewBox="0 0 24 24" className="poke-flame">
              <FlameShape />
            </svg>
            <svg x="50" y="3" width="14" height="14" viewBox="0 0 24 24" className="poke-leaf">
              <LeafShape />
            </svg>
            <svg x="72" y="3" width="14" height="14" viewBox="0 0 24 24" className="poke-drop">
              <DropShape />
            </svg>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#poke-strip)" />
      </svg>
    </div>
  );
}

/**
 * For the big red accent cards (Today's workout, the live banner, the visitor comment box): a big
 * white ball outline peeking out of the bottom right and a yellow lightning bolt. The card must
 * be relative and overflow-hidden.
 */
export function CardPoke() {
  return (
    <span aria-hidden className="poke-only pointer-events-none absolute inset-0">
      <BallOutline className="absolute right-[-1.5rem] -bottom-8 h-36 w-36 rotate-[-18deg] text-white opacity-20" />
      <svg viewBox="0 0 24 24" className="absolute top-3 right-[34%] h-9 w-9 rotate-[12deg] opacity-80" style={{ fill: "#ffcb2e" }}>
        <BoltShape />
      </svg>
      <svg viewBox="0 0 24 24" className="absolute top-12 right-[28%] h-4 w-4 rotate-[-8deg] opacity-60" style={{ fill: "#ffcb2e" }}>
        <BoltShape />
      </svg>
    </span>
  );
}

/** Behind the page: a faint scatter of capture balls and type badges on a sunny cream. */
export function PokeBackdrop() {
  return (
    <div aria-hidden className="poke-backdrop">
      <svg className="h-full w-full">
        <defs>
          <pattern id="poke-scatter" width="200" height="200" patternUnits="userSpaceOnUse">
            <svg x="20" y="24" width="34" height="34" viewBox="0 0 40 40">
              <g transform="rotate(-20 20 20)">
                <path d="M2.5 20 A17.5 17.5 0 0 1 37.5 20 Z" fill="#e3262b" />
                <circle cx="20" cy="20" r="17.5" fill="none" stroke="#1d1d24" strokeWidth="2.5" />
                <path d="M2.5 20 H37.5" stroke="#1d1d24" strokeWidth="3" />
                <circle cx="20" cy="20" r="5.6" fill="#ffffff" stroke="#1d1d24" strokeWidth="2.5" />
              </g>
            </svg>
            <svg x="128" y="118" width="26" height="26" viewBox="0 0 40 40">
              <g transform="rotate(25 20 20)">
                <path d="M2.5 20 A17.5 17.5 0 0 1 37.5 20 Z" fill="#2a5db0" />
                <circle cx="20" cy="20" r="17.5" fill="none" stroke="#1d1d24" strokeWidth="2.5" />
                <path d="M2.5 20 H37.5" stroke="#1d1d24" strokeWidth="3" />
                <circle cx="20" cy="20" r="5.6" fill="#ffffff" stroke="#1d1d24" strokeWidth="2.5" />
              </g>
            </svg>
            <svg x="132" y="22" width="22" height="22" viewBox="0 0 24 24" className="poke-bolt">
              <g transform="rotate(14 12 12)">
                <BoltShape />
              </g>
            </svg>
            <svg x="74" y="92" width="18" height="18" viewBox="0 0 24 24" className="poke-flame">
              <FlameShape />
            </svg>
            <svg x="30" y="140" width="20" height="20" viewBox="0 0 24 24" className="poke-leaf">
              <g transform="rotate(-10 12 12)">
                <LeafShape />
              </g>
            </svg>
            <svg x="176" y="76" width="16" height="16" viewBox="0 0 24 24" className="poke-drop">
              <DropShape />
            </svg>
            <g className="poke-spark">
              <path d="M96 30 L97.2 33.6 L101 34.8 L97.2 36 L96 39.6 L94.8 36 L91 34.8 L94.8 33.6 Z" />
              <circle cx="184" cy="180" r="1.6" />
              <circle cx="8" cy="96" r="1.4" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#poke-scatter)" />
      </svg>
    </div>
  );
}
