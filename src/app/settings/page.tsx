import { redirect } from "next/navigation";
import { SwitchRow, UnitPicker } from "./switches";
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
import { EquipmentEditor } from "./equipment-editor";
import { MuscleEditor } from "./muscle-editor";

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


export default async function SettingsPage() {
  if (!hasSupabaseEnv) return <SetupNotice />;
  const { email, isVisitor } = await getViewer();

  // Visitors only get the visitor home.
  if (isVisitor) redirect("/");

  const { supabase } = await getViewer();
  const [profile, types, { data: bodyWeightRows }, comments, { data: equipmentRows }, { data: muscleRows }] = await Promise.all([
    getProfile(),
    getWorkoutTypes(),

    // Body-weight log (empty until the table exists).
    supabase.from("body_weights").select("measured_on, weight").order("measured_on"),
    getCommentCounts(),
    // Your own equipment types (empty until the table exists).
    supabase.from("custom_equipment").select("name"),
    // Your own muscles and parts (empty until the table exists).
    supabase.from("custom_muscles").select("parent, name"),
  ]);
  const customMuscles = (muscleRows ?? [])
    .map((r) => ({ parent: r.parent as string, name: r.name as string }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  const customEquipment = (equipmentRows ?? [])
    .map((r) => r.name as string)
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  const bodyWeights = (bodyWeightRows ?? []).map((r) => ({
    date: r.measured_on as string,
    weight: Math.round(toUnit(r.weight, profile.weightUnit) * 10) / 10,
  }));

  return (
    <div data-wide className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      {/* Wide desktop: the sections flow into two columns. */}
      <div className="space-y-4 xl:columns-2 xl:gap-4 xl:space-y-0 xl:[&>*]:mb-4 xl:[&>*]:break-inside-avoid">

      <Section title="You">
        <NameForm name={profile.displayName} emoji={profile.emoji} theme={profile.theme} />
      </Section>

      <section className="card p-4">
        <SplitEditor
          types={types}
          footer={
            <SwitchRow
              action={setSplitInOrder}
              on={profile.splitInOrder}
              title="Do them in order"
              help={{
                on: "Today suggests the next one in this order when nothing's planned for the day.",
                off: "Today only suggests a workout on the days you've planned it.",
              }}
            />
          }
        />
      </section>

      <Section title="Workouts">
        <SwitchRow
          action={setShowTimer}
          on={profile.showTimer}
          title="Workout timer"
          help="Show a running timer while a workout is live."
        />
      </Section>

      <Section title="Equipment" subtitle="Add your own to pick them when you make or edit an exercise.">
        <EquipmentEditor names={customEquipment} />
      </Section>

      <Section title="Muscles" subtitle="Tap a muscle when you make or edit an exercise to pick its parts. Add your own muscles, or parts of any muscle.">
        <MuscleEditor custom={customMuscles} />
      </Section>

      <Section title="Body weight">
        <BodyWeightForm unit={profile.weightUnit} log={bodyWeights} />
      </Section>

      <Section title="Weights">
        <UnitPicker action={setWeightUnit} unit={profile.weightUnit} />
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
    </div>
  );
}
