"use client";

import { useEffect, useOptimistic, useTransition } from "react";
import { setTheme } from "@/app/actions";
import { THEME_BG, THEME_COOKIE, THEME_LABELS, THEMES, type Theme } from "@/lib/theme";

// Swatch colors are fixed (not tokens) so each one previews its own theme.
const SWATCH: Record<Theme, string> = {
  dark: "linear-gradient(135deg, #0b0b0c 50%, #c6f432 50%)",
  light: "linear-gradient(135deg, #ffffff 50%, #4d7c0f 50%)",
  pink: "linear-gradient(135deg, #ffe3f1 50%, #e0218a 50%)",
  christmas: "linear-gradient(135deg, #0b2016 50%, #ef4444 50%)",
  "white-christmas": "linear-gradient(135deg, #f4f8fa 50%, #c8102e 50%)",
  bmw: "linear-gradient(135deg, #0b0d10 50%, #6fb1e1 50% 66%, #3a3f9e 66% 83%, #e22718 83%)",
  batman: "linear-gradient(135deg, #07090f 50%, #f7c613 50%)",
  paris: "linear-gradient(135deg, #fbf3e9 50%, #cf1f4f 50% 75%, #1f3a6e 75%)",
  date: "linear-gradient(135deg, #1a0910 50%, #f27d9b 50% 75%, #f3c98b 75%)",
  cat: "linear-gradient(135deg, #fbf1e6 50%, #b04510 50% 75%, #2f6d62 75%)",
  "cat-night": "linear-gradient(135deg, #11121c 50%, #ffad42 50% 75%, #9ee6b0 75%)",
  doom: "linear-gradient(135deg, #090c0a 50%, #46e08a 50% 75%, #8a9a94 75%)",
  glam: "linear-gradient(135deg, #fbeee8 50%, #b0365b 50% 75%, #d9a38f 75%)",
  bouquet: "linear-gradient(135deg, #f7efe8 50%, #a34a64 50% 75%, #56705c 75%)",
  // A capture ball: red top, dark band, white bottom.
  pokemon: "linear-gradient(180deg, #e3262b 0 44%, #1d1d24 44% 56%, #ffffff 56%)",
  // Moonlit blue, ball-gown blue, pumpkin.
  cinderella: "linear-gradient(135deg, #eef4fb 50%, #3a5ea8 50% 75%, #f29a4a 75%)",
};

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_BG[theme]);
}

/**
 * Keeps this device in line with the theme saved on the account (e.g. first
 * sign-in on a new phone), and refreshes the cookie the pre-paint script reads
 * and the browser's theme-color. Renders nothing; always mounted in the header.
 */
export function ThemeSync({ theme }: { theme: Theme }) {
  useEffect(() => apply(theme), [theme]);
  return null;
}

/** Theme choice in Settings. Switches instantly, then saves to the account. */
export function ThemePicker({ theme }: { theme: Theme }) {
  const [shown, setShown] = useOptimistic(theme);
  const [, start] = useTransition();
  return (
    <form
      action={setTheme}
      onSubmit={(e) => {
        e.preventDefault();
        const picked = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const t = THEMES.find((x) => x === picked?.value);
        if (!t) return;
        const fd = new FormData();
        fd.set("theme", t);
        start(async () => {
          setShown(t);
          await setTheme(fd);
        });
      }}
      className="px-3 py-2"
      aria-label="Color theme"
    >
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">Theme</p>
      <div className="grid grid-cols-3 gap-1.5">
        {THEMES.map((t) => (
          <button
            key={t}
            name="theme"
            value={t}
            onClick={() => apply(t)}
            aria-pressed={t === shown}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-medium transition active:scale-95 ${
              t === shown ? "border-accent text-zinc-100" : "border-zinc-800 text-zinc-400 hover:text-zinc-100"
            }`}
          >
            <span className="h-6 w-6 rounded-full border border-zinc-700" style={{ background: SWATCH[t] }} />
            {THEME_LABELS[t]}
          </button>
        ))}
      </div>
    </form>
  );
}
