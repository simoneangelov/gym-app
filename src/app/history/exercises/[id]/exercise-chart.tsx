"use client";

import { useState } from "react";
import { ProgressChart, type ProgressPoint } from "@/components/progress-chart";

export type ChartMetric = { key: string; label: string; unit: string; points: ProgressPoint[]; decimals?: number };

/** One chart with a switch above it for what it shows (est. 1RM, top weight, volume…). */
export function ExerciseChart({ metrics }: { metrics: ChartMetric[] }) {
  const [key, setKey] = useState(metrics[0]?.key);
  const metric = metrics.find((m) => m.key === key) ?? metrics[0];
  if (!metric) return null;

  return (
    <div className="space-y-3">
      {metrics.length > 1 && (
        <div role="tablist" aria-label="Chart" className="flex gap-1 rounded-xl bg-zinc-800/50 p-1">
          {metrics.map((m) => (
            <button
              key={m.key}
              type="button"
              role="tab"
              aria-selected={m.key === metric.key}
              onClick={() => setKey(m.key)}
              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                m.key === metric.key ? "bg-zinc-700/70 text-zinc-100 shadow-sm" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
      <ProgressChart title={metric.label} unit={metric.unit} points={metric.points} decimals={metric.decimals} showTitle={false} />
    </div>
  );
}
