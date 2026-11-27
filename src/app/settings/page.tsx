import { leaveVisitorMode, setVisibleToVisitors, setWeightUnit, signOut } from "@/app/actions";
import { SetupNotice } from "@/components/setup-notice";
import { ThemePicker } from "@/components/theme-picker";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getProfile, getViewer, getWorkoutTypes } from "@/lib/supabase/server";
import { NameForm } from "./name-form";
import { SplitEditor } from "./split-editor";

// The signed-in user's own settings, read per request.
export const instant = false;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">{title}</h2>
      {children}
    </section>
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

  const [profile, types] = await Promise.all([getProfile(), getWorkoutTypes()]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      <Section title="Your name">
        <NameForm name={profile.displayName} />
      </Section>

      <Section title="Your split">
        <SplitEditor types={types} />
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

      <Section title="Visitors">
        <form action={setVisibleToVisitors}>
          <input type="hidden" name="visible" value={String(!profile.visibleToVisitors)} />
          <button
            role="switch"
            aria-checked={profile.visibleToVisitors}
            className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm"
          >
            <span>
              Show my workouts to visitors
              <span className="block text-xs text-zinc-500">
                Anyone with the link can tap &ldquo;View as a visitor&rdquo; and read them. They can&apos;t edit anything.
              </span>
            </span>
            <span
              aria-hidden
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${profile.visibleToVisitors ? "bg-accent" : "bg-zinc-700"}`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-zinc-950 shadow transition-all ${
                  profile.visibleToVisitors ? "left-6" : "left-1"
                }`}
              />
            </span>
          </button>
        </form>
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
