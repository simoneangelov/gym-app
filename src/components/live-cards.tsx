import Link from "next/link";
import { finishWorkout } from "@/app/actions";
import { EditWorkoutDialog } from "./edit-workout-dialog";
import { ChevronLeftIcon } from "./icons";
import { LiveBadge } from "./live-badge";
import { SubmitButton } from "./submit-button";
import { LiveTimer } from "./live-timer";
import { Monogram } from "./monogram";
import { CardBat } from "./batman-decor";
import { CardParis } from "./paris-decor";
import { CardDate } from "./date-decor";
import { CardCat } from "./cat-decor";
import { CardDoom } from "./doom-decor";
import { CardVanity } from "./glam-decor";
import { CardBouquet } from "./bouquet-decor";
import { CardPoke } from "./pokemon-decor";
import { CardCinderella } from "./cinderella-decor";
import { CardCar, LiveryStripes } from "./bmw-decor";
import { CandyStripe } from "./christmas-decor";
import { Glow } from "./glow";

/**
 * "Finish workout" at the very end of a live workout's page: part of the page (it scrolls
 * with the cards), never floating over them. Deliberately quiet so it doesn't compete with
 * logging sets. `mt-auto` keeps it at the bottom of the screen when there are only a few cards,
 * with some room above the tab bar.
 */
export function FinishBar({ id }: { id: string }) {
  return (
    <form action={finishWorkout} className="mt-auto mb-4 pt-6 sm:mb-0">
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

/**
 * Full-width banner at the top of a live workout: back link (not on Today) and edit button, LIVE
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
  backHref,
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
  /** Where the back link goes; none on the Today tab, which is this workout. */
  backHref?: string;
}) {
  const editButton = editable && (
    <EditWorkoutDialog
      id={id}
      name={name}
      date={date}
      notes={notes ?? null}
      className="bg-zinc-950/15 hover:bg-zinc-950/25"
    />
  );

  return (
    // Phones and tablets: bleeds out of the page's side and top padding to span the whole
    // screen width. On phones the site header is hidden (see [data-live-hero] in globals.css),
    // so the banner is the top of the screen and pads itself past the notch. Desktop: a big
    // rounded card in the page column, beside the sidebar.
    <section
      data-live-hero
      className="relative left-1/2 -mt-4 w-screen -translate-x-1/2 overflow-hidden bg-accent pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-6 text-zinc-950 shadow-[0_18px_50px_-18px_var(--color-accent)] lg:left-0 lg:mt-0 lg:w-full lg:translate-x-0 lg:rounded-3xl lg:pt-6"
    >
      <Glow />
      <CandyStripe />
      <LiveryStripes />
      <CardCar />
      <CardBat />
      <CardParis />
      <CardDate />
      <CardCat />
      <CardDoom />
      <CardVanity />
      <CardBouquet />
      <CardPoke />
      <CardCinderella />
      {/* Barbie theme: a big faint monogram sticker on the banner. */}
      <span className="barbie-only absolute right-[6%] bottom-3 rotate-6 opacity-30">
        <Monogram letter="S" size={110} sparkle={false} />
      </span>
      <div className="relative mx-auto max-w-xl px-safe lg:max-w-none lg:px-6">
        {/* Opened from History: back on the left, edit on the right, on their own row. */}
        {backHref && (
          <div className="-mx-2 mb-4 flex h-11 items-center justify-between">
            <Link
              href={backHref}
              className="inline-flex h-11 items-center gap-1 rounded-full pr-3 pl-1 text-sm font-semibold opacity-90 transition hover:opacity-100 active:bg-zinc-950/10"
            >
              <ChevronLeftIcon className="h-5 w-5" /> {backHref === "/" ? "Today" : backHref.startsWith("/history") ? "Log" : "Back"}
            </Link>
            {editButton}
          </div>
        )}
        {/* On Today there's nothing to go back to, so the edit button shares the badge's row
            instead of leaving an empty row above it. */}
        <div className="flex items-center justify-between gap-3">
          <LiveBadge label="Live workout" />
          {!backHref && editButton && <div className="-my-2 -mr-1">{editButton}</div>}
        </div>
        <div className="mt-2 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl leading-none font-black tracking-tight break-words">{name}</h1>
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
