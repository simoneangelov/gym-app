"use client";

import { useEffect, useRef, useState } from "react";
import { PICKER_SHEET, PICKER_SHEET_BODY } from "@/components/sheet";
import { BARS, defaultBar, oneRepMax, percentTable, plateLoad, PLATES } from "@/lib/calculator";
import { formatWeight } from "@/lib/format";
import type { WeightUnit } from "@/lib/units";
import { XIcon } from "./icons";

type Tab = "plates" | "percent";

/**
 * "Calculator" from an exercise's ⋯ menu. Two tabs:
 * - Plates: type a weight, pick the bar, and see which plates go on each side.
 * - 1RM %: type a set (weight × reps) for an estimated one-rep max and the weights at 100–50%
 *   of it. Tapping a row loads that weight into Plates.
 * Nothing is saved; it starts from this workout's best set when there is one.
 */
export function CalculatorSheet({
  open,
  onClose,
  exerciseName,
  equipment,
  customEquipment,
  unit,
  bestSet,
}: {
  open: boolean;
  onClose: () => void;
  exerciseName: string;
  /** What it's done with in this workout, to pick the bar to start on. */
  equipment: string | null;
  customEquipment: string | null;
  /** The unit this exercise's weights are in. */
  unit: WeightUnit;
  /** This workout's best working set so far (in `unit`), to start from. */
  bestSet?: { weight: number; reps: number } | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("plates");
  const [target, setTarget] = useState("");
  const startBar = defaultBar({ name: exerciseName, equipment, customEquipment }, unit);
  const [bar, setBar] = useState(startBar);
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      // Start fresh each time, from this workout's best set if there is one.
      setTab("plates");
      setBar(startBar);
      setTarget(bestSet ? formatWeight(bestSet.weight) : "");
      setWeight(bestSet ? formatWeight(bestSet.weight) : "");
      setReps(bestSet ? String(bestSet.reps) : "");
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open, bestSet, startBar]);

  const tabClass = (on: boolean) =>
    `flex-1 rounded-lg py-2 text-center text-sm font-semibold transition ${
      on ? "bg-zinc-700 text-zinc-50 shadow" : "text-zinc-400 hover:text-zinc-200"
    }`;

  return (
    <dialog
      ref={dialog}
      aria-label="Calculator"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={PICKER_SHEET.replace("h-[90dvh]", "h-auto")}
    >
      {open && (
        <div className={`${PICKER_SHEET_BODY} overflow-y-auto no-scrollbar`}>
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight">Calculator</h2>
              <p className="truncate text-sm text-zinc-400">{exerciseName}</p>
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

          <div role="tablist" aria-label="Calculator" className="mb-4 flex gap-1 rounded-xl bg-zinc-800/50 p-1">
            <button type="button" role="tab" aria-selected={tab === "plates"} className={tabClass(tab === "plates")} onClick={() => setTab("plates")}>
              Plates
            </button>
            <button type="button" role="tab" aria-selected={tab === "percent"} className={tabClass(tab === "percent")} onClick={() => setTab("percent")}>
              1RM %
            </button>
          </div>

          {tab === "plates" ? (
            <Plates unit={unit} target={target} setTarget={setTarget} bar={bar} setBar={setBar} />
          ) : (
            <Percent
              unit={unit}
              weight={weight}
              setWeight={setWeight}
              reps={reps}
              setReps={setReps}
              onPick={(w) => {
                setTarget(formatWeight(w));
                setTab("plates");
              }}
            />
          )}
        </div>
      )}
    </dialog>
  );
}

/** A number box with its unit inside, like the set form's. */
function Field({
  label,
  suffix,
  value,
  onChange,
  decimal,
  autoFocus,
}: {
  label: string;
  suffix: string;
  value: string;
  onChange: (v: string) => void;
  decimal?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <label className="block min-w-0 space-y-1">
      <span className="text-xs font-medium text-zinc-400">{label}</span>
      <span className="flex h-13 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 focus-within:border-accent">
        <input
          type="number"
          inputMode={decimal ? "decimal" : "numeric"}
          enterKeyHint="done"
          min={0}
          step={decimal ? "any" : "1"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          placeholder="0"
          autoFocus={autoFocus}
          aria-label={`${label} (${suffix})`}
          className="h-full w-full min-w-0 bg-transparent text-right text-lg font-semibold tabular-nums text-zinc-50 outline-none placeholder:text-zinc-600"
        />
        <span aria-hidden className="w-9 shrink-0 text-sm text-zinc-500">
          {suffix}
        </span>
      </span>
    </label>
  );
}

function Plates({
  unit,
  target,
  setTarget,
  bar,
  setBar,
}: {
  unit: WeightUnit;
  target: string;
  setTarget: (v: string) => void;
  bar: number;
  setBar: (b: number) => void;
}) {
  const t = Number(target);
  const load = target !== "" && t > 0 ? plateLoad(t, bar, unit) : null;
  const biggest = PLATES[unit][0];

  return (
    <div className="space-y-4">
      <Field label="Weight to lift" suffix={unit} value={target} onChange={setTarget} decimal />

      <div className="space-y-1">
        <p className="text-xs font-medium text-zinc-400">Bar</p>
        <div className="flex flex-wrap gap-1.5">
          {BARS[unit].map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={bar === b}
              onClick={() => setBar(b)}
              className={`h-9 rounded-full border px-3.5 text-sm font-medium transition active:scale-95 ${
                bar === b
                  ? "border-accent bg-accent/15 text-accent"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              {b === 0 ? "No bar" : `${formatWeight(b)} ${unit}`}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-zinc-800/40 p-4" aria-live="polite">
        {!load ? (
          <p className="text-center text-sm text-zinc-500">Type a weight to see the plates.</p>
        ) : load.underBar ? (
          <p className="text-center text-sm text-zinc-400">
            That’s lighter than the {formatWeight(bar)} {unit} bar.
          </p>
        ) : (
          <div className="space-y-3">
            {/* One side of the bar: the bar, the collar, then plates outward (sized by weight). */}
            <div className="flex h-24 items-center" aria-hidden>
              <div className={`h-2.5 min-w-6 flex-1 rounded-l-full ${bar > 0 ? "bg-zinc-500" : "bg-zinc-700"}`} />
              <div className="h-6 w-1.5 shrink-0 rounded-sm bg-zinc-400" />
              <div className="flex h-full shrink-0 items-center gap-0.5 px-0.5">
                {load.perSide.map((p, i) => (
                  <div
                    key={i}
                    className={`w-3.5 shrink-0 rounded-[3px] ${
                      p === biggest ? "bg-accent" : p >= biggest / 2 ? "bg-accent/70" : "bg-zinc-300"
                    }`}
                    style={{ height: `${Math.max(22, Math.sqrt(p / biggest) * 100)}%` }}
                  />
                ))}
              </div>
              <div className={`h-2.5 w-5 shrink-0 rounded-r-full ${bar > 0 ? "bg-zinc-500" : "bg-zinc-700"}`} />
            </div>

            {load.perSide.length === 0 ? (
              <p className="text-center text-sm font-semibold">{bar > 0 ? "Just the bar" : "Too light for plates"}</p>
            ) : (
              <div className="space-y-1 text-center">
                <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">Each side</p>
                <p className="text-lg font-bold tabular-nums">
                  {groupPlates(load.perSide)
                    .map(([p, n]) => (n > 1 ? `${n} × ${formatWeight(p)}` : formatWeight(p)))
                    .join("  +  ")}
                </p>
              </div>
            )}
            {load.short > 0 && (
              <p className="text-center text-xs text-zinc-400">
                Closest is {formatWeight(load.loaded)} {unit} ({formatWeight(load.short)} {unit} short).
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** [plate, how many] in order, e.g. [[45, 2], [10, 1]]. */
function groupPlates(plates: number[]) {
  const out: [number, number][] = [];
  for (const p of plates) {
    const last = out.at(-1);
    if (last && last[0] === p) last[1]++;
    else out.push([p, 1]);
  }
  return out;
}

function Percent({
  unit,
  weight,
  setWeight,
  reps,
  setReps,
  onPick,
}: {
  unit: WeightUnit;
  weight: string;
  setWeight: (v: string) => void;
  reps: string;
  setReps: (v: string) => void;
  onPick: (w: number) => void;
}) {
  const w = Number(weight);
  const r = Math.round(Number(reps));
  const max = w > 0 && r > 0 ? oneRepMax(w, r) : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Weight" suffix={unit} value={weight} onChange={setWeight} decimal />
        <Field label="Reps" suffix="reps" value={reps} onChange={setReps} />
      </div>

      {!max ? (
        <p className="rounded-2xl bg-zinc-800/40 p-4 text-center text-sm text-zinc-500">
          Type a set to estimate your one-rep max.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl bg-zinc-800/40 p-4 text-center">
            <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">Estimated 1RM</p>
            <p className="text-3xl font-bold tabular-nums">
              {formatWeight(Math.round(max * 10) / 10)} <span className="text-base font-semibold text-zinc-400">{unit}</span>
            </p>
          </div>
          <ul className="divide-y divide-zinc-800/70 overflow-hidden rounded-2xl border border-zinc-800">
            {percentTable(max, unit).map((row) => (
              <li key={row.pct}>
                <button
                  type="button"
                  onClick={() => onPick(row.weight)}
                  aria-label={`${row.pct}%: ${formatWeight(row.weight)} ${unit}, about ${row.reps} reps. Show plates`}
                  className="flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm transition hover:bg-zinc-800/60 active:bg-zinc-800"
                >
                  <span className="w-12 shrink-0 font-semibold text-zinc-400 tabular-nums">{row.pct}%</span>
                  <span className="flex-1 font-semibold tabular-nums">
                    {formatWeight(row.weight)} {unit}
                  </span>
                  <span className="shrink-0 text-xs text-zinc-500 tabular-nums">{row.reps === 1 ? "1 rep" : `~${row.reps} reps`}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-center text-xs text-zinc-500">Tap a row to see its plates.</p>
        </div>
      )}
    </div>
  );
}
