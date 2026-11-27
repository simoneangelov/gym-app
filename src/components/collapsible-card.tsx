"use client";

import { useState } from "react";
import { ChevronDownIcon } from "./icons";

/**
 * An exercise card whose title collapses it: tap the name to fold the sets away, tap again to
 * open. `titleExtra` (the edit pencil) sits right after the name and arrow; `actions` (the ⋯
 * menu) on the right. Both stay in the header either way.
 */
export function CollapsibleCard({
  title,
  titleExtra,
  actions,
  className = "",
  children,
}: {
  title: React.ReactNode;
  titleExtra?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);

  return (
    <section className={className}>
      <div className="flex items-start gap-1">
        {/* Name, collapse arrow and edit pencil together on the left. */}
        <div className="flex min-w-0 flex-1 items-start gap-0.5">
          {/* The heading holds the toggle button (a heading can't go inside a button). */}
          <h2 className="min-w-0">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="-m-1 flex min-w-0 items-start gap-1 rounded-lg p-1 text-left active:bg-zinc-800/40"
            >
              <span className="min-w-0">{title}</span>
              <ChevronDownIcon
                aria-hidden
                className={`mt-1.5 h-4 w-4 shrink-0 text-zinc-500 transition-transform ${open ? "" : "-rotate-90"}`}
              />
            </button>
          </h2>
          {titleExtra && <div className="-my-1 shrink-0">{titleExtra}</div>}
        </div>
        {actions && <div className="-my-1 -mr-2 shrink-0">{actions}</div>}
      </div>
      {open && children}
    </section>
  );
}
