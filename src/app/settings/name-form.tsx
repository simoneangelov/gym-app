"use client";

import { useActionState, useState } from "react";
import { setDisplayName } from "@/app/actions";

/** Name or nickname for the header ("<name>'s workouts"). */
export function NameForm({ name }: { name: string | null }) {
  const [state, action, pending] = useActionState(setDisplayName, undefined);
  const [value, setValue] = useState(name ?? "");
  const preview = value.trim() ? `${value.trim()}'s workouts` : "My workouts";

  return (
    <form action={action} className="space-y-2">
      <div className="flex gap-2">
        <input
          name="display_name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Your name or nickname"
          maxLength={40}
          autoComplete="nickname"
          autoCapitalize="words"
          aria-label="Your name or nickname"
          className="field"
        />
        <button className="btn-primary h-12 shrink-0" disabled={pending}>
          {pending ? "…" : "Save"}
        </button>
      </div>
      <p className="text-xs text-zinc-500">
        Shows at the top as <span className="font-medium text-zinc-300">{preview}</span>
        {state?.message && <span className="text-accent"> · {state.message}</span>}
        {state?.error && <span className="text-amber-400"> · {state.error}</span>}
      </p>
    </form>
  );
}
