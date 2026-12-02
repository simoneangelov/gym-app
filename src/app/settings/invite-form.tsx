"use client";

import { useActionState, useEffect, useRef } from "react";
import { inviteFriend } from "@/app/actions";

/** Email field + Send invite: emails a friend a link to make their own Lift Log account. */
export function InviteForm() {
  const [state, action, pending] = useActionState(inviteFriend, undefined);
  const form = useRef<HTMLFormElement>(null);

  // Clear the field once an invite goes out, ready for the next one.
  useEffect(() => {
    if (state?.message) form.current?.reset();
  }, [state]);

  return (
    <div className="space-y-2">
      <form ref={form} action={action} className="flex gap-2">
        <input
          name="email"
          type="email"
          required
          placeholder="friend@example.com"
          autoComplete="off"
          autoCapitalize="none"
          inputMode="email"
          aria-label="Friend's email"
          className="field min-w-0 flex-1"
        />
        <button className="btn-primary h-12 shrink-0" disabled={pending}>
          {pending ? "Sending…" : "Send invite"}
        </button>
      </form>
      {state?.message && <p className="text-sm text-accent">{state.message}</p>}
      {state?.error && <p className="text-sm text-amber-400">{state.error}</p>}
    </div>
  );
}
