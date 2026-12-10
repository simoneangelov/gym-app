"use client";

import { useEffect, useRef, useState } from "react";
import { canMoveTo, isWorkout, moveKey, moveName, whyNot, type MoveItem } from "@/lib/move-day";
import { CheckIcon, ChevronLeftIcon, DumbbellIcon, MoonIcon, NoteIcon, XIcon } from "./icons";

function parse(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
const longDate = (day: string) => parse(day).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
const shortDay = (day: string) => parse(day).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

function ItemIcon({ item }: { item: MoveItem }) {
  if (item.kind === "rest")
    return (
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-zinc-800 text-zinc-300">
        <MoonIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
      </span>
    );
  if (item.kind === "note") return <NoteIcon className="h-5 w-5 shrink-0 text-accent" />;
  if (item.kind === "done")
    return (
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-zinc-950">
        <CheckIcon className="h-3.5 w-3.5" strokeWidth={3.5} />
      </span>
    );
  return (
    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-accent text-accent">
      <DumbbellIcon className="h-3 w-3" strokeWidth={3} />
    </span>
  );
}

/** What a day shows on the calendar: finished workouts, planned ones, a rest day, a note. */
type DayState = { done: string[]; planned: string[]; rest: boolean; note: boolean };

/** The day's calendar marker, in small: filled when done, ringed with a dumbbell when planned, a moon when resting. */
function Marker({ day, state }: { day: string; state: DayState }) {
  const done = state.done.length > 0;
  const planned = !done && state.planned.length > 0;
  const rest = !done && state.rest;
  return (
    <span
      className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold tabular-nums ${
        done
          ? "bg-accent text-zinc-950"
          : planned
            ? "border-2 border-accent text-accent"
            : rest
              ? "bg-zinc-800 text-zinc-300"
              : "border border-dashed border-zinc-700 text-zinc-400"
      }`}
    >
      {parse(day).getDate()}
      {planned && (
        <span className="absolute -top-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-accent text-zinc-950">
          <DumbbellIcon className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      )}
      {rest && (
        <span className="absolute -top-1 -right-1 grid h-4 w-4 place-items-center rounded-full border border-zinc-700 bg-bg text-zinc-300">
          <MoonIcon className="h-2.5 w-2.5" strokeWidth={2.5} />
        </span>
      )}
    </span>
  );
}

/** What the day says, in words: "Pull", "Rest day", "Nothing". */
const stateText = (s: DayState) => {
  const names = [...s.done, ...s.planned];
  const parts = names.length ? [names.join(", ")] : s.rest ? ["Rest day"] : [];
  if (s.note) parts.push("note");
  return parts.length ? parts.join(" + ") : "Nothing";
};

/** One day as it is now, an arrow, and the day as it will be. */
function BeforeAfter({ day, before, after, highlight }: { day: string; before: DayState; after: DayState; highlight: boolean }) {
  const card = (state: DayState, label: string, on: boolean) => (
    <div
      className={`flex min-w-0 flex-1 items-center gap-2 rounded-xl border px-2 py-2 ${
        on ? "border-accent/70 bg-accent/10" : "border-zinc-800 bg-zinc-900"
      }`}
    >
      <Marker day={day} state={state} />
      <span className="min-w-0">
        <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500">{label}</span>
        <span className={`line-clamp-2 block text-[13px] leading-tight font-semibold [overflow-wrap:anywhere] [word-break:normal] hyphens-auto ${on ? "text-zinc-100" : "text-zinc-300"}`}>{stateText(state)}</span>
      </span>
    </div>
  );
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-zinc-400">{longDate(day)}</p>
      <div className="flex items-center gap-1">
        {card(before, "Now", false)}
        <ChevronLeftIcon aria-hidden className="h-5 w-5 shrink-0 rotate-180 text-zinc-400" strokeWidth={2.5} />
        {card(after, "After", highlight)}
      </div>
    </div>
  );
}

/**
 * Confirms a drag on the calendar before anything changes: what moves from which day to which
 * (each thing on the day can be ticked off, when there's more than one), and what it replaces
 * there (a rest day, or the workouts scheduled there when a rest day lands on them).
 */
export function MoveSheet({
  move,
  today,
  onClose,
  onConfirm,
}: {
  /** The drop to confirm: from and to, what's on the from day, and what's on the to day. */
  move: {
    from: string;
    to: string;
    items: MoveItem[];
    /** The to day is a rest day. */
    toRest: boolean;
    /** Workouts still planned on the to day (replaced if a rest day lands there). */
    toPlanned: string[];
    /** Workouts finished on the to day. */
    toDone: string[];
    /** The to day has a note. */
    toNote: boolean;
  } | null;
  today: string;
  onClose: () => void;
  onConfirm: (items: MoveItem[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [off, setOff] = useState<Set<string>>(new Set());
  // Start fresh for each drop.
  const dropKey = move ? `${move.from}>${move.to}` : null;
  const [seen, setSeen] = useState(dropKey);
  if (dropKey !== seen) {
    setSeen(dropKey);
    // A note stays on its date unless ticked, when there's something else to move.
    setOff(new Set(move && move.items.length > 1 ? move.items.filter((i) => i.kind === "note").map(moveKey) : []));
  }

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (dropKey && !d.open) d.showModal();
    else if (!dropKey && d.open) d.close();
  }, [dropKey]);

  const items = move?.items ?? [];
  const to = move?.to ?? today;
  const chosen = items.filter((i) => !off.has(moveKey(i)) && canMoveTo(i, to, today));
  const many = items.length > 1;
  const restMoves = chosen.some((i) => i.kind === "rest");
  // Both days before and after, for the picture.
  const names = (list: MoveItem[], kinds: MoveItem["kind"][]) => list.filter((i) => kinds.includes(i.kind)).map(moveName);
  const fromBefore: DayState = {
    done: names(items, ["done"]),
    planned: names(items, ["split", "scheduled"]),
    rest: items.some((i) => i.kind === "rest"),
    note: items.some((i) => i.kind === "note"),
  };
  const left = items.filter((i) => !chosen.includes(i));
  const fromAfter: DayState = {
    done: names(left, ["done"]),
    planned: names(left, ["split", "scheduled"]),
    rest: left.some((i) => i.kind === "rest"),
    note: left.some((i) => i.kind === "note"),
  };
  const toBefore: DayState = {
    done: move?.toDone ?? [],
    planned: move?.toRest ? [] : (move?.toPlanned ?? []),
    rest: !!move?.toRest,
    note: !!move?.toNote,
  };
  const toAfter: DayState = {
    done: [...toBefore.done, ...names(chosen, ["done"])],
    // A rest day landing replaces what's planned; a workout landing replaces the rest day.
    planned: restMoves ? [] : [...toBefore.planned, ...names(chosen, ["split", "scheduled"])],
    rest: restMoves || (toBefore.rest && !chosen.some(isWorkout)),
    note: toBefore.note || chosen.some((i) => i.kind === "note"),
  };
  const replaces =
    !move
      ? null
      : restMoves && toBefore.planned.length
        ? `${toBefore.planned.join(", ")} comes off ${shortDay(to)}.`
        : !restMoves && toBefore.rest && chosen.some(isWorkout)
          ? `${shortDay(to)} stops being a rest day.`
          : null;
  const title =
    chosen.length === 1 ? `Move ${moveName(chosen[0])}?` : chosen.length ? `Move ${chosen.length} things?` : "Move to another day?";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="move-sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-3xl border border-b-0 border-zinc-800 bg-bg p-0 text-left text-zinc-100 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm sm:m-auto sm:w-[calc(100%-2rem)] sm:rounded-3xl sm:border-b"
    >
      {move && (
        <div className="space-y-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-500">Move to another day</p>
              <h2 id="move-sheet-title" className="text-lg font-bold tracking-tight">
                {title}
              </h2>
              <p className="mt-0.5 text-sm text-zinc-400">
                {shortDay(move.from)} → <span className="font-semibold text-zinc-100">{longDate(to)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cancel"
              className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 active:scale-95"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>

          {/* With one thing to move, the picture below says it all; with more, pick which. */}
          {many && (
          <ul className="space-y-1.5">
            {items.map((item) => {
              const key = moveKey(item);
              const why = whyNot(item, to, today);
              const on = !why && !off.has(key);
              const row = (
                <>
                  <ItemIcon item={item} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{moveName(item)}</span>
                    <span className="block truncate text-xs text-zinc-500">
                      {why ??
                        (item.kind === "done"
                          ? "Finished · its date changes"
                          : item.kind === "note"
                            ? item.text
                            : item.kind === "rest"
                              ? "No workout that day"
                              : "Planned")}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={key}>
                  {many ? (
                    <button
                      type="button"
                      disabled={!!why}
                      aria-pressed={on}
                      onClick={() =>
                        setOff((prev) => {
                          const next = new Set(prev);
                          if (next.has(key)) next.delete(key);
                          else next.add(key);
                          return next;
                        })
                      }
                      className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 py-1.5 text-left transition active:scale-[0.99] disabled:opacity-50 ${
                        on ? "border-accent/60 bg-accent/10" : "border-zinc-800"
                      }`}
                    >
                      {row}
                      <span
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 ${
                          on ? "border-accent bg-accent text-zinc-950" : "border-zinc-600"
                        }`}
                      >
                        {on && <CheckIcon className="h-3 w-3" strokeWidth={3.5} />}
                      </span>
                    </button>
                  ) : (
                    <div className={`flex min-h-12 items-center gap-3 rounded-xl border border-zinc-800 px-3 py-1.5 ${why ? "opacity-50" : ""}`}>
                      {row}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          )}

          {/* Before and after, both days: what each is now, and what it will be. */}
          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
            <BeforeAfter day={to} before={toBefore} after={toAfter} highlight />
            <BeforeAfter day={move.from} before={fromBefore} after={fromAfter} highlight={false} />
            {replaces && <p className="text-sm font-medium text-zinc-200">{replaces}</p>}
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-ghost h-12 flex-1 text-base">
              Cancel
            </button>
            <button
              type="button"
              disabled={!chosen.length}
              onClick={() => onConfirm(chosen)}
              className="btn-primary h-12 flex-[2] text-base"
            >
              Move
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
