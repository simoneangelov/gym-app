"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { createWorkout } from "@/app/actions";
import { localISODate } from "@/lib/format";
import type { WorkoutType } from "@/lib/supabase/server";
import { doneThisWeek } from "@/lib/this-week";
import { Glow } from "./glow";
import { CalendarIcon, CheckIcon, PlayIcon, PlusIcon } from "./icons";
import { Monogram } from "./monogram";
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
function TypeButton({
  type,
  done,
  note,
}: {
  type: WorkoutType;
  done: ReturnType<typeof doneThisWeek>;
  /** When it's planned this week ("Monday", "Missed Thu"), if not done yet. */
  note?: string;
}) {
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
        {!done && note && <span className="mt-0.5 block text-xs font-normal text-zinc-400">{note}</span>}
      </span>
      <span className="shrink-0 text-xs font-normal text-zinc-500">
        {mine ? "Starting…" : type.days?.length ? "" : `${type.per_week}× / week`}
      </span>
    </button>
  );
}

/** "Leg press · Front squat · Hip thrust · +2 more" from a template's exercise names. */
function preview(names: string[]) {
  const shown = names.slice(0, 3).join(" · ");
  return names.length > 3 ? `${shown} · +${names.length - 3} more` : shown;
}

/**
 * The big accent card for the workout to do now (today's planned one, a missed one, or the
 * next one in your split), in the live banner's style: why it's up ("Today", "Missed
 * Thursday", "Up next"), its name, the exercises its template starts with, and a play
 * button. The whole card starts it.
 */
function UpNextButton({ type, exercises, eyebrow }: { type: WorkoutType; exercises: string[]; eyebrow: string }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("workout_type_id") === type.id;
  return (
    <button
      name="workout_type_id"
      value={type.id}
      disabled={pending}
      className="relative block w-full overflow-hidden rounded-3xl bg-accent p-5 text-left text-zinc-950 shadow-[0_18px_50px_-18px_var(--color-accent)] transition active:scale-[0.98] disabled:opacity-80"
    >
      <Glow />
      {/* Barbie theme: a faint monogram sticker, like the live banner's. */}
      <span className="barbie-only absolute right-[6%] bottom-3 rotate-6 opacity-30">
        <Monogram letter="S" size={96} sparkle={false} />
      </span>
      <span className="relative flex items-end justify-between gap-4">
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] opacity-80">
            <span className="h-2 w-2 rounded-full bg-zinc-950 motion-safe:animate-pulse" /> {eyebrow}
          </span>
          <span className="mt-2 block text-3xl leading-none font-black tracking-tight break-words">{type.name}</span>
          {exercises.length > 0 && (
            <span className="mt-2.5 block text-sm font-medium opacity-80">{preview(exercises)}</span>
          )}
        </span>
        <span
          aria-hidden
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-zinc-950 text-accent shadow-lg"
        >
          {mine ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : (
            <PlayIcon className="ml-0.5 h-6 w-6" />
          )}
        </span>
      </span>
      <span className="sr-only">{mine ? "Starting…" : `Start ${type.name}`}</span>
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
  templates = {},
  featured,
  notes = {},
}: {
  /**
   * The workout for the big card and why ("Today", "Missed Thursday"). Left out: the first
   * one in the split not done as often as planned this week. null: no big card.
   */
  featured?: { typeId: string; eyebrow: string } | null;
  /** Per workout, when it's planned this week ("Monday"), shown on its row. */
  notes?: Record<string, string>;
  /** The heading, e.g. "Let's get after it."; the date sits right under it. */
  title: string;
  types: WorkoutType[];
  /** Each split workout's template exercise names, in order, for the Up next card. */
  templates?: Record<string, string[]>;
  /** Finished workouts of the split in the last week or so, to mark what's done this week. */
  done?: { typeId: string; date: string }[];
  /** The viewer's date (YYYY-MM-DD); null until the browser knows it. */
  today?: string | null;
}) {
  const [other, setOther] = useState(types.length === 0);
  const status = (t: WorkoutType) =>
    today ? doneThisWeek(done.filter((d) => d.typeId === t.id).map((d) => d.date), today) : null;
  // Up next: as given, else the first workout of the split not done as often as planned this week.
  const upNext =
    featured === null
      ? undefined
      : featured
        ? types.find((t) => t.id === featured.typeId)
        : today
          ? types.find((t) => (status(t)?.count ?? 0) < t.per_week)
          : undefined;
  const rest = types.filter((t) => t !== upNext);

  return (
    <form action={createWorkout} className="space-y-5">
      <div className="px-1">
        <h1 className="text-3xl leading-tight font-black tracking-tight">{title}</h1>
        <DateField />
      </div>

      {upNext && (
        <UpNextButton type={upNext} exercises={templates[upNext.id] ?? []} eyebrow={featured?.eyebrow ?? "Up next"} />
      )}

      {types.length > 0 && (
        <div className="grid gap-2">
          {upNext && rest.length > 0 && (
            <p className="px-1 pt-1 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">Or pick another</p>
          )}
          {rest.map((t) => (
            <TypeButton key={t.id} type={t} done={status(t)} note={notes[t.id]} />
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
