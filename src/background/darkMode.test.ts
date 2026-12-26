import { afterEach, describe, expect, it, vi } from "vitest";
interface Rule { id: number; priority: number; condition: { requestDomains: string[]; initiatorDomains: string[] } }
const dnr = vi.hoisted(() => ({ rules: [] as unknown[] }));
vi.mock("webextension-polyfill", () => ({
  default: {
    runtime: { getURL: () => "chrome-extension://moat/" },
    declarativeNetRequest: { getSessionRules: async () => dnr.rules, updateSessionRules: async ({ addRules }: { addRules: unknown[] }) => void (dnr.rules = addRules) },
  },
}));
import { darkFetch } from "./darkMode";
import { SECURITY_PRIORITY_OFFSET } from "../shared/rulePriorities";

const answer = (type: string, url = "https://cdn.example.com/a.css") =>
  ({ ok: true, url, headers: new Headers({ "content-type": type }), arrayBuffer: async () => new TextEncoder().encode("body{}").buffer });
afterEach(() => vi.unstubAllGlobals());

describe("darkFetch", () => {
  it("reads a stylesheet without cookies", async () => {
    const fetch = vi.fn(async (_url: string, _options: RequestInit) => answer("text/css"));
    vi.stubGlobal("fetch", fetch);
    expect(await darkFetch("https://cdn.example.com/a.css")).toEqual({ type: "text/css", data: btoa("body{}") });
    expect(fetch.mock.calls[0]![1]).toMatchObject({ credentials: "omit" });
  });

  it("gets past Moat's own lists only for a stylesheet the page loaded, and never past the dangerous ones", async () => {
    vi.stubGlobal("fetch", async () => answer("text/css"));
    await darkFetch("https://blocked-tracker.example.com/a.css");
    expect(dnr.rules).toEqual([]);
    await Promise.all([darkFetch("https://static.licdn.com/a.css", true), darkFetch("https://cdn.example.com/a.css", true)]);
    const [rule] = dnr.rules as [Rule];
    expect(rule.condition).toMatchObject({ requestDomains: ["static.licdn.com", "cdn.example.com"], initiatorDomains: ["moat"] });
    expect(rule.priority).toBeLessThan(SECURITY_PRIORITY_OFFSET);
  });

  it("never reaches this computer or the local network", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    for (const host of ["localhost", "127.0.0.1", "10.0.0.1", "192.168.1.1", "172.20.0.1", "169.254.169.254", "router", "nas.local", "[fd00::1]", "2130706433"]) {
      expect(await darkFetch(`http://${host}/a.css`), host).toBeNull();
    }
    expect(await darkFetch("file:///c:/a.css")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses pages and data, and a redirect to the local network", async () => {
    vi.stubGlobal("fetch", async () => answer("text/html"));
    expect(await darkFetch("https://bank.example.com/")).toBeNull();
    vi.stubGlobal("fetch", async () => answer("text/css", "http://192.168.1.1/a.css"));
    expect(await darkFetch("https://cdn.example.com/a.css")).toBeNull();
  });
});
