"use client";

import { useState } from "react";
import type { ExerciseStat } from "@/lib/analytics";
import { formatWeight } from "@/lib/format";
import type { WeightUnit } from "@/lib/units";

type Kind = "pr" | "e1rm";

const short = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

/**
 * Personal bests on Analytics, two kinds behind a small switch: real PRs (the heaviest weight
 * you've actually lifted, and for how many reps) and your best estimated 1RM. Newest first.
 */
export function PersonalBestsCard({ prs, e1rms, unit }: { prs: ExerciseStat[]; e1rms: ExerciseStat[]; unit: WeightUnit }) {
  const [kind, setKind] = useState<Kind>("pr");
  if (!prs.length && !e1rms.length) return null;
  const rows = kind === "pr" ? prs : e1rms;

  return (
    <section className="card p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Personal bests</h2>
        <div className="flex shrink-0 rounded-full bg-zinc-800/70 p-0.5 text-xs font-semibold" role="group" aria-label="Kind of best">
          {(
            [
              ["pr", "PRs"],
              ["e1rm", "Est. 1RM"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={`min-h-8 rounded-full px-3 transition active:scale-95 ${
                kind === k ? "bg-accent text-bg" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="divide-y divide-zinc-800/80">
        {rows.map((e) =>
          kind === "pr" && e.pr ? (
            <li key={e.name} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0 truncate font-medium">{e.name}</span>
              <span className="shrink-0 text-right">
                <span className="font-semibold tabular-nums">
                  {formatWeight(e.pr.weight)} {unit}
                  <span className="font-normal text-zinc-400"> × {e.pr.reps}</span>
                </span>
                <span className="block text-xs text-zinc-500">{short(e.pr.date)}</span>
              </span>
            </li>
          ) : (
            <li key={e.name} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0 truncate font-medium">{e.name}</span>
              <span className="shrink-0 text-right">
                <span className="font-semibold tabular-nums">
                  {formatWeight(Math.round(e.bestE1rm))} {unit}
                </span>
                <span className="block text-xs text-zinc-500 tabular-nums">
                  from {formatWeight(e.e1rmSet.weight)} × {e.e1rmSet.reps} · {short(e.bestDate)}
                </span>
              </span>
            </li>
          ),
        )}
      </ul>
      <p className="mt-2 text-xs text-zinc-500">
        {kind === "pr"
          ? "The heaviest weight you've actually lifted."
          : "What you could likely lift once, estimated from your best set (Epley)."}
      </p>
    </section>
  );
}
