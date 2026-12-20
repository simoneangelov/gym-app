"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { getExerciseTrend } from "@/app/actions";
import { formatDate, formatWeight, localISODate } from "@/lib/format";
import { analyzeTrend, withBodyWeight, type Trend } from "@/lib/trends";
import type { WeightUnit } from "@/lib/units";
import { XIcon } from "./icons";
import { ProgressChart } from "./progress-chart";

/** "120 × 5 · 120 × 5 · 115 × 6" with repeats folded: "120 × 5 ×2 · 115 × 6". */
function setsLine(sets: { weight: number; reps: number; set_type?: string | null }[]) {
  const parts: { label: string; n: number }[] = [];
  for (const s of sets) {
    const label = `${formatWeight(s.weight)} × ${s.reps}${s.set_type === "drop" ? " (drop)" : s.set_type === "warmup" ? " (warm-up)" : ""}`;
    const prev = parts.at(-1);
    if (prev && prev.label === label) prev.n++;
    else parts.push({ label, n: 1 });
  }
  return parts.map((p) => (p.n > 1 ? `${p.label} ×${p.n}` : p.label)).join(" · ");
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
                  <p className="mt-0.5 text-sm font-semibold tabular-nums">{setsLine(s.sets)}</p>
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
              ["PR", `${formatWeight(t.heaviest.weight)}`, `× ${t.heaviest.reps} · ${formatDate(t.heaviest.date)}`],
              [
                "Est. 1RM",
                `${formatWeight(Math.round(t.best.e1rm))}`,
                // Relative strength: how much of your body weight that is.
                bw && !bodyweight ? `${(t.best.e1rm / bw).toFixed(2)}× body wt` : `${load(t.best.weight)} × ${t.best.reps}`,
              ],
              ["Sessions", String(t.sessions.length), t.sessionsSinceBest ? `${t.sessionsSinceBest} since best` : "last was best"],
            ].map(([label, value, sub]) => (
              <div key={label} className="rounded-xl bg-zinc-900 px-2 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{label}</p>
                <p className="text-lg font-black tabular-nums">{value}</p>
                <p className="truncate text-[11px] text-zinc-500">{sub}</p>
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
