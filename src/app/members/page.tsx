import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/setup-notice";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getViewer } from "@/lib/supabase/server";
import { VisitorHome } from "../visitor-home";

// Read per request (whose workouts, as of now).
export const instant = false;

/**
 * Settings → See other members: the visitor view of everyone else (pick a member, see their
 * week, calendar and workouts, read-only) without signing out of your own account.
 */
export default async function MembersPage({ searchParams }: PageProps<"/members">) {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { userId } = await getViewer();
  if (!userId) redirect("/");
  const { member } = await searchParams;
  return <VisitorHome member={typeof member === "string" ? member : undefined} asMember />;
}
