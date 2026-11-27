"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { createWorkout } from "@/app/actions";
import type { WorkoutType } from "@/lib/supabase/server";
import { SubmitButton } from "./submit-button";

function localToday() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

/** One split choice. Tapping it submits the form with that type, starting the workout. */
function TypeButton({ type }: { type: WorkoutType }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("workout_type_id") === type.id;
  return (
    <button
      name="workout_type_id"
      value={type.id}
      disabled={pending}
      className="btn-ghost h-14 justify-between px-4 text-base disabled:opacity-60"
    >
      <span className="truncate">{type.name}</span>
      <span className="shrink-0 text-xs font-normal text-zinc-500">
        {mine ? "Starting…" : `${type.per_week}× / week`}
      </span>
    </button>
  );
}

/**
 * Starts a workout. With a split set up in Settings, pick one of its workout types, or
 * "Other" to type a name. Shared by the page and the tab bar sheet.
 */
export function StartWorkoutForm({
  onCancel,
  types = [],
  className = "",
}: {
  onCancel: () => void;
  types?: WorkoutType[];
  className?: string;
}) {
  const [other, setOther] = useState(types.length === 0);

  return (
    <form action={createWorkout} className={`space-y-3 ${className}`}>
      <label className="flex items-center justify-between gap-3 text-sm text-zinc-400">
        Date
        <input
          name="performed_on"
          type="date"
          defaultValue={localToday()}
          aria-label="Date"
          className="field max-w-[11rem] py-2"
        />
      </label>

      {types.length > 0 && (
        <div className="grid gap-2">
          {types.map((t) => (
            <TypeButton key={t.id} type={t} />
          ))}
          {!other && (
            <button type="button" onClick={() => setOther(true)} className="btn-ghost h-14 justify-start px-4 text-base">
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

      {types.length === 0 && (
        <p className="text-center text-xs text-zinc-500">
          Tip: set up your split in{" "}
          <Link href="/settings" onClick={onCancel} className="font-medium text-accent">
            Settings
          </Link>{" "}
          to pick workouts here instead of typing.
        </p>
      )}

      <button type="button" onClick={onCancel} className="btn w-full text-zinc-400">
        Cancel
      </button>
    </form>
  );
}

/** Inline start button for wider screens, where there is no bottom tab bar. */
export function StartWorkout({ types = [] }: { types?: WorkoutType[] }) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary h-14 w-full text-base">
        + Start workout
      </button>
    );
  }

  return <StartWorkoutForm onCancel={() => setOpen(false)} types={types} className="card p-4" />;
}
