import Link from "next/link";
import { Suspense } from "react";
import { leaveVisitorMode } from "@/app/actions";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getHeaderIdentity, getProfile, getViewer } from "@/lib/supabase/server";
import { HeaderBat } from "./batman-decor";
import { CafeAwning, HeaderEiffel } from "./paris-decor";
import { HeartGarland, HeaderHearts } from "./date-decor";
import { HeaderCat, PawTrail } from "./cat-decor";
import { MStripe } from "./bmw-decor";
import { StringLights } from "./christmas-decor";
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
      {/* White Christmas: lights strung under the header. BMW: the M stripe. */}
      <StringLights />
      <MStripe />
      {/* Emily in Paris: a café awning. */}
      <CafeAwning />
      {/* Date Night: a garland of little hearts. */}
      <HeartGarland />
      {/* Cat themes: a trail of paw prints. */}
      <PawTrail />
    </header>
  );
}

function Title({ text, emoji }: { text: string; emoji?: string | null }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2 text-lg font-bold tracking-tight">
      {emoji && (
        <span aria-hidden className="not-barbie not-batman not-paris not-date not-cat shrink-0 text-2xl leading-none">
          {emoji}
        </span>
      )}
      {/* Batman theme: a bat instead of the emoji. */}
      <HeaderBat />
      {/* Emily in Paris theme: the Eiffel Tower instead of the emoji. */}
      <HeaderEiffel />
      {/* Date Night theme: two hearts instead of the emoji. */}
      <HeaderHearts />
      {/* Cat themes: a cat face instead of the emoji. */}
      <HeaderCat />
      {/* Barbie theme: a hot-pink script monogram of the name's first letter instead of the emoji. */}
      <span className="barbie-only">
        <Monogram letter={text.trim().charAt(0).toUpperCase() || "S"} size={30} />
      </span>
      <span className="site-title truncate">{text}</span>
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
  const { theme } = await getProfile();
  return (
    <>
      <ThemeSync theme={theme} />
      <Title text={title} emoji={emoji} />
      <HeaderLinks />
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
