// How someone made Kai theirs on the welcome page: a costume, a personality,
// a name and a stand. Saved once in storage.local and applied wherever Kai appears.
import browser from "webextension-polyfill";
import type { KaiInstance } from "./kaiLife";
import { KAI_STANDS, type KaiStand } from "./kaiStand";
import { KAI_THEME_CACHE_KEY, applyTheme } from "../theme";

export const KAI_LOOKS = ["plain", "pirate", "king", "detective", "chef", "wizard", "cowboy", "astronaut", "ninja", "hero", "captain", "viking"] as const;
export const KAI_TEMPERS = ["quiet", "chatty", "cheeky"] as const;
export type KaiLook = (typeof KAI_LOOKS)[number];
export type KaiTemper = (typeof KAI_TEMPERS)[number];
export interface KaiStyle { look: KaiLook; temper: KaiTemper; name: string; stand: KaiStand }

export const DEFAULT_KAI_STYLE: KaiStyle = { look: "plain", temper: "quiet", name: "", stand: "meadow" };
export const KAI_NAME_MAX = 16;
const KEY = "kaiStyle";

/** Storage is outside our control: anything unknown falls back to the default. */
export function cleanKaiStyle(raw: unknown): KaiStyle {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const look = KAI_LOOKS.includes(r.look as KaiLook) ? (r.look as KaiLook) : DEFAULT_KAI_STYLE.look;
  // Mood was taken out of set-up and Settings (0.11.407): every Kai is quiet, the lightest on the CPU.
  const temper: KaiTemper = "quiet";
  const name = typeof r.name === "string" ? r.name.trim().slice(0, KAI_NAME_MAX) : "";
  const stand = KAI_STANDS.includes(r.stand as KaiStand) ? (r.stand as KaiStand) : DEFAULT_KAI_STYLE.stand;
  return { look, temper, name, stand };
}

/** The page tint follows the stand and the accent follows the outfit (identity.css). Cached for the next first paint. */
export function themeFromKai(style: KaiStyle, win: Window = window): void {
  const next = JSON.stringify({ stand: style.stand, look: style.look });
  try {
    if (win.localStorage.getItem(KAI_THEME_CACHE_KEY) === next) return;
    win.localStorage.setItem(KAI_THEME_CACHE_KEY, next);
  } catch {
    // Storage blocked: no cache, the page still changes below.
  }
  applyTheme(undefined, win);
}

export async function loadKaiStyle(): Promise<KaiStyle> {
  const got = await browser.storage.local.get(KEY);
  const style = cleanKaiStyle(got[KEY]);
  themeFromKai(style);
  return style;
}

export async function saveKaiStyle(style: KaiStyle): Promise<void> {
  const clean = cleanKaiStyle(style);
  await browser.storage.local.set({ [KEY]: clean });
  themeFromKai(clean);
}

export function applyKaiStyle(kai: KaiInstance | undefined, style: KaiStyle): void {
  if (!kai) return;
  window.dressKai?.(kai, style.look === "plain" ? null : style.look);
  kai.temper = style.temper;
}

/** Load the saved style and put it on this Kai. Never throws: Kai stays plain on error. */
export function wearSavedKaiStyle(kai: KaiInstance | undefined): void {
  void loadKaiStyle().then((s) => applyKaiStyle(kai, s)).catch(() => {});
}
