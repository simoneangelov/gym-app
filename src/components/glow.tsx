/**
 * Decorative light: a soft blob and (with `sheen`, the "live" look) a sheen that sweeps
 * across, on an accent-colored card. Soft edges come from gradients, not CSS blur filters,
 * and the sheen only moves (transform), so the animation runs on the GPU without repainting
 * the page every frame.
 */
export function Glow({ sheen = true }: { sheen?: boolean }) {
  return (
    <>
      <span
        aria-hidden
        className="absolute -top-24 -right-20 h-64 w-64 rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.3),transparent)]"
      />
      <span
        aria-hidden
        className="absolute -bottom-28 -left-16 h-56 w-56 rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.12),transparent)]"
      />
      {sheen && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent will-change-transform animate-live-sheen"
        />
      )}
    </>
  );
}
