/**
 * White Christmas decorations, shown only with data-theme="white-christmas" (see .wc-only in
 * globals.css): a string of twinkling lights hanging under the header, and a candy-cane stripe
 * for the top edge of the big red cards. Lights only change opacity, so they're cheap to animate.
 */

const BULB_COLORS = ["#c8102e", "#15803d", "#e0a800", "#2f7cc0"];
const BULBS = 18;

/** A wavy wire across the width with colored bulbs hanging from it, twinkling in turn. */
export function StringLights() {
  return (
    <div aria-hidden className="wc-only pointer-events-none absolute inset-x-0 top-full h-7 overflow-hidden">
      <svg className="absolute inset-x-0 top-0 h-3 w-full" viewBox="0 0 360 12" preserveAspectRatio="none">
        <path
          d="M0 2 Q 10 10 20 2 T 40 2 T 60 2 T 80 2 T 100 2 T 120 2 T 140 2 T 160 2 T 180 2 T 200 2 T 220 2 T 240 2 T 260 2 T 280 2 T 300 2 T 320 2 T 340 2 T 360 2"
          fill="none"
          stroke="#1d3a2a"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="mx-auto flex max-w-xl justify-around px-2">
        {Array.from({ length: BULBS }, (_, i) => (
          <span
            key={i}
            className="wc-bulb flex flex-col items-center"
            style={{ marginTop: i % 2 ? 7 : 3, animationDelay: `${(i * 0.37) % 2.4}s` }}
          >
            {/* The socket, then the bulb with a soft glow around it. */}
            <span className="h-1 w-1.5 rounded-[1px] bg-[#2b4a39]" />
            <span
              className="h-3.5 w-2.5 rounded-full"
              style={{
                background: BULB_COLORS[i % BULB_COLORS.length],
                boxShadow: `0 0 8px 2px ${BULB_COLORS[i % BULB_COLORS.length]}66`,
              }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

/** A red-and-white candy-cane band along the top edge of a card (the card must be relative). */
export function CandyStripe() {
  return <span aria-hidden className="wc-only candy-stripe pointer-events-none absolute inset-x-0 top-0 h-2" />;
}
