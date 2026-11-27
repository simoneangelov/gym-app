import Link from "next/link";
import { finishWorkout } from "@/app/actions";
import { EditWorkoutDialog } from "./edit-workout-dialog";
import { ChevronLeftIcon } from "./icons";
import { LiveBadge } from "./live-badge";
import { SubmitButton } from "./submit-button";
import { LiveTimer } from "./live-timer";

/**
 * Decorative light: a soft blob and a sheen that sweeps across, on an accent-colored card.
 * Soft edges come from gradients, not CSS blur filters, and the sheen only moves (transform),
 * so the animation runs on the GPU without repainting the page every frame.
 */
function Glow() {
  return (
    <>
      <span
        aria-hidden
        className="absolute -top-24 -right-20 h-64 w-64 rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.3),transparent)]"
      />
      <span
        aria-hidden
        className="absolute -bottom-28 -left-16 h-56 w-56 rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.12),transparent)]"
      />
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent will-change-transform animate-live-sheen"
      />
    </>
  );
}

/**
 * "Finish workout" at the very end of a live workout's page: part of the page (it scrolls
 * with the cards), never floating over them. Deliberately quiet so it doesn't compete with
 * logging sets. `mt-auto` keeps it at the bottom of the screen when there are only a few cards;
 * `mb-10` keeps it clear of the + that rises out of the tab bar.
 */
export function FinishBar({ id }: { id: string }) {
  return (
    <form action={finishWorkout} className="mt-auto mb-10 pt-6 sm:mb-0">
      <input type="hidden" name="id" value={id} />
      <SubmitButton
        className="btn h-11 w-full rounded-full border border-zinc-800 bg-transparent text-sm font-medium text-zinc-500 hover:text-zinc-300 active:scale-[0.98]"
        pendingText="Finishing…"
      >
        Finish workout
      </SubmitButton>
    </form>
  );
}

/** The glowing "Ongoing" card on the Workouts page, linking back into the live workout. */
export function OngoingCard({
  id,
  name,
  startedAt,
  sets,
  exercises,
  showTimer,
}: {
  id: string;
  name: string;
  startedAt: string;
  sets: number;
  exercises: string[];
  /** Settings → Workout timer. */
  showTimer: boolean;
}) {
  return (
    <div className="relative">
      {/* The pulsing glow is a layer behind the card whose opacity animates (cheap), rather than an animated shadow (repaints every frame). */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-3xl shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-accent)_35%,transparent),0_16px_56px_-8px_var(--color-accent)] animate-live-glow"
      />
      <Link
        href={`/workouts/${id}`}
        className="relative block overflow-hidden rounded-3xl bg-accent p-5 text-zinc-950 transition active:scale-[0.99]"
      >
        <Glow />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <LiveBadge label="Ongoing" />
            <p className="mt-1 truncate text-2xl leading-tight font-black tracking-tight">
              {name}
            </p>
            <p className="mt-1 truncate text-sm font-medium opacity-80">
              {sets} set{sets === 1 ? "" : "s"}
              {exercises.length ? ` · ${exercises.join(" · ")}` : ""}
            </p>
          </div>
          {showTimer && (
            <div className="shrink-0 text-right">
              <LiveTimer since={startedAt} className="text-2xl font-black" />
              <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                elapsed
              </p>
            </div>
          )}
        </div>
        <span className="relative mt-4 inline-flex items-center gap-1 rounded-full bg-zinc-950/15 px-4 py-2 text-sm font-bold">
          Continue workout →
        </span>
      </Link>
    </div>
  );
}

/**
 * Full-width banner at the top of a live workout: back link and edit (pencil) button, LIVE
 * badge, and big name (plus a running timer if turned on in Settings). No date: a live
 * workout is the one you are doing now (the date is in the edit dialog).
 */
export function LiveHero({
  id,
  editable,
  name,
  date,
  startedAt,
  notes,
  showTimer,
  action,
}: {
  /** Shown at the right of the name, e.g. the round Add exercise button. */
  action?: React.ReactNode;
  id: string;
  /** False for visitors: no edit button. */
  editable: boolean;
  name: string;
  /** Only for the edit dialog; the banner itself doesn't show it. */
  date: string;
  startedAt: string;
  notes?: string | null;
  /** Settings → Workout timer. */
  showTimer: boolean;
}) {
  return (
    // Bleeds out of the page's side and top padding to span the whole screen width. On this
    // page the site header is hidden (see [data-live-hero] in globals.css), so the banner is
    // the top of the screen and pads itself past the notch.
    <section
      data-live-hero
      className="relative left-1/2 -mt-4 w-screen -translate-x-1/2 overflow-hidden bg-accent pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-6 text-zinc-950 shadow-[0_18px_50px_-18px_var(--color-accent)]"
    >
      <Glow />
      <div className="relative mx-auto max-w-xl px-safe">
        {/* Back on the left, edit on the right. */}
        <div className="-mx-2 flex h-11 items-center justify-between">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-1 rounded-full pr-3 pl-1 text-sm font-semibold opacity-90 transition hover:opacity-100 active:bg-zinc-950/10"
          >
            <ChevronLeftIcon className="h-5 w-5" /> All workouts
          </Link>
          {editable && (
            <EditWorkoutDialog
              id={id}
              name={name}
              date={date}
              notes={notes ?? null}
              className="bg-zinc-950/15 hover:bg-zinc-950/25"
            />
          )}
        </div>
        {/* Badge and name stacked on the left; the Add exercise ＋ lines up with them on the right. */}
        <div className="mt-4 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <LiveBadge label="Live workout" />
            <h1 className="mt-2 text-3xl leading-none font-black tracking-tight break-words">{name}</h1>
            {showTimer && (
              <p className="mt-1.5 text-sm font-medium tabular-nums opacity-80">
                <LiveTimer since={startedAt} />
              </p>
            )}
          </div>
          {action}
        </div>
        {notes && <p className="mt-4 whitespace-pre-wrap text-sm opacity-90">{notes}</p>}
      </div>
    </section>
  );
}
