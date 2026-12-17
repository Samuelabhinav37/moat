// Pure logic behind the "quick fixes" emergency channel (see liveUpdates.ts,
// which fetches live/quick-fixes.json alongside the redirect-domain list and
// applies these as dynamic declarativeNetRequest rules on the same daily
// alarm). AdGuard ships an equivalent "Quick Fixes filter" for the same
// reason: an anti-adblock circumvention script or a filter-breakage report
// shouldn't have to wait on a full store review cycle to get patched, when
// the fix is small and well-scoped. Kept separate from liveRedirectRules.ts
// (a different, narrower rule shape) and pure/testable without mocking the
// browser API, same as it.
//
// Deliberately NOT a general-purpose remote rule channel: entries can only
// `block` or `allow`. Both are "safe" declarativeNetRequest rule types.
// `redirect` (incl. query-param stripping via queryTransform), `modifyHeaders`
// and `regexSubstitution` are "unsafe" types -- and applying an unsafe rule
// from a *remotely fetched* source is precisely the pattern Chrome's MV3
// review enforced against when it made AdGuard permanently remove its Quick
// Fixes filter (early 2025). live/quick-fixes.json is fetched over HTTPS with
// a SHA-256 payload check and an Ed25519-signed manifest, but the signing
// key sits in a GitHub Actions job (sign-live.yml) that signs whatever lands
// in live/ on master -- so block/allow, which cannot send traffic anywhere,
// is the whole surface this channel gets, and each entry is held to one site
// or a specific pattern (isBoundedFilter below). Query-param stripping that needs a live push
// belongs in a bundled static ruleset refreshed by `npm run filters:update`.
import type { DeclarativeNetRequest } from "webextension-polyfill";
import { ALL_RESOURCE_TYPES } from "./customRules";
import { QUICK_FIX_PRIORITY } from "../shared/rulePriorities";

export const QUICK_FIX_ID_START = 950_000;
export const MAX_QUICK_FIX_RULES = 500;
/** Allow fixes undo over-blocking on one site at a time; a real list has a
 * handful. More than this in one push is not a fix. */
export const MAX_ALLOW_QUICK_FIXES = 50;

// What one entry may match. The live channel is signed by a key that a
// GitHub Actions job holds, so a push to master is enough to publish it:
// these limits are what stands between a bad push and every installed copy.
//
// - An allow fix must name one site: `||host^` or `||host/path`, with a real
//   host (at least two labels, no wildcard). Quick fixes sit above every
//   bundled ad and tracker rule (QUICK_FIX_PRIORITY), so an unanchored allow
//   such as "*" or "|https://" would switch ad blocking off everywhere.
// - A block fix must carry some text of its own: at least 4 characters that
//   aren't wildcards, separators or a bare scheme. "*" or "|https://" would
//   block the web.
const ALLOW_FILTER = /^\|\|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}(?:\^|\/[^*]*)?$/;
const MIN_BLOCK_FILTER_TEXT = 4;

function isBoundedFilter(action: "block" | "allow", urlFilter: string): boolean {
  if (action === "allow") return ALLOW_FILTER.test(urlFilter);
  const text = urlFilter
    .replace(/[*^|]/g, "")
    .replace(/^(?:https?|wss?)(?::\/{0,2})?/i, "")
    .replace(/^[:/]+/, "");
  return text.length >= MIN_BLOCK_FILTER_TEXT;
}

const VALID_RESOURCE_TYPES = new Set<string>(ALL_RESOURCE_TYPES);

interface QuickFixBase {
  urlFilter: string;
  resourceTypes: DeclarativeNetRequest.ResourceType[];
}
export type QuickFixEntry =
  | (QuickFixBase & { action: "block" })
  | (QuickFixBase & { action: "allow" });

function hasValidBase(e: Record<string, unknown>): e is Record<string, unknown> & QuickFixBase {
  if (typeof e.urlFilter !== "string" || e.urlFilter.length === 0) return false;
  if (!Array.isArray(e.resourceTypes) || e.resourceTypes.length === 0) return false;
  return e.resourceTypes.every((t) => typeof t === "string" && VALID_RESOURCE_TYPES.has(t));
}

function isValidEntry(entry: unknown): entry is QuickFixEntry {
  if (typeof entry !== "object" || entry === null) return false;
  const e = entry as Record<string, unknown>;
  if (!hasValidBase(e)) return false;
  if (e.action !== "block" && e.action !== "allow") return false;
  return isBoundedFilter(e.action, e.urlFilter);
}

/** Returns the valid entries plus how many were rejected, so callers can report/log it -- same
 * pattern as filterValidRedirectDomains, since this list is remote (GitHub-hosted) content too. */
export function filterValidQuickFixes(entries: unknown[]): { valid: QuickFixEntry[]; rejectedCount: number } {
  let allows = 0;
  const valid = entries.filter(isValidEntry).filter((entry) => {
    if (entry.action !== "allow") return true;
    allows += 1;
    return allows <= MAX_ALLOW_QUICK_FIXES;
  });
  return { valid, rejectedCount: entries.length - valid.length };
}

export function buildQuickFixRules(entries: QuickFixEntry[]): DeclarativeNetRequest.Rule[] {
  return entries.slice(0, MAX_QUICK_FIX_RULES).map((entry, index) => ({
    id: QUICK_FIX_ID_START + index,
    // Its own band (rulePriorities.ts): at priority 1 an allow fix lost to
    // every bundled block rule with a higher priority, ~2,000 of them.
    priority: QUICK_FIX_PRIORITY,
    // Only "safe" action types reach here -- see isValidEntry / the module header.
    action: { type: entry.action },
    condition: { urlFilter: entry.urlFilter, resourceTypes: entry.resourceTypes },
  }));
}

/** Ids of every rule buildQuickFixRules could ever produce, for clearing stale ones before re-adding. */
export function allQuickFixRuleIds(): number[] {
  return Array.from({ length: MAX_QUICK_FIX_RULES }, (_, i) => QUICK_FIX_ID_START + i);
}
