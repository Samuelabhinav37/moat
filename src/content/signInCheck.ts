// Moat's sign-in check on the page (shared/signInCheck.ts decides). Runs
// once the page is idle, top frame only, and again a moment later for pages
// that set their title late. Almost every page leaves at the first test:
// no brand in its title or address that isn't its own site.
// When it warns: a card over the page, the page itself inert behind it
// (docs/mockups/phish-warning, option C, wording 1).
import browser from "webextension-polyfill";
import { claimedBrand, signInWarning, type Brand } from "../shared/signInCheck";

declare const __MOAT_SIGN_IN_BRANDS__: Brand[];
const BRANDS = __MOAT_SIGN_IN_BRANDS__;
/** Sites someone said were real: no card there again. */
const TRUSTED_KEY = "signInTrusted";
const SEED = /recovery phrase|seed phrase|secret phrase|12 words|24 words|mnemonic/i;
const msg = (key: string, fallback: string, subs?: string[]): string => browser.i18n.getMessage(key, subs) || fallback;

let shown = false;

async function check(): Promise<void> {
  if (shown || window.top !== window) return;
  const host = location.hostname;
  if (!claimedBrand(host, document.title, BRANDS)) return;
  const brand = signInWarning(
    {
      host,
      title: document.title,
      linkHosts: Array.from(document.links, (a) => a.hostname).filter(Boolean).slice(0, 500),
      hasPassword: !!document.querySelector("input[type=password]"),
      asksSeed: SEED.test(document.body?.textContent?.slice(0, 20000) ?? ""),
    },
    BRANDS
  );
  if (!brand) return;
  const stored = await browser.storage.local.get(TRUSTED_KEY).catch(() => ({}) as Record<string, unknown>);
  const trusted = stored[TRUSTED_KEY];
  if (Array.isArray(trusted) && trusted.includes(host)) return;
  if (!shown) show(brand);
}

function show([name, , sites]: Brand): void {
  shown = true;
  const realSite = sites[0] ?? "";
  const holder = document.createElement("div");
  const root = holder.attachShadow({ mode: "closed" });
  // DOM calls, not innerHTML: pages with Trusted Types refuse innerHTML.
  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial }
    .veil { position: fixed; inset: 0; z-index: 2147483646; background: rgba(10, 12, 14, .45); backdrop-filter: blur(6px) }
    .card { position: fixed; z-index: 2147483647; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(480px, calc(100vw - 32px)); box-sizing: border-box;
      background: #fff; color: #0b0c0e; border-radius: 22px; padding: 36px; box-shadow: 0 20px 60px rgba(0, 0, 0, .25);
      font: 15px/1.55 -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui, "Segoe UI", sans-serif }
    .brand { display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 17px; margin-bottom: 26px }
    h1 { font-size: 30px; font-weight: 300; letter-spacing: -.6px; line-height: 1.15; margin: 0 0 12px }
    p { margin: 0; color: #5f636b }
    .row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-top: 28px }
    button { font: inherit; font-size: 14px; height: 44px; padding: 0 24px; border-radius: 99px; border: 0; cursor: pointer }
    .go { background: #0b0c0e; color: #fff }
    .close { background: transparent; color: inherit; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .1) }
    .real { background: none; color: #5f636b; padding: 0 4px }
    button:focus-visible { outline: 2px solid #4c8bf5; outline-offset: 2px }
    @media (prefers-color-scheme: dark) {
      .card { background: #202722; color: #eeeff1 }
      p, .real { color: #9a9ca2 }
      .go { background: #eeeff1; color: #0b0c0e }
      .close { box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .12) }
    }
  `;
  const el = (tag: string, cls = "", text = ""): HTMLElement => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.textContent = text;
    return e;
  };
  const card = el("div", "card");
  card.setAttribute("role", "alertdialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "t");
  card.setAttribute("aria-describedby", "d");
  const logo = el("span", "brand");
  logo.append(moatMark(), "Moat");
  const title = el("h1", "", msg("signInCheckTitle", `Is this really ${name}?`, [name]));
  title.id = "t";
  const line = el("p", "", msg("signInCheckLine", `This page isn't on ${realSite}, so don't sign in here`, [realSite]));
  line.id = "d";
  const go = el("button", "go", msg("signInCheckGo", `Go to ${realSite}`, [realSite]));
  const close = el("button", "close", msg("signInCheckClose", "Close tab"));
  const real = el("button", "real", msg("signInCheckReal", "It's the real site"));
  const row = el("div", "row");
  row.append(go, close, real);
  card.append(logo, title, line, row);
  root.append(style, el("div", "veil"), card);
  // The page behind can't be clicked or typed into while the card is up.
  const body = document.body;
  const wasInert = body?.inert ?? false;
  if (body) body.inert = true;
  document.documentElement.append(holder);
  go.focus();
  go.addEventListener("click", () => location.assign(`https://${realSite}/`));
  close.addEventListener("click", () => void browser.runtime.sendMessage({ type: "close-sender-tab" }).catch(() => {}));
  real.addEventListener("click", () => {
    void (async () => {
      const stored = await browser.storage.local.get(TRUSTED_KEY).catch(() => ({}) as Record<string, unknown>);
      const list = Array.isArray(stored[TRUSTED_KEY]) ? (stored[TRUSTED_KEY] as string[]) : [];
      await browser.storage.local.set({ [TRUSTED_KEY]: [...new Set([...list, location.hostname])].slice(-500) }).catch(() => {});
    })();
    holder.remove();
    if (body) body.inert = wasInert;
  });
}

/** Moat's mark, the same drawing as the block page's. */
function moatMark(): SVGSVGElement {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", "26");
  svg.setAttribute("height", "26");
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("aria-hidden", "true");
  const parts: [string, Record<string, string>][] = [
    ["rect", { width: "32", height: "32", rx: "7", fill: "#030307" }],
    ["line", { x1: "24", y1: "8", x2: "16", y2: "16", stroke: "rgba(255,255,255,.55)", "stroke-width": "2" }],
    ["line", { x1: "16", y1: "16", x2: "9", y2: "25", stroke: "rgba(255,255,255,.55)", "stroke-width": "2" }],
    ["line", { x1: "16", y1: "16", x2: "5.5", y2: "11", stroke: "rgba(255,255,255,.55)", "stroke-width": "2" }],
    ["circle", { cx: "24", cy: "8", r: "4", fill: "#fff" }],
    ["circle", { cx: "16", cy: "16", r: "2.8", fill: "rgba(255,255,255,.85)" }],
    ["circle", { cx: "9", cy: "25", r: "2.2", fill: "rgba(255,255,255,.7)" }],
    ["circle", { cx: "5.5", cy: "11", r: "2", fill: "rgba(255,255,255,.62)" }],
  ];
  for (const [tag, attrs] of parts) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    svg.append(node);
  }
  return svg;
}

void check();
// Some pages set their title from script after load.
setTimeout(() => void check(), 2500);
