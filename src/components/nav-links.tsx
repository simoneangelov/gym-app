"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChartIcon, CalendarIcon, DumbbellIcon, SettingsIcon } from "./icons";

const LINKS = [
  // Today: start a workout, or the workout in progress.
  { href: "/", label: "Today", Icon: DumbbellIcon, match: (p: string) => p === "/" },
  // Log: this week, the calendar and every past workout, plus the exercise catalog (route /history).
  {
    href: "/history",
    label: "Log",
    Icon: CalendarIcon,
    match: (p: string) => p.startsWith("/history") || p.startsWith("/workouts") || p.startsWith("/exercises"),
  },
  { href: "/analytics", label: "Analytics", Icon: BarChartIcon, match: (p: string) => p.startsWith("/analytics") },
  { href: "/settings", label: "Settings", Icon: SettingsIcon, match: (p: string) => p.startsWith("/settings") },
];

/** Inline links in the header, shown on tablet widths (desktop has the sidebar instead). */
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

/** Floating bottom tab bar for phones, where the thumb already is: Today, Log, Analytics, Settings. */
export function TabBarLinks() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-safe pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:hidden"
    >
      {/* Cards scrolling under the bar fade into the page color, so the bar stands clear. A
          gradient, not a backdrop blur, which is costly to repaint while scrolling. */}
      <div
        aria-hidden
        className="absolute inset-x-0 -top-10 bottom-0 bg-gradient-to-t from-bg from-45% via-bg/80 to-transparent"
      />
      <div className="pointer-events-auto relative mx-auto grid h-16 max-w-md grid-cols-4 items-center rounded-[1.75rem] border border-zinc-800 bg-zinc-900 px-1 shadow-[0_10px_30px_-8px_rgb(0_0_0/0.3)]">
        {LINKS.map((l) => (
          <TabLink key={l.href} {...l} active={l.match(path)} />
        ))}
      </div>
    </nav>
  );
}

/**
 * Sidebar links on desktop: icon and label, the current page filled with a soft accent. Always
 * on screen, so you can leave a live workout (its banner hides the header on phones) at any time.
 */
export function SideBarLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
      {LINKS.map(({ href, label, Icon, match }) => (
        <Link
          key={href}
          href={href}
          aria-current={match(path) ? "page" : undefined}
          className="flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-100 aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent"
        >
          <Icon className="h-5 w-5 shrink-0" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
