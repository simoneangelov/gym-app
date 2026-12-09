/**
 * Cat theme decorations, for both cat themes: "cat" (Cat Café, daytime) and "cat-night"
 * (Midnight Cat). Shown only with one of those themes (see .cat-only in globals.css): a cat face
 * in place of the header emoji, a trail of paw prints under the header, a sitting cat with a ball
 * of yarn on the big accent cards, and a faint scatter of paws, yarn and fish behind the page
 * (plus a moon and stars at night). Colors come from --cat-* variables so one drawing serves both
 * themes. All drawings are original. Only the card cat's tail moves, slowly, and it stays still
 * with reduced motion.
 */

/** A paw print: a big pad and four toe beans. viewBox 0 0 24 24. */
export function PawPrint({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="currentColor">
      <PawShapes />
    </svg>
  );
}

function PawShapes() {
  return (
    <>
      <path d="M12 12.4 C15.8 12.4 19.2 16 19.2 19 C19.2 21.4 17.1 22.5 15.3 21.8 C14.1 21.3 13.1 20.8 12 20.8 C10.9 20.8 9.9 21.3 8.7 21.8 C6.9 22.5 4.8 21.4 4.8 19 C4.8 16 8.2 12.4 12 12.4 Z" />
      <ellipse cx="4" cy="11" rx="2.3" ry="3" transform="rotate(-22 4 11)" />
      <ellipse cx="9" cy="5.6" rx="2.4" ry="3.2" transform="rotate(-8 9 5.6)" />
      <ellipse cx="15" cy="5.6" rx="2.4" ry="3.2" transform="rotate(8 15 5.6)" />
      <ellipse cx="20" cy="11" rx="2.3" ry="3" transform="rotate(22 20 11)" />
    </>
  );
}

/** A ball of yarn with wound strands and a loose thread trailing off to the left. */
export function YarnBall({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 40" className={className} fill="currentColor">
      <circle cx="44" cy="20" r="18" />
      <g fill="none" stroke="var(--cat-yarn-line, var(--color-bg))" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round">
        <path d="M30 10 C38 16 46 28 50 36" />
        <path d="M34 5 C42 12 52 22 58 30" />
        <path d="M27 20 C33 22 41 30 43 37.5" />
        <path d="M44 2.5 C40 10 41 22 50 29" />
        <path d="M54 6 C48 12 47 24 58 26" />
      </g>
      {/* The loose end, curling away along the floor. */}
      <path d="M27 28 C20 34 14 30 10 34 C6 38 3 35 1 37" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** A little fish: an oval body, a forked tail and an eye. */
function FishShape() {
  return (
    <>
      <path d="M2 9 C6 2 16 1 22 9 C16 17 6 16 2 9 Z" />
      <path d="M21 9 L28 3 C27 7 27 11 28 15 Z" />
    </>
  );
}

/**
 * A cat sitting with its back to the corner: ears up, a round head, a pear-shaped body and a tail
 * that curls up beside it (the tail swishes, see .cat-tail). viewBox 0 0 70 86.
 */
export function SittingCat({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 70 86" className={className} fill="currentColor">
      <path d="M13 17 L12 2 L23 11 Z" />
      <path d="M37 17 L38 2 L27 11 Z" />
      <ellipse cx="25" cy="21" rx="14" ry="12" />
      <path d="M15 28 C5 42 5 66 9 85 H41 C45 66 45 42 35 28 C30 32 20 32 15 28 Z" />
      <path
        className="cat-tail"
        d="M39 82 C54 84 64 74 61 62 C59 54 51 53 50 58"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * A cat face, front on: ears with pink insides, eyes, a little nose and whiskers. Colored with
 * --cat-fur, --cat-ear, --cat-eye and --cat-outline so it can be a ginger tabby by day and a
 * black cat with amber eyes at night.
 */
export function CatFace({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 36 30" className={className}>
      <g className="cat-fur">
        <path d="M6 15 L6.5 2 L16 9 Z" />
        <path d="M30 15 L29.5 2 L20 9 Z" />
        <ellipse cx="18" cy="17.5" rx="12.5" ry="10.5" />
      </g>
      <g className="cat-ear">
        <path d="M8.4 11 L8.8 5.6 L12.8 8.6 Z" />
        <path d="M27.6 11 L27.2 5.6 L23.2 8.6 Z" />
      </g>
      {/* Tabby stripes on the forehead (hidden for the black cat). */}
      <g className="cat-stripes" fill="none" strokeWidth="1.3" strokeLinecap="round">
        <path d="M18 8 V11.5 M14.5 8.6 L15.4 11.6 M21.5 8.6 L20.6 11.6" />
      </g>
      <g className="cat-eye">
        <ellipse cx="13" cy="17" rx="2.1" ry="2.7" />
        <ellipse cx="23" cy="17" rx="2.1" ry="2.7" />
      </g>
      <path className="cat-nose" d="M16.4 21 H19.6 L18 22.8 Z" />
      <g className="cat-whiskers" fill="none" strokeWidth="0.9" strokeLinecap="round">
        <path d="M11 21.5 L0.8 19.6 M11 23 L1 24.4 M25 21.5 L35.2 19.6 M25 23 L35 24.4" />
      </g>
    </svg>
  );
}

/** In the header, in place of the account's emoji. */
export function HeaderCat() {
  return (
    <span className="cat-only shrink-0">
      <CatFace className="h-7 w-8" />
    </span>
  );
}

/** A trail of little paw prints walking along under the header. */
export function PawTrail() {
  return <div aria-hidden className="cat-only cat-paws pointer-events-none absolute inset-x-0 top-full h-4" />;
}

/**
 * For the big accent cards (Today's workout, the live banner, the visitor comment box): a cat
 * sitting on the right, eyeing a ball of yarn, with a few paw prints. The card must be relative
 * and overflow-hidden.
 */
export function CardCat() {
  return (
    <span aria-hidden className="cat-only pointer-events-none absolute inset-0 text-zinc-950">
      <SittingCat className="absolute right-[31%] -bottom-2 h-24 w-20 opacity-20" />
      <YarnBall className="absolute right-[50%] -bottom-1 w-16 opacity-15" />
      <PawPrint className="absolute top-3 right-5 h-4 w-4 rotate-[18deg] opacity-25" />
      <PawPrint className="absolute top-8 right-11 h-3.5 w-3.5 rotate-[30deg] opacity-20" />
    </span>
  );
}

/**
 * Behind the page: a faint scatter of paw prints, yarn balls and fish. At night (cat-night) the
 * pattern turns to moonlit lavender, with stars and a crescent moon in the corner.
 */
export function CatBackdrop() {
  return (
    <div aria-hidden className="cat-backdrop">
      <svg className="h-full w-full">
        <defs>
          <pattern id="cat-scatter" width="180" height="180" patternUnits="userSpaceOnUse">
            <g className="cat-bg-paw">
              {/* A little walk of paws, alternating left and right. */}
              <svg x="14" y="22" width="16" height="16" viewBox="0 0 24 24">
                <g transform="rotate(28 12 12)">
                  <PawShapes />
                </g>
              </svg>
              <svg x="34" y="6" width="16" height="16" viewBox="0 0 24 24">
                <g transform="rotate(38 12 12)">
                  <PawShapes />
                </g>
              </svg>
              <svg x="118" y="128" width="15" height="15" viewBox="0 0 24 24">
                <g transform="rotate(-20 12 12)">
                  <PawShapes />
                </g>
              </svg>
            </g>
            <g className="cat-bg-yarn">
              <circle cx="128" cy="44" r="12" />
              <path d="M117 50 C110 58 104 52 98 58" fill="none" strokeWidth="1.4" strokeLinecap="round" className="cat-bg-thread" />
            </g>
            <g className="cat-bg-fish" transform="translate(36 120) rotate(-12)">
              <FishShape />
            </g>
            <g className="cat-bg-star">
              <path d="M84 86 L85.2 89.6 L89 90.8 L85.2 92 L84 95.6 L82.8 92 L79 90.8 L82.8 89.6 Z" />
              <circle cx="164" cy="96" r="1.3" />
              <circle cx="70" cy="160" r="1.1" />
              <circle cx="6" cy="76" r="1.2" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#cat-scatter)" />
      </svg>
      {/* Midnight Cat only: a crescent moon up in the corner. */}
      <svg className="cat-moon" viewBox="0 0 40 40">
        <path d="M26 4 C16 5 9 13 9 22 C9 31 16 38 25 38 C30 38 34 36 37 33 C24 34 16 24 18 14 C19 9 22 6 26 4 Z" />
      </svg>
    </div>
  );
}
