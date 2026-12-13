import { latestPlanWins, type CalendarItem } from "@/lib/calendar";
import type { PlanChange } from "@/lib/schedule";
import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { DEFAULT_THEME, isTheme, type Theme } from "@/lib/theme";
import { isWeightUnit, type WeightUnit } from "@/lib/units";
import { VISITOR_COOKIE } from "@/lib/visitor";
import { sortMuscles, type Muscle } from "@/lib/muscles";
import { supabaseKey, supabaseUrl } from "./env";
import {
  PROXY_AUTH_HEADER,
  PROXY_EMAIL_HEADER,
  PROXY_SESSION_HEADER,
  PROXY_USER_HEADER,
  sessionFingerprint,
} from "./proxy-headers";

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

/**
 * A client with no session: it reads as a visitor (the anon role), so row-level security lets
 * it see only what visitors may. Used for members browsing each other (See other members)
 * without leaving their own account.
 */
export function createAnonClient() {
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: { getAll: () => [], setAll: () => {} },
  });
}

/** The current session's user. Cached per request so the nav, tab bar and page share one check. */
export const requireUser = cache(async () => {
  // The session is per request, and Supabase checks token expiry with Date.now(), which Cache
  // Components refuses while prerendering. Wait for the real request before reading it.
  await connection();
  const [supabase, h, cookieStore] = await Promise.all([createClient(), headers(), cookies()]);
  // The proxy already checked the session for this request (proxy.ts) and passed on who it is:
  // use that instead of a second round trip to Supabase Auth, unless the session changed since
  // (signing in or out in a server action). Every query still sends the session's token, which
  // Supabase verifies itself (row-level security).
  if (
    h.get(PROXY_AUTH_HEADER) === "1" &&
    h.get(PROXY_SESSION_HEADER) === sessionFingerprint(cookieStore.getAll())
  ) {
    const email = h.get(PROXY_EMAIL_HEADER);
    return {
      supabase,
      userId: h.get(PROXY_USER_HEADER) || null,
      email: email ? decodeURIComponent(email) : null,
    };
  }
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
  /** Shows a running timer on live workouts (off by default). */
  showTimer: boolean;
  /** The split is done in order, top to bottom (on unless turned off; before the column exists too). */
  splitInOrder: boolean;
  /** Muscles pinned on Analytics → Sets per muscle; null until picked (or before the column exists). */
  pinnedMuscles: Muscle[] | null;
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
      showTimer: false,
      splitInOrder: true,
      pinnedMuscles: null,
    };
  }
  const { data } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
  return {
    weightUnit: isWeightUnit(data?.weight_unit) ? data.weight_unit : "lb",
    theme: isTheme(data?.theme) ? data.theme : DEFAULT_THEME,
    visibleToVisitors: data?.visible_to_visitors === true,
    displayName: typeof data?.display_name === "string" && data.display_name.trim() ? data.display_name.trim() : null,
    emoji: typeof data?.emoji === "string" && data.emoji.trim() ? data.emoji.trim() : null,
    showTimer: data?.show_timer === true,
    splitInOrder: data?.split_in_order !== false,
    pinnedMuscles: Array.isArray(data?.pinned_muscles) ? sortMuscles(data.pinned_muscles.filter((m: unknown) => typeof m === "string")) : null,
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
export const getPlanChanges = cache(async (): Promise<PlanChange[]> => {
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
});

/**
 * What's been put on calendar days (notes, rest days, scheduled workouts) from about a year
 * back on. Empty before the calendar_items table exists.
 */
export const getCalendarItems = cache(async (): Promise<CalendarItem[]> => {
  const { supabase, userId, isVisitor } = await getViewer();
  if (!userId && !isVisitor) return [];
  const since = new Date(Date.now() - 380 * 864e5).toISOString().slice(0, 10);
  const { data } = await supabase.from("calendar_items").select("*").gte("day", since).order("created_at");
  return latestPlanWins((data ?? []).map(toCalendarItem));
});

/** A calendar_items row as the app uses it. */
export function toCalendarItem(r: Record<string, unknown>): CalendarItem {
  return {
    id: r.id as string,
    day: r.day as string,
    kind: r.kind as CalendarItem["kind"],
    typeId: (r.workout_type_id as string | null) ?? null,
    name: (r.name as string | null) ?? null,
    note: (r.note as string | null) ?? null,
  };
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
