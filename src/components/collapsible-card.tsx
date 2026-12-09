"use client";

import { useState } from "react";
import { ChevronDownIcon } from "./icons";

/**
 * An exercise card whose title collapses it: tap the name to fold the sets away, tap again to
 * open. `actions` (the ⋯ menu) sit on the right, a drag `handle` on the left, and stay in the header either way.
 */
export function CollapsibleCard({
  title,
  subtitle,
  collapsedSubtitle,
  current,
  actions,
  handle,
  leading,
  className = "",
  children,
}: {
  title: React.ReactNode;
  /** Under the header row, e.g. the exercise's description; shown even when collapsed. */
  subtitle?: React.ReactNode;
  /** Under the header row only while folded, e.g. which exercises a superset holds. */
  collapsedSubtitle?: React.ReactNode;
  /**
   * Live workouts: whether this is the exercise you're on now (the bottom one). Earlier
   * exercises start folded, and the current one folds itself when a newer exercise is added.
   */
  current?: boolean;
  actions?: React.ReactNode;
  /** Before the title, outside its fold toggle (so it can be its own button), e.g. the equipment pill. */
  leading?: React.ReactNode;
  /** A drag handle, in the header's top left corner (before the title). */
  handle?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(current ?? true);
  // When this stops (or starts) being the current exercise, fold (or unfold) it. Adjusting
  // state while rendering, React's pattern for responding to a changed prop.
  const [wasCurrent, setWasCurrent] = useState(current);
  if (current !== wasCurrent) {
    setWasCurrent(current);
    if (current !== undefined) setOpen(current);
  }

  return (
    <section className={className}>
      <div className="flex items-center gap-1">
        <div className="flex min-w-0 flex-1 items-start">
          {handle}
          {leading && <div className="mt-[3px] mr-2 shrink-0">{leading}</div>}
          {/* The heading holds the toggle button (a heading can't go inside a button). */}
          <h2 className="min-w-0">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="-m-1 flex min-w-0 items-center gap-1.5 rounded-xl p-1 text-left active:bg-zinc-800/40"
            >
              <span className="min-w-0">{title}</span>
              <ChevronDownIcon
                aria-hidden
                className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${open ? "" : "-rotate-90"}`}
              />
            </button>
          </h2>
        </div>
        {actions && <div className="-my-1 -mr-2 shrink-0">{actions}</div>}
      </div>
      {subtitle}
      {!open && collapsedSubtitle}
      {open && children}
    </section>
  );
}
