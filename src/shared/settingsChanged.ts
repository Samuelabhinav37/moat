// How an open page learns that its settings changed.
//
// Content scripts used to listen to storage.onChanged themselves. Chrome
// sends that event, with the old and the new value of every key written, to
// every frame of every tab that listens, whatever key it cares about. The
// worker writes usageStats after every page load and the live lists every
// few hours, a megabyte or more each time for someone who browses a lot, so
// each page load anywhere made every open frame copy and parse megabytes it
// then ignored (measured in Chrome 160, 8 tabs with 6 frames each: page
// processes went from 1% CPU to 170% and grew from 0.7 to 1.8 GB while
// usageStats was written once a second). Now the worker watches storage
// alone and sends open pages this small message when something they read
// changed (background/settingsBroadcast.ts).
import browser from "webextension-polyfill";
import { STORAGE_KEY } from "../types";
import { SITE_EXCEPTIONS_KEY } from "./siteExceptions";

export interface SettingsChangedMessage {
  type: "settings-changed";
}

export const SETTINGS_CHANGED: SettingsChangedMessage = { type: "settings-changed" };

/** Whether a storage change touches what content scripts read: the
 * settings, the live site exceptions, or an admin's policy. */
export function changesPageSettings(changes: Record<string, unknown>, area: string): boolean {
  return area === "managed" || (area === "local" && (STORAGE_KEY in changes || SITE_EXCEPTIONS_KEY in changes));
}

/** Call `listener` whenever the worker says the page's settings changed. */
export function onSettingsChanged(listener: () => void): void {
  browser.runtime.onMessage.addListener((message: unknown) => {
    if ((message as SettingsChangedMessage | null)?.type === "settings-changed") listener();
  });
}
