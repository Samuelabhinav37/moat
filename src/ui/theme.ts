// Light or dark for every Moat page. <html data-theme="light|dark"> is set
// before the first paint (themeBoot.ts); theme.css and each page's own
// styles key their light colours off that attribute.
//
// The choice lives in settings.theme, synced with the other settings. Storage
// is async and would flash the wrong theme on load, so the pages also keep a
// copy in localStorage, which reads synchronously.

export type ThemeChoice = "system" | "light" | "dark";

export const THEME_CACHE_KEY = "moat-theme";
/** Kai's stand and outfit, cached like the theme so the tint is there on first paint (kaiStyle.ts writes it). */
export const KAI_THEME_CACHE_KEY = "moat-kai-theme";

export function resolveTheme(choice: string | null | undefined, prefersLight: boolean): "light" | "dark" {
  if (choice === "light" || choice === "dark") return choice;
  return prefersLight ? "light" : "dark";
}

export function readCachedChoice(win: Window = window): string | null {
  try {
    return win.localStorage.getItem(THEME_CACHE_KEY);
  } catch {
    return null;
  }
}

/** Saves the choice where every page can read it before first paint, and applies it here. */
export function rememberTheme(choice: string, win: Window = window): void {
  try {
    win.localStorage.setItem(THEME_CACHE_KEY, choice);
  } catch {
    // Storage blocked: this page still switches, others follow on their next load.
  }
  applyTheme(choice, win);
}

function readKaiTheme(win: Window): { stand?: string; look?: string } {
  try {
    const raw = JSON.parse(win.localStorage.getItem(KAI_THEME_CACHE_KEY) ?? "{}") as unknown;
    return raw && typeof raw === "object" ? (raw as { stand?: string; look?: string }) : {};
  } catch {
    return {};
  }
}

export function applyTheme(choice: string | null = readCachedChoice(), win: Window = window): void {
  const prefersLight = typeof win.matchMedia === "function" && win.matchMedia("(prefers-color-scheme: light)").matches;
  const root = win.document.documentElement;
  const kai = readKaiTheme(win);
  // identity.css only knows the names it lists; anything else just gets no tint.
  root.dataset.kaiStand = typeof kai.stand === "string" ? kai.stand : "plain";
  root.dataset.kaiLook = typeof kai.look === "string" ? kai.look : "plain";
  // The night garden stand is dark whatever the light or dark choice.
  root.dataset.theme = kai.stand === "night" ? "dark" : resolveTheme(choice, prefersLight);
}
