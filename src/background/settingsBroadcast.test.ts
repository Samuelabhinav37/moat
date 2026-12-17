import { beforeEach, describe, expect, it, vi } from "vitest";

const sendMessage = vi.fn(async (_tabId: number, _message: unknown) => {});
const query = vi.fn(async () => [{ id: 1 }, { id: 2 }, {}]);
let onChanged: ((changes: Record<string, unknown>, area: string) => void) | null = null;

vi.mock("webextension-polyfill", () => ({
  default: {
    tabs: { query: () => query(), sendMessage: (id: number, m: unknown) => sendMessage(id, m) },
    storage: { onChanged: { addListener: (fn: typeof onChanged) => (onChanged = fn) } },
  },
}));

import { broadcastSettingsChanged, listenForPageSettingsChanges } from "./settingsBroadcast";
import { changesPageSettings } from "../shared/settingsChanged";

beforeEach(() => {
  sendMessage.mockClear();
  query.mockClear();
});

describe("changesPageSettings", () => {
  it("is the settings, the live site exceptions and an admin's policy", () => {
    expect(changesPageSettings({ settings: {} }, "local")).toBe(true);
    expect(changesPageSettings({ liveSiteExceptions: {} }, "local")).toBe(true);
    expect(changesPageSettings({}, "managed")).toBe(true);
  });

  it("is not usage stats, live lists or session data", () => {
    expect(changesPageSettings({ usageStats: {} }, "local")).toBe(false);
    expect(changesPageSettings({ liveSecurityDomains: {} }, "local")).toBe(false);
    expect(changesPageSettings({ settings: {} }, "session")).toBe(false);
  });
});

it("tells every tab, and only when a page's settings changed", async () => {
  listenForPageSettingsChanges();
  onChanged!({ usageStats: {} }, "local");
  await Promise.resolve();
  expect(query).not.toHaveBeenCalled();

  onChanged!({ settings: {} }, "local");
  await vi.waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(2));
  expect(sendMessage).toHaveBeenCalledWith(1, { type: "settings-changed" });
  expect(sendMessage).toHaveBeenCalledWith(2, { type: "settings-changed" });
});

it("doesn't fail on a tab with no content script", async () => {
  sendMessage.mockRejectedValueOnce(new Error("Receiving end does not exist."));
  await expect(broadcastSettingsChanged()).resolves.toBeUndefined();
  expect(sendMessage).toHaveBeenCalledTimes(2);
});
