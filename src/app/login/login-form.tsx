"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "@/app/actions";

/** Email and password, with "Forgot?" on the password's label row. */
export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, undefined);

  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-zinc-400">Email</span>
        <input name="email" type="email" required autoComplete="email" inputMode="email" className="field" />
      </label>
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="text-sm font-medium text-zinc-400">
            Password
          </label>
          <Link href="/login/forgot" className="text-sm text-zinc-500 hover:text-zinc-200">
            Forgot?
          </Link>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="current-password"
          className="field"
        />
      </div>
      {state?.error && <p className="text-sm text-amber-400">{state.error}</p>}
      <button className="btn-primary h-12 w-full text-base" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
