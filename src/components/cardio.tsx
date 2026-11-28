"use client";

import { useState, useTransition } from "react";
import { addCardioEntry, deleteCardioEntry, updateCardioEntry } from "@/app/actions";
import { cardioSummary, formatDistance, formatDuration, paceAndSpeed, parseDuration, toMeters, type DistanceUnit } from "@/lib/cardio";
import { CheckIcon, PlusIcon, TrashIcon } from "./icons";
import { SubmitButton } from "./submit-button";

export type CardioEntry = {
  id: string;
  duration_seconds: number | null;
  distance_m: number | null;
  avg_heart_rate: number | null;
  effort: number | null;
  notes: string | null;
};

/**
 * Log or edit one cardio entry. Every field is optional except that you need a time or a
 * distance; with both, pace and speed are worked out live. Effort is the 1–10 scale
 * (how hard it felt), heart rate is average bpm, and notes are for breaks, cramps, weather…
 */
function CardioForm({
  workoutId,
  exerciseId,
  unit,
  entry,
  onDone,
}: {
  workoutId: string;
  exerciseId: string;
  unit: DistanceUnit;
  entry?: CardioEntry;
  onDone: () => void;
}) {
  const [duration, setDuration] = useState(entry?.duration_seconds ? formatDuration(entry.duration_seconds) : "");
  const [distance, setDistance] = useState(entry?.distance_m ? formatDistance(entry.distance_m, unit) : "");
  const [effort, setEffort] = useState<number | null>(entry?.effort ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const seconds = parseDuration(duration);
  const meters = Number(distance) > 0 ? toMeters(Number(distance), unit) : null;
  const ps = paceAndSpeed(seconds, meters, unit);
  const field = "field h-12";

  return (
    <form
      action={(fd) =>
        start(async () => {
          fd.set("workout_id", workoutId);
          fd.set("exercise_id", exerciseId);
          if (effort) fd.set("effort", String(effort));
          const result = entry ? await updateCardioEntry(undefined, fd) : await addCardioEntry(undefined, fd);
          if (result?.error) setError(result.error);
          else onDone();
        })
      }
      className="space-y-3 rounded-xl bg-zinc-800/30 p-3"
    >
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Time</span>
          <input
            name="duration"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="28:40"
            inputMode="numeric"
            autoComplete="off"
            autoFocus={!entry}
            className={field}
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Distance ({unit})</span>
          <input
            name="distance"
            value={distance}
            onChange={(e) => setDistance(e.target.value)}
            placeholder="3.1"
            type="number"
            step="any"
            min={0}
            inputMode="decimal"
            className={field}
          />
        </label>
      </div>

      {ps && (
        <p className="text-sm text-zinc-400 tabular-nums">
          Pace <span className="font-semibold text-zinc-100">{formatDuration(ps.pace)} /{unit}</span> · Speed{" "}
          <span className="font-semibold text-zinc-100">
            {ps.speed.toFixed(1)} {unit === "mi" ? "mph" : "km/h"}
          </span>
        </p>
      )}

      <div className="space-y-1">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Effort (1 easy · 10 all-out)</span>
        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setEffort(effort === n ? null : n)}
              aria-pressed={effort === n}
              className={`h-9 rounded-lg text-sm font-semibold tabular-nums transition ${
                effort === n ? "bg-accent text-zinc-950" : "bg-zinc-900 text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Avg heart rate (bpm)</span>
        <input
          name="avg_heart_rate"
          defaultValue={entry?.avg_heart_rate ?? ""}
          type="number"
          min={30}
          max={250}
          inputMode="numeric"
          placeholder="Optional"
          className={field}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Notes</span>
        <textarea
          name="notes"
          defaultValue={entry?.notes ?? ""}
          rows={2}
          maxLength={500}
          placeholder="Breaks, how it felt, cramps, weather…"
          className="field resize-none py-2"
        />
      </label>

      {error && <p className="text-sm text-amber-400">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onDone} className="btn-ghost h-11">
          Cancel
        </button>
        <button className="btn-primary h-11" disabled={pending}>
          {pending ? "Saving…" : entry ? "Save" : "Log it"}
        </button>
      </div>
    </form>
  );
}

/** One logged cardio entry: summary line, effort / heart rate, notes. Tap to edit. */
function CardioRow({
  entry,
  workoutId,
  exerciseId,
  unit,
  readOnly,
}: {
  entry: CardioEntry;
  workoutId: string;
  exerciseId: string;
  unit: DistanceUnit;
  readOnly: boolean;
}) {
  const [editing, setEditing] = useState(false);
  if (editing)
    return (
      <li className="space-y-2">
        <CardioForm workoutId={workoutId} exerciseId={exerciseId} unit={unit} entry={entry} onDone={() => setEditing(false)} />
        <form action={deleteCardioEntry} className="flex justify-end">
          <input type="hidden" name="id" value={entry.id} />
          <input type="hidden" name="workout_id" value={workoutId} />
          <SubmitButton
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm text-zinc-500 transition hover:text-red-400"
            confirmText="Delete this entry?"
          >
            <TrashIcon className="h-4 w-4" /> Delete
          </SubmitButton>
        </form>
      </li>
    );

  const extra = [entry.effort ? `Effort ${entry.effort}/10` : null, entry.avg_heart_rate ? `${entry.avg_heart_rate} bpm` : null]
    .filter(Boolean)
    .join(" · ");
  const body = (
    <>
      <p className="text-base font-bold tabular-nums">{cardioSummary(entry, unit)}</p>
      {extra && <p className="text-xs text-zinc-500 tabular-nums">{extra}</p>}
      {entry.notes && <p className="mt-0.5 text-sm whitespace-pre-wrap text-zinc-400">{entry.notes}</p>}
    </>
  );
  return (
    <li>
      {readOnly ? (
        <div className="py-2">{body}</div>
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-2 text-left transition hover:bg-zinc-800/30 active:bg-zinc-800/50"
        >
          {body}
        </button>
      )}
    </li>
  );
}

/** A cardio exercise's card body: its entries, then "＋ Log" to add one. */
export function CardioLog({
  workoutId,
  exerciseId,
  exerciseName,
  unit,
  entries,
  readOnly = false,
}: {
  workoutId: string;
  exerciseId: string;
  exerciseName: string;
  unit: DistanceUnit;
  entries: CardioEntry[];
  readOnly?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="mt-2 space-y-2">
      {entries.length > 0 && (
        <ul className="space-y-1">
          {entries.map((e) => (
            <CardioRow key={e.id} entry={e} workoutId={workoutId} exerciseId={exerciseId} unit={unit} readOnly={readOnly} />
          ))}
        </ul>
      )}
      {!readOnly &&
        (adding ? (
          <CardioForm workoutId={workoutId} exerciseId={exerciseId} unit={unit} onDone={() => setAdding(false)} />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            aria-label={`Log ${exerciseName}`}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-accent/40 bg-accent/8 text-sm font-bold text-accent transition hover:bg-accent/12 active:scale-[0.99]"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-zinc-950">
              {entries.length ? <PlusIcon className="h-3.5 w-3.5" strokeWidth={3} /> : <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />}
            </span>
            {entries.length ? "Log another" : `Log ${exerciseName.toLowerCase()}`}
          </button>
        ))}
    </div>
  );
}
