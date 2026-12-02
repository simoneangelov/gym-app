import { redirect } from "next/navigation";
import { setShowTimer, setSplitInOrder, setWeightUnit, signOut } from "@/app/actions";
import Link from "next/link";
import { ChevronDownIcon } from "@/components/icons";
import { SetupNotice } from "@/components/setup-notice";
import { ThemePicker } from "@/components/theme-picker";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getCommentCounts, getProfile, getViewer, getWorkoutTypes } from "@/lib/supabase/server";
import { NameForm } from "./name-form";
import { toUnit } from "@/lib/units";
import { BodyWeightForm } from "./body-weight-form";
import { SplitEditor } from "./split-editor";
import { InviteForm } from "./invite-form";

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

  // Visitors only get the visitor home.
  if (isVisitor) redirect("/");

  const { supabase } = await getViewer();
  const [profile, types, { data: bodyWeightRows }, comments] = await Promise.all([
    getProfile(),
    getWorkoutTypes(),

    // Body-weight log (empty until the table exists).
    supabase.from("body_weights").select("measured_on, weight").order("measured_on"),
    getCommentCounts(),
  ]);
  const bodyWeights = (bodyWeightRows ?? []).map((r) => ({
    date: r.measured_on as string,
    weight: Math.round(toUnit(r.weight, profile.weightUnit) * 10) / 10,
  }));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      <Section title="You">
        <NameForm name={profile.displayName} emoji={profile.emoji} theme={profile.theme} />
      </Section>

      <section className="card p-4">
        <SplitEditor
          types={types}
          footer={
            <SwitchRow
              action={setSplitInOrder}
              fields={{ value: String(!profile.splitInOrder) }}
              on={profile.splitInOrder}
              title="Do them in order"
              help={
                profile.splitInOrder
                  ? "Today suggests the next one in this order when nothing's planned for the day."
                  : "Today only suggests a workout on the days you've planned it."
              }
            />
          }
        />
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

      <Section title="Members">
        {/* Everyone's workouts are open to read; this is the visitor view, without signing out. */}
        <Link
          href="/members"
          className="-mx-2 flex min-h-12 items-center justify-between gap-3 rounded-xl px-2 transition hover:bg-zinc-800/30 active:bg-zinc-800/50"
        >
          <span className="font-medium">See other members</span>
          <ChevronDownIcon className="h-4 w-4 -rotate-90 text-zinc-500" />
        </Link>
        {/* What visitors wrote you, with the count of new ones. */}
        {comments.total > 0 && (
          <Link
            href="/comments"
            className="-mx-2 flex min-h-12 items-center justify-between gap-3 rounded-xl px-2 transition hover:bg-zinc-800/30 active:bg-zinc-800/50"
          >
            <span className="font-medium">Comments</span>
            <span className="flex items-center gap-2 text-sm text-zinc-500">
              {comments.unread > 0 ? (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-zinc-950">{comments.unread} new</span>
              ) : (
                comments.total
              )}
              <ChevronDownIcon className="h-4 w-4 -rotate-90" />
            </span>
          </Link>
        )}
      </Section>

      <Section title="Invite a friend" subtitle="They'll get an email to set up their own account, with their own workouts.">
        <InviteForm />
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
