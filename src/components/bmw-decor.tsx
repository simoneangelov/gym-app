/**
 * BMW theme decorations, shown only with data-theme="bmw" (see .bmw-only in globals.css):
 * the M-stripe tricolor under the header, racing-livery stripes and a sports-sedan
 * silhouette on the big blue cards. The car is an original drawing (a low four-door sports
 * sedan), not any maker's logo or exact design. All static: nothing animates.
 */

/** Light blue, dark blue, red: three thin bars under the header. */
export function MStripe() {
  return (
    <div aria-hidden className="bmw-only pointer-events-none absolute inset-x-0 top-full flex h-[5px] flex-col">
      <span className="h-px flex-1 bg-[#6fb1e1]" />
      <span className="h-px flex-1 bg-[#3a3f9e]" />
      <span className="h-px flex-1 bg-[#e22718]" />
    </div>
  );
}

/** Slanted M-stripe livery across the right side of a card (the card must be relative and overflow-hidden). */
export function LiveryStripes() {
  return (
    <span aria-hidden className="bmw-only pointer-events-none absolute -top-4 right-10 -bottom-4 flex -skew-x-[24deg] gap-1.5 opacity-90">
      <span className="w-3 bg-[#6fb1e1]" />
      <span className="w-3 bg-[#3a3f9e]" />
      <span className="w-3 bg-[#e22718]" />
    </span>
  );
}

/** A low four-door sports sedan in profile, facing right, in the current text color. */
export function SedanSilhouette({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 220 60" className={className} fill="currentColor">
      {/* Body: short trunk with a lip, fastback roof, long hood, low nose. */}
      <path d="M14 46C10 46 8 40 12 36L22 32L52 29C62 26 72 18 86 15L128 14C140 14 150 20 160 26L196 31C204 32 210 35 210 40L208 46Z" />
      {/* Glasshouse and the pillar between the doors, a little see-through. */}
      <path d="M70 27C78 21 86 18 96 17L126 16.5C134 17 141 21 148 27Z" fill="var(--color-bg)" opacity="0.35" />
      <rect x="109" y="16" width="3" height="11" />
      {/* Side skirt line. */}
      <path d="M66 40H158" stroke="var(--color-bg)" strokeOpacity="0.3" strokeWidth="1.5" />
      {/* Wheels and hubs. */}
      <circle cx="52" cy="46" r="11" />
      <circle cx="172" cy="46" r="11" />
      <circle cx="52" cy="46" r="5" fill="var(--color-bg)" opacity="0.45" />
      <circle cx="172" cy="46" r="5" fill="var(--color-bg)" opacity="0.45" />
    </svg>
  );
}

/** The car, faint, along the bottom-left of a big card (under the title, clear of buttons). */
export function CardCar() {
  return (
    <span aria-hidden className="bmw-only pointer-events-none absolute -bottom-1.5 left-2 w-44 text-white/15">
      <SedanSilhouette />
    </span>
  );
}
