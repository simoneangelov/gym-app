"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { createWorkout, leaveVisitorMode } from "@/app/actions";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { CalendarIcon, ChevronDownIcon, XIcon } from "./icons";
import { SubmitButton } from "./submit-button";

function parse(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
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
 * Starts a workout. With a split set up in Settings, pick one of its workout types, or
 * "Other" to type a name.
 */
function StartWorkoutForm({ types }: { types: WorkoutType[] }) {
  const [other, setOther] = useState(types.length === 0);

  return (
    <form action={createWorkout} className="space-y-5">
      <DateField />

      {types.length > 0 && (
        <div className="grid gap-2">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Choose your workout</p>
          {types.map((t) => (
            <TypeButton key={t.id} type={t} />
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

/**
 * Centered "Start workout" dialog. Closes with the X, Escape, or a tap outside it.
 * Visitors get a sign-in prompt instead of the form.
 */
export function StartWorkoutDialog({
  open,
  onClose,
  types = [],
  readOnly = false,
}: {
  open: boolean;
  onClose: () => void;
  types?: WorkoutType[];
  readOnly?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="start-workout-title"
      onClose={onClose}
      // A click on the dimmed backdrop lands on the dialog element itself, outside the panel.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-3xl border border-zinc-800 bg-bg p-0 text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="p-5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 id="start-workout-title" className="text-xl font-bold tracking-tight">
            Start workout
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 grid h-10 w-10 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>
        {open &&
          (readOnly ? (
            <div className="space-y-3">
              <p className="text-sm text-zinc-400">You&apos;re viewing as a visitor. Sign in to log your own workouts.</p>
              <form action={leaveVisitorMode}>
                <button className="btn-primary h-12 w-full text-base">Sign in</button>
              </form>
            </div>
          ) : (
            // Mounted only while open, so each open starts fresh with today's date.
            <StartWorkoutForm types={types} />
          ))}
      </div>
    </dialog>
  );
}

/** Start button for wider screens, where there is no bottom tab bar. Opens the same dialog. */
export function StartWorkout({ types = [] }: { types?: WorkoutType[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-primary h-14 w-full text-base">
        + Start workout
      </button>
      <StartWorkoutDialog open={open} onClose={() => setOpen(false)} types={types} />
    </>
  );
}
