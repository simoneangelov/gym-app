import Link from "next/link";
import { Suspense } from "react";
import { leaveVisitorMode } from "@/app/actions";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getHeaderIdentity, getProfile, getViewer } from "@/lib/supabase/server";
import { HeaderBat } from "./batman-decor";
import { CafeAwning, HeaderEiffel } from "./paris-decor";
import { HeartGarland, HeaderHearts } from "./date-decor";
import { HeaderCat, PawTrail } from "./cat-decor";
import { DoomPlate, HeaderDoom } from "./doom-decor";
import { HeaderLipstick, VanityBulbs } from "./glam-decor";
import { EucalyptusGarland, HeaderRose } from "./bouquet-decor";
import { HeaderBall, TypeStrip } from "./pokemon-decor";
import { FairyDust, HeaderSlipper } from "./cinderella-decor";
import { MStripe } from "./bmw-decor";
import { StringLights } from "./christmas-decor";
import { Monogram } from "./monogram";
import { ThemeSync } from "./theme-picker";
import { HeaderLinks, SideBarLinks, TabBarLinks } from "./nav-links";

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
      {/* Doomsday: a riveted steel plate. */}
      <DoomPlate />
      {/* Getting Ready: a strip of vanity bulbs. */}
      <VanityBulbs />
      {/* Bouquet: a eucalyptus garland. */}
      <EucalyptusGarland />
      {/* Pokémon: a strip of type badges. */}
      <TypeStrip />
      {/* Cinderella: a trail of fairy dust. */}
      <FairyDust />
    </header>
  );
}

function Title({ text, emoji, wrap }: { text: string; emoji?: string | null; /** Sidebar: wrap long names instead of cutting them off. */ wrap?: boolean }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2 text-lg font-bold tracking-tight">
      {emoji && (
        <span aria-hidden className="not-barbie not-batman not-paris not-date not-cat not-doom not-glam not-bouquet not-poke not-cin shrink-0 text-2xl leading-none">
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
      {/* Doomsday theme: a hooded iron mask instead of the emoji. */}
      <HeaderDoom />
      {/* Getting Ready theme: a lipstick instead of the emoji. */}
      <HeaderLipstick />
      {/* Bouquet theme: a garden rose instead of the emoji. */}
      <HeaderRose />
      {/* Pokémon theme: a capture ball instead of the emoji. */}
      <HeaderBall />
      {/* Cinderella theme: a glass slipper instead of the emoji. */}
      <HeaderSlipper />
      {/* Barbie theme: a hot-pink script monogram of the name's first letter instead of the emoji. */}
      <span className="barbie-only">
        <Monogram letter={text.trim().charAt(0).toUpperCase() || "S"} size={30} />
      </span>
      <span className={`site-title ${wrap ? "leading-tight" : "truncate"}`}>{text}</span>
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

/**
 * Left sidebar on desktop (lg and up), for signed-in members: the title and the four tabs. When
 * it shows, it replaces the header and the page shifts right to make room (see [data-sidebar]
 * in globals.css). Phones keep the bottom tab bar, tablets the header links.
 */
export function SideBar() {
  return (
    <Suspense>
      <SideBarInner />
    </Suspense>
  );
}

async function SideBarInner() {
  if (!hasSupabaseEnv) return null;
  const { userId } = await getViewer();
  if (!userId) return null;
  const { name, emoji } = await getHeaderIdentity();
  return (
    <aside
      data-sidebar
      className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-zinc-900 bg-bg px-4 py-6 lg:flex"
    >
      <div className="px-2">
        <Title text={name ? `${name}'s workouts` : "My workouts"} emoji={emoji} wrap />
      </div>
      <SideBarLinks />
    </aside>
  );
}
