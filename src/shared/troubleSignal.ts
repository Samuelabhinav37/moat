// What Moat sends when the person chose "Always send" (Settings.shareTrouble):
// the trouble log's entries (troubleState.ts) since the last send. A site's
// name and the hosts Moat blocked there, never an address, a path or an ID.
// The report service (report-worker/) checks the same shape.
import { TROUBLE_SIGNALS, MAX_BLOCKED_HOSTS, type TroubleEntry, type TroubleSignal } from "./troubleState";

export const TROUBLE_BATCH_VERSION = 1;
export const MAX_BATCH_ENTRIES = 50;
const MAX_SELECTOR = 300;
const HOSTNAME = /^(?=.{1,253}$)(?!-)[a-z0-9-]{1,63}(?:\.(?!-)[a-z0-9-]{1,63})+$/;
const VERSION = /^\d+(?:\.\d+){1,3}$/;

export interface SentEntry {
  site: string;
  signal: TroubleSignal;
  step?: number;
  slow?: true;
  blocked: string[];
  selector?: string;
  popupHost?: string;
}

export interface TroubleBatch {
  v: typeof TROUBLE_BATCH_VERSION;
  moatVersion: string;
  /** e.g. "Chrome 157". */
  browser: string;
  entries: SentEntry[];
}

const isHost = (value: unknown): value is string => typeof value === "string" && HOSTNAME.test(value);

/** The log entry as it's sent: only these fields, only valid hosts. */
export function toSent(entry: TroubleEntry): SentEntry {
  return {
    site: entry.site,
    signal: entry.signal,
    ...(entry.step ? { step: entry.step } : {}),
    ...(entry.slow ? { slow: true as const } : {}),
    blocked: entry.blocked.filter(isHost).slice(0, MAX_BLOCKED_HOSTS),
    ...(entry.selector ? { selector: entry.selector.slice(0, MAX_SELECTOR) } : {}),
    ...(entry.popupHost && isHost(entry.popupHost) ? { popupHost: entry.popupHost } : {}),
  };
}

export function validateTroubleBatch(input: unknown): { ok: true; batch: TroubleBatch } | { ok: false; error: string } {
  if (typeof input !== "object" || input === null) return { ok: false, error: "shape" };
  const b = input as Record<string, unknown>;
  if (b.v !== TROUBLE_BATCH_VERSION) return { ok: false, error: "version" };
  if (typeof b.moatVersion !== "string" || !VERSION.test(b.moatVersion)) return { ok: false, error: "moatVersion" };
  if (typeof b.browser !== "string" || b.browser.length > 40) return { ok: false, error: "browser" };
  if (!Array.isArray(b.entries) || b.entries.length === 0 || b.entries.length > MAX_BATCH_ENTRIES) return { ok: false, error: "entries" };
  const entries: SentEntry[] = [];
  for (const raw of b.entries as unknown[]) {
    if (typeof raw !== "object" || raw === null) return { ok: false, error: "entry" };
    const e = raw as Record<string, unknown>;
    if (!isHost(e.site) || !TROUBLE_SIGNALS.includes(e.signal as TroubleSignal)) return { ok: false, error: "entry" };
    if (!Array.isArray(e.blocked) || e.blocked.length > MAX_BLOCKED_HOSTS || !e.blocked.every(isHost)) return { ok: false, error: "blocked" };
    if (e.step !== undefined && (typeof e.step !== "number" || !Number.isInteger(e.step) || e.step < 1 || e.step > 4)) return { ok: false, error: "step" };
    if (e.slow !== undefined && e.slow !== true) return { ok: false, error: "slow" };
    if (e.selector !== undefined && (typeof e.selector !== "string" || e.selector.length > MAX_SELECTOR)) return { ok: false, error: "selector" };
    if (e.popupHost !== undefined && !isHost(e.popupHost)) return { ok: false, error: "popupHost" };
    entries.push(toSent({ site: e.site, signal: e.signal as TroubleSignal, at: 0, v: "", blocked: e.blocked as string[], step: e.step as number | undefined, slow: e.slow as boolean | undefined, selector: e.selector as string | undefined, popupHost: e.popupHost as string | undefined }));
  }
  return { ok: true, batch: { v: TROUBLE_BATCH_VERSION, moatVersion: b.moatVersion, browser: b.browser, entries } };
}

/** On the first send, the moment that prompted "Always send" goes too, nothing older. */
const FIRST_SEND_LOOKBACK_MS = 30 * 60_000;

/** Entries not sent yet, oldest first, up to one batch. */
export function unsent(log: readonly TroubleEntry[], sentAt: number | undefined, now: number): TroubleEntry[] {
  const since = sentAt ?? now - FIRST_SEND_LOOKBACK_MS;
  return log.filter((e) => e.at > since).slice(0, MAX_BATCH_ENTRIES);
}
