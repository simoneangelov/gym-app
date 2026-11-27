"use client";

import { useState } from "react";
import { ChevronDownIcon } from "./icons";

/**
 * An exercise card whose title collapses it: tap the name to fold the sets away (showing a
 * one-line summary instead), tap again to open. Actions stay in the header either way.
 */
export function CollapsibleCard({
  title,
  actions,
  summary,
  className = "",
  children,
}: {
  title: React.ReactNode;
  actions?: React.ReactNode;
  /** Shown under the title while collapsed, e.g. "4 sets · best 120 lb × 5". */
  summary: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);

  return (
    <section className={className}>
      <div className="flex items-start justify-between gap-2">
        {/* The heading holds the toggle button (a heading can't go inside a button). */}
        <h2 className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="-m-1 flex w-full min-w-0 items-start gap-1 rounded-lg p-1 text-left active:bg-zinc-800/40"
        >
          <span className="min-w-0">
            {title}
            {!open && <span className="mt-0.5 block text-xs text-zinc-500">{summary}</span>}
          </span>
          <ChevronDownIcon
            aria-hidden
            className={`mt-1.5 h-4 w-4 shrink-0 text-zinc-500 transition-transform ${open ? "" : "-rotate-90"}`}
          />
        </button>
        </h2>
        {actions}
      </div>
      {open && children}
    </section>
  );
}
