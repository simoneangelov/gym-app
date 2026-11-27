// A workout is "live" (ongoing) from when it was started until "Finish workout", but never
// for more than LIVE_HOURS, so a workout someone forgot to finish stops glowing on its own.

export const LIVE_HOURS = 12;

export function isOngoing(
  w: { created_at?: string | null; finished_at?: string | null },
  now: number = Date.now(),
) {
  if (w.finished_at || !w.created_at) return false;
  const started = Date.parse(w.created_at);
  return Number.isFinite(started) && now - started < LIVE_HOURS * 3600_000 && now >= started - 60_000;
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
