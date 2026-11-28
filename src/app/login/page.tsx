import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/setup-notice";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { viewAsVisitor } from "@/app/actions";
import { requireUser } from "@/lib/supabase/server";
import { DumbbellIcon } from "@/components/icons";
import { LoginForm } from "./login-form";

// Reads the session to send signed-in users home, so it renders per request.
export const instant = false;

export default async function LoginPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { userId } = await requireUser();
  if (userId) redirect("/");

  return (
    // Centered on the screen: the app's mark, then one card with sign-in and, under an "or",
    // the visitor option. Sign-ups are closed in Supabase; new members join by emailed invite.
    <div className="mx-auto flex min-h-[calc(100dvh-10rem)] max-w-sm flex-col justify-center gap-7 py-6">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent text-zinc-950 shadow-[0_14px_40px_-12px_var(--color-accent)]">
        <DumbbellIcon className="h-8 w-8" strokeWidth={2.5} />
      </span>
      <div className="card space-y-5 p-5">
        <LoginForm />
        <div className="flex items-center gap-3 text-xs font-medium text-zinc-500" aria-hidden>
          <span className="h-px flex-1 bg-zinc-800" />
          or
          <span className="h-px flex-1 bg-zinc-800" />
        </div>
        <form action={viewAsVisitor}>
          <button className="btn-ghost h-12 w-full">View as a visitor</button>
        </form>
      </div>
      <p className="text-center text-xs text-zinc-500">Invite-only. Ask the owner for an invite.</p>
    </div>
  );
}
