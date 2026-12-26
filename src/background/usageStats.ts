// storage.local-only rolling usage counters behind the Settings options
// page's new metric rows/sparkline/drawer bars -- never synced, same
// posture as settings.ts's SYNC_STATUS_KEY (a separate key, never folded
// into STORAGE_KEY, so it's excluded from the storage.sync mirror and the
// export/import payload by construction, not by an extra exclusion check).
import browser from "webextension-polyfill";
import {
  EMPTY_STATE,
  ageIntoHistory,
  dayWithout,
  pruneOldDays,
  recordBlockKinds as recordBlockKindsPure,
  recordBlockedTotal as recordBlockedTotalPure,
  recordCompanyMatches as recordCompanyMatchesPure,
  recordPageStop as recordPageStopPure,
  recordPurposes as recordPurposesPure,
  recordSignalEvent as recordSignalEventPure,
  summarize,
  type UsageHistory,
  type UsageStatsState,
} from "../shared/usageStatsState";
import type { BlockKinds, UsageSignal, UsageSummaryResponse } from "../types";
import type { PageStopReason, UsageDay } from "../shared/usageStatsState";
import { siteOf } from "../shared/siteOf";

const USAGE_STATS_KEY = "usageStats";
/** Compacted days older than the 14 kept in USAGE_STATS_KEY. Its own key so
 * the write after every page load doesn't carry it. */
const USAGE_HISTORY_KEY = "usageHistory";

async function readState(): Promise<UsageStatsState> {
  const stored = await browser.storage.local.get(USAGE_STATS_KEY);
  return (stored[USAGE_STATS_KEY] as UsageStatsState | undefined) ?? EMPTY_STATE;
}

async function readHistory(): Promise<UsageHistory> {
  const stored = await browser.storage.local.get(USAGE_HISTORY_KEY);
  return (stored[USAGE_HISTORY_KEY] as UsageHistory | undefined) ?? {};
}

// Same single-file-queue reasoning as settings.ts's `pending`: a rapid
// sequence of block events (a page load's dynamic catch plus its static
// breakdown, a content script's signal message landing moments later) each
// reading their own separately-fetched "current state" would race and the
// slower write would silently discard the faster one's already-applied
// change.
let pending: Promise<unknown> = Promise.resolve();

// A page load records several things a moment apart (its total, kinds,
// companies, purposes, then the late re-read). They're collected and
// written together once things go quiet, one storage write instead of four
// to eight per page. The worker lives far longer than this delay.
const FLUSH_DELAY_MS = 2000;
let queued: { updater: (current: UsageStatsState, when: number) => UsageStatsState; when: number }[] = [];
let waiters: { resolve: () => void; reject: (error: unknown) => void }[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function mutate(updater: (current: UsageStatsState, when: number) => UsageStatsState): Promise<void> {
  queued.push({ updater, when: Date.now() });
  const done = new Promise<void>((resolve, reject) => waiters.push({ resolve, reject }));
  flushTimer ??= setTimeout(() => void flushUsageStats().catch(() => {}), FLUSH_DELAY_MS);
  return done;
}

/** Writes every queued update now, in one read and one write. Exported for
 * getUsageSummary and tests. */
export function flushUsageStats(): Promise<void> {
  if (flushTimer !== null) clearTimeout(flushTimer);
  flushTimer = null;
  const batch = queued;
  const batchWaiters = waiters;
  queued = [];
  waiters = [];
  const result = pending.then(async () => {
    if (batch.length === 0) return;
    const current = await readState();
    let next = current;
    for (const { updater, when } of batch) {
      const updated = updater(next, when);
      const pruned = pruneOldDays(updated, when);
      // A day about to be pruned goes into the long history first (about once a day).
      if (pruned !== updated) {
        const history = await readHistory();
        const aged = ageIntoHistory(updated, history, when);
        if (aged !== history) await browser.storage.local.set({ [USAGE_HISTORY_KEY]: aged });
      }
      next = pruned;
    }
    if (next !== current) await browser.storage.local.set({ [USAGE_STATS_KEY]: next });
  });
  pending = result.catch(() => {});
  result.then(
    () => batchWaiters.forEach((w) => w.resolve()),
    (error: unknown) => batchWaiters.forEach((w) => w.reject(error))
  );
  return result;
}

export function recordBlockedTotal(hostname: string, count: number): Promise<void> {
  return mutate((state, when) => recordBlockedTotalPure(state, hostname, count, when));
}

export function recordBlockKinds(kinds: Partial<BlockKinds>, hostname?: string): Promise<void> {
  return mutate((state, when) => recordBlockKindsPure(state, kinds, when, hostname));
}

export function recordCompanyMatches(hostname: string, companyBreakdown: Record<string, number>): Promise<void> {
  return mutate((state, when) => recordCompanyMatchesPure(state, hostname, companyBreakdown, when));
}

export function recordPurposes(purposes: Record<string, number>): Promise<void> {
  return mutate((state, when) => recordPurposesPure(state, purposes, when));
}

export function recordPageStop(hostname: string, reason?: PageStopReason): Promise<void> {
  return mutate((state, when) => recordPageStopPure(state, hostname, when, reason));
}

export function recordSignalEvent(signal: UsageSignal, hostname: string, count = 1): Promise<void> {
  return mutate((state, when) => recordSignalEventPure(state, signal, hostname, count, when));
}

/** Private (privateVisits.ts): drops everything that names this site. */
export async function forgetSiteStats(site: string): Promise<void> {
  const gone = (hostname: string) => siteOf(hostname) === site;
  const clean = (days: Record<string, UsageDay>) => Object.fromEntries(Object.entries(days).map(([date, day]) => [date, dayWithout(day, gone)]));
  const done = mutate((state) => !JSON.stringify(state).includes(site) ? state : ({ ...state, days: clean(state.days), ...(state.pageStops ? { pageStops: state.pageStops.filter((stop) => !gone(stop.hostname)) } : {}) }));
  await flushUsageStats();
  await done;
  const result = pending.then(async () => {
    const history = await readHistory();
    if (JSON.stringify(history).includes(site)) await browser.storage.local.set({ [USAGE_HISTORY_KEY]: clean(history) });
  });
  pending = result.catch(() => {});
  await result;
}

/** `range`: days the totals and lists cover, ending today (7, 14 or 30). */
export async function getUsageSummary(range = 7): Promise<UsageSummaryResponse> {
  await flushUsageStats().catch(() => {});
  const [state, history] = await Promise.all([readState(), range > 7 ? readHistory() : Promise.resolve({})]);
  return summarize(state, Date.now(), range, history);
}
