import Link from "next/link";
import { CalendarIcon, DumbbellIcon, MuscleIcon } from "@/components/icons";

/**
 * The switch at the top of Log: Workouts (every workout), Exercises, or Muscles (each muscle,
 * its parts and its exercises; where you add your own). Phones: a full-width
 * segmented bar. Desktop: the page title, then the same bar but bigger, with an icon on each
 * side, so it's plain that Log has three views.
 */
type LogView = "workouts" | "exercises" | "muscles";

export function HistoryTabs({ active }: { active: LogView }) {
  const tab = (key: LogView, href: string, label: string, Icon: typeof CalendarIcon) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-center text-sm font-semibold transition lg:rounded-xl lg:py-3 lg:text-base ${
        // Selected: filled with the accent, so it's obvious in every theme.
        active === key ? "bg-accent text-zinc-950 shadow-sm" : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200"
      }`}
    >
      <Icon className="hidden h-5 w-5 lg:block" />
      {label}
    </Link>
  );
  return (
    <div className="lg:space-y-4">
      <h1 className="hidden text-2xl font-bold tracking-tight lg:block">Log</h1>
      <nav aria-label="Log" className="flex gap-1 rounded-xl bg-zinc-800/50 p-1 lg:rounded-2xl lg:p-1.5">
        {tab("workouts", "/history", "Workouts", CalendarIcon)}
        {tab("exercises", "/history/exercises", "Exercises", DumbbellIcon)}
        {tab("muscles", "/history/muscles", "Muscles", MuscleIcon)}
      </nav>
    </div>
  );
}
