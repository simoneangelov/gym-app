// A workout is "live" (ongoing) from when it was started until someone taps "Finish workout".
// There is no time limit: leaving the app or signing out doesn't end it.

export function isOngoing(
  w: { created_at?: string | null; finished_at?: string | null },
  now: number = Date.now(),
) {
  if (w.finished_at || !w.created_at) return false;
  const started = Date.parse(w.created_at);
  return Number.isFinite(started) && now >= started - 60_000;
}

/** Elapsed time as m:ss, or h:mm:ss after an hour. */
export function formatElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/**
 * Which card (by index) is the one you're on in a live workout: the last one you've logged
 * anything in, or the first before you've logged at all. Adding an exercise for later doesn't
 * move you off it. The exception is adding as you go: when the very next card was added after
 * your last log and has nothing in it yet, you've moved on to that one.
 */
export function currentCard(cards: { addedAt: number; loggedAt: number[] }[]) {
  const last = cards.findLastIndex((c) => c.loggedAt.length > 0);
  if (last < 0) return 0;
  const next = cards[last + 1];
  return next && next.addedAt > Math.max(...cards[last].loggedAt) ? last + 1 : last;
}
