import Link from "next/link";
import { Suspense } from "react";
import { leaveVisitorMode } from "@/app/actions";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getCommentCounts, getHeaderIdentity, getProfile, getViewer } from "@/lib/supabase/server";
import { BellIcon } from "./icons";
import { Monogram } from "./monogram";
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
      <span className="barbie-only">
        <Monogram letter={text.trim().charAt(0).toUpperCase() || "S"} size={30} />
      </span>
      <span className="truncate">{text}</span>
    </Link>
  );
}

/** "<Name>'s workouts" for the signed-in user (set in Settings); "Lift Log" otherwise. */
async function HeaderContent() {
  if (!hasSupabaseEnv) return <Title text="Lift Log" />;
  const { userId, isVisitor } = await getViewer();
  if (!userId && !isVisitor) return <Title text="Lift Log" />;

  // Visitors: just the app's name, a Visitor badge and Sign in; no tabs (their home picks whose
  // workouts to see).
  if (isVisitor) {
    return (
      <>
        <Title text="Lift Log" />
        <div className="ml-auto flex shrink-0 items-center gap-2">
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

  const { name, emoji } = await getHeaderIdentity();
  const title = name ? `${name}'s workouts` : "My workouts";
  const [{ theme }, comments] = await Promise.all([getProfile(), getCommentCounts()]);
  return (
    <>
      <ThemeSync theme={theme} />
      <Title text={title} emoji={emoji} />
      <HeaderLinks />
      {/* Comments from visitors: a bell (once there are any) with the unread count. */}
      {comments.total > 0 && (
        <Link
          href="/comments"
          aria-label={comments.unread ? `Comments, ${comments.unread} new` : "Comments"}
          className="relative ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100 sm:ml-0"
        >
          <BellIcon className="h-5 w-5" />
          {comments.unread > 0 && (
            <span className="absolute top-1 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-zinc-950 tabular-nums">
              {comments.unread > 9 ? "9+" : comments.unread}
            </span>
          )}
        </Link>
      )}
    </>
  );
}

/** Bottom tab bar on phones. Hidden when signed out and for visitors. */
export function TabBar() {
  return (
    <Suspense>
      <TabBarInner />
    </Suspense>
  );
}

async function TabBarInner() {
  if (!hasSupabaseEnv) return null;
  // Signed-in members only: visitors have a single page.
  const { userId } = await getViewer();
  if (!userId) return null;
  return <TabBarLinks />;
}
