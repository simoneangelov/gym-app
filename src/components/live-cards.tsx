import Link from "next/link";
import { formatDate, formatWeight } from "@/lib/format";
import { LiveBadge } from "./live-badge";
import { LiveTimer } from "./live-timer";

/** Decorative light: a soft blob and a sheen that sweeps across, on an accent-colored card. */
function Glow() {
  return (
    <>
      <span aria-hidden className="absolute -top-16 -right-12 h-48 w-48 rounded-full bg-white/25 blur-2xl" />
      <span aria-hidden className="absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-black/10 blur-2xl" />
      <span aria-hidden className="absolute inset-y-0 left-0 w-1/4 bg-white/20 blur-md animate-live-sheen" />
    </>
  );
}

/** The glowing "Ongoing" card on the Workouts page, linking back into the live workout. */
export function OngoingCard({
  id,
  name,
  startedAt,
  sets,
  exercises,
  showTimer,
}: {
  id: string;
  name: string;
  startedAt: string;
  sets: number;
  exercises: string[];
  /** Settings → Workout timer. */
  showTimer: boolean;
}) {
  return (
    <Link
      href={`/workouts/${id}`}
      className="relative block overflow-hidden rounded-3xl bg-accent p-5 text-zinc-950 animate-live-glow transition active:scale-[0.99]"
    >
      <Glow />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.2em] opacity-80">Live now</p>
          <p className="mt-1 truncate text-2xl leading-tight font-black tracking-tight">{name}</p>
          <p className="mt-1 truncate text-sm font-medium opacity-80">
            {sets} set{sets === 1 ? "" : "s"}
            {exercises.length ? ` · ${exercises.join(" · ")}` : ""}
          </p>
        </div>
        {showTimer && (
          <div className="shrink-0 text-right">
            <LiveTimer since={startedAt} className="text-2xl font-black" />
            <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">elapsed</p>
          </div>
        )}
      </div>
      <span className="relative mt-4 inline-flex items-center gap-1 rounded-full bg-zinc-950/15 px-4 py-2 text-sm font-bold">
        Continue workout →
      </span>
    </Link>
  );
}

/** Top of a live workout: LIVE badge, big name, and running time, sets and volume. */
export function LiveHero({
  name,
  date,
  startedAt,
  sets,
  volume,
  unit,
  notes,
  showTimer,
}: {
  name: string;
  date: string;
  startedAt: string;
  sets: number;
  volume: number;
  unit: string;
  notes?: string | null;
  /** Settings → Workout timer. */
  showTimer: boolean;
}) {
  const stat = (value: React.ReactNode, label: string) => (
    <div className="rounded-2xl bg-zinc-950/15 px-2 py-2.5">
      <dd className="text-xl font-black tabular-nums">{value}</dd>
      <dt className="text-[11px] font-semibold uppercase tracking-wider opacity-80">{label}</dt>
    </div>
  );
  return (
    <section className="relative overflow-hidden rounded-3xl bg-accent p-5 text-zinc-950 animate-live-glow">
      <Glow />
      <div className="relative">
        <LiveBadge label="Live workout" />
        <h1 className="mt-2 text-3xl leading-tight font-black tracking-tight break-words">{name}</h1>
        <p className="text-sm font-medium opacity-80">{formatDate(date)}</p>
        <dl className={`mt-4 grid gap-2 text-center ${showTimer ? "grid-cols-3" : "grid-cols-2"}`}>
          {showTimer && stat(<LiveTimer since={startedAt} />, "Time")}
          {stat(sets, "Sets")}
          {stat(formatWeight(Math.round(volume)), `${unit} volume`)}
        </dl>
        {notes && <p className="mt-3 whitespace-pre-wrap text-sm opacity-90">{notes}</p>}
      </div>
    </section>
  );
}
