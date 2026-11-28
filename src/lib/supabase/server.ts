import type { PlanChange } from "@/lib/schedule";
import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { DEFAULT_THEME, isTheme, type Theme } from "@/lib/theme";
import { isWeightUnit, type WeightUnit } from "@/lib/units";
import { VISITOR_COOKIE } from "@/lib/visitor";
import { supabaseKey, supabaseUrl } from "./env";

// Create a new client per request — never share one across requests.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session, so this is safe to ignore.
        }
      },
    },
  });
}

/** The current session's user. Cached per request so the nav, tab bar and page share one check. */
export const requireUser = cache(async () => {
  // The session is per request, and Supabase checks token expiry with Date.now(), which Cache
  // Components refuses while prerendering. Wait for the real request before reading it.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return { supabase, userId: userId ?? null, email: (data?.claims?.email as string | undefined) ?? null };
});

/**
 * Who is looking at the page: a signed-in user, or a visitor (no account, read-only)
 * who chose "View as a visitor". Visitors' queries run as anon, so RLS limits them to
 * reading accounts that opted in.
 */
export const getViewer = cache(async () => {
  const user = await requireUser();
  const isVisitor = !user.userId && (await cookies()).get(VISITOR_COOKIE)?.value === "1";
  return { ...user, isVisitor };
});

/**
 * The signed-in user's settings. Falls back to defaults when there is no
 * profile row yet (or a profiles migration has not been applied — hence
 * select("*") rather than naming columns that may not exist).
 * Cached per request so the nav and the page share one query.
 */
type Profile = {
  weightUnit: WeightUnit;
  theme: Theme;
  visibleToVisitors: boolean;
  displayName: string | null;
  /** Emoji shown next to their name. */
  emoji: string | null;
  /** Wants other members' workout days on their calendar. */
  showMembers: boolean;
  /** Shows a running timer on live workouts (off by default). */
  showTimer: boolean;
};

export const getProfile = cache(async (): Promise<Profile> => {
  const { supabase, userId } = await requireUser();
  if (!userId) {
    return {
      weightUnit: "lb",
      theme: DEFAULT_THEME,
      visibleToVisitors: false,
      displayName: null,
      emoji: null,
      showMembers: false,
      showTimer: false,
    };
  }
  const { data } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
  return {
    weightUnit: isWeightUnit(data?.weight_unit) ? data.weight_unit : "lb",
    theme: isTheme(data?.theme) ? data.theme : DEFAULT_THEME,
    visibleToVisitors: data?.visible_to_visitors === true,
    displayName: typeof data?.display_name === "string" && data.display_name.trim() ? data.display_name.trim() : null,
    emoji: typeof data?.emoji === "string" && data.emoji.trim() ? data.emoji.trim() : null,
    showMembers: data?.show_members === true,
    showTimer: data?.show_timer === true,
  };
});

/** `days`: default weekdays (0 = Sunday … 6 = Saturday); empty or missing when not scheduled. */
export type WorkoutType = { id: string; name: string; per_week: number; days?: number[] | null };

/**
 * The split: workout types with how many times a week each is planned. For a visitor, the
 * split of the shared account(s). Empty when none are set up (or the table doesn't exist yet).
 */
export const getWorkoutTypes = cache(async (): Promise<WorkoutType[]> => {
  const { supabase, userId, isVisitor } = await getViewer();
  if (!userId && !isVisitor) return [];
  const { data } = await supabase
    .from("workout_types")
    // "*" so this keeps working before the days column exists.
    .select("*")
    .order("position")
    .order("created_at");
  return (data ?? []).map((t) => ({ id: t.id, name: t.name, per_week: t.per_week, days: t.days ?? [] }));
});

/**
 * This and last week's changes to the planned days (moved or skipped workouts). Empty before
 * the week_plan table exists.
 */
export async function getPlanChanges(): Promise<PlanChange[]> {
  const { supabase, userId, isVisitor } = await getViewer();
  if (!userId && !isVisitor) return [];
  const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
  const { data } = await supabase
    .from("week_plan")
    // "*" so this keeps working before the note column exists.
    .select("*")
    .gte("week_start", since);
  return (data ?? []).map((r) => ({
    typeId: r.workout_type_id as string,
    weekStart: r.week_start as string,
    slot: r.slot as number,
    plannedOn: (r.planned_on as string | null) ?? null,
    note: (r.note as string | null | undefined) ?? null,
  }));
}

/** How many comments visitors left you, and how many you haven't seen. Zeros before the table exists. */
export const getCommentCounts = cache(async (): Promise<{ total: number; unread: number }> => {
  const { supabase, userId } = await getViewer();
  if (!userId) return { total: 0, unread: 0 };
  const [all, unseen] = await Promise.all([
    supabase.from("visitor_comments").select("id", { count: "exact", head: true }),
    supabase.from("visitor_comments").select("id", { count: "exact", head: true }).is("seen_at", null),
  ]);
  return { total: all.count ?? 0, unread: unseen.count ?? 0 };
});

export type MemberWorkout = { member_name: string; member_emoji: string | null; performed_on: string; label: string };

/**
 * Other members' workout days (name, date, label only) between two dates, for the calendar.
 * Empty unless the signed-in user turned "Show other members" on (the database function
 * checks that too).
 */
export async function getMemberActivity(since: string, until: string): Promise<MemberWorkout[]> {
  const { supabase, userId } = await getViewer();
  if (!userId) return [];
  const { data } = await supabase.rpc("member_activity", { since, until });
  return (data as MemberWorkout[] | null) ?? [];
}

/**
 * The name and emoji for the header: the signed-in user's own, or for a visitor those of the
 * account they are viewing (when exactly one account is shared).
 */
export const getHeaderIdentity = cache(async (): Promise<{ name: string | null; emoji: string | null }> => {
  const { supabase, userId, isVisitor } = await getViewer();
  if (userId) {
    const { displayName, emoji } = await getProfile();
    return { name: displayName, emoji };
  }
  if (!isVisitor) return { name: null, emoji: null };
  const { data } = await supabase.from("profiles").select("*").limit(2);
  if (data?.length !== 1) return { name: null, emoji: null };
  const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  return { name: clean(data[0].display_name), emoji: clean(data[0].emoji) };
});

/** The signed-in user's preferred weight unit ("lb" by default). */
export async function getWeightUnit(): Promise<WeightUnit> {
  return (await getProfile()).weightUnit;
}
