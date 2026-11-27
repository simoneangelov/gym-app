"use client";

import { useActionState, useState } from "react";
import { addWorkoutType, deleteWorkoutType, updateWorkoutType } from "@/app/actions";
import { MinusIcon, PlusIcon, XIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import type { WorkoutType } from "@/lib/supabase/server";

const SUGGESTIONS = ["Upper body", "Lower body", "Push", "Pull", "Legs", "Full body", "Running", "Cardio"];

function Stepper({ type, delta }: { type: WorkoutType; delta: 1 | -1 }) {
  const next = type.per_week + delta;
  return (
    <form action={updateWorkoutType}>
      <input type="hidden" name="id" value={type.id} />
      <input type="hidden" name="per_week" value={next} />
      <SubmitButton
        className="grid h-9 w-9 place-items-center rounded-full border border-zinc-800 text-zinc-300 transition active:scale-95 disabled:opacity-30"
        disabled={next < 1 || next > 7}
        aria-label={`${delta > 0 ? "More" : "Fewer"} ${type.name} per week`}
      >
        {delta > 0 ? <PlusIcon className="h-4 w-4" /> : <MinusIcon className="h-4 w-4" />}
      </SubmitButton>
    </form>
  );
}

/** The training split: workout types and how many times a week each is planned. */
export function SplitEditor({ types }: { types: WorkoutType[] }) {
  const [state, action, pending] = useActionState(addWorkoutType, undefined);
  const [name, setName] = useState("");
  // Clear the box once an add succeeds (adjusting state during render, as React recommends).
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.message) setName("");
  }
  const total = types.reduce((n, t) => n + t.per_week, 0);
  const unused = SUGGESTIONS.filter((s) => !types.some((t) => t.name.toLowerCase() === s.toLowerCase()));

  return (
    <div className="space-y-4">
      {types.length > 0 ? (
        <>
          <ul className="divide-y divide-zinc-800/80">
            {types.map((t) => (
              <li key={t.id} className="flex min-h-14 items-center gap-2">
                <span className="min-w-0 flex-1 truncate font-medium">{t.name}</span>
                <Stepper type={t} delta={-1} />
                <span className="w-16 text-center text-sm tabular-nums text-zinc-300">{t.per_week}× / wk</span>
                <Stepper type={t} delta={1} />
                <form action={deleteWorkoutType}>
                  <input type="hidden" name="id" value={t.id} />
                  <SubmitButton
                    className="ml-1 grid h-9 w-9 place-items-center rounded-full text-zinc-500 transition hover:text-red-400 active:scale-95"
                    confirmText={`Remove ${t.name} from your split? Workouts you already logged keep their name.`}
                    aria-label={`Remove ${t.name}`}
                  >
                    <XIcon className="h-4 w-4" />
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
          <p className="text-sm text-zinc-400">
            {total} workout{total === 1 ? "" : "s"} a week
          </p>
        </>
      ) : (
        <p className="text-sm text-zinc-400">
          Add the workouts you do each week, like 2× Lower body, 1× Upper body and 1× Running. Then the + button
          lets you pick one instead of typing a name.
        </p>
      )}

      <form action={action} className="space-y-2">
        <div className="flex gap-2">
          <input
            name="type_name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Add a workout, e.g. Lower body"
            maxLength={40}
            autoComplete="off"
            autoCapitalize="words"
            aria-label="Workout name"
            className="field"
          />
          <select name="per_week" defaultValue="1" aria-label="Times per week" className="field w-24 shrink-0 px-2">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}× / wk
              </option>
            ))}
          </select>
        </div>
        {unused.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {unused.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setName(s)}
                className="rounded-full border border-zinc-800 px-3 py-1.5 text-xs text-zinc-400 transition active:scale-95 hover:text-zinc-100"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <button className="btn-primary w-full" disabled={pending || !name.trim()}>
          {pending ? "Adding…" : "Add to split"}
        </button>
        {state?.error && <p className="text-sm text-amber-400">{state.error}</p>}
      </form>
    </div>
  );
}
