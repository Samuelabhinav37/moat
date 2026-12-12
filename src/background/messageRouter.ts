// The background worker's message handler: every runtime.sendMessage from
// the popup, Settings, the logger and the content scripts lands here.
// Split out of index.ts so it can be tested on its own
// (messageRouter.test.ts); index.ts registers it.
import { isSiteHostname } from "../shared/siteHostname";
import { getBlockedHosts } from "./liveBlocks";
import { noteTrouble } from "./checkin";
import { activeTabFor, logTrouble, troubleSuspectFor } from "./troubleLog";
import { topBlockedHosts } from "../shared/problemReport";
import browser, { type Runtime } from "webextension-polyfill";
import {
  combinedBreakdown,
  combinedCompanyBreakdown,
  combinedTotal,
  unsortedCount,
  recordDynamicCatch,
  refreshStaticBreakdown,
} from "./blockStats";
import {
  addCustomAllowedDomain,
  addCustomBlockedDomain,
  addCustomCosmeticRule,
  addGrayscaleRule,
  getEffectiveSettings,
  getOrCreateFingerprintSeed,
  getOrCreateSessionFingerprintSeed,
  scopeFingerprintSeedToSite,
  getSettings,
  importCustomRules,
  isSiteDisabled,
  pickAllowedSettingsPatch,
  removeCustomAllowedDomain,
  removeCustomBlockedDomain,
  removeCustomCosmeticRule,
  removeGrayscaleRule,
  setPerSiteOverride,
  setSettings,
  setSiteDisabled,
  fixSite,
  allowPopupsHere,
  clearSiteFix,
  allowOnSite,
} from "./settings";
import { matchesDomainOrSubdomain } from "../shared/domainChain";
import { OVERRIDABLE_KEYS } from "../shared/perSiteOverrides";
import { blobWorkersAllowed } from "./frameCsp";
import { exportSettings, isBoundedStringArray, isSelectorMap, validateImportedSettings } from "./settingsPortability";
import { dismissOnboarding, dismissUpdateNotice, getPopupUiNotices } from "./updateNotice";
import { fetchAndApply, getLiveUpdateStatus } from "./liveUpdates";
import { getManagedPolicy } from "./managedPolicy";
import { queueSecurityEvent } from "./athenaIntegration";
import { getBlockedHostname } from "./athenaBlockReason";
import { getEntries as getLoggedEntries, isSupported as isLoggerSupported } from "./ruleLogger";
import { loadRulesetManifest } from "./rulesetManifestLoader";
import { summarizeFilterLists } from "../shared/rulesetManifest";
import { effectiveFilterGroupState } from "./filterGroupState";
import { getFilterGroupStatus } from "./filterGroups";
import type {
  AthenaBlockReasonResponse,
  CompanyBreakdownResponse,
  FilterListMatchesResponse,
  FingerprintSeedResponse,
  ImportSettingsResponse,
  LogEntriesResponse,
  ReportContextResponse,
  RuntimeMessage,
  StartElementPickerResponse,
  PopupNoticeMessage,
  StatusResponse,
} from "../types";
import { PAUSE_SOURCES, type PauseSource } from "../types";
import type { PopupUiNotices } from "./updateNotice";
import { getLastNormalTabId, isNormalPageUrl, pickBestNormalTab } from "./lastNormalTab";
import { getGroupBreakdown, isMatchedRulesSupported } from "./matchStats";
import { rememberGenericSelectors } from "./genericSelectorCache";
import { recordSignalEvent } from "./usageStats";
import { SIGNAL_KEYS } from "../shared/usageStatsState";
import { getFired, recordFired } from "./liveHeuristics";
import { HEURISTIC_DEFS, heuristicAppliesTo } from "../shared/heuristicScope";
import { recordRuleMatches } from "./customRuleStats";
import { cosmeticGenericsFor, proceduralRulesFor } from "./cosmeticIndex";
import { allowPermissionGuardOrigin } from "./permissionGuard";
import { injectGenericSelectors } from "./cosmeticInject";
import { openBlockedPage } from "./proceedRules";
import { frameHasGuard } from "./popupSites";
import {
  MAX_OVERRIDE_REASON_LENGTH,
  clampUsageSignalCount,
  isHostnameSelectorHits,
  isValidMessageString,
} from "./messageValidation";

/** getLastNormalTabId(), confirmed still open and still a normal page, with a
 * live fallback when the cached pointer is stale or was never set at all.
 * The pointer resets to null on every service-worker cold start (MV3 kills
 * an idle worker routinely), and the startup reseed in index.ts only looks at the
 * currently-focused tab -- if that happens to be the Settings page itself
 * (open in its own tab, exactly when someone's most likely to be using it),
 * noteTabUrl ignores it (extension pages never count, see lastNormalTab.ts)
 * and the pointer is left null with nothing else to fall back on. A live
 * query here fixes that instead of trusting state that may never exist,
 * rather than silently failing "Pick an element" / the Trackers and Filter
 * Lists tabs' per-tab breakdowns. */
async function resolveNormalTabId(): Promise<number | null> {
  const cached = getLastNormalTabId();
  if (cached !== null) {
    const tab = await browser.tabs.get(cached).catch(() => undefined);
    if (isNormalPageUrl(tab?.url)) return cached;
  }
  const active = await browser.tabs.query({ active: true }).catch(() => []);
  return pickBestNormalTab(active);
}

/** A web page's hostname, or "" for anything else. chrome://newtab,
 * about:blank, extension pages and the like have "hostnames" too
 * ("newtab"), but Moat doesn't run there, so they must not look like a
 * site you can pause or report. */
export function hostnameOf(url: string | undefined): string {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.hostname : "";
  } catch {
    return "";
  }
}

/** The only messages a content script (code running inside a web page) may
 * send. Chrome's security model treats a content-script sender as a page
 * that may be compromised, so everything else -- changing settings,
 * pausing sites, importing rules, granting permissions -- is only accepted
 * from Moat's own pages (popup, Settings, report, diagnostics, welcome). */
const CONTENT_SCRIPT_MESSAGES: ReadonlySet<string> = new Set([
  "allow-popups",
  "blocked",
  "get-cosmetic-generics",
  "get-procedural-rules",
  "get-fingerprint-seed",
  "record-custom-rule-match",
  "record-usage-signal",
  // The picker's Undo; scoped to the tab's own site like the save.
  "remove-cosmetic-rule",
  "save-cosmetic-rule",
]);

/** An http(s) address, resolved against base, or null: what the pop-up
 * notice may open. The guard reports the page's own argument, which can be
 * relative. */
function httpUrl(raw: unknown, base?: string): string | null {
  if (typeof raw !== "string" || raw === "") return null;
  try {
    const url = new URL(raw, base);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/** True for Moat's own extension pages, false for content scripts. */
export function isExtensionPageSender(sender: Runtime.MessageSender): boolean {
  const base = browser.runtime.getURL("");
  return sender.id === browser.runtime.id && typeof sender.url === "string" && sender.url.startsWith(base);
}

/** The site a content script is actually running on, from the browser's own
 * record of the sender. Content scripts also send a hostname of their own,
 * but a compromised page could send any; this one it can't change. "" for
 * a frame without a web address (about:blank). */
function senderHostname(sender: Runtime.MessageSender): string {
  return hostnameOf(sender.url ?? sender.tab?.url);
}

/** Rule hits a content script may report: only rules for its own site or a
 * parent domain of it, the only ones it could have matched. */
function ownSiteHits<T extends { hostname: string }>(hits: T[], hostname: string): T[] {
  return hostname ? hits.filter((hit) => matchesDomainOrSubdomain(hostname, [hit.hostname])) : [];
}

function isRuntimeMessage(value: unknown): value is RuntimeMessage {
  return typeof value === "object" && value !== null && "type" in value;
}

export function handleMessage(raw: unknown, sender: Runtime.MessageSender): Promise<unknown> | undefined {
  if (!isRuntimeMessage(raw)) return undefined;
  const message = raw;
  const fromExtensionPage = isExtensionPageSender(sender);
  if (!fromExtensionPage && !CONTENT_SCRIPT_MESSAGES.has(message.type)) return undefined;

  switch (message.type) {
    case "blocked": {
      const tabId = sender.tab?.id;
      if (tabId === undefined) return undefined;
      const pageHost = hostnameOf(sender.tab?.url);
      // A page with no guard can still send the guard's hello and get the
      // bridge's port, so only a frame that has a guard is believed.
      void frameHasGuard(hostnameOf(sender.url) || hostnameOf((sender as { origin?: string }).origin), pageHost).then(async (guarded) => {
        if (!guarded) return;
        await recordDynamicCatch(tabId, pageHost);
        // A window stopped right after a click: the top frame offers Allow.
        if (message.kind === "window-open" && message.clicked === true) {
          const notice: PopupNoticeMessage = { type: "popup-notice", url: httpUrl(message.url, sender.url) };
          browser.tabs.sendMessage(tabId, notice, { frameId: 0 }).catch(() => {});
        }
        // Cross-browser event source (unlike the getMatchedRules-based one in
        // matchStats.ts, which is Chrome-only) -- no-ops instantly on every
        // normal install, same as that one. message.url is already the exact
        // thing the popup/redirect firewall caught -- domain-only, matching
        // the same minimization the "override" event already uses, and the
        // one AthenaSecurityEvent category that was silently omitting it
        // despite having it on hand (see the systems audit this fixes).
        const domain = hostnameOf(message.url ?? undefined) || undefined;
        void getManagedPolicy().then((policy) =>
          queueSecurityEvent(policy, { category: "popup-redirect", riskTier: "medium", domain })
        );
      });
      return undefined;
    }

    case "get-status": {
      return (async (): Promise<StatusResponse> => {
        // Content scripts have a sender.tab; popup.html/options.html don't,
        // so fall back to whichever tab the user is currently looking at.
        const tab = sender.tab ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0];
        const hostname = hostnameOf(tab?.url);
        // The popup is opening: read the latest matches so its numbers
        // include everything blocked since the page loaded. If the read
        // fails (quota, tab gone) the last numbers stand.
        if (tab?.id !== undefined) await refreshStaticBreakdown(tab.id, hostname);
        const [settings, filterStatus] = await Promise.all([getEffectiveSettings(), getFilterGroupStatus()]);
        return {
          hostname,
          siteDisabled: hostname ? await isSiteDisabled(hostname) : false,
          enabled: settings.enabled,
          blockedOnTab: tab?.id !== undefined ? combinedTotal(tab.id) : 0,
          unsorted: tab?.id !== undefined ? unsortedCount(tab.id) : 0,
          breakdown: tab?.id !== undefined ? combinedBreakdown(tab.id) : { ads: 0, trackers: 0, popups: 0 },
          companyBreakdown: tab?.id !== undefined ? combinedCompanyBreakdown(tab.id) : {},
          droppedFilterGroups: filterStatus?.droppedGroups ?? [],
          permissionGuard: {
            camera: settings.permissionGuardCamera,
            microphone: settings.permissionGuardMicrophone,
            location: settings.permissionGuardLocation,
          },
        };
      })();
    }

    case "get-company-breakdown": {
      return (async (): Promise<CompanyBreakdownResponse> => {
        const supported = isMatchedRulesSupported();
        const tabId = await resolveNormalTabId();
        if (tabId === null) return { hostname: "", companyBreakdown: {}, supported };
        const tab = await browser.tabs.get(tabId).catch(() => undefined);
        return {
          hostname: hostnameOf(tab?.url),
          companyBreakdown: combinedCompanyBreakdown(tabId),
          supported,
        };
      })();
    }

    case "toggle-site": {
      // Turning a site back on stays loose, so an old malformed entry can still be cleared.
      if (!isValidMessageString(message.hostname) || (message.disabled === true && !isSiteHostname(message.hostname))) return undefined;
      // A timed pause must end in the future, and within a year.
      const until = message.until;
      if (until !== undefined && (typeof until !== "number" || !Number.isFinite(until) || until <= Date.now() || until > Date.now() + 366 * 864e5)) return undefined;
      const from = PAUSE_SOURCES.includes(message.from as PauseSource) ? message.from : undefined;
      // Pausing a site means something was wrong there: not the moment for the check-in.
      if (message.disabled === true) void noteTrouble();
      if (message.disabled === true && from === "popup") void activeTabFor(message.hostname).then((tabId) => logTrouble("pause", { tabId, hostname: message.hostname }));
      return setSiteDisabled(message.hostname, message.disabled === true, until, from).then(() => undefined);
    }

    case "allow-popups": {
      // Only from a page's top frame, the one that shows the notice; its
      // own site is the browser's record, not anything the page sent.
      const tab = sender.tab;
      const hostname = hostnameOf(tab?.url);
      if (!tab || tab.id === undefined || sender.frameId !== 0 || !hostname) return undefined;
      const url = httpUrl(message.url);
      return allowPopupsHere(hostname).then(async () => {
        if (url) await browser.tabs.create({ url, openerTabId: tab.id, index: tab.index + 1 });
        return { ok: true };
      });
    }

    case "fix-site": {
      if (!isSiteHostname(message.hostname)) return undefined;
      void noteTrouble();
      return Promise.all([fixSite(message.hostname), activeTabFor(message.hostname)]).then(([level, tabId]) => {
        void logTrouble("fix", { tabId, hostname: message.hostname }, { step: level });
        return { level };
      });
    }

    case "get-trouble-suspect": {
      if (!isValidMessageString(message.hostname) || !fromExtensionPage) return undefined;
      return troubleSuspectFor(message.hostname);
    }

    case "allow-on-site": {
      if (!isSiteHostname(message.hostname) || !isValidMessageString(message.host) || !isSiteHostname(message.host.toLowerCase()) || !fromExtensionPage) return undefined;
      return allowOnSite(message.hostname, message.host.toLowerCase()).then(() => undefined);
    }

    case "undo-site-fix": {
      if (!isValidMessageString(message.hostname)) return undefined;
      return clearSiteFix(message.hostname).then(() => undefined);
    }

    case "set-per-site-override": {
      if (!isValidMessageString(message.hostname) || (message.value !== null && !isSiteHostname(message.hostname))) return undefined;
      if (!OVERRIDABLE_KEYS.includes(message.key)) return undefined;
      if (message.value !== null && typeof message.value !== "boolean") return undefined;
      return setPerSiteOverride(message.hostname, message.key, message.value).then(() => undefined);
    }

    case "allow-permission-guard-origin": {
      if (!isValidMessageString(message.hostname)) return undefined;
      if (message.kind !== "camera" && message.kind !== "microphone" && message.kind !== "location") {
        return undefined;
      }
      return allowPermissionGuardOrigin(message.kind, message.hostname).then(() => undefined);
    }

    // From the element picker (a content script) the rule is filed under the
    // tab's own site, never a hostname the page could have chosen.
    case "save-cosmetic-rule": {
      const hostname = fromExtensionPage ? message.hostname : hostnameOf(sender.tab?.url);
      if (!isValidMessageString(hostname) || !isValidMessageString(message.selector)) return undefined;
      if (!fromExtensionPage && sender.tab?.id !== undefined) void logTrouble("hide", { tabId: sender.tab.id, hostname }, { selector: message.selector.slice(0, 300) });
      return addCustomCosmeticRule(hostname, message.selector).then(() => undefined);
    }

    case "save-grayscale-rule": {
      const hostname = fromExtensionPage ? message.hostname : hostnameOf(sender.tab?.url);
      if (!isValidMessageString(hostname) || !isValidMessageString(message.selector)) return undefined;
      return addGrayscaleRule(hostname, message.selector).then(() => undefined);
    }

    case "remove-cosmetic-rule": {
      // From a page (the picker's Undo): only that page's own site.
      const hostname = fromExtensionPage ? message.hostname : hostnameOf(sender.tab?.url);
      if (!isValidMessageString(hostname) || !isValidMessageString(message.selector)) return undefined;
      return removeCustomCosmeticRule(hostname, message.selector).then(() => undefined);
    }

    case "remove-grayscale-rule": {
      if (!isValidMessageString(message.hostname) || !isValidMessageString(message.selector)) return undefined;
      return removeGrayscaleRule(message.hostname, message.selector).then(() => undefined);
    }

    case "add-custom-domain": {
      // Returns { ok: false } rather than `undefined` on rejection -- a
      // silent `undefined` here used to look identical to a successful add
      // from the caller's side, clearing the input as if the domain had
      // been saved when it never was.
      if (!isSiteHostname(message.hostname)) return Promise.resolve({ ok: false });
      if (message.field !== "customBlockedDomains" && message.field !== "customAllowedDomains") {
        return Promise.resolve({ ok: false });
      }
      const add = message.field === "customBlockedDomains" ? addCustomBlockedDomain : addCustomAllowedDomain;
      return add(message.hostname).then(() => ({ ok: true }));
    }

    case "remove-custom-domain": {
      if (!isValidMessageString(message.hostname)) return undefined;
      if (message.field !== "customBlockedDomains" && message.field !== "customAllowedDomains") return undefined;
      const remove = message.field === "customBlockedDomains" ? removeCustomBlockedDomain : removeCustomAllowedDomain;
      return remove(message.hostname).then(() => undefined);
    }

    case "import-custom-rules": {
      // Reject the whole message on any shape mismatch, no partial-trust --
      // same posture as "record-custom-rule-match"'s isHostnameSelectorHits
      // check. shared/filterListImport.ts already only ever produces
      // bounded, safe output, but the message boundary is untrusted
      // regardless of which code produced the payload on the other side.
      if (!isBoundedStringArray(message.blockedDomains)) return undefined;
      if (!isBoundedStringArray(message.allowedDomains)) return undefined;
      if (!isSelectorMap(message.cosmeticRules)) return undefined;
      return importCustomRules(message);
    }

    // options.ts's own toggles/presets patch settings through this rather
    // than importing setSettings directly -- see SETTINGS_PATCH_ALLOWED_FIELDS'
    // own comment in types.ts for why pickAllowedSettingsPatch doesn't just
    // trust message.patch as-is.
    case "set-settings-patch": {
      return setSettings(pickAllowedSettingsPatch(message.patch)).then(() => undefined);
    }

    case "get-cosmetic-generics": {
      // hostname/hashes come from the DOM surveyor in a content script the
      // TS types trust, but the listener validates the boundary itself --
      // same stance as every other case here.
      const genericsHost = fromExtensionPage ? message.hostname : senderHostname(sender);
      if (!isValidMessageString(genericsHost) || !Array.isArray(message.hashes)) return undefined;
      const hashes = message.hashes.filter((h): h is string => typeof h === "string" && h.length > 0 && h.length <= 16);
      if (hashes.length === 0) return Promise.resolve({ selectors: [] });
      return (async () => {
        const { selectors } = await cosmeticGenericsFor(genericsHost, hashes);
        // Inject worker-side, same user-origin stylesheet path as the
        // up-front CSS. The selectors are still returned so the surveyor
        // knows the batch was productive (its self-disable counter).
        if (sender.tab?.id !== undefined) {
          void injectGenericSelectors(sender.tab.id, sender.frameId ?? 0, selectors);
        }
        // Top frame only: the next page load on this site gets them in the
        // commit-time stylesheet, before first paint (genericSelectorCache.ts).
        if ((sender.frameId ?? 0) === 0) void rememberGenericSelectors(genericsHost, selectors);
        return { selectors };
      })();
    }

    case "get-procedural-rules": {
      const proceduralHost = fromExtensionPage ? message.hostname : senderHostname(sender);
      if (!isValidMessageString(proceduralHost)) return undefined;
      return proceduralRulesFor(proceduralHost);
    }

    case "get-fingerprint-seed": {
      return (async (): Promise<FingerprintSeedResponse> => {
        const baseSeed = message.session ? await getOrCreateSessionFingerprintSeed() : await getOrCreateFingerprintSeed();
        // sender.tab.url, not the requesting frame's own location -- see
        // scopeFingerprintSeedToSite's own comment on why a third-party
        // iframe must get the *embedding* site's scope, not its own domain.
        return {
          seed: scopeFingerprintSeedToSite(baseSeed, hostnameOf(sender.tab?.url)),
          blobWorkers: await blobWorkersAllowed(sender.tab?.id, sender.frameId, sender.url),
        };
      })();
    }

    case "get-report-context": {
      return (async (): Promise<ReportContextResponse> => {
        const tab = sender.tab ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0];
        const settings = await getEffectiveSettings();
        const manifest = await loadRulesetManifest();
        const lists = summarizeFilterLists(manifest);
        const state = effectiveFilterGroupState(settings.enabled, settings.filterGroups, lists.map((l) => l.group));
        return {
          hostname: hostnameOf(tab?.url),
          enabledFilterGroups: lists.filter((l) => state[l.group]).map((l) => l.name),
          blockedHosts: typeof message.tabId === "number" ? topBlockedHosts(getBlockedHosts(message.tabId)) : [],
        };
      })();
    }

    case "export-settings": {
      // Deliberately getSettings() (raw), never getEffectiveSettings() -- an
      // org's managed-policy-forced values must never be exported as if
      // they were the user's own preference (see settingsPortability.ts).
      return (async () => exportSettings(await getSettings()))();
    }

    case "import-settings": {
      return (async (): Promise<ImportSettingsResponse> => {
        const patch = validateImportedSettings(message.payload);
        if (patch === null) return { ok: false };
        await setSettings(patch);
        return { ok: true };
      })();
    }

    case "get-ui-notices": {
      return (async (): Promise<PopupUiNotices> => getPopupUiNotices())();
    }

    case "dismiss-update-notice": {
      return dismissUpdateNotice();
    }

    case "dismiss-onboarding": {
      return dismissOnboarding();
    }

    case "get-log-entries": {
      return (async (): Promise<LogEntriesResponse> => {
        // Diagnostics is an extension page with no page of its own -- same
        // "which normal web page is this actually about" problem the
        // Trackers/Filter-Lists tabs solve with resolveNormalTabId, not the
        // diagnostics tab's own chrome-extension:// URL (sender.tab, used
        // here previously, pointed at the diagnostics tab itself).
        const tabId = await resolveNormalTabId();
        const tab = tabId === null ? undefined : await browser.tabs.get(tabId).catch(() => undefined);
        const hostname = hostnameOf(tab?.url);
        const settings = await getEffectiveSettings();
        const fired = tabId === null ? {} : getFired(tabId);
        const heuristics: LogEntriesResponse["heuristics"] = HEURISTIC_DEFS.map((def) => ({
          id: def.id,
          on: Boolean(settings[def.settingKey]),
          appliesHere: hostname ? heuristicAppliesTo(def.id, hostname) : false,
          fired: fired[def.id] ?? null,
        }));
        return {
          supported: isLoggerSupported(),
          hostname,
          blocked: tabId === null ? 0 : combinedTotal(tabId),
          entries: tabId === null ? [] : getLoggedEntries(tabId),
          heuristics,
        };
      })();
    }

    case "get-athena-block-reason": {
      return (async (): Promise<AthenaBlockReasonResponse> => ({
        hostname: sender.tab?.id !== undefined ? getBlockedHostname(sender.tab.id) : null,
      }))();
    }

    case "open-blocked-page": {
      // Only Moat's block page, open in that tab, can ask (and only for the
      // address the worker itself sent the tab there for).
      if (sender.tab?.id === undefined || !sender.url?.startsWith(browser.runtime.getURL("blocked.html"))) return undefined;
      return openBlockedPage(sender.tab.id);
    }

    case "report-athena-override": {
      // Logged, not an instant local unblock -- see warning.ts's own
      // comment and the README's Athena-integration section for why: an
      // org's Athena instance reviewing and re-pushing an updated policy is
      // the actual mechanism that lifts a block, matching Athena's own
      // "a human approves" governing rule rather than a self-service bypass.
      if (typeof message.reason !== "string" || message.reason.length === 0 || message.reason.length > MAX_OVERRIDE_REASON_LENGTH) {
        return undefined;
      }
      if (sender.tab?.id === undefined) return undefined;
      const hostname = getBlockedHostname(sender.tab.id);
      if (!hostname) return undefined;
      return getManagedPolicy().then((policy) =>
        queueSecurityEvent(policy, { category: "override", riskTier: "low", domain: hostname, note: message.reason })
      );
    }

    case "record-usage-signal": {
      const signalHost = fromExtensionPage ? message.hostname : senderHostname(sender);
      if (!isValidMessageString(signalHost)) return undefined;
      if (!(SIGNAL_KEYS as readonly string[]).includes(message.signal)) return undefined;
      const count = clampUsageSignalCount(message.count);
      // Live, per-page-load counter for the Diagnostics page (DR-16) --
      // separate from usageStats.ts's rolling daily history below, which
      // this doesn't replace. Same `count` (searchSlop's real batch size)
      // as the history write just below, so the two never disagree.
      if (sender.tab?.id !== undefined) recordFired(sender.tab.id, message.signal, count);
      return recordSignalEvent(message.signal, signalHost, count).then(() => undefined);
    }

    case "get-filter-list-matches": {
      return (async (): Promise<FilterListMatchesResponse> => {
        const supported = isMatchedRulesSupported();
        const tabId = await resolveNormalTabId();
        if (tabId === null) return { hostname: "", matchesByGroup: {}, supported };
        const tab = await browser.tabs.get(tabId).catch(() => undefined);
        return { hostname: hostnameOf(tab?.url), matchesByGroup: getGroupBreakdown(tabId), supported };
      })();
    }

    case "record-custom-rule-match": {
      if (!isHostnameSelectorHits(message.hideHits) || !isHostnameSelectorHits(message.grayscaleHits)) {
        return undefined;
      }
      const site = senderHostname(sender);
      const hideHits = fromExtensionPage ? message.hideHits : ownSiteHits(message.hideHits, site);
      const grayscaleHits = fromExtensionPage ? message.grayscaleHits : ownSiteHits(message.grayscaleHits, site);
      if (hideHits.length === 0 && grayscaleHits.length === 0) return undefined;
      return recordRuleMatches(hideHits, grayscaleHits).then(() => undefined);
    }

    case "check-for-live-updates": {
      // The page says how it went, so a click never ends in silence.
      return fetchAndApply({ force: true })
        .then(() => getLiveUpdateStatus())
        .then((status) => ({ ok: status?.ok === true }))
        .catch(() => ({ ok: false }));
    }

    case "start-element-picker": {
      return (async (): Promise<StartElementPickerResponse> => {
        const tabId = await resolveNormalTabId();
        if (tabId === null) return { ok: false };
        try {
          const tab = await browser.tabs.get(tabId);
          if (tab.windowId !== undefined) await browser.windows.update(tab.windowId, { focused: true });
          await browser.tabs.update(tabId, { active: true });
        } catch {
          return { ok: false };
        }
        // Same inject-on-demand fallback as popup.ts's "Block an element…"
        // button: element-picker.js only auto-injects on page load, so a
        // tab left open since before the extension was last installed/
        // reloaded has no receiver yet.
        try {
          // Only the picker answers true; anything else means it isn't loaded.
          if ((await browser.tabs.sendMessage(tabId, { type: "start-picker" })) !== true) throw new Error("no picker");
          return { ok: true };
        } catch {
          try {
            await browser.scripting.executeScript({ target: { tabId }, files: ["element-picker.js"] });
            await browser.tabs.sendMessage(tabId, { type: "start-picker" });
            return { ok: true };
          } catch {
            // A restricted page (chrome://, the Web Store) that content
            // scripts can never run on -- nothing more we can do.
            return { ok: false };
          }
        }
      })();
    }

    default:
      return undefined;
  }
}
