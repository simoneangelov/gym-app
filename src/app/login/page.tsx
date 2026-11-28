import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/setup-notice";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { viewAsVisitor } from "@/app/actions";
import { requireUser } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

// Reads the session to send signed-in users home, so it renders per request.
export const instant = false;

export default async function LoginPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { userId } = await requireUser();
  if (userId) redirect("/");

  return (
    <div className="mx-auto max-w-sm pt-10">
      <LoginForm />
      <form action={viewAsVisitor} className="mt-4">
        <button className="btn-ghost w-full">View as a visitor</button>
      </form>
    </div>
  );
}
