// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

// What Moat's block page says for each kind of stop, and where its links go.

const tabsRemove = vi.fn(async (_: number) => {});
const sendMessage = vi.fn(async (_: unknown) => true as unknown);
vi.mock("webextension-polyfill", () => ({
  default: {
    i18n: { getMessage: () => "" },
    runtime: { getURL: (path: string) => `chrome-extension://moat/${path}`, sendMessage: (m: unknown) => sendMessage(m) },
    tabs: { getCurrent: async () => ({ id: 9 }), remove: (id: number) => tabsRemove(id) },
  },
}));

const html = readFileSync(join(__dirname, "blocked.html"), "utf8");
const bodyHtml = html.slice(html.indexOf("<body"), html.lastIndexOf("</body>")).replace(/^<body[^>]*>/, "");

async function openPage(query: string): Promise<void> {
  document.body.innerHTML = bodyHtml;
  window.history.replaceState(null, "", `/blocked.html${query}`);
  vi.resetModules();
  await import("./blocked");
}
const text = (id: string) => document.getElementById(id)!.textContent ?? "";
const q = (u: string, list: string, kind: string) => `?${new URLSearchParams({ u, list, kind }).toString()}`;

describe("blocked.html", () => {
  it("says a phishing page may be dangerous in one line, with Kai and no Details", async () => {
    await openPage(q("https://paypa1-secure.top/login", "phishing-urls", "danger"));
    expect(document.body.dataset.kind).toBe("danger");
    expect(text("title")).toBe("This site may be dangerous");
    expect(document.title).toBe("This site may be dangerous: paypa1-secure.top");
    expect(document.querySelector(".kai-peek")).not.toBeNull();
    for (const id of ["why", "show-details", "details", "address", "list-name", "help-link", "settings-link"]) expect(document.getElementById(id), id).toBeNull();
  });

  it("calls a blocked click-link a tracking link and offers Continue to its real address", async () => {
    await openPage(q("https://ablink.info.wise.com/ls/click?upn=x&url=https%3A%2F%2Fwww.wise.com%2Fsend", "trackers", "ads"));
    const goTo = document.getElementById("go-to") as HTMLButtonElement;
    expect(goTo.hidden).toBe(false);
    expect(goTo.textContent).toBe("Continue");
    expect(text("title")).toBe("This link tracks you");
    expect(goTo.classList.contains("primary")).toBe(true);
    expect(document.getElementById("go-back")!.classList.contains("primary")).toBe(false);
    expect(document.getElementById("open-anyway")!.hidden).toBe(true);
  });

  it("never follows a dangerous page's link, and has no Go to without an address", async () => {
    await openPage(q("https://evil.example/r?url=https%3A%2F%2Fwise.com%2F", "phishing-urls", "danger"));
    expect(document.getElementById("go-to")!.hidden).toBe(true);
    expect(document.getElementById("go-back")!.classList.contains("primary")).toBe(true);
    await openPage(q("https://click.example.com/abc123", "trackers", "ads"));
    expect(document.getElementById("go-to")!.hidden).toBe(true);
  });

  it("says an ad page only shows ads, with Open anyway", async () => {
    await openPage(q("https://pop.example/", "popups", "ads"));
    expect(text("title")).toBe("This page only shows ads");
    expect(document.getElementById("open-anyway")!.hidden).toBe(false);
    expect(document.getElementById("more")!.hidden).toBe(true);
  });

  it("names your own block and an organization's block in the title", async () => {
    await openPage(q("https://mine.example/", "custom", "custom"));
    expect(text("title")).toBe("You blocked this site");
    await openPage(q("https://work.example/", "policy", "policy"));
    expect(text("title")).toBe("Your organization blocked this site");
  });

  it("closes the tab when there's no page to go back to", async () => {
    await openPage(q("https://pop.example/", "ads", "ads"));
    expect(text("go-back")).toBe("Close tab");
    document.getElementById("go-back")!.click();
    await vi.waitFor(() => expect(tabsRemove).toHaveBeenCalledWith(9));
  });

  it("offers Open anyway plainly for ads, and never for a dangerous site or a policy block", async () => {
    await openPage(q("https://pop.example/", "popups", "ads"));
    expect(document.getElementById("open-anyway")!.hidden).toBe(false);
    expect(document.getElementById("danger-proceed")!.hidden).toBe(true);

    await openPage(q("https://bad.example/", "scam", "danger"));
    expect(document.getElementById("open-anyway")!.hidden).toBe(true);
    expect(document.getElementById("danger-proceed")!.hidden).toBe(true);

    await openPage(q("https://maybe.example/", "unknown", "unknown"));
    expect(document.getElementById("danger-proceed")!.hidden).toBe(false);
    expect(document.getElementById("more")!.hidden).toBe(false);
    expect(document.getElementById("more")!.contains(document.getElementById("open-dangerous"))).toBe(true);

    await openPage(q("https://work.example/", "policy", "policy"));
    expect(document.getElementById("open-anyway")!.hidden).toBe(true);
    expect(document.getElementById("danger-proceed")!.hidden).toBe(true);
  });

  it("treats a stop it couldn't trace to a list as carefully as a dangerous one", async () => {
    await openPage(q("https://maybe.example/", "unknown", "unknown"));
    expect(document.getElementById("open-anyway")!.hidden).toBe(true);
    expect(document.getElementById("danger-proceed")!.hidden).toBe(false);
  });

  it("asks the worker to open the site, and says so if it can't", async () => {
    await openPage(q("https://pop.example/", "popups", "ads"));
    document.getElementById("open-anyway")!.click();
    await vi.waitFor(() => expect(sendMessage).toHaveBeenCalledWith({ type: "open-blocked-page" }));
    expect(document.getElementById("open-failed")!.hidden).toBe(true);

    sendMessage.mockResolvedValueOnce(false);
    document.getElementById("open-anyway")!.click();
    await vi.waitFor(() => expect(document.getElementById("open-failed")!.hidden).toBe(false));
  });

  it("shows a safe default for a query it doesn't trust", async () => {
    await openPage("?u=javascript:alert(1)&list=ads&kind=ads");
    expect(text("title")).toBe("This page only shows ads");
    expect(document.getElementById("go-to")!.hidden).toBe(true);
  });
});
