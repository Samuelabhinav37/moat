// Pure export/import logic for Settings, kept free of any webextension-polyfill
// import (same convention as filterGroupState.ts/managedPolicyMerge.ts) so it's
// testable without a browser extension context. Used by both the export/import
// message handlers in background/index.ts and the storage.sync mirror in
// settings.ts.
import { isSiteHostname } from "../shared/siteHostname";
import { DEFAULT_SETTINGS, PAUSE_SOURCES, type PauseInfo, type PauseSource, type Settings } from "../types";
import { isSafeCosmeticSelector } from "../shared/selectorSafety";
import { OVERRIDABLE_KEYS } from "../shared/perSiteOverrides";
import { isSiteFixLevel } from "../shared/siteFixes";
import { MAX_ARRAY_LENGTH, MAX_RECORD_KEYS, MAX_STRING_LENGTH } from "../shared/importBounds";

export type ExportableSettings = Omit<Settings, "fingerprintSeed">;

/** fingerprintSeed is generated once per install (see settings.ts's
 * getOrCreateFingerprintSeed) and deliberately excluded from anything that
 * could carry it to another device -- each install should keep generating
 * its own. */
export function exportSettings(settings: Settings): ExportableSettings {
  const { fingerprintSeed: _fingerprintSeed, ...rest } = settings;
  return rest;
}

// Bounds on every imported list/record field -- an import is untrusted file
// content (see validateImportedSettings below). Shared with
// filterListImport.ts's own untrusted-import boundary via shared/importBounds.ts
// so the two can't drift apart -- re-exported here since every existing
// caller in this file already refers to them unqualified.
export { MAX_ARRAY_LENGTH, MAX_RECORD_KEYS, MAX_STRING_LENGTH };

export function isBoundedStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_ARRAY_LENGTH &&
    value.every((entry) => typeof entry === "string" && entry.length > 0 && entry.length <= MAX_STRING_LENGTH)
  );
}

function isBooleanRecord(value: unknown): value is Record<string, boolean> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  if (entries.length > MAX_RECORD_KEYS) return false;
  return entries.every(([, entry]) => typeof entry === "boolean");
}

/** Hostname -> selector[] shape (customCosmeticRules/customGrayscaleRules).
 * Bounds every layer -- number of hostnames, selectors per hostname, and
 * each selector's own content -- since this is the one place an untrusted
 * import file's string content ends up live in an injected stylesheet.
 * Exported for reuse by the "import-custom-rules" message handler
 * (background/index.ts) -- same shape, same untrusted-boundary reasoning. */
export function isSelectorMap(value: unknown): value is Record<string, string[]> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  if (entries.length > MAX_RECORD_KEYS) return false;
  return entries.every(
    ([hostname, selectors]) =>
      hostname.length > 0 &&
      hostname.length <= MAX_STRING_LENGTH &&
      Array.isArray(selectors) &&
      selectors.length <= MAX_ARRAY_LENGTH &&
      selectors.every((s) => typeof s === "string" && isSafeCosmeticSelector(s))
  );
}

/** Hostname -> { one of the 4 OVERRIDABLE_KEYS: boolean } shape
 * (Settings.perSiteOverrides). Same per-layer bounds as isSelectorMap, but
 * each per-host object may only contain known override keys with boolean
 * values -- unlike customCosmeticRules' open-ended selector strings, this
 * field's whole point is a closed, small vocabulary, so anything else means
 * the import is malformed rather than just from a newer build. */
function isPerSiteOverrideMap(value: unknown): value is Settings["perSiteOverrides"] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  if (entries.length > MAX_RECORD_KEYS) return false;
  return entries.every(([hostname, overrides]) => {
    if (hostname.length === 0 || hostname.length > MAX_STRING_LENGTH) return false;
    if (typeof overrides !== "object" || overrides === null || Array.isArray(overrides)) return false;
    return Object.entries(overrides).every(
      ([key, v]) => (OVERRIDABLE_KEYS as readonly string[]).includes(key) && typeof v === "boolean"
    );
  });
}

const STRING_ARRAY_FIELDS = new Set(["disabledSites", "customBlockedDomains", "customAllowedDomains"]);
const BOOLEAN_RECORD_FIELDS = new Set(["filterGroups"]);
const SELECTOR_MAP_FIELDS = new Set(["customCosmeticRules", "customGrayscaleRules", "siteAllows"]);
const PER_SITE_OVERRIDE_FIELDS = new Set(["perSiteOverrides"]);
const THEME_CHOICES = new Set(["system", "light", "dark"]);

/** Hostname -> epoch-ms end time (Settings.pausedUntil). */
function isPauseEndMap(value: unknown): value is Record<string, number> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  if (entries.length > MAX_RECORD_KEYS) return false;
  return entries.every(([host, until]) => host.length > 0 && host.length <= MAX_STRING_LENGTH && typeof until === "number" && Number.isFinite(until) && until > 0);
}

/** Hostname -> 1 | 2 | 3 (Settings.siteFixes). */
function isSiteFixMap(value: unknown): value is Settings["siteFixes"] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  if (entries.length > MAX_RECORD_KEYS) return false;
  return entries.every(([host, level]) => host.length > 0 && host.length <= MAX_STRING_LENGTH && isSiteFixLevel(level));
}

/** Hostname -> {at, from?} (Settings.pauseInfo). */
function isPauseInfoMap(value: unknown): value is Record<string, PauseInfo> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  if (entries.length > MAX_RECORD_KEYS) return false;
  return entries.every(([host, info]) => {
    if (host.length === 0 || host.length > MAX_STRING_LENGTH) return false;
    if (typeof info !== "object" || info === null || Array.isArray(info)) return false;
    const { at, from, ...rest } = info as Record<string, unknown>;
    if (Object.keys(rest).length) return false;
    if (typeof at !== "number" || !Number.isFinite(at) || at <= 0) return false;
    return from === undefined || PAUSE_SOURCES.includes(from as PauseSource);
  });
}

/** Rejects the whole payload (returns null) rather than partially applying
 * anything malformed -- checks every DEFAULT_SETTINGS key present in the
 * payload against its expected shape; a field simply missing from an older
 * export is fine (patch semantics, same as setSettings elsewhere), but a
 * field present with the wrong shape means this probably isn't a real Moat
 * export and shouldn't be trusted at all. Unknown extra keys are ignored --
 * forward compatible with a newer export loaded into an older build.
 *
 * Goes beyond a pure shape check for two fields: customCosmeticRules/
 * customGrayscaleRules' selector strings end up live in an injected
 * stylesheet (see cosmeticSelectors.ts), so isSelectorMap also rejects
 * characters a real CSS selector never needs but that could otherwise close
 * out the wrapping `{...}` block early and inject an unrelated rule. Every
 * array/record field is also length-capped -- an import is untrusted file
 * content, not just untrusted shape. */
export function validateImportedSettings(value: unknown): Partial<Settings> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  const patch: Record<string, unknown> = {};

  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (key === "fingerprintSeed") continue;
    if (!(key in candidate)) continue;
    const actual = candidate[key];

    if (STRING_ARRAY_FIELDS.has(key)) {
      if (!isBoundedStringArray(actual)) return null;
    } else if (BOOLEAN_RECORD_FIELDS.has(key)) {
      if (!isBooleanRecord(actual)) return null;
    } else if (SELECTOR_MAP_FIELDS.has(key)) {
      if (!isSelectorMap(actual)) return null;
    } else if (PER_SITE_OVERRIDE_FIELDS.has(key)) {
      if (!isPerSiteOverrideMap(actual)) return null;
    } else if (key === "pausedUntil") {
      if (!isPauseEndMap(actual)) return null;
    } else if (key === "siteFixes") {
      if (!isSiteFixMap(actual)) return null;
    } else if (key === "pauseInfo") {
      if (!isPauseInfoMap(actual)) return null;
    } else if (key === "theme") {
      if (typeof actual !== "string" || !THEME_CHOICES.has(actual)) return null;
    } else if (typeof actual !== "boolean") {
      return null;
    }
    patch[key] = actual;
  }
  // No Moat field at all (any other JSON file, an array): not a backup.
  if (Object.keys(patch).length === 0) return null;
  if (Array.isArray(patch.disabledSites)) patch.disabledSites = (patch.disabledSites as string[]).filter(isSiteHostname);
  return patch as Partial<Settings>;
}
