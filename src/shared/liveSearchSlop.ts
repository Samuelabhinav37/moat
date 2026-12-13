// Low-quality sites for "Hide low-quality search results"
// (live/search-slop-domains.json). Written by
// scripts/update-live-search-slop.mjs from popcar2's BadWebsiteBlocklist
// (CC0) and quenhus' copycat lists (Unlicense); read by
// src/content/searchSlopFilterEntry.ts on top of the bundled
// rules/seo-spam-domains.json. Shared so the publisher and the extension
// apply the same checks. No webextension-polyfill import.
import { cleanSecurityDomains } from "./liveSecurity.ts";

export const LIVE_SEARCH_SLOP_FORMAT = 1;
export const LIVE_SEARCH_SLOP_KEY = "liveSearchSlop";
export const MAX_SEARCH_SLOP_DOMAINS = 5_000;
/** A day changing more than this goes to a person instead of publishing. */
export const MAX_SEARCH_SLOP_DAILY_CHANGE = 300;

export interface LiveSearchSlopPayload {
  format: number;
  generated: string;
  domains: string[];
}

/** Whole-site entries of a uBlacklist file (`*://*.example.com/*`,
 * `*://example.com/*`). Entries for one path of a site are skipped: results
 * are matched by host, so they would hide the whole site. */
export function parseUBlacklist(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const match = /^\*:\/\/(?:\*\.)?([a-z0-9.-]+)\/\*$/i.exec(raw.trim());
    if (match) out.push(match[1]!.toLowerCase());
  }
  return out;
}

/** Null for anything that isn't a well-formed payload; otherwise the domains,
 * cleaned again (the extension doesn't trust the publisher's checks). */
export function parseLiveSearchSlopPayload(value: unknown): string[] | null {
  if (typeof value !== "object" || value === null) return null;
  const payload = value as Partial<LiveSearchSlopPayload>;
  if (payload.format !== LIVE_SEARCH_SLOP_FORMAT || !Array.isArray(payload.domains)) return null;
  return cleanSecurityDomains(payload.domains).slice(0, MAX_SEARCH_SLOP_DOMAINS);
}

/** Why a day's list needs a person: a big swing usually means an upstream
 * format change or a bad commit, not a wave of new spam sites. */
export function searchSlopChangeNeedsReview(previous: readonly string[], next: readonly string[]): string | null {
  const before = new Set(previous);
  const after = new Set(next);
  const changed = next.filter((d) => !before.has(d)).length + previous.filter((d) => !after.has(d)).length;
  return changed > MAX_SEARCH_SLOP_DAILY_CHANGE ? `${changed} search-result sites changed (limit ${MAX_SEARCH_SLOP_DAILY_CHANGE})` : null;
}
