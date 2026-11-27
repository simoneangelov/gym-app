"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "@/app/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, undefined);

  return (
    <form action={action} className="card mt-8 space-y-3 p-5">
      <label className="block space-y-1">
        <span className="text-sm text-zinc-400">Email</span>
        <input name="email" type="email" required autoComplete="email" className="field" />
      </label>
      <label className="block space-y-1">
        <span className="text-sm text-zinc-400">Password</span>
        <input name="password" type="password" required minLength={6} autoComplete="current-password" className="field" />
      </label>
      <Link href="/login/forgot" className="block text-right text-sm text-zinc-400 hover:text-zinc-200">
        Forgot password?
      </Link>
      {state?.error && <p className="text-sm text-amber-400">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "…" : "Sign in"}
      </button>
      {/* Sign-ups are closed in Supabase; new members join through an emailed invite. */}
      <p className="text-center text-sm text-zinc-500">Lift Log is invite-only. Ask the owner for an invite.</p>
    </form>
  );
}
