// Tells open pages when their settings change, so content scripts don't
// have to listen to storage.onChanged (shared/settingsChanged.ts says why).
import browser from "webextension-polyfill";
import { SETTINGS_CHANGED, changesPageSettings } from "../shared/settingsChanged";

/** Send every frame of every tab the settings-changed message. */
export async function broadcastSettingsChanged(): Promise<void> {
  let tabs: browser.Tabs.Tab[];
  try {
    tabs = await browser.tabs.query({});
  } catch {
    return;
  }
  await Promise.all(
    tabs.map((tab) =>
      tab.id === undefined
        ? undefined
        : browser.tabs.sendMessage(tab.id, SETTINGS_CHANGED).catch(() => {
            // a tab with no content script (a browser page, a store page)
          })
    )
  );
}

export function listenForPageSettingsChanges(): void {
  browser.storage.onChanged.addListener((changes, area) => {
    if (changesPageSettings(changes, area)) void broadcastSettingsChanged();
  });
}
