import { leaveVisitorMode, setShowMembers, setShowTimer, setVisibleToVisitors, setWeightUnit, signOut } from "@/app/actions";
import { SetupNotice } from "@/components/setup-notice";
import { ThemePicker } from "@/components/theme-picker";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getProfile, getViewer, getWorkoutTypes } from "@/lib/supabase/server";
import { NameForm } from "./name-form";
import { toUnit } from "@/lib/units";
import { BodyWeightForm } from "./body-weight-form";
import { SplitEditor } from "./split-editor";
import type { TemplateItem } from "./template-editor";

// The signed-in user's own settings, read per request.
export const instant = false;

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <div>
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

/** An on/off switch that saves through a server action (works before any JS loads). */
function SwitchRow({
  action,
  fields,
  on,
  title,
  help,
}: {
  action: (formData: FormData) => Promise<void>;
  fields: Record<string, string>;
  on: boolean;
  title: string;
  help: string;
}) {
  return (
    <form action={action}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button role="switch" aria-checked={on} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm">
        <span>
          {title}
          <span className="block text-xs text-zinc-500">{help}</span>
        </span>
        <span aria-hidden className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-accent" : "bg-zinc-700"}`}>
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-zinc-950 shadow transition-all ${on ? "left-6" : "left-1"}`}
          />
        </span>
      </button>
    </form>
  );
}

export default async function SettingsPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { email, isVisitor } = await getViewer();

  if (isVisitor) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <div className="card space-y-3 p-6 text-center">
          <p className="text-zinc-400">You&apos;re viewing as a visitor. Sign in to set up your own name and split.</p>
          <form action={leaveVisitorMode}>
            <button className="btn-primary w-full">Sign in</button>
          </form>
        </div>
      </div>
    );
  }

  const { supabase } = await getViewer();
  const [profile, types, { data: templateRows }, { data: exerciseRows }, { data: bodyWeightRows }] = await Promise.all([
    getProfile(),
    getWorkoutTypes(),
    // Templates: each split workout's starting exercises (empty until the table exists).
    supabase
      .from("workout_type_exercises")
      .select("workout_type_id, exercise_id, position, exercises(name, equipment)")
      .order("position")
      .returns<
        { workout_type_id: string; exercise_id: string; exercises: { name: string; equipment: string | null } | null }[]
      >(),
    supabase.from("exercises").select("id, name, equipment").order("name"),
    // Body-weight log (empty until the table exists).
    supabase.from("body_weights").select("measured_on, weight").order("measured_on"),
  ]);
  const bodyWeights = (bodyWeightRows ?? []).map((r) => ({
    date: r.measured_on as string,
    weight: Math.round(toUnit(r.weight, profile.weightUnit) * 10) / 10,
  }));
  const templates: Record<string, TemplateItem[]> = {};
  for (const r of templateRows ?? []) {
    (templates[r.workout_type_id] ??= []).push({
      exerciseId: r.exercise_id,
      name: r.exercises?.name ?? "Exercise",
      equipment: r.exercises?.equipment ?? null,
    });
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      <Section title="You">
        <NameForm name={profile.displayName} emoji={profile.emoji} theme={profile.theme} />
      </Section>

      <section className="card p-4">
        <SplitEditor types={types} templates={templates} exercises={exerciseRows ?? []} />
      </section>

      <Section title="Workouts">
        <SwitchRow
          action={setShowTimer}
          fields={{ value: String(!profile.showTimer) }}
          on={profile.showTimer}
          title="Workout timer"
          help="Show a running timer while a workout is live."
        />
      </Section>

      <Section title="Body weight">
        <BodyWeightForm unit={profile.weightUnit} log={bodyWeights} />
      </Section>

      <Section title="Weights">
        <form action={setWeightUnit} className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-800 p-1" aria-label="Weight unit">
          {(["lb", "kg"] as const).map((u) => (
            <button
              key={u}
              name="unit"
              value={u}
              aria-pressed={u === profile.weightUnit}
              className={`h-10 rounded-[10px] text-sm font-medium transition ${
                u === profile.weightUnit ? "bg-accent text-zinc-950" : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {u === "lb" ? "Pounds (lb)" : "Kilograms (kg)"}
            </button>
          ))}
        </form>
      </Section>

      <section className="card py-2">
        <ThemePicker theme={profile.theme} />
      </section>

      <Section title="Other members">
        <SwitchRow
          action={setShowMembers}
          fields={{ value: String(!profile.showMembers) }}
          on={profile.showMembers}
          title="Show other members on my calendar"
          help="See the days other members worked out and what they called it, like Push day. Never their exercises."
        />
        <p className="text-xs text-zinc-500">
          Your workout days and labels show up the same way, as {profile.displayName ? `“${profile.displayName}”` : "“A member”"}, for
          members who turn this on.
        </p>
      </Section>

      <Section title="Visitors">
        <SwitchRow
          action={setVisibleToVisitors}
          fields={{ visible: String(!profile.visibleToVisitors) }}
          on={profile.visibleToVisitors}
          title="Show my workouts to visitors"
          help="Anyone with the link can tap “View as a visitor” and read them. They can’t edit anything."
        />
      </Section>

      <Section title="Account">
        <p className="truncate text-sm text-zinc-400">{email}</p>
        <form action={signOut}>
          <button className="btn-ghost w-full">Sign out</button>
        </form>
      </Section>
    </div>
  );
}
