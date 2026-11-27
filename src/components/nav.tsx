import Link from "next/link";
import { Suspense } from "react";
import { leaveVisitorMode } from "@/app/actions";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getHeaderIdentity, getProfile, getViewer } from "@/lib/supabase/server";
import { ThemeSync } from "./theme-picker";
import { HeaderLinks, TabBarLinks } from "./nav-links";

export function Nav() {
  return (
    // data-site-header: hidden on a live workout, where the pink banner takes its place.
    <header data-site-header className="sticky top-0 z-20 border-b border-zinc-900 bg-bg pt-safe">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-3 px-safe">
        <Suspense fallback={<span className="h-6 w-44 animate-pulse rounded-lg bg-zinc-900" />}>
          <HeaderContent />
        </Suspense>
      </div>
    </header>
  );
}

function Title({ text, emoji }: { text: string; emoji?: string | null }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2 text-lg font-bold tracking-tight">
      {emoji && (
        <span aria-hidden className="not-barbie shrink-0 text-2xl leading-none">
          {emoji}
        </span>
      )}
      {/* Barbie theme: a hot-pink script monogram of the name's first letter instead of the emoji. */}
      <span aria-hidden className="barbie-only monogram-sticker shrink-0 px-0.5 font-script text-[2rem] leading-none font-normal">
        {text.trim().charAt(0).toUpperCase() || "S"}
      </span>
      <span className="truncate">{text}</span>
    </Link>
  );
}

/** "<Name>'s workouts" for the signed-in user (set in Settings), or for whoever a visitor is viewing. */
async function HeaderContent() {
  if (!hasSupabaseEnv) return <Title text="Lift Log" />;
  const { userId, isVisitor } = await getViewer();
  if (!userId && !isVisitor) return <Title text="Lift Log" />;

  const { name, emoji } = await getHeaderIdentity();
  const title = name ? `${name}'s workouts` : isVisitor ? "Shared workouts" : "My workouts";

  if (isVisitor) {
    return (
      <>
        <Title text={title} emoji={emoji} />
        <HeaderLinks />
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:ml-0">
          <span className="rounded-full border border-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-400">
            Visitor
          </span>
          <form action={leaveVisitorMode}>
            <button className="btn-primary min-h-9 px-3 py-1.5">Sign in</button>
          </form>
        </div>
      </>
    );
  }

  const { theme } = await getProfile();
  return (
    <>
      <ThemeSync theme={theme} />
      <Title text={title} emoji={emoji} />
      <HeaderLinks />
    </>
  );
}

/** Bottom tab bar on phones. Hidden when signed out. */
export function TabBar() {
  return (
    <Suspense>
      <TabBarInner />
    </Suspense>
  );
}

async function TabBarInner() {
  if (!hasSupabaseEnv) return null;
  const { userId, isVisitor } = await getViewer();
  if (!userId && !isVisitor) return null;
  return <TabBarLinks />;
}
