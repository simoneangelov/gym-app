"use client";

import { useEffect, useRef, useState } from "react";
import { createWorkout, scheduleWorkout, setDayNote, setRestDay } from "@/app/actions";
import type { WorkoutType } from "@/lib/supabase/server";
import type { CalendarEdit } from "./this-week";
import { CalendarIcon, ChevronLeftIcon, MoonIcon, NoteIcon, PlayIcon, XIcon } from "./icons";
import { SubmitButton } from "./submit-button";

export type DayStep = "menu" | "note" | "schedule" | "log";
type Step = DayStep;

function parse(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** One choice on the sheet's first screen: an icon, a title and a line under it. */
function Option({
  icon,
  title,
  sub,
  onClick,
  pending = false,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  onClick: () => void;
  pending?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="flex min-h-16 w-full items-center gap-3 rounded-2xl border border-zinc-800 px-3 py-2.5 text-left transition hover:border-zinc-600 active:scale-[0.99] disabled:opacity-60"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/12 text-accent">{icon}</span>
      <span className="min-w-0">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-zinc-400">{sub}</span>
      </span>
    </button>
  );
}

/** Split choices as pills; `picked` is highlighted. */
/** Where one of the split's workouts stands that week: "Done Mon · Thu", "Any day", … */
export type TypeStatus = Record<string, string>;

function TypePills({
  types,
  picked,
  onPick,
  custom,
  onCustom,
  status,
}: {
  /** Each workout's status that week (by type id), shown under its name. */
  status?: TypeStatus;
  types: WorkoutType[];
  picked: string | null;
  onPick: (id: string) => void;
  custom: boolean;
  onCustom: () => void;
}) {
  const pill = (on: boolean) =>
    `min-h-10 rounded-2xl border px-4 py-1 text-sm font-semibold transition active:scale-95 ${
      on ? "border-accent bg-accent text-zinc-950" : "border-zinc-700 text-zinc-200 hover:border-zinc-500"
    }`;
  return (
    <div className="flex flex-wrap gap-2">
      {types.map((t) => (
        <button key={t.id} type="button" aria-pressed={picked === t.id} onClick={() => onPick(t.id)} className={pill(picked === t.id)}>
          <span className="block">{t.name}</span>
          {status?.[t.id] && (
            <span className={`block text-[11px] leading-tight font-medium ${picked === t.id ? "text-zinc-950/70" : "text-zinc-500"}`}>
              {status[t.id]}
            </span>
          )}
        </button>
      ))}
      <button type="button" aria-pressed={custom} onClick={onCustom} className={`${pill(custom)} ${custom ? "" : "border-dashed"}`}>
        Custom
      </button>
    </div>
  );
}

/**
 * The sheet a calendar day's actions open: add (or edit) a note on the day, mark it a rest day
 * (or not), schedule a workout (from the split or custom, today or later), or log a workout
 * (today or earlier; it opens on Today to fill in). `step` opens it straight on one of those;
 * `replacing` makes scheduling swap out a workout that's already on the day.
 */
export function DaySheet({
  day,
  today,
  open,
  onClose,
  types,
  note,
  rest,
  onEdit,
  step: startStep = "menu",
  replacing = null,
  typeStatus,
  weekLabel,
}: {
  /** Each split workout's status in the day's week, shown on its button when scheduling. */
  typeStatus?: TypeStatus;
  /** The day's week, said above those buttons: "This week", "Next week", "Week of Dec 27". */
  weekLabel?: string;
  /** Which screen it opens on. */
  step?: Step;
  /** Scheduling replaces this (its name, and what takes it off the day). */
  replacing?: { name: string; remove: () => void } | null;
  /** Shows a calendar change right away while it saves (see ThisWeek). */
  onEdit: (edit: CalendarEdit, save: () => Promise<{ error?: string } | undefined | void>) => void;
  day: string;
  today: string;
  open: boolean;
  onClose: () => void;
  types: WorkoutType[];
  /** The day's note, if it has one. */
  note: string | null;
  /** It's marked as a rest day. */
  rest: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<Step>("menu");
  // Scheduling: a type of the split, or custom (a name).
  const [typeId, setTypeId] = useState<string | null>(null);
  const [custom, setCustom] = useState(types.length === 0);
  const [name, setName] = useState("");
  const [planNote, setPlanNote] = useState("");
  const [dayNote, setDayNoteText] = useState(note ?? "");

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      // Start fresh each time it opens.
      setStep(startStep);
      setTypeId(null);
      setCustom(types.length === 0);
      setName("");
      setPlanNote("");
      setDayNoteText(note ?? "");
      d.showModal();
    } else if (!open && d.open) d.close();
  }, [open, note, types.length, startStep]);

  const future = day > today;
  const past = day < today;
  const date = parse(day).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const title = day === today ? `Today · ${date}` : date;

  /** Closes the sheet at once; the calendar shows the change while it saves. */
  function edit(change: CalendarEdit, save: () => Promise<{ error?: string } | undefined | void>) {
    onClose();
    onEdit(change, save);
  }

  const canSchedule = !!typeId || (custom && name.trim().length > 0);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="day-sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-3xl border border-b-0 border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm sm:m-auto sm:w-[calc(100%-2rem)] sm:rounded-3xl sm:border-b"
    >
      <div className="space-y-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            {step !== "menu" && !replacing && (
              <button
                type="button"
                onClick={() => setStep("menu")}
                aria-label="Back"
                className="-ml-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-500">
                {replacing
                  ? `Swap ${replacing.name} for`
                  : step === "menu"
                    ? "Add to this day"
                    : step === "note"
                      ? "Note"
                      : step === "schedule"
                        ? "Schedule a workout"
                        : "Log a workout"}
              </p>
              <h2 id="day-sheet-title" className="truncate text-lg font-bold tracking-tight">
                {title}
              </h2>
            </div>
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

        {step === "menu" && (
          <div className="space-y-2">
            {!past && (
              <Option
                icon={<CalendarIcon className="h-5 w-5" />}
                title="Schedule a workout"
                sub="From your split, or a custom one"
                onClick={() => setStep("schedule")}
              />
            )}
            {!future && (
              <Option
                icon={<PlayIcon className="h-5 w-5" />}
                title="Log a workout"
                sub={day === today ? "Start one now, on Today" : "It opens on Today to fill in"}
                onClick={() => setStep("log")}
              />
            )}
            <Option
              icon={<MoonIcon className="h-5 w-5" />}
              title={rest ? "Not a rest day" : "Make it a rest day"}
              sub={rest ? "Take the rest day off the calendar" : "Shows with a moon on the calendar"}
              onClick={() => edit({ type: "rest", day, on: !rest }, () => setRestDay(day, !rest))}
            />
            <Option
              icon={<NoteIcon className="h-5 w-5" />}
              title={note ? "Edit the note" : "Add a note"}
              sub={note ? note : "Anything to remember for the day"}
              onClick={() => setStep("note")}
            />
          </div>
        )}

        {step === "note" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              edit({ type: "note", day, text: dayNote }, () => setDayNote(day, dayNote));
            }}
            className="space-y-3"
          >
            <textarea
              value={dayNote}
              onChange={(e) => setDayNoteText(e.target.value)}
              placeholder="Gym closes at 6, deload week, …"
              rows={3}
              maxLength={500}
              autoFocus
              aria-label="Note for this day"
              className="field resize-none py-2"
            />
            <div className="flex gap-2">
              {note && (
                <button
                  type="button"
                  onClick={() => edit({ type: "note", day, text: "" }, () => setDayNote(day, ""))}
                  className="btn-ghost h-12 flex-1 text-base text-red-400"
                >
                  Remove
                </button>
              )}
              <button type="submit" disabled={!note && !dayNote.trim()} className="btn-primary h-12 flex-[2] text-base">
                Save note
              </button>
            </div>
          </form>
        )}

        {step === "schedule" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!canSchedule) return;
              const picked = custom ? null : typeId;
              replacing?.remove();
              edit(
                { type: "schedule", day, typeId: picked, name: picked ? null : name.trim().slice(0, 80), note: planNote.trim() || null },
                () => scheduleWorkout({ day, typeId: picked, name, note: planNote }),
              );
            }}
            className="space-y-3"
          >
            {types.length > 0 && typeStatus && weekLabel && (
              <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">{weekLabel}</p>
            )}
            {types.length > 0 && (
              <TypePills
                status={typeStatus}
                types={types}
                picked={custom ? null : typeId}
                onPick={(id) => {
                  setTypeId(id);
                  setCustom(false);
                }}
                custom={custom}
                onCustom={() => setCustom(true)}
              />
            )}
            {custom && (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name it: Hike, Yoga, Legs…"
                autoFocus={types.length > 0}
                autoComplete="off"
                autoCapitalize="words"
                maxLength={80}
                aria-label="Workout name"
                className="field"
              />
            )}
            <textarea
              value={planNote}
              onChange={(e) => setPlanNote(e.target.value)}
              placeholder="Add a note (optional)"
              rows={1}
              maxLength={500}
              aria-label="Note for this workout"
              className="field min-h-11 resize-none py-2 text-sm"
            />
            <button type="submit" disabled={!canSchedule} className="btn-primary h-12 w-full text-base">
              {replacing ? "Swap" : "Schedule"}
            </button>
          </form>
        )}

        {step === "log" && (
          <form action={createWorkout} className="space-y-3">
            <input type="hidden" name="performed_on" value={day} />
            <p className="text-sm text-zinc-400">Which workout? It opens on Today to fill in; finish it when you&apos;re done.</p>
            {types.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {types.map((t) => (
                  <SubmitButton
                    key={t.id}
                    name="workout_type_id"
                    value={t.id}
                    className="min-h-10 rounded-full border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 active:scale-95"
                  >
                    {t.name}
                  </SubmitButton>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                name="workout_name"
                placeholder={types.length ? "Or name another" : "Name this workout"}
                autoComplete="off"
                autoCapitalize="words"
                aria-label="Workout name"
                maxLength={80}
                className="field"
              />
              <SubmitButton className="btn-primary shrink-0 px-5" pendingText="…">
                Log
              </SubmitButton>
            </div>
          </form>
        )}

      </div>
    </dialog>
  );
}
