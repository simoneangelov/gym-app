"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { getExerciseTrend } from "@/app/actions";
import { formatDate, formatWeight, localISODate } from "@/lib/format";

/** "Nov 29" (with the year when it isn't this year). */
function shortDate(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: new Date().getFullYear() === y ? undefined : "numeric",
  });
}
import { analyzeTrend, withBodyWeight, type Trend } from "@/lib/trends";
import type { WeightUnit } from "@/lib/units";
import { XIcon } from "./icons";
import { ProgressChart } from "./progress-chart";

/** Sets grouped by identical weight × reps (and kind), in order: 120 × 5, 120 × 5, 115 × 6 → [120×5 ×2, 115×6]. */
function groupSets(sets: { weight: number; reps: number; set_type?: string | null }[]) {
  const groups: { weight: number; reps: number; kind: string | null; n: number }[] = [];
  for (const s of sets) {
    const kind = s.set_type === "drop" ? "drop set" : s.set_type === "warmup" ? "warm-up" : null;
    const prev = groups.at(-1);
    if (prev && prev.weight === s.weight && prev.reps === s.reps && prev.kind === kind) prev.n++;
    else groups.push({ weight: s.weight, reps: s.reps, kind, n: 1 });
  }
  return groups;
}

/**
 * "See trends" for one exercise (from its ⋯ menu): a suggestion for today's working set, last
 * few sessions' sets, your PR (heaviest set) and best est. 1RM, and estimated 1RM over time. Loads when opened.
 */
export function TrendsDialog({
  open,
  onClose,
  exerciseId,
  exerciseName,
  workoutId,
  bodyweight = false,
}: {
  open: boolean;
  onClose: () => void;
  exerciseId: string;
  exerciseName: string;
  /** The workout you're in, left out of "last time". */
  workoutId: string;
  /** A bodyweight exercise: loads include your logged body weight. */
  bodyweight?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<{ trend: Trend; unit: WeightUnit; bw: number | null } | null>(null);
  const [loading, start] = useTransition();
  // Past sessions listed, newest first; "Show more" adds older ones.
  const [shown, setShown] = useState(3);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      setShown(3);
      start(async () => {
        const { unit, sessions, bodyWeights } = await getExerciseTrend(exerciseId, workoutId);
        const bw = bodyWeights.at(-1)?.weight ?? null;
        // Bodyweight exercises count your body weight as part of the load.
        const counted = bodyweight ? withBodyWeight(sessions, bodyWeights) : sessions;
        setData({ unit, bw, trend: analyzeTrend(counted, unit, localISODate(new Date())) });
      });
    }
    if (!open && d.open) d.close();
  }, [open, exerciseId, workoutId, bodyweight]);

  const t = data?.trend;
  const unit = data?.unit ?? "lb";
  const bw = data?.bw ?? null;
  // A bodyweight exercise's load as "BW" or "BW + 10" (when body weight is known).
  const load = (total: number) => {
    if (!bodyweight || bw === null) return `${formatWeight(total)}`;
    const added = Math.round((total - bw) * 10) / 10;
    return added > 0 ? `BW + ${formatWeight(added)}` : "BW";
  };

  // "45 lb", or "BW + 10 lb" / "BW" for bodyweight exercises.
  const withUnit = (total: number) => {
    const l = load(total);
    return l === "BW" ? l : `${l} ${unit}`;
  };

  return (
    <dialog
      ref={dialog}
      aria-label={`${exerciseName} trends`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[88dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-3xl border border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Trends</p>
            <h2 className="truncate text-xl font-black tracking-tight">{exerciseName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        {loading && !t && <div className="h-40 animate-pulse rounded-2xl bg-zinc-900" />}

        {t && !t.last && <p className="text-sm text-zinc-400">No earlier sessions of this exercise yet.</p>}

        {t?.suggestion && (
          <section className="rounded-2xl border border-accent/40 bg-accent/10 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">
              {t.suggestion.kind === "plateau" ? "Plateau" : "Try today"}
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums">
              {load(t.suggestion.weight)}{" "}
              {!(bodyweight && bw !== null && load(t.suggestion.weight) === "BW") && (
                <span className="text-base font-semibold text-zinc-400">{unit}</span>
              )}{" "}
              × {t.suggestion.reps}
            </p>
            <p className="mt-1 text-sm text-zinc-300">{t.suggestion.reason}</p>
          </section>
        )}

        {t?.last && (
          <section>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Past sessions</p>
            <ol className="mt-1.5 space-y-1.5">
              {t.sessions.slice(0, shown).map((s, i) => (
                <li key={s.workoutId + s.date} className="rounded-xl bg-zinc-900 px-3 py-2">
                  <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    {i === 0 ? `Last time · ${formatDate(s.date)}` : formatDate(s.date)}
                    {i === t.sessionsSinceBest && t.sessions.length > 1 && (
                      <span className="rounded-full bg-accent/15 px-1.5 py-px text-[10px] font-bold text-accent">Best</span>
                    )}
                  </p>
                  <ul className="mt-1 space-y-0.5 text-sm tabular-nums">
                    {groupSets(s.sets).map((g, j) => (
                      <li key={j}>
                        <span className="font-semibold">{withUnit(g.weight)}</span>
                        <span className="text-zinc-500"> × </span>
                        <span className="font-semibold">
                          {g.reps} {g.reps === 1 ? "rep" : "reps"}
                        </span>
                        <span className="text-zinc-500">
                          {" · "}
                          {g.n} {g.n === 1 ? "set" : "sets"}
                          {g.kind && ` (${g.kind})`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            {t.sessions.length > shown && (
              <button
                type="button"
                onClick={() => setShown((n) => n + 5)}
                className="mt-2 w-full rounded-xl py-2 text-sm font-semibold text-accent transition hover:bg-zinc-900 active:scale-[0.98]"
              >
                Show more ({t.sessions.length - shown} older)
              </button>
            )}
          </section>
        )}

        {t?.best && t.heaviest && (
          <section className="grid grid-cols-3 gap-2 text-center">
            {[
              // Weight with its unit, then reps and the date on their own lines so nothing is cut off.
              ["PR", `${formatWeight(t.heaviest.weight)}`, [`× ${t.heaviest.reps} ${t.heaviest.reps === 1 ? "rep" : "reps"}`, shortDate(t.heaviest.date)]],
              [
                "Est. 1RM",
                `${formatWeight(Math.round(t.best.e1rm))}`,
                // Relative strength: how much of your body weight that is.
                bw && !bodyweight ? [`${(t.best.e1rm / bw).toFixed(2)}× body wt`] : [`${load(t.best.weight)} × ${t.best.reps}`],
              ],
              ["Sessions", null, [t.sessionsSinceBest ? `${t.sessionsSinceBest} since best` : "last was best"]],
            ].map(([label, value, sub]) => (
              <div key={label as string} className="rounded-xl bg-zinc-900 px-2 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{label}</p>
                <p className="text-lg font-black tabular-nums">
                  {value ?? t.sessions.length}
                  {value && <span className="ml-0.5 text-xs font-semibold text-zinc-500">{unit}</span>}
                </p>
                {(sub as string[]).map((line) => (
                  <p key={line} className="text-[11px] leading-snug text-zinc-500">
                    {line}
                  </p>
                ))}
              </div>
            ))}
          </section>
        )}

        {t && t.points.length >= 2 && <ProgressChart title="Estimated 1RM" unit={unit} points={t.points} />}

        {bodyweight && t?.last && (
          <p className="text-xs text-zinc-500">
            {bw === null
              ? "Log your body weight in Settings to count it in these numbers."
              : `Loads include your body weight (${formatWeight(bw)} ${unit}).`}
          </p>
        )}
      </div>
    </dialog>
  );
}
