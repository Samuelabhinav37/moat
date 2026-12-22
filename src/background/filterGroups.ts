// Applies per-filter-list on/off state (Settings.filterGroups, plus the
// master enabled switch) via declarativeNetRequest.updateEnabledRulesets --
// entirely at runtime, no rebuild needed. Always recomputes and applies the
// *full* enabled/disabled state for every toggleable group rather than a
// diff: there are only ~11 groups, so idempotent full application is cheap
// and avoids drift if something updates state outside this module.
import browser from "webextension-polyfill";
import { applyLiveSecurityRules } from "./liveSecurityRules";
import { applyLiveAdRules } from "./liveAdRules";
import { applyLookalikeRules } from "./liveLookalikeRules";
import { groupChunkIds, summarizeFilterLists, type RulesetManifestEntry } from "../shared/rulesetManifest";
import { DEFERRABLE_SECURITY, effectiveFilterGroupState, orderGroupsByImportance } from "./filterGroupState";
import { LIVE_SECURITY_KEY } from "./liveSecurityRules";
import { loadRulesetManifest } from "./rulesetManifestLoader";
import type { Settings } from "../types";

const STATUS_KEY = "filterGroupStatus";
// storage.session (not local) -- deliberately gone on browser restart/
// extension reload, same lifetime as the "have we tried this exact state
// before" question this answers. See applyFilterGroupState's fast path.
const APPLIED_FINGERPRINT_KEY = "filterGroupAppliedFingerprint";

export interface FilterGroupStatus {
  ok: boolean;
  timestamp: number;
  /** Groups that had to be left disabled because the full desired set didn't
   * fit the browser's shared static-rule budget, even though the user's
   * settings ask for them on -- see applyFilterGroupState's retry loop.
   * Present (possibly empty) whenever the underlying call succeeded at all;
   * absent only when even the single highest-priority group didn't fit. */
  droppedGroups?: string[];
  /** Of droppedGroups, the bundled security lists whose domains the daily
   * security lists still block as dynamic rules, so nothing is lost there
   * (filterGroupState.ts). The popup's "Some blocking is off" leaves them out. */
  stillCovered?: string[];
  /** Chrome's own count of static rules still available across every
   * installed extension (declarativeNetRequest.getAvailableStaticRuleCount),
   * captured only when nothing could be enabled at all -- lets the options
   * page show a real number instead of just "something didn't fit." */
  availableStaticRuleCount?: number;
}

/** Lets the options page surface "your filter-list selection didn't fully
 * apply" instead of showing toggles as changed with no indication the
 * underlying declarativeNetRequest call actually failed (a stale cached
 * manifest, or Chrome's enabled-ruleset budget). */
export async function getFilterGroupStatus(): Promise<FilterGroupStatus | null> {
  const stored = await browser.storage.local.get(STATUS_KEY);
  return (stored[STATUS_KEY] as FilterGroupStatus | undefined) ?? null;
}

/** Same desired-state inputs every apply depends on: settings.enabled/
 * filterGroups (what the user asked for) plus the manifest's own baked-in
 * id/enabled-by-default list (changes only on an extension update). Sorted
 * so key order in the stored object can't produce a spurious "changed"
 * result. */
function computeFingerprint(settings: Settings, manifest: RulesetManifestEntry[], covered: ReadonlySet<string>): string {
  const groupsKey = Object.entries(settings.filterGroups)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, on]) => `${group}=${on}`)
    .join(",");
  const manifestKey = manifest.map((entry) => `${entry.id}:${entry.enabled}`).join(",");
  return `${settings.enabled}|${groupsKey}|${manifestKey}|${[...covered].sort().join(",")}`;
}

/** The bundled security lists the daily lists can stand in for right now:
 * those with a stored daily list (liveSecurityRules.ts). Before the first
 * daily download, none, so the bundled copies go ahead of the ad lists.
 * Firefox's build counts both as covered: its fixed 30,000 rules can't hold
 * either one next to the ad lists, so it keeps the order it always had
 * (scripts/validate-rules.mjs checks it keeps ads and trackers). */
export async function dailyListCoverage(): Promise<Set<string>> {
  const firefox = !!(browser.runtime.getManifest?.() as { browser_specific_settings?: unknown } | undefined)?.browser_specific_settings;
  if (firefox) return new Set(DEFERRABLE_SECURITY);
  try {
    const stored = (await browser.storage.local.get(LIVE_SECURITY_KEY))[LIVE_SECURITY_KEY] as Record<string, unknown> | undefined;
    return new Set(DEFERRABLE_SECURITY.filter((group) => Array.isArray(stored?.[group]) && (stored[group] as unknown[]).length > 0));
  } catch {
    return new Set();
  }
}

export interface ApplyFilterGroupOptions {
  /** Bypasses the "nothing changed since last time" fast path below --
   * used once a day by liveUpdates.ts's alarm to notice budget that freed
   * up (or got worse) for reasons entirely outside Moat's own settings,
   * e.g. another extension being disabled/enabled -- see the
   * lightweight-architecture roadmap doc. Every other caller (settings
   * changes, managed-policy changes, and the reapply that runs on every
   * service-worker cold start) leaves this off. */
  force?: boolean;
}

export async function applyFilterGroupState(settings: Settings, options: ApplyFilterGroupOptions = {}): Promise<void> {
  const manifest = await loadRulesetManifest();
  const lists = summarizeFilterLists(manifest);
  const state = effectiveFilterGroupState(
    settings.enabled,
    settings.filterGroups,
    lists.map((list) => list.group)
  );

  const covered = await dailyListCoverage();
  const fingerprint = computeFingerprint(settings, manifest, covered);
  if (!options.force) {
    // MV3 service workers re-run their whole top-level module (including
    // the reapplySettings() call that reaches here) on every cold start --
    // any page navigation after ~30s idle is enough -- not just when
    // settings actually change. Skip all of the work below when the
    // desired state is byte-for-byte identical to the last one applied in
    // this browser session. That includes a degraded (budget-limited)
    // result: rerunning the one-list-at-a-time fallback and rebuilding
    // every daily list on each wake costs real time and gets the same
    // answer unless something outside Moat changed, and that case is what
    // the daily forced reapply in liveUpdates.ts is for. A browser restart
    // or extension reload clears storage.session, so those retry too.
    const cached = await browser.storage.session.get(APPLIED_FINGERPRINT_KEY);
    if (cached[APPLIED_FINGERPRINT_KEY] === fingerprint) return;
  }

  const wantOff = lists.filter((list) => !state[list.group]).map((list) => list.group);
  const wantOn = orderGroupsByImportance(lists.filter((list) => state[list.group]), covered);
  const idsFor = (groups: string[]): string[] => groups.flatMap((group) => groupChunkIds(manifest, group));

  // updateEnabledRulesets is atomic: it applies the whole request or none
  // of it. Try everything first (always fits on Chrome, whose static-rule
  // pool is shared by all extensions). If it doesn't fit (Firefox allows
  // 30,000 per extension), add the lists most important first and skip any
  // that doesn't fit, so a big list can't push out several smaller ones.
  // Each successful call leaves the browser on the lists kept so far.
  const tryLists = async (groups: string[]): Promise<boolean> => {
    try {
      await browser.declarativeNetRequest.updateEnabledRulesets({
        enableRulesetIds: idsFor(groups),
        disableRulesetIds: idsFor([...wantOff, ...wantOn.filter((group) => !groups.includes(group))]),
      });
      return true;
    } catch {
      return false;
    }
  };

  let kept: string[] = [];
  if (wantOn.length === 0) {
    // Everything off (Moat switched off, or every list turned off).
    await tryLists([]);
  } else if (await tryLists(wantOn)) {
    kept = wantOn;
  } else {
    for (const group of wantOn) {
      if (await tryLists([...kept, group])) kept = [...kept, group];
    }
  }

  if (kept.length > 0 || wantOn.length === 0) {
    const droppedGroups = wantOn.filter((group) => !kept.includes(group));
    const stillCovered = droppedGroups.filter((group) => covered.has(group));
    await browser.storage.local.set({
      [STATUS_KEY]: {
        ok: droppedGroups.length === 0,
        timestamp: Date.now(),
        droppedGroups: droppedGroups.length > 0 ? droppedGroups : undefined,
        stillCovered: stillCovered.length > 0 ? stillCovered : undefined,
      } satisfies FilterGroupStatus,
    });
    // After the status, which it reads: the daily security lists stay on
    // for every list the user wants, including one dropped for space.
    await applyLiveSecurityRules().catch(() => {});
    await applyLiveAdRules().catch(() => {});
    await applyLookalikeRules().catch(() => {});
    await browser.storage.session.set({ [APPLIED_FINGERPRINT_KEY]: fingerprint });
    return;
  }

  // Nothing fit at all, not even the single highest-priority group alone.
  // Leave whatever's currently active alone rather than throwing out of
  // setSettings(); record diagnostics so the options page can show a real
  // number instead of just "something didn't fit."
  let availableStaticRuleCount: number | undefined;
  try {
    availableStaticRuleCount = await browser.declarativeNetRequest.getAvailableStaticRuleCount();
  } catch {
    // Older browser or the call itself is unavailable.
  }
  await browser.storage.local.set({
    [STATUS_KEY]: { ok: false, timestamp: Date.now(), availableStaticRuleCount } satisfies FilterGroupStatus,
  });
  // Same reasoning as the degraded case above: trying every list again on
  // each wake won't fit any better until the budget changes, and the daily
  // forced reapply notices when it does.
  await browser.storage.session.set({ [APPLIED_FINGERPRINT_KEY]: fingerprint });
}
