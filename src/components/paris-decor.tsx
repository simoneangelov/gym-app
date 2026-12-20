/**
 * Emily in Paris theme decorations (key "paris"), shown only with data-theme="paris" (see
 * .paris-only in globals.css): an Eiffel Tower in place of the header emoji, a striped café
 * awning under the header, an Eiffel Tower, beret, croissant and baguette on the big rouge cards,
 * and a faint toile of little Paris things (baguettes included) behind the page. All drawings
 * are original and generic (no show logo or artwork). Nothing moves.
 */

/** A slim Eiffel Tower silhouette with its arch and two platforms, in the current text color. */
export function EiffelTower({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 60 120" className={className} fill="currentColor">
      <EiffelTowerPath />
      {/* Lattice: a few cut-out crosses so it reads as ironwork, not a spike. */}
      <g stroke="var(--color-bg)" strokeOpacity="0.45" strokeWidth="0.9" fill="none">
        <path d="M26.5 38 L33.5 52 M33.5 38 L26.5 52" />
        <path d="M24 67 L36 86 M36 67 L24 86" />
        <path d="M28.4 12 L31.6 26 M31.6 12 L28.4 26" />
      </g>
    </svg>
  );
}

/** A beret: a soft tilted dome with a little stalk on top. */
export function Beret({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 60 32" className={className} fill="currentColor">
      <path d="M3 22 C2 12 16 5 31 6 C46 7 58 13 57 21 C56.5 26 44 29 30 29 C16 29 3.5 26.5 3 22 Z" />
      <path d="M30.5 6.5 C30 4 31 1.5 33.5 1 L34.2 2.4 C32.6 3 32.2 4.6 32.6 6.6 Z" />
      <path d="M8 24.5 C18 27.5 42 27.5 52 24" stroke="var(--color-bg)" strokeOpacity="0.4" strokeWidth="1.4" fill="none" />
    </svg>
  );
}

/** A croissant: five plump lobes along a crescent, the middle one biggest. */
export function Croissant({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 36" className={className} fill="currentColor">
      <CroissantPath />
      {/* The folds between the lobes. */}
      <g stroke="var(--color-bg)" strokeOpacity="0.4" strokeWidth="1.3" fill="none" strokeLinecap="round">
        <path d="M25 8 C24 13 24.5 18 26.5 22" />
        <path d="M39 8 C40 13 39.5 18 37.5 22" />
        <path d="M14 14 C13 18 14 22 16 24" />
        <path d="M50 14 C51 18 50 22 48 24" />
      </g>
    </svg>
  );
}

/** A baguette: a long loaf with tapered ends and diagonal scores along its top. */
export function Baguette({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 80 20" className={className} fill="currentColor">
      {/* The scores (grignes) cut across the crust, in the rouge of the card behind it. */}
      <BaguettePath scores="var(--color-accent)" />
    </svg>
  );
}

/** Small Eiffel Tower in the header, in place of the account's emoji. */
export function HeaderEiffel() {
  return (
    <span className="paris-only shrink-0 text-accent">
      <EiffelTower className="h-7 w-3.5" />
    </span>
  );
}

/** A red-and-cream striped café awning with a scalloped edge, hanging under the header. */
export function CafeAwning() {
  return (
    <div aria-hidden className="paris-only paris-awning pointer-events-none absolute inset-x-0 top-full h-3.5" />
  );
}

/**
 * For the big rouge cards (Today's workout, the live banner, the visitor comment box): a tall
 * cream Eiffel Tower on the right, with a beret, a croissant and a baguette tucked beside it. The card must
 * be relative and overflow-hidden.
 */
export function CardParis() {
  return (
    <span aria-hidden className="paris-only pointer-events-none absolute inset-0 text-zinc-950">
      <EiffelTower className="absolute -bottom-2 right-[34%] h-32 w-16 opacity-20" />
      <Beret className="absolute -top-1 right-3 w-11 rotate-[14deg] opacity-20" />
      <Croissant className="absolute right-[18%] -bottom-1.5 w-12 rotate-[-6deg] opacity-15" />
      <Baguette className="absolute right-[3%] top-[42%] w-20 rotate-[-28deg] opacity-20" />
    </span>
  );
}

/** Behind the page: a faint toile of Eiffel Towers, berets, croissants, baguettes, hearts and
 * macarons. */
export function ParisToile() {
  return (
    <div aria-hidden className="paris-toile">
      <svg className="h-full w-full">
        <defs>
          <pattern id="paris-toile" width="180" height="180" patternUnits="userSpaceOnUse">
            <g fill="#e8b9c1">
              <svg x="20" y="14" width="22" height="44" viewBox="0 0 60 120">
                <EiffelTowerPath />
              </svg>
              <svg x="104" y="104" width="22" height="44" viewBox="0 0 60 120">
                <EiffelTowerPath />
              </svg>
            </g>
            <g fill="#d7c2a6">
              <svg x="96" y="26" width="38" height="22" viewBox="0 0 64 36">
                <CroissantPath />
              </svg>
              <svg x="14" y="122" width="38" height="22" viewBox="0 0 64 36">
                <CroissantPath />
              </svg>
              <g transform="rotate(-24 68 50)">
                <svg x="46" y="44" width="44" height="11" viewBox="0 0 80 20">
                  <BaguettePath scores="#fbf3e9" />
                </svg>
              </g>
              <g transform="rotate(18 150 156)">
                <svg x="128" y="150" width="44" height="11" viewBox="0 0 80 20">
                  <BaguettePath scores="#fbf3e9" />
                </svg>
              </g>
            </g>
            <g fill="#b7c0d6">
              <svg x="62" y="72" width="32" height="17" viewBox="0 0 60 32">
                <path d="M3 22 C2 12 16 5 31 6 C46 7 58 13 57 21 C56.5 26 44 29 30 29 C16 29 3.5 26.5 3 22 Z M30.5 6.5 C30 4 31 1.5 33.5 1 L34.2 2.4 C32.6 3 32.2 4.6 32.6 6.6 Z" />
              </svg>
            </g>
            {/* A heart and a macaron. */}
            <path d="M150 72 c-3-5-11-3-9 3 c1 3 6 6 9 9 c3-3 8-6 9-9 c2-6-6-8-9-3z" fill="#eaa7b6" />
            <g transform="translate(58 140)">
              <rect x="0" y="0" width="20" height="6" rx="3" fill="#e9b7c4" />
              <rect x="1.5" y="5" width="17" height="3" rx="1.5" fill="#f4e3cf" />
              <rect x="0" y="7.5" width="20" height="6" rx="3" fill="#e9b7c4" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#paris-toile)" />
      </svg>
    </div>
  );
}

function EiffelTowerPath() {
  return (
    <path d="M29.2 0 L30.8 0 L31.4 8 L32.8 8 L34 31 L36.5 31 L36.5 34.5 L34.6 34.5 L38.4 59 L41.5 59 L41.5 63 L39.3 63 L46.2 92 L50 92 L50 96 L47.3 96 L56 120 L42.5 120 C41 109 36 102.5 30 102.5 C24 102.5 19 109 17.5 120 L4 120 L12.7 96 L10 96 L10 92 L13.8 92 L20.7 63 L18.5 63 L18.5 59 L21.6 59 L25.4 34.5 L23.5 34.5 L23.5 31 L26 31 L27.2 8 L28.6 8 Z" />
  );
}

function BaguettePath({ scores }: { scores?: string }) {
  return (
    <>
      <path d="M5 12.5 C2.5 10 5 6.5 11 6 C25 5 50 4.5 68 4.8 C74.5 5 78.5 7.5 77.5 10.5 C76.5 13.5 72 15 66 15.2 C48 15.8 26 16 12 15.6 C8.5 15.5 6.2 14.2 5 12.5 Z" />
      {scores && (
        <path
          d="M15 7.5 C18 8.5 20.5 10.5 22 13 M27 7 C30 8 32.5 10 34 12.5 M39 6.8 C42 7.8 44.5 9.8 46 12.3 M51 6.6 C54 7.6 56.5 9.6 58 12 M63 6.5 C66 7.4 68 9.2 69.3 11.4"
          stroke={scores}
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </>
  );
}

function CroissantPath() {
  return (
    <>
      <ellipse cx="9" cy="24" rx="7" ry="4.5" transform="rotate(-40 9 24)" />
      <ellipse cx="19" cy="15" rx="8" ry="7" transform="rotate(-20 19 15)" />
      <ellipse cx="32" cy="13" rx="9.5" ry="10" />
      <ellipse cx="45" cy="15" rx="8" ry="7" transform="rotate(20 45 15)" />
      <ellipse cx="55" cy="24" rx="7" ry="4.5" transform="rotate(40 55 24)" />
    </>
  );
}
