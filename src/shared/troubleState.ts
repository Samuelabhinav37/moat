// The trouble log: moments a person showed a page wasn't right, and what
// Moat had blocked on it then. Kept on the device (background/troubleLog.ts
// owns storage); nothing here leaves it. Pure, so it's testable without a
// browser. Feeds the popup's "Moat blocked X here" guess (troubleSuspects.ts).
//   pause         the site was paused from Moat's icon
//   off           Moat was switched off with the keyboard shortcut
//   fix           "Fix this site" was pressed (step says how far)
//   reload        the same page was reloaded within a minute of loading
//   hide          "Hide something" was used: Moat missed an ad
//   popup-closed  a tab a page opened was closed within 3 seconds: Moat missed a pop-up

export type TroubleSignal = "pause" | "off" | "fix" | "reload" | "hide" | "popup-closed";
export const TROUBLE_SIGNALS: readonly TroubleSignal[] = ["pause", "off", "fix", "reload", "hide", "popup-closed"];

export interface TroubleEntry {
  /** The page's site ("example.com"), never an address. */
  site: string;
  signal: TroubleSignal;
  at: number;
  /** Moat's version then. */
  v: string;
  /** Fix this site's step after the press (4 = paused). */
  step?: number;
  /** The page took over twice as long as this site usually does. */
  slow?: boolean;
  /** Hosts Moat blocked on the page, most blocked first. */
  blocked: string[];
  /** For "hide": what was hidden. */
  selector?: string;
  /** For "popup-closed": the pop-up's host. */
  popupHost?: string;
}

export const MAX_TROUBLE_ENTRIES = 200;
export const TROUBLE_DAYS = 14;
export const MAX_BLOCKED_HOSTS = 30;
/** A reload this soon after the page loaded counts as "something looked wrong". */
export const QUICK_RELOAD_MS = 60_000;
/** A pop-up closed this soon was unwanted. */
export const QUICK_CLOSE_MS = 3_000;
/** The same signal on the same site this close together is one moment. */
const SAME_MOMENT_MS = 60_000;

/** Hosts most blocked first, capped. */
export function blockedList(hosts: ReadonlyMap<string, number>): string[] {
  return [...hosts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, MAX_BLOCKED_HOSTS)
    .map(([host]) => host);
}

/** Adds an entry: drops entries older than 14 days, merges a repeat of the
 * same moment (keeps the later step and the union of blocked hosts), and
 * keeps the newest 200. Closed pop-ups never merge: each is its own pop-up,
 * and a burst of them is what marks a pop-up site (learnedPopupSites.ts). */
export function addTrouble(log: readonly TroubleEntry[], entry: TroubleEntry): TroubleEntry[] {
  const cutoff = entry.at - TROUBLE_DAYS * 86_400_000;
  const kept = log.filter((e) => e.at >= cutoff);
  const last = kept[kept.length - 1];
  if (last && last.site === entry.site && last.signal === entry.signal && entry.signal !== "popup-closed" && entry.at - last.at < SAME_MOMENT_MS) {
    const blocked = [...new Set([...last.blocked, ...entry.blocked])].slice(0, MAX_BLOCKED_HOSTS);
    kept[kept.length - 1] = { ...last, ...entry, blocked, slow: last.slow || entry.slow || undefined };
    return kept;
  }
  return [...kept, entry].slice(-MAX_TROUBLE_ENTRIES);
}

/** Only well-formed entries (storage can hold anything). */
export function readTroubleLog(stored: unknown): TroubleEntry[] {
  if (!Array.isArray(stored)) return [];
  return stored.filter(
    (e): e is TroubleEntry =>
      typeof e === "object" &&
      e !== null &&
      typeof e.site === "string" &&
      TROUBLE_SIGNALS.includes(e.signal) &&
      typeof e.at === "number" &&
      Array.isArray(e.blocked) &&
      e.blocked.every((h: unknown) => typeof h === "string")
  );
}

/** Whether a load took over twice this site's usual time (its median of
 * earlier visits, at least 3 of them). */
export function isSlow(loadMs: number, earlier: readonly number[]): boolean {
  if (earlier.length < 3) return false;
  const sorted = [...earlier].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)]!;
  return loadMs > 2 * median && loadMs - median > 1000;
}
