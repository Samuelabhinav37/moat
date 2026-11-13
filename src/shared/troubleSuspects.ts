// Which of the hosts Moat blocked on a page most likely broke it, from the
// trouble log (troubleState.ts) and what TrackerDB says the host does. Pure.
//   +3  also blocked on another site that gave trouble
//   +1  also blocked the last time this site gave trouble
//   +2  a part sites need: utilities, hosting, chat/support, video players
//   +2  the page's own site or company
//   -2  an ad server: allowing it is rarely the fix
// A host needs 2 or more to be named. Security lists can't be loosened by
// the fix this leads to (its rule sits below them), so they aren't checked here.
import { siteOf } from "./siteOf";
import { lookupTracker, isAdCategory, type TrackerTable } from "./trackerDomains";
import type { TroubleEntry } from "./troubleState";

export interface Suspect {
  host: string;
  score: number;
  /** TrackerDB's company, if known. */
  company?: string;
}

const NEEDED = new Set(["utilities", "hosting", "customer_interaction", "audio_video_player"]);
/** Signals that say "this page broke", as opposed to "Moat missed something". */
const BROKE = new Set(["pause", "off", "fix", "reload"]);
export const MIN_SUSPECT_SCORE = 2;

export function rankSuspects(blocked: readonly string[], site: string, log: readonly TroubleEntry[], table: TrackerTable | null): Suspect[] {
  const elsewhere = new Set<string>();
  const here = new Set<string>();
  for (const entry of log) {
    if (!BROKE.has(entry.signal)) continue;
    for (const host of entry.blocked) (entry.site === site ? here : elsewhere).add(host);
  }
  const pageCompany = lookupTracker(table, site)?.company;
  return blocked
    .map((host) => {
      const info = lookupTracker(table, host);
      let score = 0;
      if (elsewhere.has(host)) score += 3;
      if (here.has(host)) score += 1;
      if (info && NEEDED.has(info.category)) score += 2;
      if (siteOf(host) === site || (pageCompany && info?.company === pageCompany)) score += 2;
      if (info && isAdCategory(info.category)) score -= 2;
      return { host, score, ...(info?.company ? { company: info.company } : {}) };
    })
    .filter((s) => s.score >= MIN_SUSPECT_SCORE)
    .sort((a, b) => b.score - a.score || a.host.localeCompare(b.host));
}
