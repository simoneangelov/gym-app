export const THEMES = ["dark", "light", "pink", "christmas", "white-christmas", "bmw", "batman", "paris", "date", "cat", "cat-night", "doom", "glam", "bouquet", "pokemon", "cinderella"] as const;
export type Theme = (typeof THEMES)[number];

export const DEFAULT_THEME: Theme = "dark";

/** Cookie the pre-paint script reads, so the page never flashes the wrong theme. */
export const THEME_COOKIE = "theme";

export const THEME_LABELS: Record<Theme, string> = {
  dark: "Dark",
  light: "Light",
  pink: "Barbie",
  christmas: "Christmas Night",
  "white-christmas": "White Christmas",
  bmw: "BMW",
  batman: "Batman",
  paris: "Emily in Paris",
  date: "Date Night",
  cat: "Cat Café",
  "cat-night": "Midnight Cat",
  doom: "Doomsday",
  glam: "Getting Ready",
  bouquet: "Bouquet",
  pokemon: "Pokémon",
  cinderella: "Cinderella",
};

/** Page background per theme; also used for the browser's theme-color. */
export const THEME_BG: Record<Theme, string> = {
  dark: "#0b0b0c",
  light: "#f4f4f5",
  pink: "#ffe3f1",
  christmas: "#0b2016",
  "white-christmas": "#f4f8fa",
  bmw: "#0b0d10",
  batman: "#07090f",
  paris: "#fbf3e9",
  date: "#1a0910",
  cat: "#fbf1e6",
  "cat-night": "#11121c",
  doom: "#090c0a",
  glam: "#fbeee8",
  bouquet: "#f7efe8",
  pokemon: "#fdf6e3",
  cinderella: "#eef4fb",
};

export function isTheme(v: unknown): v is Theme {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}

/**
 * Runs inline in <head> before the first paint: reads the theme cookie and sets
 * data-theme on <html>. Kept tiny and dependency-free on purpose.
 */
export const themeInitScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(${THEMES.join("|")})(?:;|$)/);if(m)document.documentElement.dataset.theme=m[1];}catch(e){}})();`;
