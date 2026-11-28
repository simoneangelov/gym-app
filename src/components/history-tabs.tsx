import Link from "next/link";

/** The switch at the top of History: Workouts (calendar and every workout) or Exercises. */
export function HistoryTabs({ active }: { active: "workouts" | "exercises" }) {
  const tab = (key: "workouts" | "exercises", href: string, label: string) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`flex-1 rounded-lg py-2 text-center text-sm font-semibold transition ${
        // Selected: filled with the accent, so it's obvious in every theme.
        active === key ? "bg-accent text-zinc-950 shadow-sm" : "text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="History" className="flex gap-1 rounded-xl bg-zinc-800/50 p-1">
      {tab("workouts", "/history", "Workouts")}
      {tab("exercises", "/history/exercises", "Exercises")}
    </nav>
  );
}
