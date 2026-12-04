import Link from "next/link";
import { CommentBox } from "@/components/comment-box";
import { ThisWeek } from "@/components/this-week";
import { CALENDAR_MONTHS, daysAgoISO, formatDate } from "@/lib/format";
import { isOngoing } from "@/lib/live";
import { latestPlanWins, type CalendarItem } from "@/lib/calendar";
import type { PlanChange } from "@/lib/schedule";
import {
  createAnonClient,
  getViewer,
  toCalendarItem,
  type WorkoutType,
} from "@/lib/supabase/server";
import { ChevronLeftIcon } from "@/components/icons";

export type Member = { id: string; name: string; emoji: string | null };
export type WorkoutRow = {
  id: string;
  name: string;
  performed_on: string;
  created_at: string;
  finished_at?: string | null;
  workout_sets: { exercise_id: string; exercises: { name: string } | null }[];
  cardio_entries?: { exercise_id: string; exercises: { name: string } | null }[];
};

const clean = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim() : null;

/**
 * What a visitor sees (on /): the members who share their workouts, as a row of names to
 * pick from (none when only one member shares), then the picked one's week (progress, plan and calendar) and their workouts,
 * each opening read-only with every exercise and set. `member` is the picked one's user id
 * (?member=…); the first one by default.
 */
export async function VisitorHome({
  member,
  asMember = false,
}: {
  member?: string;
  asMember?: boolean;
}) {
  const viewer = await getViewer();
  // A signed-in member browsing others reads as a visitor (no session), so they see what
  // visitors see and their own account is untouched. They aren't in their own list.
  const supabase = asMember ? createAnonClient() : viewer.supabase;
  // Visitors can only read profiles of members who share (row-level security).
  const { data: profiles } = await supabase.from("profiles").select("*");
  const members: Member[] = (profiles ?? [])
    .filter(
      (p) => p.visible_to_visitors !== false && p.user_id !== viewer.userId,
    )
    .map((p) => ({
      id: p.user_id as string,
      name: clean(p.display_name) ?? "A member",
      emoji: clean(p.emoji),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (!members.length) {
    return (
      <div className="text-center">
        {asMember && (
          <div className="text-left">
            <Link
              href="/settings"
              className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl pr-3 pl-1 text-sm text-zinc-400 hover:text-zinc-200 active:bg-zinc-900"
            >
              <ChevronLeftIcon className="h-5 w-5" /> Settings
            </Link>
          </div>
        )}
        <div className="pt-16">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-zinc-500">
            {asMember ? "Members" : "Visitor"}
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            {asMember ? "No other members yet." : "Nobody is sharing yet."}
          </h1>
        </div>
      </div>
    );
  }

  const selected = members.find((m) => m.id === member) ?? members[0];
  const since = daysAgoISO(CALENDAR_MONTHS * 31 + 7);
  const [
    { data: typeRows },
    { data: planRows },
    { data: calendarData },
    { data: recent },
    { data: itemRows },
  ] = await Promise.all([
    supabase
      .from("workout_types")
      .select("*")
      .eq("user_id", selected.id)
      .order("position")
      .order("created_at"),
    supabase
      .from("week_plan")
      .select("*")
      .eq("user_id", selected.id)
      .gte("week_start", daysAgoISO(14)),
    supabase
      .from("workouts")
      .select(
        "id, name, performed_on, created_at, finished_at, workout_type_id",
      )
      .eq("user_id", selected.id)
      .gte("performed_on", since)
      .order("performed_on")
      .order("created_at"),
    supabase
      .from("workouts")
      .select("*, workout_sets(exercise_id, exercises(name)), cardio_entries(exercise_id, exercises(name))")
      .eq("user_id", selected.id)
      .order("performed_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30)
      .returns<WorkoutRow[]>(),
    // Notes, rest days and scheduled workouts on their calendar (empty before the table exists).
    supabase.from("calendar_items").select("*").eq("user_id", selected.id).gte("day", since).order("created_at"),
  ]);

  const types: WorkoutType[] = (typeRows ?? []).map((t) => ({
    id: t.id,
    name: t.name,
    per_week: t.per_week,
    days: t.days ?? [],
  }));
  const changes: PlanChange[] = (planRows ?? []).map((r) => ({
    typeId: r.workout_type_id,
    weekStart: r.week_start,
    slot: r.slot,
    plannedOn: r.planned_on ?? null,
    note: r.note ?? null,
  }));
  const done = (calendarData ?? [])
    .filter(
      (w) =>
        w.workout_type_id && !isOngoing(w) && w.performed_on >= daysAgoISO(8),
    )
    .map((w) => ({
      typeId: w.workout_type_id as string,
      date: w.performed_on,
    }));

  return (
    <VisitorHomeView
      members={members}
      selected={selected}
      types={types}
      changes={changes}
      done={done}
      calendar={(calendarData ?? []).map((w) => ({
        ...w,
        ongoing: isOngoing(w),
      }))}
      recent={recent ?? []}
      calendarItems={latestPlanWins((itemRows ?? []).map(toCalendarItem))}
      asMember={asMember}
    />
  );
}

/** The visitor home itself, given its data (see VisitorHome). */
export function VisitorHomeView({
  members,
  selected,
  types,
  changes,
  done,
  calendar,
  recent,
  asMember = false,
  calendarItems = [],
}: {
  calendarItems?: CalendarItem[];
  /** A signed-in member browsing (Settings → See other members), not a visitor. */
  asMember?: boolean;
  members: Member[];
  selected: Member;
  types: WorkoutType[];
  changes: PlanChange[];
  done: { typeId: string; date: string }[];
  calendar: {
    id: string;
    name: string;
    performed_on: string;
    ongoing?: boolean;
  }[];
  recent: WorkoutRow[];
}) {
  return (
    <div className="space-y-6">
      {asMember ? (
        <Link
          href="/settings"
          className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl pr-3 pl-1 text-sm text-zinc-400 hover:text-zinc-200 active:bg-zinc-900"
        >
          <ChevronLeftIcon className="h-5 w-5" /> Settings
        </Link>
      ) : (
        // Comments first: the one thing a visitor can do here.
        <CommentBox member={selected.id} memberName={selected.name} />
      )}

      {/* Whose workouts: one chip per member who shares (only when there's more than one). */}
      {members.length > 1 && (
        <nav
          aria-label="Members"
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
        >
          {members.map((m) => (
            <Link
              key={m.id}
              href={`${asMember ? "/members" : "/"}?member=${m.id}`}
              aria-current={m.id === selected.id ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition active:scale-95 ${
                m.id === selected.id
                  ? "border-accent bg-accent text-zinc-950"
                  : "border-zinc-800 text-zinc-300 hover:border-zinc-600"
              }`}
            >
              {m.emoji && <span aria-hidden>{m.emoji}</span>}
              {m.name}
            </Link>
          ))}
        </nav>
      )}

      <h1 className="flex items-center gap-2 px-1 text-3xl font-black tracking-tight">
        {/* With no chips above, the emoji goes by the name here. */}
        {members.length === 1 && selected.emoji && (
          <span aria-hidden>{selected.emoji}</span>
        )}
        {selected.name}&apos;s training
      </h1>

      <ThisWeek
        types={types}
        changes={changes}
        done={done}
        calendar={calendar}
        readOnly
        calendarItems={calendarItems}
        workoutBase={asMember ? "/members/workouts/" : "/workouts/"}
        workoutQuery={`?member=${selected.id}`}
      />

      <section className="space-y-2">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">
          Recent
        </h2>
        {recent.length === 0 && (
          <p className="card p-6 text-center text-zinc-400">No workouts yet.</p>
        )}
        {recent.map((w) => {
          const names = [
            ...new Set(
              [...w.workout_sets, ...(w.cardio_entries ?? [])]
                .map((s) => s.exercises?.name)
                .filter(Boolean),
            ),
          ];
          return (
            <Link
              key={w.id}
              href={`${asMember ? "/members/workouts/" : "/workouts/"}${w.id}?member=${selected.id}`}
              className="card block p-4 transition hover:border-zinc-700 active:bg-zinc-900"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-semibold">{w.name}</span>
                <span className="shrink-0 text-sm text-zinc-500">
                  {formatDate(w.performed_on)}
                </span>
              </div>
              <p className="mt-1 truncate text-sm text-zinc-400">
                {names.length ? names.join(" · ") : "Nothing logged yet"}
              </p>
              {isOngoing(w) && (
                <p className="mt-2 text-xs text-zinc-500">In progress</p>
              )}
            </Link>
          );
        })}
      </section>
    </div>
  );
}
