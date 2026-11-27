"use client";

import { useActionState } from "react";
import { logBodyWeight } from "@/app/actions";
import { NumberField } from "@/components/number-field";
import { ProgressChart } from "@/components/progress-chart";
import { formatDate, formatWeight } from "@/lib/format";
import type { WeightUnit } from "@/lib/units";

/**
 * Settings → Body weight: log today's weight (a second save the same day replaces it), see
 * the latest entry, and a chart once there are two or more.
 */
export function BodyWeightForm({ unit, log }: { unit: WeightUnit; log: { date: string; weight: number }[] }) {
  const [state, action, pending] = useActionState(logBodyWeight, undefined);
  const latest = log.at(-1);

  return (
    <div className="space-y-3">
      <form action={action} className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <NumberField name="body_weight" label="Body weight" suffix={unit} hint={latest?.weight} decimal required />
        </div>
        <button className="btn-primary h-13 shrink-0 px-5" disabled={pending}>
          {pending ? "…" : "Save"}
        </button>
      </form>
      {state?.error && <p className="text-sm text-amber-400">{state.error}</p>}
      {latest && (
        <p className="text-sm text-zinc-400">
          Last: <span className="font-semibold text-zinc-200">{formatWeight(latest.weight)} {unit}</span> ·{" "}
          {formatDate(latest.date)}
        </p>
      )}
      {log.length >= 2 && (
        <ProgressChart title="Body weight" unit={unit} points={log.map((e) => ({ date: e.date, value: e.weight }))} />
      )}
    </div>
  );
}
