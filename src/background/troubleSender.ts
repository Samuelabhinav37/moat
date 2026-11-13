// Sends the trouble log (troubleLog.ts) to Moat's report service, only while
// Settings.shareTrouble is "always" (the person chose it, in the popup or
// Settings). A few minutes after a new moment, in batches of up to 50.
// Also keeps the uninstall page's address pointing at the latest trouble,
// so "why did you leave" arrives already answered.
import browser from "webextension-polyfill";
import { REPORT_ENDPOINT } from "../shared/reportEndpoint";
import { TROUBLE_BATCH_VERSION, toSent, unsent, type SentEntry, type TroubleBatch } from "../shared/troubleSignal";
import { goodbyeUrl } from "../shared/siteUrls";
import { getEffectiveSettings } from "./settings";
import { readLog, setAfterTrouble } from "./troubleLog";

const SEND_ALARM = "moat-trouble-send";
const SEND_DELAY_MIN = 5;
const SENT_AT_KEY = "troubleSentAt";
export const SENT_KEY = "troubleSent";
const SENT_SHOWN = 50;
const GOODBYE_TROUBLE_MS = 7 * 86_400_000;

function browserName(): string {
  const chrome = /Chrome\/(\d+)/.exec(navigator.userAgent);
  const firefox = /Firefox\/(\d+)/.exec(navigator.userAgent);
  return firefox ? `Firefox ${firefox[1]}` : chrome ? `Chrome ${chrome[1]}` : "other";
}

/** Called after each new moment: sends in a few minutes, if allowed. */
export async function afterTrouble(): Promise<void> {
  try {
    const settings = await getEffectiveSettings();
    await updateUninstallUrl(settings.shareTrouble);
    if (settings.shareTrouble !== "always" || !REPORT_ENDPOINT) return;
    if (!(await browser.alarms.get(SEND_ALARM))) await browser.alarms.create(SEND_ALARM, { delayInMinutes: SEND_DELAY_MIN });
  } catch {
    // No alarms here (tests) or storage unavailable: next moment tries again.
  }
}


export async function sendTrouble(now = Date.now()): Promise<number> {
  const settings = await getEffectiveSettings();
  if (settings.shareTrouble !== "always" || !REPORT_ENDPOINT) return 0;
  const stored = await browser.storage.local.get([SENT_AT_KEY, SENT_KEY]);
  const pending = unsent(await readLog(), stored[SENT_AT_KEY] as number | undefined, now);
  if (!pending.length) return 0;
  const batch: TroubleBatch = { v: TROUBLE_BATCH_VERSION, moatVersion: browser.runtime.getManifest().version, browser: browserName(), entries: pending.map(toSent) };
  const response = await fetch(`${REPORT_ENDPOINT}/signals`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-moat-report": "1" },
    body: JSON.stringify(batch),
  });
  if (!response.ok) throw new Error(`signals ${response.status}`);
  const shown = [...((stored[SENT_KEY] as (SentEntry & { sentAt: number })[] | undefined) ?? []), ...batch.entries.map((e) => ({ ...e, sentAt: now }))].slice(-SENT_SHOWN);
  await browser.storage.local.set({ [SENT_AT_KEY]: pending[pending.length - 1]!.at, [SENT_KEY]: shown });
  return pending.length;
}

/** The goodbye page's address, with the latest trouble while sharing is on. */
async function updateUninstallUrl(share: string): Promise<void> {
  const version = browser.runtime.getManifest().version;
  let url = goodbyeUrl(version);
  if (share === "always") {
    const last = (await readLog()).at(-1);
    if (last && Date.now() - last.at < GOODBYE_TROUBLE_MS) {
      const why = last.signal === "hide" || last.signal === "popup-closed" ? "missed-ads" : last.slow ? "slow" : "broke-sites";
      url += `&site=${encodeURIComponent(last.site)}&why=${why}`;
    }
  }
  await browser.runtime.setUninstallURL(url);
}

export function initTroubleSender(): void {
  setAfterTrouble(() => void afterTrouble());
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name !== SEND_ALARM) return;
    // A failed send keeps its entries and tries again in an hour.
    void sendTrouble().catch(() => browser.alarms.create(SEND_ALARM, { delayInMinutes: 60 }));
  });
}
