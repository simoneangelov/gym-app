"use client";

import { useState, useTransition } from "react";
import { addCardioEntry, deleteCardioEntry, updateCardioEntry } from "@/app/actions";
import {
  cardioSummary,
  fillFromPace,
  formatDistance,
  formatDuration,
  fromMeters,
  paceAndSpeed,
  parseDuration,
  parsePace,
  toMeters,
  type DistanceUnit,
} from "@/lib/cardio";
import { TrashIcon } from "./icons";
import { SubmitButton } from "./submit-button";

export type CardioEntry = {
  id: string;
  duration_seconds: number | null;
  distance_m: number | null;
  avg_heart_rate: number | null;
  effort: number | null;
  notes: string | null;
};

type Field = "time" | "distance" | "pace";

/** A labeled box with an optional unit inside. A worked-out value shows in the accent color. */
function CardioField({
  label,
  labelUnit,
  suffix,
  calculated,
  placeholder,
  ...input
}: {
  label: string;
  /** Unit after the label. */
  labelUnit?: string;
  /** Unit inside the box, after the number. */
  suffix?: string;
  /** Worked out from the other two boxes; shown while this one is empty. */
  calculated?: string;
} & React.ComponentProps<"input">) {
  return (
    <label className="min-w-0 space-y-1">
      <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        {label}
        {labelUnit && <span className="normal-case"> {labelUnit}</span>}
      </span>
      <span className="relative block">
        <input
          {...input}
          placeholder={calculated ?? placeholder}
          autoComplete="off"
          className={`field h-12 pl-2.5! tabular-nums ${suffix ? "pr-8!" : "pr-1!"} ${
            calculated ? "placeholder:font-semibold placeholder:text-accent" : ""
          }`}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-sm text-zinc-500">{suffix}</span>
        )}
      </span>
    </label>
  );
}

/**
 * Log or edit one cardio entry. Every field is optional except that you need a time or a
 * distance. Fill in any two of time, distance and pace and the third is worked out live; if
 * you type in all three, the one you typed longest ago becomes the worked-out one. Effort is the 1–10 scale
 * (how hard it felt), and notes are for anything else (heart rate, breaks, weather…).
 */
function CardioForm({
  workoutId,
  exerciseId,
  unit,
  entry,
  label,
  onDone,
  onCancel,
}: {
  workoutId: string;
  exerciseId: string;
  unit: DistanceUnit;
  entry?: CardioEntry;
  /** Names the form for screen readers (the exercise's name). */
  label?: string;
  onDone?: () => void;
  /** Shows a Cancel button (when editing a logged entry). */
  onCancel?: () => void;
}) {
  const loggedDistance = entry?.distance_m ? formatDistance(entry.distance_m, unit) : "";
  const [text, setText] = useState<Record<Field, string>>({
    time: entry?.duration_seconds ? formatDuration(entry.duration_seconds) : "",
    distance: loggedDistance,
    pace: "",
  });
  /** The boxes, typed in longest ago first. */
  const [order, setOrder] = useState<Field[]>(["pace", "distance", "time"]);
  const [effort, setEffort] = useState<number | null>(entry?.effort ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // With all three typed, the oldest gives way (its text comes back if another is cleared).
  const shown = order.every((f) => text[f]) ? { ...text, [order[0]]: "" } : text;
  // A logged distance shows rounded; left alone, its exact value is kept so the pace doesn't drift.
  const exactDistance = entry?.distance_m && shown.distance === loggedDistance ? entry.distance_m : null;
  const { seconds, meters } = fillFromPace(
    {
      seconds: parseDuration(shown.time),
      meters: exactDistance ?? (Number(shown.distance) > 0 ? toMeters(Number(shown.distance), unit) : null),
      pace: parsePace(shown.pace),
    },
    unit,
  );
  const ps = paceAndSpeed(seconds, meters, unit);
  const calculated: Record<Field, string | undefined> = {
    time: ps && seconds ? formatDuration(seconds) : undefined,
    distance: ps && meters ? formatDistance(meters, unit) : undefined,
    pace: ps ? formatDuration(ps.pace) : undefined,
  };
  const fieldProps = (f: Field) => ({
    value: shown[f],
    calculated: shown[f] ? undefined : calculated[f],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setText((t) => ({ ...t, [f]: value }));
      setOrder((o) => [...o.filter((x) => x !== f), f]);
    },
  });

  return (
    <form
      action={(fd) =>
        start(async () => {
          fd.set("workout_id", workoutId);
          fd.set("exercise_id", exerciseId);
          if (exactDistance) fd.set("distance", String(fromMeters(exactDistance, unit)));
          if (effort) fd.set("effort", String(effort));
          const result = entry ? await updateCardioEntry(undefined, fd) : await addCardioEntry(undefined, fd);
          if (result?.error) setError(result.error);
          else {
            setError(null);
            onDone?.();
          }
        })
      }
      aria-label={label}
      // No box of its own: it sits right in the exercise card.
      className="space-y-3"
    >
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <div className="grid grid-cols-3 gap-2">
        <CardioField
          label="Time"
          name="duration"
          {...fieldProps("time")}
          placeholder="28:40"
          inputMode="numeric"
          // Only when editing: a new entry's form shows as soon as the workout opens.
          autoFocus={!!entry}
        />
        <CardioField
          label="Distance"
          suffix={unit}
          name="distance"
          {...fieldProps("distance")}
          placeholder="3.1"
          type="number"
          step="any"
          min={0}
          inputMode="decimal"
        />
        <CardioField
          label="Pace"
          // By the label, not in the box: "15:30 /mi" doesn't fit on a small phone.
          labelUnit={`/${unit}`}
          name="pace"
          {...fieldProps("pace")}
          // "1530" (no colon on the keypad) tidies up to "15:30".
          onBlur={() => {
            const s = parsePace(shown.pace);
            if (s) setText((t) => ({ ...t, pace: formatDuration(s) }));
          }}
          placeholder="9:15"
          inputMode="numeric"
        />
      </div>

      <p className="text-sm text-zinc-400 tabular-nums">
        {ps ? (
          <>
            Speed{" "}
            <span className="font-semibold text-zinc-100">
              {ps.speed.toFixed(1)} {unit === "mi" ? "mph" : "km/h"}
            </span>
          </>
        ) : (
          "Fill in any two and the third is worked out."
        )}
      </p>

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
                effort === n ? "bg-accent text-zinc-950" : "border border-zinc-800 text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Notes</span>
        <textarea
          name="notes"
          defaultValue={entry?.notes ?? ""}
          rows={2}
          maxLength={500}
          placeholder="Heart rate, how it felt, weather…"
          className="field resize-none py-2"
        />
      </label>

      {error && <p className="text-sm text-amber-400">{error}</p>}
      <div className={`grid gap-2 ${onCancel ? "grid-cols-2" : ""}`}>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-ghost h-11">
            Cancel
          </button>
        )}
        <button className="btn-primary h-11" disabled={pending}>
          {pending ? "Saving…" : entry ? "Save" : "Log it"}
        </button>
      </div>
    </form>
  );
}

/** One logged cardio entry: summary line, effort, notes. Tap to edit. */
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
        <CardioForm
          workoutId={workoutId}
          exerciseId={exerciseId}
          unit={unit}
          entry={entry}
          onDone={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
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

  const extra = entry.effort ? `Effort ${entry.effort}/10` : "";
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

/**
 * A cardio exercise's card body. It's filled in once, not set by set: until it's logged the
 * fields show right away; after that, its summary (tap to edit).
 */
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
  return (
    <div className="mt-2 space-y-2">
      {entries.length > 0 ? (
        <ul className="space-y-1">
          {entries.map((e) => (
            <CardioRow key={e.id} entry={e} workoutId={workoutId} exerciseId={exerciseId} unit={unit} readOnly={readOnly} />
          ))}
        </ul>
      ) : (
        !readOnly && <CardioForm workoutId={workoutId} exerciseId={exerciseId} unit={unit} label={exerciseName} />
      )}
    </div>
  );
}
