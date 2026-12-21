import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond, Geist, Geist_Mono, Great_Vibes, Lobster } from "next/font/google";
import { GothamSky } from "@/components/batman-decor";
import { ParisToile } from "@/components/paris-decor";
import { DateNightBackdrop } from "@/components/date-decor";
import { CatBackdrop } from "@/components/cat-decor";
import { DoomBackdrop } from "@/components/doom-decor";
import { GlamBackdrop } from "@/components/glam-decor";
import { BouquetBackdrop } from "@/components/bouquet-decor";
import { CinderellaBackdrop } from "@/components/cinderella-decor";
import { PokeBackdrop } from "@/components/pokemon-decor";
import { AuthLinkHandler } from "@/components/auth-link-handler";
import { Nav, SideBar, TabBar } from "@/components/nav";
import { Charms } from "@/components/charms";
import { MonogramPattern } from "@/components/monogram-pattern";
import { Snow } from "@/components/snow";
import { DEFAULT_THEME, themeInitScript } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Script for the Barbie theme's monogram (an original mark, not a brand logo).
const script = Lobster({ variable: "--font-lobster", weight: "400", subsets: ["latin"] });
// Carved Roman capitals for the Doomsday theme's title (an open-source font, not a film's lettering).
const carved = Cinzel({ variable: "--font-cinzel", weight: "700", subsets: ["latin"] });
// Elegant serif italic for the Bouquet theme's title.
const florist = Cormorant_Garamond({ variable: "--font-florist", weight: "600", style: "italic", subsets: ["latin"] });
// Flowing fairytale script for the Cinderella theme's title.
const fairy = Great_Vibes({ variable: "--font-fairy", weight: "400", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Lift Log",
  description: "Log your workouts, exercises, sets and reps.",
  applicationName: "Lift Log",
  // Lets "Add to Home Screen" open full screen like an app on iPhone.
  appleWebApp: { capable: true, title: "Lift Log", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0c",
  width: "device-width",
  initialScale: 1,
  // Draw under the notch and home indicator; the header and tab bar pad themselves with safe-area insets.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme is corrected before paint by the inline script (from the theme
    // cookie), so React must accept the DOM's value on hydration.
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${script.variable} ${carved.variable} ${florist.variable} ${fairy.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full font-sans">
        <AuthLinkHandler />
        <Nav />
        <SideBar />
        <main className="mx-auto w-full max-w-xl px-safe lg:max-w-2xl lg:px-8 lg:pt-8 pt-4 pb-[calc(var(--tabbar-h)+env(safe-area-inset-bottom)+1.5rem)] sm:pb-24">
          {children}
        </main>
        <TabBar />
        <Snow />
        {/* White Christmas: a faint snowflake-and-holly pattern behind everything. */}
        <div aria-hidden className="wc-pattern" />
        {/* BMW: a faint carbon-fiber weave behind everything. */}
        <div aria-hidden className="bmw-carbon" />
        {/* Batman: Gotham at night behind everything. */}
        <GothamSky />
        {/* Emily in Paris: a faint toile of Paris things behind everything. */}
        <ParisToile />
        {/* Date Night: candlelit burgundy with faint hearts and petals behind everything. */}
        <DateNightBackdrop />
        {/* Cat themes: faint paws, yarn and fish behind everything (moon and stars at night). */}
        <CatBackdrop />
        {/* Doomsday: iron plates, a castle on a crag and green energy behind everything. */}
        <DoomBackdrop />
        {/* Getting Ready: a faint scatter of lipsticks, brushes, dryers and perfume behind everything. */}
        <GlamBackdrop />
        {/* Bouquet: faint scattered blooms and eucalyptus behind everything. */}
        <BouquetBackdrop />
        {/* Pokémon: faint capture balls and type badges behind everything. */}
        <PokeBackdrop />
        {/* Cinderella: faint glass slippers, midnight clocks, crowns and sparkles behind everything. */}
        <CinderellaBackdrop />
        <MonogramPattern />
        <Charms />
      </body>
    </html>
  );
}
