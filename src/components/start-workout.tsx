"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { createWorkout } from "@/app/actions";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { doneThisWeek } from "@/lib/this-week";
import { CalendarIcon, CheckIcon, ChevronDownIcon } from "./icons";
import { SubmitButton } from "./submit-button";

function parse(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * One split choice. Tapping it submits the form with that type, starting the workout. Once
 * it's done this week it says when ("Done Tuesday") and, when that's as many times as
 * planned, fades back. It can still be started again.
 */
function TypeButton({ type, done }: { type: WorkoutType; done: ReturnType<typeof doneThisWeek> }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("workout_type_id") === type.id;
  const complete = !!done && done.count >= type.per_week;
  return (
    <button
      name="workout_type_id"
      value={type.id}
      disabled={pending}
      className={`btn-ghost h-14 justify-between px-4 text-base transition-opacity disabled:opacity-60 ${
        complete && !mine ? "opacity-45 hover:opacity-80" : ""
      }`}
    >
      <span className="min-w-0 text-left">
        <span className="block truncate">{type.name}</span>
        {done && (
          <span className="mt-0.5 flex items-center gap-1 text-xs font-normal text-zinc-400">
            <CheckIcon className="h-3 w-3 shrink-0" strokeWidth={3} />
            {done.label}
            {type.per_week > 1 && ` · ${done.count} of ${type.per_week}`}
          </span>
        )}
      </span>
      <span className="shrink-0 text-xs font-normal text-zinc-500">
        {mine ? "Starting…" : `${type.per_week}× / week`}
      </span>
    </button>
  );
}

/**
 * The workout date as a form row, the iOS "compact date picker" pattern: a "Date" label with
 * the value on the right in the accent color ("Today, Thu, Nov 26"), so the default is
 * obvious and it reads as a setting of the workout, not one of the choices. Tapping
 * anywhere on the row opens the native date picker.
 */
function DateField() {
  const [today] = useState(() => localISODate(new Date()));
  const [date, setDate] = useState(today);
  const d = parse(today);
  const yesterday = localISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
  const label = date === today ? "Today" : date === yesterday ? "Yesterday" : parse(date).toLocaleDateString(undefined, { weekday: "long" });
  const full = parse(date).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: date.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });

  return (
    <div className="relative flex min-h-12 items-center justify-between gap-3 border-y border-zinc-800 text-base transition focus-within:border-accent">
      <span className="flex items-center gap-2 text-zinc-400">
        <CalendarIcon className="h-5 w-5 shrink-0" /> Date
      </span>
      <span className="flex min-w-0 items-center gap-1 font-medium text-accent">
        <span className="truncate">{label === full ? label : `${label}, ${full}`}</span>
        <ChevronDownIcon className="h-4 w-4 shrink-0 -rotate-90" />
      </span>
      {/* Invisible native input over the whole row, so a tap opens the system date picker. */}
      <input
        name="performed_on"
        type="date"
        value={date}
        required
        onChange={(e) => e.target.value && setDate(e.target.value)}
        onClick={(e) => e.currentTarget.showPicker?.()}
        aria-label={`Workout date: ${label}, ${full}. Change date`}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

/**
 * Starts a workout (on the Today tab). With a split set up in Settings, pick one of its
 * workout types, or "Other" to type a name.
 */
export function StartWorkoutForm({
  types,
  done = [],
  today = null,
}: {
  types: WorkoutType[];
  /** Finished workouts of the split in the last week or so, to mark what's done this week. */
  done?: { typeId: string; date: string }[];
  /** The viewer's date (YYYY-MM-DD); null until the browser knows it. */
  today?: string | null;
}) {
  const [other, setOther] = useState(types.length === 0);

  return (
    <form action={createWorkout} className="space-y-5">
      <DateField />

      {types.length > 0 && (
        <div className="grid gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Choose your workout</p>
          {types.map((t) => (
            <TypeButton
              key={t.id}
              type={t}
              done={today ? doneThisWeek(done.filter((d) => d.typeId === t.id).map((d) => d.date), today) : null}
            />
          ))}
          {!other && (
            <button
              type="button"
              onClick={() => setOther(true)}
              className="btn h-14 justify-start border border-dashed border-zinc-700 px-4 text-base text-zinc-400 hover:text-zinc-100"
            >
              Other…
            </button>
          )}
        </div>
      )}

      {other && (
        <div className="space-y-2">
          <input
            name="workout_name"
            placeholder={types.length ? "Name this workout" : "Push day, Legs, …"}
            autoFocus={types.length > 0}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="go"
            aria-label="Workout name"
            className="field"
            maxLength={80}
          />
          <SubmitButton className="btn-primary h-12 w-full text-base" pendingText="Starting…">
            Start
          </SubmitButton>
        </div>
      )}

    </form>
  );
}
