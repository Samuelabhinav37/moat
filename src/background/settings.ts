import { isSiteHostname } from "../shared/siteHostname";
import browser from "webextension-polyfill";
import {
  DEFAULT_SETTINGS,
  SETTINGS_PATCH_ALLOWED_FIELDS,
  STORAGE_KEY,
  type OverridableSettingKey,
  type PauseSource,
  type Settings,
} from "../types";
import { STRICT_LISTS } from "../shared/filterPresets";
import { applyPrivacySettings } from "./privacySettings";
import { applyFilterGroupState } from "./filterGroups";
import { applyCustomRules } from "./applyCustomRules";
import { reconcileOptionalContentScripts } from "./optionalContentScripts";
import { applyPermissionGuard } from "./permissionGuard";
import { applyCnameUncloak } from "./cnameUncloak";
import { applyCnameUncloakChrome } from "./cnameUncloakChrome";
import { schedulePauseExpiry } from "./pauseExpiry";
import { getManagedPolicy, applyManagedOverrides } from "./managedPolicy";
import { SITE_EXCEPTIONS_FORMAT, SITE_EXCEPTIONS_KEY, applySiteExceptions, parseSiteExceptions } from "../shared/siteExceptions";
import { exportSettings, validateImportedSettings } from "./settingsPortability";
import { isSafeCosmeticSelector } from "../shared/selectorSafety";
import { matchesDomainOrSubdomain } from "../shared/domainChain";
import { isLoopbackHost } from "../shared/loopback";
import { MAX_SITE_FIX_LEVEL, siteFixLevel } from "../shared/siteFixes";
import { recordRuleCreated, recordRuleRemoved } from "./customRuleStats";

// Deliberately a separate storage.local key, not part of Settings/STORAGE_KEY
// -- it must never get swept into the blob that gets mirrored *to* sync
// itself (that would be recording sync status inside the synced data).
const SYNC_STATUS_KEY = "syncStatus";

export interface SyncStatus {
  ok: boolean;
  when: number;
}

async function recordSyncStatus(ok: boolean): Promise<void> {
  await browser.storage.local.set({ [SYNC_STATUS_KEY]: { ok, when: Date.now() } satisfies SyncStatus });
}

/** Whether the last opt-in sync mirror attempt succeeded -- null if sync has
 * never been attempted on this install (never turned on, or turned on but
 * no setting has changed since). See options.ts: only surfaced to the user
 * when it's actually failed, same "stay quiet unless something's wrong"
 * posture as the filter-budget warning. */
export async function getSyncStatus(): Promise<SyncStatus | null> {
  const stored = await browser.storage.local.get(SYNC_STATUS_KEY);
  return (stored[SYNC_STATUS_KEY] as SyncStatus | undefined) ?? null;
}

export async function getSettings(): Promise<Settings> {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  return sanitizeStoredSettings(stored[STORAGE_KEY]);
}

/** Stored settings with every field of the wrong kind (a string where a
 * list belongs, damaged storage, an old or hand-edited copy) put back to its
 * default, and malformed site names dropped, so nothing downstream crashes
 * on .map/.includes or shows a site that never takes effect. */
export function sanitizeStoredSettings(value: unknown): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  const kind = (v: unknown) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
  for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
    if (!(key in DEFAULT_SETTINGS)) {
      (out as unknown as Record<string, unknown>)[key] = v;
      continue;
    }
    if (kind(v) === kind((DEFAULT_SETTINGS as unknown as Record<string, unknown>)[key])) (out as unknown as Record<string, unknown>)[key] = v;
  }
  out.disabledSites = out.disabledSites.filter(isSiteHostname);
  out.customBlockedDomains = out.customBlockedDomains.filter((d) => typeof d === "string");
  out.customAllowedDomains = out.customAllowedDomains.filter((d) => typeof d === "string");
  return out;
}

/** getSettings() merged with any enterprise-managed policy -- what should actually be enforced. */
export async function getEffectiveSettings(): Promise<Settings> {
  const [settings, policy, stored] = await Promise.all([getSettings(), getManagedPolicy(), browser.storage.local.get(SITE_EXCEPTIONS_KEY)]);
  // Remote per-site defaults (shared/siteExceptions.ts), under your own choices.
  const exceptions = parseSiteExceptions({ format: SITE_EXCEPTIONS_FORMAT, sites: stored[SITE_EXCEPTIONS_KEY] ?? [] }) ?? [];
  return applySiteExceptions(applyManagedOverrides(settings, policy), exceptions);
}

async function applyEffectiveSettings(options: { forceFilterGroups?: boolean } = {}): Promise<void> {
  const [settings, policy] = await Promise.all([getSettings(), getManagedPolicy()]);
  const effective = applyManagedOverrides(settings, policy);
  await Promise.all([
    applyPrivacySettings(effective),
    applyFilterGroupState(effective, { force: options.forceFilterGroups }),
    applyCustomRules(effective, policy.managedCustomBlockedDomains ?? []),
    reconcileOptionalContentScripts(effective),
    applyPermissionGuard(effective),
  ]);
  // Each gates itself via its own isSupported() (Firefox's dns.resolve()
  // path vs. Chrome's DoH-observational path) -- calling both here is safe
  // on every browser, exactly one ever actually registers a listener.
  applyCnameUncloak(effective);
  applyCnameUncloakChrome(effective);
  await schedulePauseExpiry(effective);
}

// Every mutation below reads the current settings, merges a patch, and
// writes the result back -- without serialization, two concurrent mutations
// (two rapid element picks, a toggle flip while a picker save is in flight)
// each read the same stale snapshot and the second write clobbers the
// first's change. `pending` chains every mutation through a single-file
// queue so each one sees the previous one's already-applied result.
let pending: Promise<unknown> = Promise.resolve();

/** Chains an arbitrary async operation onto the same single-file queue as
 * every mutateSettings call, so a read-then-write sequence outside
 * mutateSettings itself can't race a concurrent mutateSettings call (or
 * another queued() operation). seedFromSyncIfEmpty/applyFreshInstallDefaults
 * below each do their own "is storage.local genuinely still empty?"
 * check-then-write -- unserialized, that let a settings change the user
 * made in the first few seconds after install lose to one of these two
 * silently overwriting the whole stored blob moments later (both read
 * "empty" before either had written), with no conflict signal at all. */
function queued<T>(operation: () => Promise<T>): Promise<T> {
  const result = pending.then(operation);
  pending = result.catch(() => {});
  return result;
}

/** mutator returns null to signal "no change needed" (skips the write and
 * the settings re-apply); otherwise a patch to merge onto the just-read
 * current settings. */
function mutateSettings(mutator: (current: Settings) => Partial<Settings> | null): Promise<Settings> {
  return queued(async () => {
    const current = await getSettings();
    const patch = mutator(current);
    if (patch === null) return current;
    const next = { ...current, ...patch };
    await browser.storage.local.set({ [STORAGE_KEY]: next });
    if (next.syncEnabled) {
      // Best-effort, opt-in mirror -- a quota failure (storage.sync caps at
      // ~100KB total / ~8KB per item) just means sync silently doesn't
      // happen for this install. Not silent to the user though: the result
      // (ok or failed) is recorded via recordSyncStatus so options.ts can
      // surface a failure -- see getSyncStatus's own comment for why this
      // still doesn't block the mutation itself.
      void browser.storage.sync
        .set({ [STORAGE_KEY]: exportSettings(next) })
        .then(() => recordSyncStatus(true))
        .catch(() => recordSyncStatus(false));
    }
    await applyEffectiveSettings();
    return next;
  });
}

/** Seeds a fresh install's local settings from an existing synced copy, if
 * one exists -- only when storage.local genuinely has nothing yet (never
 * overwrites real local settings). Opt-in: only meaningful once
 * settings.syncEnabled has been turned on somewhere and mirrored a copy to
 * sync; on a brand new install with sync never enabled anywhere, this is a
 * no-op. Not a live bidirectional sync -- seeds once, then normal writes
 * take over. */
export function seedFromSyncIfEmpty(): Promise<void> {
  return queued(async () => {
    const local = await browser.storage.local.get(STORAGE_KEY);
    if (STORAGE_KEY in local) return;
    try {
      const synced = await browser.storage.sync.get(STORAGE_KEY);
      const value = synced[STORAGE_KEY] as Partial<Settings> | undefined;
      if (value) await browser.storage.local.set({ [STORAGE_KEY]: { ...DEFAULT_SETTINGS, ...value } });
    } catch {
      // storage.sync unavailable (sync disabled, no signed-in account, etc.) --
      // fine, stay on local defaults.
    }
  });
}

/**
 * Applied only on a genuine fresh install (browser.runtime.onInstalled's
 * details.reason === "install" -- see background/index.ts), and only after
 * seedFromSyncIfEmpty() has already had its chance to run first: if that
 * seeded real settings from another synced device, storage.local is no
 * longer empty by the time this runs, so this is a no-op and the synced
 * settings win, exactly like every other "only if truly empty" check here.
 *
 * Otherwise, a brand new install starts from the "standard" preset instead
 * of DEFAULT_SETTINGS' implicit filterGroups: {} (which
 * effectiveFilterGroupState reads as "every group on", i.e. "strict").
 * Standard is real tracker blocking out of the box, not just ads/security --
 * that's the actual product -- while skipping the two heaviest cosmetic/
 * annoyance-style groups (`social-widgets`, `annoyances`) most likely to
 * misfire on a random site's markup on day one. It also leaves the three
 * opt-in privacy toggles (fingerprint resistance, third-party-cookie
 * blocking, WebRTC leak protection) off, same as every preset except Strict
 * -- those are the ones with real login-flow friction (see
 * shared/knownLoginDomains.ts), not something to default a stranger into.
 *
 * Chrome guarantees any one extension 30,000 static rules and lends the
 * rest from a 300,000-rule pool shared by every installed extension (see
 * README's Known Limitations section). Standard is sized to fit that
 * ~330,000 ceiling on its own: scripts/validate-rules.mjs fails the build
 * if it grows past 320,000. Until 0.11.130 it didn't fit -- the uncounted
 * oisd group put it at ~345,000, so every fresh Chrome install lost its
 * tracker lists. With several other rule-heavy extensions installed it can
 * still overflow the shared pool; applyFilterGroupState's graceful-degradation
 * retry loop handles that by dropping the least-essential group first, same
 * as it always has -- this default just doesn't pre-emptively shrink for
 * every fresh install to dodge a problem most installs won't actually hit.
 * A user who does hit it, or who just wants the smallest footprint, can
 * still drop to Lite or Essential from the Filter Lists tab.
 */
export function applyFreshInstallDefaults(): Promise<void> {
  return queued(async () => {
    const local = await browser.storage.local.get(STORAGE_KEY);
    if (STORAGE_KEY in local) return;
    await browser.storage.local.set({
      [STORAGE_KEY]: { ...DEFAULT_SETTINGS, filterGroups: STRICT_LISTS },
    });
  });
}

// One-time changes to settings saved by an older version, each run once
// per install and remembered under this key.
const MIGRATIONS_KEY = "migrations";

/** Runs any one-time settings changes this install hasn't had yet. Called on
 * every extension update (index.ts). */
export async function runMigrations(): Promise<void> {
  const stored = (await browser.storage.local.get(MIGRATIONS_KEY))[MIGRATIONS_KEY] as Record<string, boolean> | undefined;
  const done = { ...stored };
  // 0.11.277: "Block cross-site cookies" used to flip the browser's own
  // cookie setting, for every site, even paused ones and with Moat off, and
  // Strict turned it on. It broke sign-ins (field report 2026-10-14). The
  // tracker-cookies list now covers cookies by default, so hand the
  // browser's setting back; the option stays for anyone who turns it on
  // again, now that it says what it does.
  if (!done.browserWideCookies) {
    await mutateSettings((current) => (current.blockThirdPartyCookies ? { blockThirdPartyCookies: false } : null));
    done.browserWideCookies = true;
  }
  // 0.11.350: "Hide sponsored posts" became on by default (it was opt-in).
  if (!done.feedAdsOn) {
    await mutateSettings((current) => (current.aggressiveFeedAdRemoval ? null : { aggressiveFeedAdRemoval: true }));
    done.feedAdsOn = true;
  }
  // 0.11.354: one level, every list on (strict blocking plan).
  if (!done.strictLists) {
    await mutateSettings((current) => ({ filterGroups: { ...current.filterGroups, ...STRICT_LISTS } }));
    done.strictLists = true;
  }
  await browser.storage.local.set({ [MIGRATIONS_KEY]: done });
}

export function setSettings(patch: Partial<Settings>): Promise<Settings> {
  return mutateSettings(() => patch);
}

/** Narrows an arbitrary object down to only the fields
 * SETTINGS_PATCH_ALLOWED_FIELDS lists, dropping everything else -- the
 * runtime half of the "set-settings-patch" message's trust boundary (see
 * that constant's own comment in types.ts). Pulled out as its own pure
 * function, the same way cnameUncloakMatch.ts/customRules.ts separate
 * logic from browser-API wiring, so index.ts's message handler doesn't
 * carry the only test coverage for what's actually a security boundary. */
export function pickAllowedSettingsPatch(patch: unknown): Partial<Settings> {
  if (typeof patch !== "object" || patch === null) return {};
  const safe: Record<string, unknown> = {};
  for (const field of SETTINGS_PATCH_ALLOWED_FIELDS) {
    if (field in patch) safe[field] = (patch as Record<string, unknown>)[field];
  }
  // Same per-field type and size checks as an imported settings file: a
  // wrong-typed value (enabled: "yes", a non-object filterGroups) would be
  // saved as-is and break settings until a reset.
  return validateImportedSettings(safe) ?? {};
}

/** Re-applies everything against current settings -- call at startup, and
 * whenever managed policy itself changes. `force` bypasses filterGroups.ts's
 * "nothing changed since last fully-successful apply" fast path -- used
 * once a day by liveUpdates.ts to notice the browser's shared static-rule
 * budget changing for reasons entirely outside Moat's own settings (another
 * extension being disabled/enabled). Every other caller leaves it off. */
export async function reapplySettings(options: { force?: boolean } = {}): Promise<void> {
  await applyEffectiveSettings({ forceFilterGroups: options.force });
}

export async function isSiteDisabled(hostname: string): Promise<boolean> {
  // Loopback pages count as paused for good: see src/shared/loopback.ts.
  if (isLoopbackHost(hostname)) return true;
  const settings = await getEffectiveSettings();
  return !settings.enabled || matchesDomainOrSubdomain(hostname, settings.disabledSites);
}

/** Pauses or resumes a site. `until` (epoch ms) makes the pause end by
 * itself; without it the pause lasts until resumed. A new pause records
 * when and where it started (`from`); changing how long an existing pause
 * lasts keeps the original record. */
export function setSiteDisabled(hostname: string, disabled: boolean, until?: number, from?: PauseSource): Promise<Settings> {
  return mutateSettings((current) => {
    const set = new Set(current.disabledSites);
    const pausedUntil = { ...current.pausedUntil };
    const pauseInfo = { ...current.pauseInfo };
    const wasPaused = set.has(hostname);
    if (disabled) set.add(hostname);
    else set.delete(hostname);
    if (disabled && until !== undefined) pausedUntil[hostname] = until;
    else delete pausedUntil[hostname];
    if (!disabled) delete pauseInfo[hostname];
    else if (!wasPaused || !pauseInfo[hostname]) pauseInfo[hostname] = { at: Date.now(), ...(from ? { from } : {}) };
    return { disabledSites: [...set], pausedUntil, pauseInfo };
  });
}

/** "Fix this site": one more step on hostname (shared/siteFixes.ts), or a
 * pause once every step is on. Returns the new step, 4 for the pause. */
export async function fixSite(hostname: string): Promise<1 | 2 | 3 | 4> {
  let next = 1 as 1 | 2 | 3 | 4;
  await mutateSettings((current) => {
    const level = siteFixLevel(current, hostname);
    if (level === MAX_SITE_FIX_LEVEL) {
      next = 4;
      return null;
    }
    next = (level + 1) as 1 | 2 | 3;
    return { siteFixes: { ...current.siteFixes, [hostname]: next } };
  });
  if (next === 4) await setSiteDisabled(hostname, true, undefined, "popup");
  return next;
}

/** The pop-up notice's Allow: "Fix this site" step 1 on hostname, never
 * lowering a step already taken. */
export function allowPopupsHere(hostname: string): Promise<Settings> {
  return mutateSettings((current) =>
    siteFixLevel(current, hostname) >= 1 ? null : { siteFixes: { ...current.siteFixes, [hostname]: 1 } }
  );
}

/** "Allow it here": host loads on hostname's pages (Settings.siteAllows). */
export function allowOnSite(hostname: string, host: string): Promise<Settings> {
  return mutateSettings((current) => {
    const hosts = current.siteAllows[hostname] ?? [];
    if (hosts.includes(host)) return null;
    return { siteAllows: { ...current.siteAllows, [hostname]: [...hosts, host] } };
  });
}

/** Undoes every "Fix this site" step on hostname and its parent domains. */
export function clearSiteFix(hostname: string): Promise<Settings> {
  return mutateSettings((current) => {
    const siteFixes = { ...current.siteFixes };
    const siteAllows = { ...current.siteAllows };
    const hit = [...Object.keys(siteFixes), ...Object.keys(siteAllows)].filter((host) => matchesDomainOrSubdomain(hostname, [host]));
    if (!hit.length) return null;
    for (const host of hit) {
      delete siteFixes[host];
      delete siteAllows[host];
    }
    return { siteFixes, siteAllows };
  });
}

/** Resumes every timed pause that has ended. Returns how many ended. */
export async function endExpiredPauses(now: number): Promise<number> {
  let ended = 0;
  await mutateSettings((current) => {
    const expired = Object.entries(current.pausedUntil).filter(([, until]) => until <= now).map(([host]) => host);
    ended = expired.length;
    if (!expired.length) return null;
    const pausedUntil = { ...current.pausedUntil };
    const pauseInfo = { ...current.pauseInfo };
    for (const host of expired) {
      delete pausedUntil[host];
      delete pauseInfo[host];
    }
    return { disabledSites: current.disabledSites.filter((host) => !expired.includes(host)), pausedUntil, pauseInfo };
  });
  return ended;
}

type SelectorMapField = "customCosmeticRules" | "customGrayscaleRules";

/** Shared by the "Hide" and "Gray out" element-picker modes -- both are
 * hostname -> selector[] maps with identical add/remove semantics. */
function addSelectorRule(field: SelectorMapField, hostname: string, selector: string): Promise<Settings> {
  return mutateSettings((current) => {
    // Same check settingsPortability.ts applies to imported selectors -- both
    // paths end up in an injected <style> block, so neither may persist a
    // selector that could close that block early and inject an unrelated CSS
    // rule. generateSelector.ts never emits these characters; a rejection
    // here means something else produced the string.
    if (!isSafeCosmeticSelector(selector)) {
      console.warn("moat: refusing to save an unsafe cosmetic selector");
      return null;
    }
    // Object.hasOwn, not `current[field][hostname] ?? []`: current[field] is
    // a plain object read back from storage, so a hostname of "constructor"
    // (a plausible bare LAN/intranet name) resolves through the prototype
    // chain to the Object constructor function instead of undefined --
    // truthy, so `??` never falls back to [], and .includes() on a function
    // throws. Every real hostname this rule was ever saved under is an own
    // property; only a prototype-chain collision is not.
    const existing = Object.hasOwn(current[field], hostname) ? (current[field][hostname] ?? []) : [];
    if (existing.includes(selector)) return null;
    return { [field]: { ...current[field], [hostname]: [...existing, selector] } } as Partial<Settings>;
  });
}

function removeSelectorRule(field: SelectorMapField, hostname: string, selector: string): Promise<Settings> {
  return mutateSettings((current) => {
    // Object.hasOwn -- same prototype-collision reasoning as addSelectorRule above.
    const existing = Object.hasOwn(current[field], hostname) ? (current[field][hostname] ?? []) : [];
    const remaining = existing.filter((s) => s !== selector);
    const next = { ...current[field] };
    if (remaining.length > 0) {
      next[hostname] = remaining;
    } else {
      delete next[hostname];
    }
    return { [field]: next } as Partial<Settings>;
  });
}

/** value: null clears the override for hostname/key, reverting to the
 * global setting -- see shared/perSiteOverrides.ts's effectiveValue(). Tidies
 * up an empty per-host entry entirely, same as removeSelectorRule above. */
export function setPerSiteOverride(
  hostname: string,
  key: OverridableSettingKey,
  value: boolean | null
): Promise<Settings> {
  return mutateSettings((current) => {
    const next = { ...current.perSiteOverrides };
    const existing = { ...next[hostname] };
    if (value === null) {
      delete existing[key];
    } else {
      existing[key] = value;
    }
    if (Object.keys(existing).length > 0) {
      next[hostname] = existing;
    } else {
      delete next[hostname];
    }
    return { perSiteOverrides: next };
  });
}

type DomainListField = "customBlockedDomains" | "customAllowedDomains";

/** Same reasoning as setSiteDisabled's Set-based patch above: the add/
 * remove decision is computed from `current` *inside* the mutator, at the
 * moment mutateSettings actually applies it -- not from a snapshot the
 * caller read separately beforehand and turned into a full replacement
 * array, which would silently discard whatever else changed to this same
 * list in between the read and the write. */
function addCustomDomain(field: DomainListField, hostname: string): Promise<Settings> {
  return mutateSettings((current) => {
    const set = new Set(current[field]);
    if (set.has(hostname)) return null;
    set.add(hostname);
    return { [field]: [...set] } as Partial<Settings>;
  });
}

function removeCustomDomain(field: DomainListField, hostname: string): Promise<Settings> {
  return mutateSettings((current) => {
    if (!current[field].includes(hostname)) return null;
    return { [field]: current[field].filter((d) => d !== hostname) } as Partial<Settings>;
  });
}

export const addCustomBlockedDomain = (hostname: string): Promise<Settings> =>
  addCustomDomain("customBlockedDomains", hostname);
export const removeCustomBlockedDomain = (hostname: string): Promise<Settings> =>
  removeCustomDomain("customBlockedDomains", hostname);
export const addCustomAllowedDomain = (hostname: string): Promise<Settings> =>
  addCustomDomain("customAllowedDomains", hostname);
export const removeCustomAllowedDomain = (hostname: string): Promise<Settings> =>
  removeCustomDomain("customAllowedDomains", hostname);

// Each wrapper also stamps/clears this rule's entry in customRuleStats.ts's
// separate local-only store (createdAt/hitCount/lastMatchedAt -- see the
// Custom Rules tab's staleness feature). recordRuleCreated is idempotent
// (a no-op if the rule already has stats, e.g. addSelectorRule found it
// already existed) and recordRuleRemoved a no-op if it never had any, so
// neither needs to know whether the underlying add/remove actually changed
// anything -- and reconcileCustomRuleStats' startup sweep (background/
// index.ts) cleans up the rare case where addSelectorRule rejected the
// selector outright (an unsafe selector) but this still fired.
export const addCustomCosmeticRule = async (hostname: string, selector: string): Promise<Settings> => {
  const result = await addSelectorRule("customCosmeticRules", hostname, selector);
  void recordRuleCreated("hide", hostname, selector);
  return result;
};
export const removeCustomCosmeticRule = async (hostname: string, selector: string): Promise<Settings> => {
  const result = await removeSelectorRule("customCosmeticRules", hostname, selector);
  void recordRuleRemoved("hide", hostname, selector);
  return result;
};
export const addGrayscaleRule = async (hostname: string, selector: string): Promise<Settings> => {
  const result = await addSelectorRule("customGrayscaleRules", hostname, selector);
  void recordRuleCreated("gray", hostname, selector);
  return result;
};
export const removeGrayscaleRule = async (hostname: string, selector: string): Promise<Settings> => {
  const result = await removeSelectorRule("customGrayscaleRules", hostname, selector);
  void recordRuleRemoved("gray", hostname, selector);
  return result;
};

export interface ImportedCustomRules {
  blockedDomains: string[];
  allowedDomains: string[];
  cosmeticRules: Record<string, string[]>;
}

export interface ImportCustomRulesResult {
  addedBlockedDomains: number;
  addedAllowedDomains: number;
  addedCosmeticRules: number;
}

/** Bulk version of addCustomBlockedDomain/addCustomAllowedDomain/
 * addCustomCosmeticRule above, for the migration-import feature (bringing
 * in a uBlock Origin/AdGuard filter-list export -- see
 * shared/filterListImport.ts, which produces this shape). One
 * mutateSettings call merging everything, not N sequential single-item
 * calls -- a real import can add dozens of rules, and each single-item add
 * is its own storage.local read+write. Re-validates every selector via
 * isSafeCosmeticSelector regardless of what filterListImport.ts already
 * checked -- a message payload is untrusted at this boundary no matter
 * which code on the other side produced it, same posture
 * settingsPortability.ts's validateImportedSettings already has. */
export async function importCustomRules(imported: ImportedCustomRules): Promise<ImportCustomRulesResult> {
  let addedBlockedDomains = 0;
  let addedAllowedDomains = 0;
  let addedCosmeticRules = 0;
  const newCosmeticRules: Array<{ hostname: string; selector: string }> = [];

  await mutateSettings((current) => {
    const blockedSet = new Set(current.customBlockedDomains);
    for (const domain of imported.blockedDomains) {
      if (!blockedSet.has(domain)) {
        blockedSet.add(domain);
        addedBlockedDomains++;
      }
    }

    const allowedSet = new Set(current.customAllowedDomains);
    for (const domain of imported.allowedDomains) {
      if (!allowedSet.has(domain)) {
        allowedSet.add(domain);
        addedAllowedDomains++;
      }
    }

    const cosmeticRules = { ...current.customCosmeticRules };
    for (const [hostname, selectors] of Object.entries(imported.cosmeticRules)) {
      // Object.hasOwn -- same prototype-collision reasoning as
      // addSelectorRule above: a hostname of "constructor" would otherwise
      // resolve `cosmeticRules[hostname]` to the inherited Object
      // constructor function (truthy, so `??` never falls back to []), and
      // `new Set(...)` on a non-iterable function throws.
      const existing = new Set(Object.hasOwn(cosmeticRules, hostname) ? cosmeticRules[hostname] : []);
      let changedThisHost = false;
      for (const selector of selectors) {
        if (!isSafeCosmeticSelector(selector) || existing.has(selector)) continue;
        existing.add(selector);
        newCosmeticRules.push({ hostname, selector });
        addedCosmeticRules++;
        changedThisHost = true;
      }
      if (changedThisHost) cosmeticRules[hostname] = [...existing];
    }

    if (addedBlockedDomains === 0 && addedAllowedDomains === 0 && addedCosmeticRules === 0) return null;
    return {
      customBlockedDomains: [...blockedSet],
      customAllowedDomains: [...allowedSet],
      customCosmeticRules: cosmeticRules,
    };
  });

  for (const { hostname, selector } of newCosmeticRules) void recordRuleCreated("hide", hostname, selector);

  return { addedBlockedDomains, addedAllowedDomains, addedCosmeticRules };
}

/** Generates a random per-install seed the first time fingerprint resistance is turned on, then reuses it. */
export async function getOrCreateFingerprintSeed(): Promise<string> {
  const settings = await mutateSettings((current) =>
    current.fingerprintSeed ? null : { fingerprintSeed: crypto.randomUUID() }
  );
  return settings.fingerprintSeed;
}

const SESSION_FINGERPRINT_SEED_KEY = "sessionFingerprintSeed";

/**
 * Same idea as getOrCreateFingerprintSeed above, but stored in
 * browser.storage.session (in-memory, cleared when the browser or the
 * extension itself restarts) instead of local -- only used when
 * settings.fingerprintRotatePerSession is on. Storage.session's own
 * lifetime already gives "one seed per browser session" for free; no
 * onStartup bookkeeping needed here.
 */
// Same single-file-queue idea as `pending` above (and for the same reason):
// without serializing, two callers racing before the very first
// storage.session.set() lands (e.g. two tabs opened near-simultaneously
// right after a browser restart) would each read "nothing stored yet",
// each generate their own UUID, and each write -- clobbering one another
// and, worse, handing the two callers two different seeds, breaking the
// "one seed per browser session" guarantee this function exists for.
// Chaining through this queue means the second caller's read only happens
// after the first caller's write has landed, so it sees (and reuses) the
// seed the first caller just created instead of racing it.
let sessionSeedQueue: Promise<unknown> = Promise.resolve();

export function getOrCreateSessionFingerprintSeed(): Promise<string> {
  const result = sessionSeedQueue.then(async () => {
    const stored = await browser.storage.session.get(SESSION_FINGERPRINT_SEED_KEY);
    const existing = stored[SESSION_FINGERPRINT_SEED_KEY] as string | undefined;
    if (existing) return existing;
    const seed = crypto.randomUUID();
    await browser.storage.session.set({ [SESSION_FINGERPRINT_SEED_KEY]: seed });
    return seed;
  });
  sessionSeedQueue = result.catch(() => {});
  return result;
}

/**
 * Folds the top-level site's hostname into the base seed (install-permanent
 * or session, whichever the caller already resolved) before it's ever sent
 * to a page, so two different sites never see the same noise pattern --
 * without this, either seed is otherwise identical everywhere, which is
 * itself a stable, trackable value (see fingerprintNoise.ts's header
 * comment, and Tor Browser's own design doc on why a *consistent*
 * randomizer can be worse than none: it becomes a fingerprint of its own).
 *
 * `topLevelHostname` must come from the tab's own URL (`sender.tab.url` in
 * the message handler that calls this), never a frame's own
 * `location.hostname` -- for a third-party iframe those are different
 * hostnames, and using the iframe's own domain would let a tracker embedded
 * on two different sites get the same seed on both, exactly the cross-site
 * correlation this exists to close.
 *
 * No public-suffix/eTLD+1 reduction: a.example.com and b.example.com get
 * different seeds. That's finer-grained than strictly necessary, not a
 * functional regression -- nothing depends on canvas/audio noise staying
 * consistent across subdomains of the same site.
 */
export function scopeFingerprintSeedToSite(baseSeed: string, topLevelHostname: string): string {
  return `${baseSeed}:${topLevelHostname}`;
}
