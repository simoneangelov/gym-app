import Link from "next/link";
import { ThisWeek } from "@/components/this-week";
import { CALENDAR_MONTHS, daysAgoISO, formatDate } from "@/lib/format";
import { isOngoing } from "@/lib/live";
import type { PlanChange } from "@/lib/schedule";
import { getViewer, type WorkoutType } from "@/lib/supabase/server";

export type Member = { id: string; name: string; emoji: string | null };
export type WorkoutRow = {
  id: string;
  name: string;
  performed_on: string;
  created_at: string;
  finished_at?: string | null;
  workout_sets: { exercise_id: string; exercises: { name: string } | null }[];
};

const clean = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim() : null;

/**
 * What a visitor sees (on /): the members who share their workouts, as a row of names to
 * pick from (none when only one member shares), then the picked one's week (progress, plan and calendar) and their workouts,
 * each opening read-only with every exercise and set. `member` is the picked one's user id
 * (?member=…); the first one by default.
 */
export async function VisitorHome({ member }: { member?: string }) {
  const { supabase } = await getViewer();
  // Visitors can only read profiles of members who share (row-level security).
  const { data: profiles } = await supabase.from("profiles").select("*");
  const members: Member[] = (profiles ?? [])
    .filter((p) => p.visible_to_visitors !== false)
    .map((p) => ({
      id: p.user_id as string,
      name: clean(p.display_name) ?? "A member",
      emoji: clean(p.emoji),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (!members.length) {
    return (
      <div className="pt-16 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-zinc-500">
          Visitor
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight">
          Nobody is sharing yet.
        </h1>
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
      .select("*, workout_sets(exercise_id, exercises(name))")
      .eq("user_id", selected.id)
      .order("performed_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(30)
      .returns<WorkoutRow[]>(),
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
}: {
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
      {/* Whose workouts: one chip per member who shares (only when there's more than one). */}
      {members.length > 1 && (
        <nav
          aria-label="Members"
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
        >
          {members.map((m) => (
            <Link
              key={m.id}
              href={`/?member=${m.id}`}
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
              w.workout_sets.map((s) => s.exercises?.name).filter(Boolean),
            ),
          ];
          return (
            <Link
              key={w.id}
              href={`/workouts/${w.id}?member=${selected.id}`}
              className="card block p-4 transition hover:border-zinc-700 active:bg-zinc-900"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-semibold">{w.name}</span>
                <span className="shrink-0 text-sm text-zinc-500">
                  {formatDate(w.performed_on)}
                </span>
              </div>
              <p className="mt-1 truncate text-sm text-zinc-400">
                {names.length ? names.join(" · ") : "No sets yet"}
              </p>
              <p className="mt-2 text-xs text-zinc-500">
                {isOngoing(w) ? "In progress · " : ""}
                {names.length} exercise{names.length === 1 ? "" : "s"} ·{" "}
                {w.workout_sets.length} set
                {w.workout_sets.length === 1 ? "" : "s"}
              </p>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
