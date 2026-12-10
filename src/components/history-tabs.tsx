import Link from "next/link";

/**
 * The switch at the top of Log: Workouts (every workout) or Exercises. Phones: a full-width
 * segmented bar. Desktop: one row, the page title on the left and a small pill toggle on the
 * right, so it doesn't read as a header over the two columns below it.
 */
export function HistoryTabs({ active }: { active: "workouts" | "exercises" }) {
  const tab = (key: "workouts" | "exercises", href: string, label: string) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`flex-1 rounded-lg py-2 text-center text-sm font-semibold transition lg:flex-none lg:rounded-full lg:px-4 lg:py-1.5 ${
        // Selected: filled with the accent, so it's obvious in every theme.
        active === key ? "bg-accent text-zinc-950 shadow-sm" : "text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <div className="lg:flex lg:items-center lg:justify-between lg:gap-4">
      <h1 className="hidden text-2xl font-bold tracking-tight lg:block">Log</h1>
      <nav aria-label="Log" className="flex gap-1 rounded-xl bg-zinc-800/50 p-1 lg:rounded-full">
        {tab("workouts", "/history", "Workouts")}
        {tab("exercises", "/history/exercises", "Exercises")}
      </nav>
    </div>
  );
}
