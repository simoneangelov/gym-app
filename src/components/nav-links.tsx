"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { WorkoutType } from "@/lib/supabase/server";
import { BarChartIcon, DumbbellIcon, HomeIcon, PlusIcon, SettingsIcon } from "./icons";
import { StartWorkoutDialog } from "./start-workout";

const LINKS = [
  { href: "/", label: "Workouts", Icon: HomeIcon, match: (p: string) => p === "/" || p.startsWith("/workouts") },
  { href: "/analytics", label: "Analytics", Icon: BarChartIcon, match: (p: string) => p.startsWith("/analytics") },
  { href: "/exercises", label: "Exercises", Icon: DumbbellIcon, match: (p: string) => p.startsWith("/exercises") },
  { href: "/settings", label: "Settings", Icon: SettingsIcon, match: (p: string) => p.startsWith("/settings") },
];

/** Inline links in the header, shown on tablet and desktop widths. */
export function HeaderLinks() {
  const path = usePathname();
  return (
    <nav className="ml-auto hidden items-center gap-1 text-sm sm:flex" aria-label="Main">
      {LINKS.map(({ href, label, match }) => (
        <Link
          key={href}
          href={href}
          aria-current={match(path) ? "page" : undefined}
          className="rounded-lg px-3 py-2 text-zinc-400 hover:text-zinc-100 aria-[current=page]:text-zinc-100"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function TabLink({ href, label, Icon, active }: (typeof LINKS)[number] & { active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition active:scale-95 ${
        active ? "text-accent" : "text-zinc-500"
      }`}
    >
      <Icon className="h-[22px] w-[22px]" />
      {label}
      <span
        aria-hidden
        className={`absolute bottom-1.5 h-1 w-1 rounded-full bg-accent transition-opacity ${active ? "opacity-100" : "opacity-0"}`}
      />
    </Link>
  );
}

/**
 * Floating bottom tab bar for phones, where the thumb already is. The raised circle in the
 * middle starts a workout from any screen in a centered dialog. Visitors (readOnly) get a
 * prompt to sign in there instead.
 */
export function TabBarLinks({ readOnly = false, types = [] }: { readOnly?: boolean; types?: WorkoutType[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const left = LINKS.slice(0, 2);
  const right = LINKS.slice(2);

  return (
    <>
      <nav
        aria-label="Main"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-safe pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:hidden"
      >
        <div className="pointer-events-auto relative mx-auto grid h-16 max-w-md grid-cols-[1fr_1fr_4.75rem_1fr_1fr] items-center px-1 rounded-[1.75rem] border border-zinc-800 bg-zinc-900/85 shadow-[0_10px_30px_-8px_rgb(0_0_0/0.3)] backdrop-blur-xl">
          {left.map((l) => (
            <TabLink key={l.href} {...l} active={l.match(path)} />
          ))}
          <div className="relative h-full">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Start workout"
              aria-haspopup="dialog"
              aria-expanded={open}
              className="absolute left-1/2 -top-7 grid h-16 w-16 -translate-x-1/2 place-items-center rounded-full bg-accent text-zinc-950 shadow-lg shadow-accent/40 ring-[6px] ring-bg transition hover:brightness-110 active:scale-95 active:brightness-90"
            >
              <PlusIcon className="h-8 w-8" strokeWidth={2.5} />
            </button>
          </div>
          {right.map((l) => (
            <TabLink key={l.href} {...l} active={l.match(path)} />
          ))}
        </div>
      </nav>

      <StartWorkoutDialog open={open} onClose={() => setOpen(false)} types={types} readOnly={readOnly} />
    </>
  );
}
