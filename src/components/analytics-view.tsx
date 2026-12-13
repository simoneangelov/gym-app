"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { ExerciseStat, WorkoutSummary } from "@/lib/analytics";
import { weekStreak } from "@/lib/analytics";
import { formatWeight, localISODate, weekDays } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import type { WeightUnit } from "@/lib/units";
import type { MuscleEntry } from "@/lib/muscle-sets";
import type { Muscle } from "@/lib/muscles";
import { MuscleSetsCard } from "./muscle-sets-card";

type Stats = {
  workouts: WorkoutSummary[];
  totalWorkouts: number;
  totalSets: number;
  totalVolume: number;
  firstDate: string | null;
  mostTrained: ExerciseStat[];
  recentPRs: ExerciseStat[];
};

const WEEKS = 12;

const noop = () => () => {};
/** Today in the viewer's time zone; null on the server, filled in after hydration. */
function useToday() {
  return useSyncExternalStore(noop, () => localISODate(new Date()), () => null);
}

function parse(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
const addDays = (iso: string, n: number) => {
  const d = parse(iso);
  return localISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
const short = (iso: string) => parse(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const compact = (n: number) => new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(n);

function Tile({ value, label, sub }: { value: string; label: string; sub?: string }) {
  return (
    <div className="card p-4">
      <div className="text-3xl font-bold tracking-tight tabular-nums">{value}</div>
      <div className="mt-0.5 text-sm text-zinc-400">{label}</div>
      {sub && <div className="text-xs text-zinc-500">{sub}</div>}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-4">
      <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-zinc-500">{title}</h2>
      {children}
    </section>
  );
}

function Meter({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
      <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Workouts per week for the last 12 weeks: one series, so no legend; tap or hover a bar for its week. */
function WeeklyChart({ weeks, target }: { weeks: { start: string; count: number }[]; target: number }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(target, ...weeks.map((w) => w.count), 1);
  const shown = active ?? weeks.length - 1;
  const w = weeks[shown];

  return (
    <div>
      <p className="mb-3 text-sm text-zinc-400" aria-live="polite">
        <span className="text-2xl font-bold tabular-nums text-zinc-100">{w.count}</span>{" "}
        workout{w.count === 1 ? "" : "s"} · {active === null ? "this week" : `${short(w.start)} – ${short(addDays(w.start, 6))}`}
      </p>
      <div className="relative h-32" onPointerLeave={() => setActive(null)}>
        {target > 0 && (
          <div
            className="absolute inset-x-0 border-t border-zinc-700"
            style={{ bottom: `${(target / max) * 100}%` }}
            aria-hidden
          >
            <span className="absolute -top-4 right-0 text-[10px] text-zinc-500">goal {target}</span>
          </div>
        )}
        <div className="absolute inset-0 flex items-end justify-between gap-0.5 border-b border-zinc-800">
          {weeks.map((wk, i) => (
            <button
              key={wk.start}
              type="button"
              onPointerEnter={() => setActive(i)}
              onClick={() => setActive(i)}
              aria-label={`Week of ${short(wk.start)}: ${wk.count} workout${wk.count === 1 ? "" : "s"}`}
              className="flex h-full flex-1 items-end justify-center"
            >
              <span
                className={`w-full max-w-6 rounded-t-[4px] transition-colors ${i === shown ? "bg-accent" : "bg-accent/45"}`}
                style={{ height: wk.count ? `${(wk.count / max) * 100}%` : "2px" }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-zinc-500" aria-hidden>
        <span>{short(weeks[0].start)}</span>
        <span>This week</span>
      </div>
    </div>
  );
}

export function AnalyticsView({
  stats,
  types,
  unit,
  muscleSets,
  pinnedMuscles,
}: {
  stats: Stats;
  types: WorkoutType[];
  unit: WeightUnit;
  muscleSets: MuscleEntry[];
  pinnedMuscles: Muscle[] | null;
}) {
  const today = useToday();
  if (!today) return <div className="h-96" aria-busy="true" />;

  const days = weekDays(today);
  const thisWeek = days[0];
  const weekOf = (date: string) => weekDays(date)[0];
  const monthPrefix = today.slice(0, 7);

  const inWeek = stats.workouts.filter((w) => w.date >= days[0] && w.date <= days[6]);
  const inMonth = stats.workouts.filter((w) => w.date.startsWith(monthPrefix));
  const target = types.reduce((n, t) => n + t.per_week, 0);
  const monthVolume = inMonth.reduce((v, w) => v + w.volume, 0);

  const byWeek = new Map<string, number>();
  for (const w of stats.workouts) byWeek.set(weekOf(w.date), (byWeek.get(weekOf(w.date)) ?? 0) + 1);
  const streak = weekStreak(new Set(byWeek.keys()), thisWeek);
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const start = addDays(thisWeek, (i - (WEEKS - 1)) * 7);
    return { start, count: byWeek.get(start) ?? 0 };
  });

  const typeIds = new Set(types.map((t) => t.id));
  const otherThisWeek = inWeek.filter((w) => !w.typeId || !typeIds.has(w.typeId)).length;
  const maxSets = Math.max(1, ...stats.mostTrained.map((e) => e.sets));

  return (
    <div data-wide className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>

      <div className="grid grid-cols-2 gap-2 xl:grid-cols-4 xl:gap-4">
        <Tile value={target ? `${inWeek.length}/${target}` : String(inWeek.length)} label="This week" sub={target ? "of your split" : undefined} />
        <Tile value={String(streak)} label="Week streak" sub={streak === 1 ? "week in a row" : "weeks in a row"} />
        <Tile value={String(inMonth.length)} label="This month" sub="workouts" />
        <Tile value={compact(monthVolume)} label="Volume this month" sub={`${unit} lifted`} />
      </div>

      {/* Wide desktop: the cards flow into two columns. */}
      <div className="space-y-4 xl:columns-2 xl:gap-4 xl:space-y-0 xl:[&>*]:mb-4 xl:[&>*]:break-inside-avoid">
      <Card title="This week's split">
        {types.length ? (
          <ul className="space-y-3">
            {types.map((t) => {
              const done = inWeek.filter((w) => w.typeId === t.id).length;
              return (
                <li key={t.id} className="flex items-center gap-3 text-sm">
                  <span className="w-28 shrink-0 truncate font-medium">{t.name}</span>
                  <Meter value={done} max={t.per_week} />
                  <span className={`w-12 shrink-0 text-right tabular-nums ${done >= t.per_week ? "font-semibold text-accent" : "text-zinc-400"}`}>
                    {done}/{t.per_week}
                  </span>
                </li>
              );
            })}
            {otherThisWeek > 0 && (
              <li className="flex items-center gap-3 text-sm text-zinc-400">
                <span className="w-28 shrink-0">Other</span>
                <span className="flex-1" />
                <span className="w-12 shrink-0 text-right tabular-nums">{otherThisWeek}</span>
              </li>
            )}
          </ul>
        ) : (
          <p className="text-sm text-zinc-400">
            Set up your split in{" "}
            <Link href="/settings" className="font-medium text-accent">
              Settings
            </Link>{" "}
            to track each week against it.
          </p>
        )}
      </Card>

      <MuscleSetsCard entries={muscleSets} pinned={pinnedMuscles} thisWeek={thisWeek} addDays={addDays} />

      <Card title="Workouts per week">
        <WeeklyChart weeks={weeks} target={target} />
      </Card>

      {stats.mostTrained.length > 0 && (
        <Card title="Most trained">
          <ul className="space-y-3">
            {stats.mostTrained.map((e) => (
              <li key={e.name} className="space-y-1 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="truncate font-medium">{e.name}</span>
                  <span className="shrink-0 tabular-nums text-zinc-400">
                    {e.sets} sets · {e.sessions} session{e.sessions === 1 ? "" : "s"}
                  </span>
                </div>
                <Meter value={e.sets} max={maxSets} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {stats.recentPRs.length > 0 && (
        <Card title="Personal bests">
          <ul className="divide-y divide-zinc-800/80">
            {stats.recentPRs.map((e) => (
              <li key={e.name} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate font-medium">{e.name}</span>
                <span className="shrink-0 text-right">
                  <span className="font-semibold tabular-nums">
                    {formatWeight(Math.round(e.bestE1rm))} {unit}
                  </span>
                  <span className="block text-xs text-zinc-500">est. 1RM · {short(e.bestDate)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="All time">
        {stats.totalWorkouts ? (
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              [compact(stats.totalWorkouts), "workouts"],
              [compact(stats.totalSets), "sets"],
              [compact(stats.totalVolume), `${unit} lifted`],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="sr-only">{l}</dt>
                <dd className="text-xl font-bold tabular-nums">{v}</dd>
                <dd className="text-xs text-zinc-500">{l}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-zinc-400">Log your first workout and your numbers will show up here.</p>
        )}
        {stats.firstDate && (
          <p className="mt-3 text-center text-xs text-zinc-500">Since {parse(stats.firstDate).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</p>
        )}
      </Card>
      </div>
    </div>
  );
}
