// Every site where Moat acts differently, each once: paused, always or never
// blocked, parts hidden, settings changed from Moat's icon, or fixed. Settings
// lists them with one switch that puts the site back to Moat's usual.
import type { Settings } from "../types";
import { isSiteFixLevel, type SiteFixLevel } from "../shared/siteFixes";
import { siteName } from "../shared/siteName";

export type SiteState = "protected" | "paused" | "block" | "allow";

export interface ExceptionSite {
  hostname: string;
  state: SiteState;
  /** "47 minutes left" for a timed pause. */
  note: string | null;
  hidden: number;
  grayed: number;
  /** Settings changed for this site from Moat's icon. */
  changed: number;
  /** How far "Fix this site" has gone here (shared/siteFixes.ts). */
  fixed: 0 | SiteFixLevel;
  /** Hosts allowed here from "Allow it here". */
  allowed: string[];
}

/** Every site with something set, sorted by name. A site counts once even
 * when it is paused and also has parts hidden. */
export function exceptionSites(settings: Settings, note: (hostname: string) => string | null): ExceptionSite[] {
  const sites = new Map<string, ExceptionSite>();
  const site = (hostname: string) => {
    let entry = sites.get(hostname);
    if (!entry) {
      entry = { hostname, state: "protected", note: null, hidden: 0, grayed: 0, changed: 0, fixed: 0, allowed: [] };
      sites.set(hostname, entry);
    }
    return entry;
  };
  for (const h of settings.customAllowedDomains) site(h).state = "allow";
  for (const h of settings.customBlockedDomains) site(h).state = "block";
  for (const h of settings.disabledSites) {
    const entry = site(h);
    entry.state = "paused";
    entry.note = note(h);
  }
  for (const [h, rules] of Object.entries(settings.customCosmeticRules)) if (rules.length) site(h).hidden = rules.length;
  for (const [h, rules] of Object.entries(settings.customGrayscaleRules)) if (rules.length) site(h).grayed = rules.length;
  for (const [h, values] of Object.entries(settings.perSiteOverrides ?? {})) {
    const count = Object.values(values ?? {}).filter((v) => typeof v === "boolean").length;
    if (count) site(h).changed = count;
  }
  for (const [h, level] of Object.entries(settings.siteFixes)) if (isSiteFixLevel(level)) site(h).fixed = level;
  for (const [h, hosts] of Object.entries(settings.siteAllows ?? {})) if (hosts.length) site(h).allowed = [...hosts];
  const bare = (h: string) => h.replace(/^www\./i, "");
  return [...sites.values()].sort((a, b) => siteName(a.hostname).localeCompare(siteName(b.hostname)) || bare(a.hostname).localeCompare(bare(b.hostname)));
}

/** The one short phrase under a site's name: what it is set to, or the
 * first other change on it. */
export function siteNote(site: ExceptionSite, t: { states: Record<Exclude<SiteState, "protected">, string>; hidden: (n: number) => string; changed: string }): string {
  if (site.state !== "protected") return t.states[site.state];
  if (site.hidden + site.grayed) return t.hidden(site.hidden + site.grayed);
  return t.changed;
}
