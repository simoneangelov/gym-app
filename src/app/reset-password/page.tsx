import { SetupNotice } from "@/components/setup-notice";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { ResetForm } from "./reset-form";

// Reached from the password-reset or invite email via /auth/confirm, which signs the
// user in first. Signed-out visitors are sent to /login by the proxy.
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const welcome = (await searchParams).welcome === "1";
  return (
    <div className="mx-auto max-w-sm pt-10">
      <h1 className="text-3xl font-bold tracking-tight">{welcome ? "Welcome to Lift Log" : "Choose a new password"}</h1>
      {welcome && <p className="mt-2 text-zinc-400">You were invited. Choose a password to finish setting up your account.</p>}
      <ResetForm />
    </div>
  );
}
