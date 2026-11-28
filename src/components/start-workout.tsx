"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { createWorkout } from "@/app/actions";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { doneThisWeek } from "@/lib/this-week";
import { CalendarIcon, CheckIcon, PlusIcon } from "./icons";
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
 * The workout date, under the card's title: a small underlined accent line ("Today · Sat,
 * Nov 28") with a calendar icon. Tapping it opens the native date picker.
 */
function DateField() {
  const [today] = useState(() => localISODate(new Date()));
  const [date, setDate] = useState(today);
  const d = parse(today);
  const yesterday = localISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
  const label = date === today ? "Today" : date === yesterday ? "Yesterday" : null;
  const full = parse(date).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: date.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });

  return (
    <div className="relative -ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-accent transition focus-within:ring-2 focus-within:ring-accent/40 hover:bg-accent/8">
      <CalendarIcon className="h-4 w-4 shrink-0" />
      {/* Underlined like a link, so it reads as tappable without a dropdown arrow. */}
      <span className="truncate underline decoration-accent/50 decoration-1 underline-offset-4">
        {label ? `${label} · ${full}` : full}
      </span>
      {/* Invisible native input over the whole line, so a tap opens the system date picker. */}
      <input
        name="performed_on"
        type="date"
        value={date}
        required
        onChange={(e) => e.target.value && setDate(e.target.value)}
        onClick={(e) => e.currentTarget.showPicker?.()}
        aria-label={`Workout date: ${label ? `${label}, ` : ""}${full}. Change date`}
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
  title,
  types,
  done = [],
  today = null,
}: {
  /** The card's heading, e.g. "Start a workout"; the date sits right under it. */
  title: string;
  types: WorkoutType[];
  /** Finished workouts of the split in the last week or so, to mark what's done this week. */
  done?: { typeId: string; date: string }[];
  /** The viewer's date (YYYY-MM-DD); null until the browser knows it. */
  today?: string | null;
}) {
  const [other, setOther] = useState(types.length === 0);

  return (
    <form action={createWorkout} className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        <DateField />
      </div>

      {types.length > 0 && (
        <div className="grid gap-2">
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
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 text-sm font-semibold text-zinc-400 transition hover:border-zinc-500 hover:text-zinc-100 active:scale-[0.99]"
            >
              <PlusIcon className="h-4 w-4" strokeWidth={2.5} /> Other workout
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
