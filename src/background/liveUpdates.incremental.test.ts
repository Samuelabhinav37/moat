import { beforeEach, describe, expect, it, vi } from "vitest";

// What an installed copy downloads hour after hour: a small signed index,
// then only the files that changed, and for the big security list only the
// changes. The signature itself is covered in liveUpdates.fetch.test.ts.
const storage: Record<string, unknown> = {};
vi.mock("webextension-polyfill", () => ({
  default: {
    runtime: { getManifest: () => ({ version: extensionVersion }) },
    storage: {
      local: {
        get: async (key: string) => ({ [key]: structuredClone(storage[key]) }),
        set: async (items: Record<string, unknown>) => void Object.assign(storage, structuredClone(items)),
      },
    },
    declarativeNetRequest: { updateDynamicRules: async () => {}, getEnabledRulesets: async () => [] },
  },
}));
vi.mock("./popupGuard", () => ({ addLiveRedirectDomains: async () => {} }));
vi.mock("./settings", () => ({ reapplySettings: async () => {} }));
vi.mock("./rulesetManifestLoader", () => ({ loadRulesetManifest: async () => [] }));
vi.mock("./liveSignature", () => ({ verifyLiveManifest: async () => "valid", isManifestTrusted: () => true }));

import { diffSecurityGroups } from "../shared/liveSecurity";
import { fetchAndApply, getLiveUpdateStatus, initLiveUpdates, sha256Hex } from "./liveUpdates";

let extensionVersion = "1.0.0";
let sequence = 1;
let files: Record<string, string>;
let fetched: string[];
let broken: string | null;

type Groups = Record<string, string[]>;
const BASE: Groups = { "phishing-urls": ["a.example", "b.example", "c.example"], scam: ["s.example"] };
const full = (groups: Groups): string => JSON.stringify({ format: 1, generated: "", groups });

function publish(base: Groups, now: Groups): void {
  files["security-domains.json"] = full(now);
  files["security-base.json"] = full(base);
  files["security-changes.json"] = JSON.stringify({ format: 1, generated: "", ...diffSecurityGroups(base, now) });
}

/** One hourly check, an hour after the last one. */
async function hourly(): Promise<string[]> {
  const status = storage.liveUpdateStatus as { timestamp: number } | undefined;
  if (status) status.timestamp -= 60 * 60 * 1000;
  fetched = [];
  await fetchAndApply();
  return fetched.filter((name) => !name.startsWith("manifest"));
}

beforeEach(() => {
  for (const key of Object.keys(storage)) delete storage[key];
  extensionVersion = "1.0.0";
  broken = null;
  files = { "redirect-domains.json": "[]", "quick-fixes.json": "[]", "cosmetic-fixes.json": "{}", "youtube-quick-fixes.json": "{}" };
  publish(BASE, BASE);
  vi.stubGlobal("fetch", async (url: string) => {
    const name = url.slice(url.lastIndexOf("/") + 1);
    fetched.push(name);
    if (name === broken) return new Response(null, { status: 503 });
    if (name === "manifest.json.sig") return new Response("sig");
    if (name === "manifest.json") {
      const hashes: Record<string, string> = {};
      for (const [file, body] of Object.entries(files)) hashes[file] = await sha256Hex(new TextEncoder().encode(body).buffer as ArrayBuffer);
      return new Response(JSON.stringify({ sequence: sequence++, generated: new Date().toISOString(), files: hashes }));
    }
    return new Response(files[name] ?? null, { status: files[name] === undefined ? 404 : 200 });
  });
});

describe("hourly list updates", () => {
  it("downloads nothing but the index when nothing changed", async () => {
    await hourly();
    expect(await hourly()).toEqual([]);
    expect((await getLiveUpdateStatus())?.securityDomainCount).toBe(4);
  });

  it("gets a new phishing site from the changes file alone, never the full list again", async () => {
    expect(await hourly()).toContain("security-base.json");
    const now = { "phishing-urls": ["a.example", "c.example", "new.example"], scam: ["s.example"] };
    publish(BASE, now);
    expect(await hourly()).toEqual(["security-changes.json"]);
    expect(storage.liveSecurityDomains).toEqual(now);
  });

  it("follows several rounds of changes, a site leaving and coming back included", async () => {
    await hourly();
    for (const phishing of [["a.example", "x.example"], ["b.example"], ["a.example", "b.example", "c.example"], ["y.example"]]) {
      const now = { "phishing-urls": phishing, scam: ["s.example"] };
      publish(BASE, now);
      expect(await hourly()).toEqual(["security-changes.json"]);
      expect(storage.liveSecurityDomains).toEqual(now);
    }
  });

  it("takes a new base when one is published", async () => {
    await hourly();
    const now = { "phishing-urls": ["z.example"], scam: ["s.example"] };
    publish(now, now);
    expect(await hourly()).toContain("security-base.json");
    expect(storage.liveSecurityDomains).toEqual(now);
  });

  it("starts from the full list again when the stored one is damaged", async () => {
    await hourly();
    storage.liveSecurityDomains = { "phishing-urls": ["a.example"] };
    const now = { "phishing-urls": ["b.example", "new.example"], scam: ["s.example"] };
    publish(BASE, now);
    expect(await hourly()).toContain("security-base.json");
    expect(storage.liveSecurityDomains).toEqual(now);
  });

  it("retries a failed changes file on the next check", async () => {
    await hourly();
    publish(BASE, { ...BASE, scam: ["s.example", "t.example"] });
    broken = "security-changes.json";
    await hourly();
    expect(storage.liveSecurityDomains).toEqual(BASE);
    broken = null;
    expect(await hourly()).toEqual(["security-changes.json"]);
    expect((storage.liveSecurityDomains as Groups).scam).toEqual(["s.example", "t.example"]);
  });

  it("keeps the counts Settings shows through an offline hour", async () => {
    await hourly();
    broken = "manifest.json";
    await hourly();
    expect(await getLiveUpdateStatus()).toMatchObject({ ok: false, securityDomainCount: 4 });
    broken = null;
    expect(await hourly()).toEqual([]);
    expect(await getLiveUpdateStatus()).toMatchObject({ ok: true, securityDomainCount: 4 });
  });

  it("downloads everything again after Moat itself updates", async () => {
    await hourly();
    extensionVersion = "1.0.1";
    expect(await hourly()).toContain("security-base.json");
  });

  it("picks up a YouTube fix in the same hourly check", async () => {
    await hourly();
    files["youtube-quick-fixes.json"] = '{"www.youtube.com":[".ad-x"]}';
    expect(await hourly()).toEqual(["youtube-quick-fixes.json"]);
    expect(storage.liveYoutubeQuickFixes).toEqual({ "www.youtube.com": [".ad-x"] });
  });
});

describe("alarms after an update from an older Moat", () => {
  it("turns the 6-hourly check hourly, drops the YouTube one, and leaves them alone after that", async () => {
    const alarms = new Map([["moat-live-update", { periodInMinutes: 360 }], ["moat-youtube-quick-fixes", { periodInMinutes: 60 }]]);
    const create = vi.fn(async (name: string, info: { periodInMinutes: number }) => void alarms.set(name, info));
    const { default: browser } = (await import("webextension-polyfill")) as unknown as { default: Record<string, unknown> };
    browser.alarms = {
      get: async (name: string) => alarms.get(name),
      create,
      clear: async (name: string) => alarms.delete(name),
      onAlarm: { addListener: () => {} },
    };
    (browser.storage as { local: Record<string, unknown> }).local.remove = async () => {};
    initLiveUpdates();
    await vi.waitFor(() => expect(alarms.has("moat-youtube-quick-fixes")).toBe(false));
    expect(Object.fromEntries([...alarms].map(([name, a]) => [name, a.periodInMinutes]))).toEqual({ "moat-live-update": 60, "moat-filter-recheck": 360 });

    create.mockClear();
    initLiveUpdates();
    await new Promise((done) => setTimeout(done, 10));
    expect(create).not.toHaveBeenCalled();
  });
});
