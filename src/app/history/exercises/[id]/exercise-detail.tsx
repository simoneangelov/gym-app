import Link from "next/link";
import { ChevronDownIcon, ChevronLeftIcon } from "@/components/icons";
import { cardioSummary, distanceUnitFor, formatDistance, formatDuration, fromMeters, paceAndSpeed } from "@/lib/cardio";
import { e1rmBestWorkouts, prWorkouts, recentChange, repRecords, sessionPoints, setsLine, weeklyRate } from "@/lib/exercise-stats";
import { formatDate, formatWeight } from "@/lib/format";
import { equipmentKey, equipmentLabel } from "@/lib/sets";
import { analyzeTrend, bodyWeightOn, withBodyWeight, workingSets, type TrendSession } from "@/lib/trends";
import { toUnit, type WeightUnit } from "@/lib/units";
import { ExerciseActions } from "./exercise-actions";
import { MuscleLine } from "./muscle-line";
import { ExerciseChart, type ChartMetric } from "./exercise-chart";

export type SetRow = {
  workout_id: string;
  reps: number;
  weight: number;
  set_type: string | null;
  workouts: { performed_on: string; name: string };
};
/** The equipment one workout did the exercise with. */
export type CardEquipment = { workout_id: string; equipment?: string | null; custom_equipment?: string | null };

export type CardioRow = {
  id: string;
  workout_id: string;
  duration_seconds: number | null;
  distance_m: number | null;
  avg_heart_rate: number | null;
  effort: number | null;
  workouts: { performed_on: string; name: string };
};

const round = (n: number, places = 1) => Math.round(n * 10 ** places) / 10 ** places;
/** "1.5", "2", "0.3": one decimal, no trailing zero. */
const oneDecimal = (n: number) => String(round(n));
/** How often, over the last 8 weeks: "2× / wk", or "Every 2 wks" when it's less than weekly. */
const often = (perWeek: number) =>
  perWeek >= 0.95 ? `${oneDecimal(perWeek)}× / wk` : perWeek > 0 ? `Every ${Math.round(1 / perWeek)} wks` : "Not lately";
const big = (n: number) => (n >= 10000 ? `${formatWeight(round(n / 1000))}k` : formatWeight(Math.round(n)));

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{children}</h2>;
}

/** A small stat: label on top, big value, one muted line under it. */
function Tile({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="card px-3.5 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="mt-0.5 truncate text-xl font-black tabular-nums">{value}</p>
      {sub && <p className="truncate text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}

/** "▲ 15 lb since Sep 20": up green, down red, flat muted, whatever the theme. */
function Change({ change, unit, since }: { change: number; unit: string; since: string }) {
  const n = round(change);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
        n > 0
          ? "bg-emerald-400/15 text-emerald-400"
          : n < 0
            ? "bg-red-400/15 text-red-400"
            : "bg-zinc-800/70 text-zinc-400"
      }`}
    >
      {n > 0 ? "▲" : n < 0 ? "▼" : "="} {n === 0 ? "Same" : `${formatWeight(Math.abs(n))} ${unit}`} since{" "}
      {formatDate(since)}
    </span>
  );
}

function HistoryRow({
  href,
  date,
  pr,
  e1rm,
  line,
  gear,
}: {
  href: string;
  date: string;
  /** A real PR: heavier than ever (or the same top weight for more reps). */
  pr?: boolean;
  /** A new best estimated 1RM. */
  e1rm?: boolean;
  line: string;
  gear?: string | null;
}) {
  return (
    <li>
      <Link
        href={href}
        className="-mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-zinc-800/30 active:bg-zinc-800/50"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-sm text-zinc-400">
            {formatDate(date)}
            {gear && <span className="text-xs text-zinc-500">· {gear}</span>}
            {pr && (
              <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                PR
              </span>
            )}
            {e1rm && (
              <span className="rounded-full border border-accent/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">
                Est. 1RM
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-sm font-semibold tabular-nums text-zinc-200">{line}</span>
        </span>
        <ChevronDownIcon className="h-4 w-4 shrink-0 -rotate-90 text-zinc-600" />
      </Link>
    </li>
  );
}

export type ExerciseInfo = {
  id: string;
  name: string;
  equipment?: string | null;
  /** Your own equipment's name, if it uses one. */
  custom_equipment?: string | null;
  muscles?: string[] | null;
  description?: string | null;
  /** Its own lb/kg, if set. */
  unit?: string | null;
};

/**
 * One exercise, top to bottom by how much it matters: where you are (your PR, est. 1RM and how it's
 * moved lately, with a chart), what to do next time, a few key numbers, your rep records,
 * then every session.
 */
export function ExerciseDetail({
  exercise,
  rows,
  bwRows,
  cardioRows,
  cards = [],
  only = null,
  unit,
  today,
  isVisitor,
}: {
  exercise: ExerciseInfo;
  rows: SetRow[];
  /** The equipment each workout used (its card). */
  cards?: CardEquipment[];
  /** Only workouts with this equipment (an equipmentKey), or all. */
  only?: string | null;
  bwRows: { measured_on: string; weight: number }[];
  cardioRows: CardioRow[];
  unit: WeightUnit;
  /** YYYY-MM-DD. */
  today: string;
  isVisitor: boolean;
}) {

  const equipment = exercise.equipment ?? null;
  const isCardio = equipment === "cardio";

  // The equipment of each workout (else the exercise's own), and the different ones used.
  const cardOf = new Map(cards.filter((c) => c.equipment).map((c) => [c.workout_id, c]));
  const gearOf = (workoutId: string) => {
    const c = cardOf.get(workoutId);
    return c ? { equipment: c.equipment ?? null, custom: c.custom_equipment ?? null } : { equipment, custom: exercise.custom_equipment ?? null };
  };
  const used = new Map<string, string>();
  for (const r of rows) {
    const g = gearOf(r.workout_id);
    const key = equipmentKey(g.equipment, g.custom);
    if (key && !used.has(key)) used.set(key, equipmentLabel(g.equipment, g.custom)!);
  }
  const mixed = used.size > 1;
  const filter = only && used.has(only) ? only : null;
  rows = filter ? rows.filter((r) => { const g = gearOf(r.workout_id); return equipmentKey(g.equipment, g.custom) === filter; }) : rows;
  const bodyweight = filter ? filter === "bodyweight" : equipment === "bodyweight";
  const gearLabel = (workoutId: string) => {
    if (!mixed) return null;
    const g = gearOf(workoutId);
    return equipmentLabel(g.equipment, g.custom);
  };

  // Done with more than one: All, or one equipment at a time (charts, records, history).
  const filters = mixed && (
    <nav aria-label="Filter by equipment" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
      {[["", "All"] as const, ...used].map(([key, text]) => {
        const on = (filter ?? "") === key;
        return (
          <Link
            key={key || "all"}
            href={key ? `?equipment=${encodeURIComponent(key)}` : "?"}
            replace
            scroll={false}
            aria-current={on ? "page" : undefined}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm transition active:scale-95 ${
              on ? "border-accent bg-accent text-zinc-950" : "border-zinc-800 text-zinc-400 hover:text-zinc-100"
            }`}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );

  const header = (
    <>
      <div className="flex items-center justify-between">
        <Link
          href="/history/exercises"
          className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl pr-3 pl-1 text-sm text-zinc-400 hover:text-zinc-200 active:bg-zinc-900"
        >
          <ChevronLeftIcon className="h-5 w-5" /> Exercises
        </Link>
        {!isVisitor && (
          <ExerciseActions
            id={exercise.id}
            name={exercise.name}
            equipment={equipment}
            customEquipment={exercise.custom_equipment ?? null}
            muscles={exercise.muscles ?? null}
            description={exercise.description ?? null}
          />
        )}
      </div>
      <header className="px-1">
        {equipmentLabel(equipment, exercise.custom_equipment) && (
          <span className="inline-block rounded-full bg-(--pill-bg) px-2.5 py-1 text-xs leading-none font-bold uppercase tracking-[0.14em] text-(--pill-fg)">
            {equipmentLabel(equipment, exercise.custom_equipment)}
          </span>
        )}
        <h1 className="mt-2 text-3xl leading-tight font-black tracking-tight break-words">{exercise.name}</h1>
        <MuscleLine
          id={exercise.id}
          name={exercise.name}
          equipment={equipment}
          customEquipment={exercise.custom_equipment ?? null}
          muscles={exercise.muscles ?? null}
          description={exercise.description ?? null}
          canEdit={!isVisitor}
        />
        {exercise.description && <p className="mt-1 text-sm text-zinc-400">{exercise.description}</p>}
      </header>
    </>
  );

  if (isCardio) {
    return (
      <div className="space-y-5">
        {header}
        <CardioDetail entries={cardioRows} unit={distanceUnitFor(unit)} today={today} />
      </div>
    );
  }

  // Sessions as logged (bodyweight: the weight you added), and as counted (bodyweight: plus
  // your body weight that day, when you've logged it).
  const bwLog = bwRows.map((r) => ({ date: r.measured_on as string, weight: round(toUnit(r.weight, unit)) }));
  const byWorkout = new Map<string, TrendSession & { name: string }>();
  for (const r of rows ?? []) {
    const s = byWorkout.get(r.workout_id) ?? { date: r.workouts.performed_on, workoutId: r.workout_id, name: r.workouts.name, sets: [] };
    s.sets.push({ weight: round(toUnit(r.weight, unit), 2), reps: r.reps, set_type: r.set_type });
    byWorkout.set(r.workout_id, s);
  }
  const logged = [...byWorkout.values()];
  const counted = bodyweight ? withBodyWeight(logged, bwLog) : logged;
  // Weighted (charts in lb/kg, est. 1RM) or reps only (bodyweight without a body weight, or no weight ever).
  const weighted = bodyweight ? bwLog.length > 0 : logged.some((s) => workingSets(s.sets).some((x) => x.weight > 0));
  const label = (w: number) => (bodyweight ? (w > 0 ? `BW + ${formatWeight(w)}` : "BW") : weighted ? formatWeight(w) : "");

  const trend = analyzeTrend(logged, unit, today);
  const best = analyzeTrend(counted, unit, today).best;
  const points = sessionPoints(counted);
  const rate = weeklyRate(logged, today);
  const records = weighted ? repRecords(logged) : [];
  // Real PRs (heavier than ever) and new est. 1RM bests, flagged separately in History.
  const prs = weighted ? prWorkouts(sessionPoints(logged)) : new Set<string>();
  const e1rmBests = weighted ? e1rmBestWorkouts(points) : new Set<string>();
  const bestVolume = points.reduce<(typeof points)[number] | null>((b, p) => (!b || p.volume > b.volume ? p : b), null);
  const mostReps = points.reduce<(typeof points)[number] | null>((b, p) => (!b || p.reps > b.reps ? p : b), null);
  const mostTotalReps = points.reduce<(typeof points)[number] | null>((b, p) => (!b || p.totalReps > b.totalReps ? p : b), null);
  const change = recentChange(points.map((p) => ({ date: p.date, value: weighted ? p.e1rm : p.reps })));
  const bw = bwLog.at(-1)?.weight ?? null;
  const first = points[0]?.date;

  if (!trend.last) {
    return (
      <div className="space-y-5">
        {header}
        {filters}
        <p className="card p-6 text-center text-zinc-400">No sets logged yet.</p>
      </div>
    );
  }

  const metrics: ChartMetric[] = weighted
    ? [
        { key: "e1rm", label: "Est. 1RM", unit, points: points.map((p) => ({ date: p.date, value: p.e1rm })) },
        { key: "top", label: "Top weight", unit, points: points.map((p) => ({ date: p.date, value: p.top })) },
        { key: "volume", label: "Volume", unit, points: points.map((p) => ({ date: p.date, value: p.volume })) },
      ]
    : [
        { key: "reps", label: "Best set", unit: "reps", points: points.map((p) => ({ date: p.date, value: p.reps })) },
        { key: "total", label: "Total reps", unit: "reps", points: points.map((p) => ({ date: p.date, value: p.totalReps })) },
      ];

  // The best set behind the est. 1RM, as logged (bodyweight: without your body weight).
  const bestSet = best && {
    weight: bodyweight ? round(best.weight - (bodyWeightOn(best.date, bwLog) ?? 0)) : best.weight,
    reps: best.reps,
  };
  const s = trend.suggestion;
  const reason =
    s?.kind === "increase"
      ? "Same top set two sessions in a row."
      : s?.kind === "plateau"
        ? `No higher est. 1RM in ${trend.sessionsSinceBest} sessions. A small jump, one more rep, or a lighter week.`
        : "Last time's weight, one more rep.";

  return (
    <div className="space-y-5">
      {header}
      {filters}

      {/* Where you are: the headline number, how it's moved lately, and the chart. */}
      <section className="card space-y-4 p-4">
        {weighted && best && bestSet && trend.heaviest ? (
          <div className="space-y-3">
            {/* Two kinds of best: the heaviest you've really lifted, and the estimate. */}
            <div className="grid grid-cols-2 gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">PR</p>
                <p className="truncate text-3xl leading-none font-black tracking-tight tabular-nums">
                  {label(trend.heaviest.weight)}
                  {!bodyweight && <span className="ml-1 text-base font-semibold text-zinc-500">{unit}</span>}
                </p>
                <p className="mt-1.5 text-xs text-zinc-500 tabular-nums">
                  × {trend.heaviest.reps} · {formatDate(trend.heaviest.date)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Est. 1RM</p>
                <p className="truncate text-3xl leading-none font-black tracking-tight tabular-nums">
                  {formatWeight(Math.round(best.e1rm))}
                  <span className="ml-1 text-base font-semibold text-zinc-500">{unit}</span>
                </p>
                <p className="mt-1.5 text-xs text-zinc-500 tabular-nums">
                  {label(bestSet.weight)} × {bestSet.reps} · {formatDate(best.date)}
                  {/* Relative strength, when you've logged your body weight. */}
                  {bw && !bodyweight && <> · {(best.e1rm / bw).toFixed(2)}× BW</>}
                </p>
              </div>
            </div>
            {change && <Change change={change.change} unit={unit} since={change.since} />}
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Most reps</p>
              <p className="text-4xl leading-none font-black tracking-tight tabular-nums">
                {mostReps?.reps}
                <span className="ml-1 text-base font-semibold text-zinc-500">reps</span>
              </p>
              <p className="mt-1.5 text-xs text-zinc-500">{mostReps && formatDate(mostReps.date)}</p>
            </div>
            {change && <Change change={change.change} unit="reps" since={change.since} />}
          </div>
        )}
        {points.length >= 2 && <ExerciseChart metrics={metrics} />}
      </section>

      {/* What to do next time. */}
      {s && (
        <section className="wc-solid rounded-2xl border border-accent/40 bg-accent/10 p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
            {s.kind === "plateau" ? "Plateau · next time" : "Next time"}
          </p>
          <p className="mt-1 text-2xl font-black tabular-nums">
            {label(s.weight) ? (
              <>
                {label(s.weight)}
                {!bodyweight && <span className="ml-1 text-base font-semibold text-zinc-400">{unit}</span>} × {s.reps}
              </>
            ) : (
              <>
                {s.reps} <span className="text-base font-semibold text-zinc-400">reps</span>
              </>
            )}
          </p>
          <p className="mt-0.5 text-sm text-zinc-400">{reason}</p>
        </section>
      )}

      {/* Key numbers. */}
      <section className="grid grid-cols-2 gap-2 [&>*:last-child:nth-child(odd)]:col-span-2">
        {!weighted && mostTotalReps && (
          <Tile label="Most in a session" value={`${mostTotalReps.totalReps} reps`} sub={formatDate(mostTotalReps.date)} />
        )}
        {weighted && bestVolume && (
          <Tile
            label="Best session"
            value={
              <>
                {big(bestVolume.volume)}
                <span className="ml-1 text-sm font-semibold text-zinc-500">{unit}</span>
              </>
            }
            sub={`Volume · ${formatDate(bestVolume.date)}`}
          />
        )}
        {rate && (
          <Tile
            label="How often"
            value={often(rate.sessions)}
            sub={`${oneDecimal(rate.sets)} sets / wk`}
          />
        )}
        <Tile label="Sessions" value={trend.sessions.length} sub={first && `Since ${formatDate(first)}`} />
      </section>

      {/* Best weight for each rep count. */}
      {records.length >= 2 && (
        <section>
          <SectionTitle>Rep records</SectionTitle>
          <ul className="card divide-y divide-zinc-800/70 px-4">
            {records.map((r) => (
              <li key={`${r.reps}-${r.weight}`} className="flex min-h-12 items-center gap-3 text-sm">
                <span className="w-16 shrink-0 text-zinc-500 tabular-nums">
                  {r.reps} rep{r.reps === 1 ? "" : "s"}
                </span>
                <span className="flex-1 font-semibold tabular-nums">
                  {label(r.weight)}
                  {!bodyweight && <span className="ml-1 font-normal text-zinc-500">{unit}</span>}
                </span>
                <span className="text-xs text-zinc-500">{formatDate(r.date)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <SectionTitle>History</SectionTitle>
        <ul className="card divide-y divide-zinc-800/70 px-4">
          {trend.sessions.map((session) => (
            <HistoryRow
              key={session.workoutId}
              href={`/workouts/${session.workoutId}`}
              date={session.date}
              pr={prs.has(session.workoutId)}
              e1rm={e1rmBests.has(session.workoutId)}
              line={setsLine(session.sets, label)}
              gear={gearLabel(session.workoutId)}
            />
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Cardio (runs, rides…): distance and time instead of weight and reps. */
function CardioDetail({ entries, unit, today }: { entries: CardioRow[]; unit: "mi" | "km"; today: string }) {
  if (!entries.length) return <p className="card p-6 text-center text-zinc-400">Nothing logged yet.</p>;

  const sorted = [...entries].sort((a, b) => a.workouts.performed_on.localeCompare(b.workouts.performed_on));
  const totalDistance = sorted.reduce((n, e) => n + (e.distance_m ?? 0), 0);
  const totalTime = sorted.reduce((n, e) => n + (e.duration_seconds ?? 0), 0);
  const longest = sorted.reduce<CardioRow | null>((b, e) => ((e.distance_m ?? 0) > (b?.distance_m ?? 0) ? e : b), null);
  const paces = sorted.flatMap((e) => {
    const ps = paceAndSpeed(e.duration_seconds, e.distance_m, unit);
    return ps ? [{ pace: ps.pace, date: e.workouts.performed_on }] : [];
  });
  const bestPace = paces.reduce<(typeof paces)[number] | null>((b, p) => (!b || p.pace < b.pace ? p : b), null);
  const rate = weeklyRate(
    sorted.map((e) => ({ date: e.workouts.performed_on, workoutId: e.workout_id, sets: [{ weight: 0, reps: 1 }] })),
    today,
  );

  const metrics: ChartMetric[] = [];
  const withDistance = sorted.filter((e) => e.distance_m);
  const withTime = sorted.filter((e) => e.duration_seconds);
  if (withDistance.length >= 2)
    metrics.push({
      key: "distance",
      label: "Distance",
      unit,
      decimals: 1,
      points: withDistance.map((e) => ({ date: e.workouts.performed_on, value: fromMeters(e.distance_m!, unit) })),
    });
  if (withTime.length >= 2)
    metrics.push({
      key: "time",
      label: "Time",
      unit: "min",
      points: withTime.map((e) => ({ date: e.workouts.performed_on, value: e.duration_seconds! / 60 })),
    });

  return (
    <>
      <section className="card space-y-4 p-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            {totalDistance ? "Total distance" : "Total time"}
          </p>
          <p className="text-4xl leading-none font-black tracking-tight tabular-nums">
            {totalDistance ? formatDistance(totalDistance, unit) : formatDuration(totalTime)}
            {totalDistance > 0 && <span className="ml-1 text-base font-semibold text-zinc-500">{unit}</span>}
          </p>
        </div>
        {metrics.length > 0 && <ExerciseChart metrics={metrics} />}
      </section>

      <section className="grid grid-cols-2 gap-2">
        {longest?.distance_m && (
          <Tile
            label="Longest"
            value={`${formatDistance(longest.distance_m, unit)} ${unit}`}
            sub={formatDate(longest.workouts.performed_on)}
          />
        )}
        {bestPace && (
          <Tile label="Best pace" value={`${formatDuration(bestPace.pace)} /${unit}`} sub={formatDate(bestPace.date)} />
        )}
        {rate && <Tile label="How often" value={often(rate.sessions)} />}
        <Tile label="Sessions" value={sorted.length} sub={`Since ${formatDate(sorted[0].workouts.performed_on)}`} />
      </section>

      <section>
        <SectionTitle>History</SectionTitle>
        <ul className="card divide-y divide-zinc-800/70 px-4">
          {[...sorted].reverse().map((e) => (
            <HistoryRow
              key={e.id}
              href={`/workouts/${e.workout_id}`}
              date={e.workouts.performed_on}
              line={[cardioSummary(e, unit), e.effort ? `effort ${e.effort}/10` : ""]
                .filter(Boolean)
                .join(" · ")}
            />
          ))}
        </ul>
      </section>
    </>
  );
}
