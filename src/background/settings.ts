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
import { applyCnameUncloak } from "./cnameUncloak";
import { applyCnameUncloakChrome } from "./cnameUncloakChrome";
import { schedulePauseExpiry } from "./pauseExpiry";
import { getManagedPolicy, applyManagedOverrides } from "./managedPolicy";
import { SITE_EXCEPTIONS_FORMAT, SITE_EXCEPTIONS_KEY, applySiteExceptions, parseSiteExceptions } from "../shared/siteExceptions";
import { validateImportedSettings } from "./settingsPortability";
import { isSafeCosmeticSelector } from "../shared/selectorSafety";
import { matchesDomainOrSubdomain } from "../shared/domainChain";
import { isLoopbackHost } from "../shared/loopback";
import { MAX_SITE_FIX_LEVEL, siteFixLevel } from "../shared/siteFixes";
import { recordRuleCreated, recordRuleRemoved } from "./customRuleStats";
import { sitePausePatch } from "../shared/pauseScope";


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
    await applyEffectiveSettings();
    return next;
  });
}


/**
 * Applied only on a genuine fresh install (browser.runtime.onInstalled's
 * details.reason === "install" -- see background/index.ts), and only while
 * storage.local is still empty.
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
    // A new install already starts where every migration leads. Without
    // this, the first update ran them all and undid what the owner had
    // changed since installing: sponsored posts back on, the browser-wide
    // cookie block off, every list back on. Recorded even if something saved
    // settings first, since on an install those settings are this version's.
    const [settings, migrations] = await Promise.all([browser.storage.local.get(STORAGE_KEY), browser.storage.local.get(MIGRATIONS_KEY)]);
    const local = { ...settings, ...migrations };
    const patch: Record<string, unknown> = {};
    if (!(MIGRATIONS_KEY in local)) patch[MIGRATIONS_KEY] = Object.fromEntries(MIGRATIONS.map((name) => [name, true]));
    if (!(STORAGE_KEY in local)) patch[STORAGE_KEY] = { ...DEFAULT_SETTINGS, filterGroups: STRICT_LISTS };
    if (Object.keys(patch).length) await browser.storage.local.set(patch);
  });
}

// One-time changes to settings saved by an older version, each run once
// per install and remembered under this key. A new one goes in MIGRATIONS
// too, so fresh installs (which start up to date) never run it.
const MIGRATIONS_KEY = "migrations";
// Each with the version that made the change: an install on that version or
// later already starts with it.
const MIGRATION_VERSIONS = {
  browserWideCookies: "0.11.277",
  feedAdsOn: "0.11.350",
  strictLists: "0.11.354",
  removedFeatures: "0.11.386",
} as const;
type MigrationName = keyof typeof MIGRATION_VERSIONS;
const MIGRATIONS = Object.keys(MIGRATION_VERSIONS) as MigrationName[];

/** True when version a is the same as or later than b ("0.11.354" style). */
export function versionAtLeast(a: string, b: string): boolean {
  const pa = a.split(".").map((part) => Number.parseInt(part, 10) || 0);
  const pb = b.split(".").map((part) => Number.parseInt(part, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return true;
}

/** Runs any one-time settings changes this install hasn't had yet. Called on
 * every extension update (index.ts) with the version it updated from. */
export async function runMigrations(previousVersion?: string): Promise<void> {
  const stored = (await browser.storage.local.get(MIGRATIONS_KEY))[MIGRATIONS_KEY] as Record<string, boolean> | undefined;
  const done: Partial<Record<MigrationName, boolean>> = { ...stored };
  // No record at all: this copy has never been through an update since
  // migrations began (0.11.277), so it was installed on previousVersion
  // itself, before 0.11.409 recorded them at install. Whatever that version
  // already did on install isn't redone, so the first update keeps the
  // choices the owner made since.
  if (stored === undefined && previousVersion && versionAtLeast(previousVersion, MIGRATION_VERSIONS.browserWideCookies)) {
    for (const name of MIGRATIONS) if (versionAtLeast(previousVersion, MIGRATION_VERSIONS[name])) done[name] = true;
  }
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
  // 0.11.386: the camera/mic/location guard, the Firefox-only privacy
  // switches and sync were removed. Hand back what they set in the browser,
  // then drop their saved values.
  if (!done.removedFeatures) {
    await queued(dropRemovedFeatures);
    done.removedFeatures = true;
  }
  await browser.storage.local.set({ [MIGRATIONS_KEY]: done });
}

const REMOVED_SETTING_KEYS = [
  "permissionGuardCamera",
  "permissionGuardMicrophone",
  "permissionGuardLocation",
  "firefoxResistFingerprinting",
  "firefoxFirstPartyIsolate",
  "syncEnabled",
  "leakedPasswordCheck",
];

interface Clearable {
  clear(details: object): Promise<void>;
}

async function dropRemovedFeatures(): Promise<void> {
  const stored = (await browser.storage.local.get(STORAGE_KEY))[STORAGE_KEY] as Record<string, unknown> | undefined;
  if (!stored) return;
  const clear = (setting: Clearable | undefined) => setting?.clear({}).catch(() => {});
  // The camera/mic/location blocks were cleared by 0.11.386-0.11.401, which still had contentSettings.
  const websites = (browser as unknown as { privacy?: { websites?: Record<string, Clearable | undefined> } }).privacy?.websites;
  if (stored.firefoxResistFingerprinting) await clear(websites?.resistFingerprinting);
  if (stored.firefoxFirstPartyIsolate) await clear(websites?.firstPartyIsolate);
  if (stored.syncEnabled) await browser.storage.sync.remove(STORAGE_KEY).catch(() => {});
  await browser.storage.local.remove("syncStatus");
  const next = { ...stored };
  for (const key of REMOVED_SETTING_KEYS) delete next[key];
  await browser.storage.local.set({ [STORAGE_KEY]: next });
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

/** The popup's "Pause on this site": pauses or resumes the whole site
 * hostname belongs to, not only that address (shared/pauseScope.ts). */
export function setWholeSiteDisabled(hostname: string, disabled: boolean, until?: number, from?: PauseSource): Promise<Settings> {
  return mutateSettings((current) => sitePausePatch(current, hostname, disabled, { until, from, now: Date.now() }));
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
export async function scopeFingerprintSeedToSite(baseSeed: string, topLevelHostname: string): Promise<string> {
  // HMAC, not `${baseSeed}:${hostname}`: the result is handed to code running
  // in the page's own world, and a page can sometimes read it there (a hooked
  // built-in, a bug in the guard). With plain concatenation that read would
  // also reveal baseSeed -- the same value on every site, i.e. a cross-site
  // identifier, exactly what fingerprint resistance is meant to prevent. An
  // HMAC keyed with baseSeed gives each site an unrelated value instead.
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(baseSeed), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(topLevelHostname)));
  let hex = "";
  for (const byte of mac) hex += byte.toString(16).padStart(2, "0");
  return hex;
}
