// Test-only. A webextension-polyfill-shaped mock, comprehensive enough to
// load the real options.ts/popup.ts against a real DOM in jsdom (see
// options.render.test.ts / popup.render.test.ts) -- adapted from the ad-hoc
// mock built by hand to find the v0.11.89 bugs, now a permanent fixture so
// that class of bug gets caught by `npm test` instead of a manual pass.
// Nothing in src/ imports this outside those two test files; it's never
// bundled into a real entry point.
import { DEFAULT_SETTINGS, type Settings } from "../types";

function callbackOrPromise<T>(result: T) {
  return (...args: unknown[]) => {
    const callback = args[args.length - 1];
    if (typeof callback === "function") (callback as (v: T) => void)(result);
    return Promise.resolve(result);
  };
}

export interface MockBrowserOptions {
  /** The page has a fake sign-in Moat blocked (content/signInCheck.ts). */
  signInBlocked?: boolean;
  /** Overrides layered onto DEFAULT_SETTINGS -- deliberately includes
   * perSiteOverrides/customCosmeticRules/etc. by default so both pages
   * render their fuller, more representative states, not an empty one. */
  settings?: Partial<Settings>;
  hostname?: string;
  /** Whether Moat is paused on `hostname` when the popup opens. */
  siteDisabled?: boolean;
  /** Lists the browser had no room for, as get-status reports them. */
  droppedFilterGroups?: string[];
  /** Extra storage.local entries, e.g. a failed liveUpdateStatus. */
  storage?: Record<string, unknown>;
}

/** A realistic, non-empty settings/usage fixture -- rendering an empty state
 * would hide most of the DOM this check needs to walk (empty lists render no
 * text at all, so they can't be invisible). */
export function createMockBrowser(options: MockBrowserOptions = {}) {
  /** URLs opened with tabs.create, oldest first. */
  const createdTabs: string[] = [];
  /** Every runtime.sendMessage, oldest first. */
  const sentMessages: Record<string, unknown>[] = [];
  /** Tab ids passed to tabs.reload, oldest first. */
  const reloadedTabs: number[] = [];
  /** Messages sent to a page with tabs.sendMessage, oldest first. */
  const pageMessages: string[] = [];
  const hostname = options.hostname ?? "example.com";
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    enabled: true,
    fingerprintResistance: true,
    cookieBannerAutoReject: true,
    hideSeoSpamResults: true,
    blockThirdPartyCookies: true,
    grayscaleUnblockableAds: true,
    disabledSites: ["paused.example"],
    customCosmeticRules: { [hostname]: [".ad-slot"] },
    customGrayscaleRules: { [hostname]: [".video-ad"] },
    perSiteOverrides: { [hostname]: { hideSeoSpamResults: false } },
    ...options.settings,
  };

  const storageLocalData: Record<string, unknown> = {
    settings,
    usageStats: {
      days: {
        "2026-01-01": {
          date: "2026-01-01",
          total: 120,
          hostnames: [hostname],
          signals: { fingerprint: { count: 3, hostnames: [hostname] } },
          companies: { "Google LLC": { count: 5, hostnames: [hostname] } },
        },
      },
    },
    customRuleStats: {
      [`hide:${hostname}:.ad-slot`]: { hitCount: 12, lastMatchedAt: Date.now(), createdAt: Date.now() },
    },
    filterGroupStatus: { ok: true, availableStaticRuleCount: 40000 },
    liveUpdateStatus: { ok: true, timestamp: Date.now(), domainCount: 465 },
    syncStatus: null,
    ...options.storage,
  };

  const sendMessageHandlers: Record<string, (msg: Record<string, unknown>) => unknown> = {
    "check-for-live-updates": () => undefined,
    "get-status": () => ({
      hostname,
      siteDisabled: options.siteDisabled ?? false,
      enabled: true,
      blockedOnTab: 12,
      unsorted: 4,
      breakdown: { ads: 5, trackers: 2, popups: 1 },
      companyBreakdown: { "Google LLC": 5 },
      droppedFilterGroups: options.droppedFilterGroups ?? [],
      darkMode: settings.darkMode,
      private: false,
    }),
    "get-ui-notices": () => ({ showOnboarding: false, updateAvailable: false, updateVersion: "" }),
    // A representative mix of all three heuristic-row states (DR-16) plus
    // one out-of-scope heuristic, so a render test can exercise fired/
    // silent/off/excluded in one pass -- see logger.render.test.ts.
    "get-log-entries": () => ({
      supported: true,
      hostname,
      entries: [
        { timestamp: Date.now(), url: `https://${hostname}/track.js`, method: "GET", type: "script", ruleId: 100, rulesetId: "ads" },
      ],
      heuristics: [
        { id: "fingerprint", on: true, appliesHere: true, fired: { count: 2, lastFiredAt: Date.now() } },
        { id: "cookieBannerReject", on: true, appliesHere: true, fired: null },
        { id: "grayscaleAds", on: true, appliesHere: false, fired: null },
        { id: "feedAdRemoval", on: false, appliesHere: true, fired: null },
        { id: "searchSlop", on: false, appliesHere: false, fired: null },
        { id: "cnameUncloak", on: true, appliesHere: true, fired: { count: 1, lastFiredAt: Date.now() } },
      ],
    }),
    // Same idea as import-custom-rules below: the options page's own writes
    // land on the shared settings object, so a later render sees them.
    "set-settings-patch": (msg) => {
      Object.assign(settings, msg.patch as Partial<Settings>);
      return undefined;
    },
    // Like background/settings.ts's setPerSiteOverride: null clears the key,
    // and a site left with nothing is dropped.
    "set-per-site-override": (msg) => {
      const host = msg.hostname as string;
      const key = msg.key as keyof Settings["perSiteOverrides"][string];
      const site = { ...(settings.perSiteOverrides[host] ?? {}) };
      if (msg.value === null) delete site[key];
      else site[key] = msg.value as boolean;
      if (Object.keys(site).length) settings.perSiteOverrides[host] = site;
      else delete settings.perSiteOverrides[host];
      return undefined;
    },
  };

  const browser = {
    runtime: {
      id: "mock-extension-id",
      getManifest: () => ({ version: "0.0.0-test" }),
      getURL: (path: string) => path,
      sendMessage: (msg: Record<string, unknown>) => {
        sentMessages.push(msg);
        return Promise.resolve(sendMessageHandlers[msg.type as string]?.(msg));
      },
      onMessage: { addListener() {}, removeListener() {} },
      onInstalled: { addListener() {} },
      openOptionsPage: () => {},
    },
    storage: {
      local: {
        get: (keys: unknown) => {
          const result: Record<string, unknown> = {};
          if (typeof keys === "string") result[keys] = storageLocalData[keys];
          else if (Array.isArray(keys)) for (const k of keys) result[k] = storageLocalData[k];
          else if (keys && typeof keys === "object") for (const k of Object.keys(keys)) result[k] = storageLocalData[k];
          else Object.assign(result, storageLocalData);
          return Promise.resolve(result);
        },
        set: (items: Record<string, unknown>) => {
          Object.assign(storageLocalData, items);
          return Promise.resolve();
        },
        remove: (keys: string | string[]) => {
          for (const k of typeof keys === "string" ? [keys] : keys) delete storageLocalData[k];
          return Promise.resolve();
        },
      },
      sync: { get: callbackOrPromise({}), set: callbackOrPromise(undefined) },
      session: { get: callbackOrPromise({}), set: callbackOrPromise(undefined) },
      managed: { get: callbackOrPromise({}) },
      onChanged: { addListener() {} },
    },
    tabs: {
      query: () => Promise.resolve([{ id: 1, url: `https://${hostname}/`, active: true }]),
      create: (opts: { url: string }) => {
        createdTabs.push(opts.url);
        return Promise.resolve({ id: 2, url: opts.url });
      },
      reload: (tabId: number) => {
        reloadedTabs.push(tabId);
        return Promise.resolve();
      },
      sendMessage: (_tabId: number, message: { type: string }) => {
        pageMessages.push(message.type);
        return Promise.resolve(options.signInBlocked ? true : undefined);
      },
    },
    alarms: {
      create() {},
      onAlarm: { addListener() {} },
      get: callbackOrPromise(undefined),
      clear: callbackOrPromise(true),
    },
    privacy: {
      network: { webRTCIPHandlingPolicy: { set: callbackOrPromise(undefined), get: callbackOrPromise({ value: "default" }) } },
      websites: { thirdPartyCookiesAllowed: { set: callbackOrPromise(undefined), get: callbackOrPromise({ value: true }) } },
    },
    permissions: { contains: callbackOrPromise(false), request: callbackOrPromise(false) },
    declarativeNetRequest: {
      updateDynamicRules: callbackOrPromise(undefined),
      getDynamicRules: callbackOrPromise([]),
      updateEnabledRulesets: callbackOrPromise(undefined),
      getEnabledRulesets: callbackOrPromise([]),
      getMatchedRules: callbackOrPromise({ rulesMatchedInfo: [] }),
    },
    scripting: {
      registerContentScripts: callbackOrPromise(undefined),
      unregisterContentScripts: callbackOrPromise(undefined),
      getRegisteredContentScripts: callbackOrPromise([]),
    },
    webNavigation: {
      onCommitted: { addListener() {} },
      onBeforeNavigate: { addListener() {} },
      onCompleted: { addListener() {} },
      onCreatedNavigationTarget: { addListener() {} },
    },
    // Deliberately always "", forcing every getMessageOrFallback() call onto
    // its fallback string -- this is what actually caught the v0.11.89 raw-
    // settings-key-name bug, and is a stricter check than a real install
    // (which has real _locales strings) would ever exercise.
    i18n: { getMessage: () => "", getUILanguage: () => "en" },
  };

  return { browser, storageLocalData, createdTabs, sentMessages, reloadedTabs, pageMessages };
}
