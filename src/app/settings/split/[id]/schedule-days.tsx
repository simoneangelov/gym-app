"use client";

import { useOptimistic, useTransition } from "react";
import { setWorkoutDays } from "@/app/actions";
import { DAY_LETTERS, DAY_SHORT, cleanDays } from "@/lib/schedule";

/**
 * The days this workout is usually on: seven round toggles, Sunday to Saturday. Each tap
 * saves straight away (and the times per week follows the days picked). Every week starts
 * from these; History → This week moves one week's days.
 */
export function ScheduleDays({ typeId, days }: { typeId: string; days: number[] }) {
  const [pending, start] = useTransition();
  const [shown, setShown] = useOptimistic(cleanDays(days));

  function toggle(d: number) {
    const next = shown.includes(d) ? shown.filter((x) => x !== d) : cleanDays([...shown, d]);
    start(async () => {
      setShown(next);
      await setWorkoutDays(typeId, next);
    });
  }

  return (
    <section className="space-y-2" aria-busy={pending}>
      <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">Days</h2>
      <div role="group" aria-label="Days of the week" className="grid grid-cols-7 gap-1.5">
        {DAY_LETTERS.map((letter, d) => {
          const on = shown.includes(d);
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              aria-label={DAY_SHORT[d]}
              onClick={() => toggle(d)}
              className={`grid aspect-square place-items-center rounded-full text-sm font-bold transition active:scale-95 ${
                on ? "bg-accent text-zinc-950 shadow-sm" : "border border-zinc-800 text-zinc-400 hover:border-zinc-600"
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>
    </section>
  );
}
