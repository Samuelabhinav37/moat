// "Pop-up blocked" with one Allow button, a small pill at the top centre of
// the page (docs/mockups/popup-prompt, approved 2026-12-11). Shown in the top
// frame when the pop-up guard stops a window right after a real click.
// Allow turns on "Fix this site" step 1 here and opens the stopped window.
//
// A closed shadow root, so the page can't read or restyle it, and Allow
// counts only a real (isTrusted) click, so the page can't press it.
import browser from "webextension-polyfill";
import type { AllowPopupsMessage, PopupNoticeMessage } from "../types";

const SHOW_MS = 6000;
const DONE_MS = 2200;

const CSS = `
:host { all: initial; }
.n { position: fixed; top: 12px; left: 50%; z-index: 2147483647; display: flex; align-items: center; gap: 10px;
  height: 34px; padding: 0 5px 0 12px; border-radius: 999px; box-sizing: border-box; white-space: nowrap;
  background: rgba(255,255,255,.94); color: #1f1f1f; font: 400 13px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  box-shadow: 0 0 0 1px rgba(0,0,0,.08), 0 6px 20px -6px rgba(0,0,0,.22); backdrop-filter: blur(12px);
  opacity: 0; transform: translate(-50%, -6px); transition: opacity .22s cubic-bezier(.66,0,.2,1), transform .22s cubic-bezier(.66,0,.2,1); }
.n.show { opacity: 1; transform: translate(-50%, 0); }
.n.done { padding-right: 14px; }
.n.done button { display: none; }
svg { width: 16px; height: 16px; flex: none; opacity: .7; }
button { all: unset; height: 24px; padding: 0 12px; border-radius: 999px; background: #1f1f1f; color: #fff;
  font: 500 12px/24px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; cursor: pointer; }
button:hover { opacity: .85; }
button:focus-visible { outline: 2px solid #1f1f1f; outline-offset: 2px; }
@media (prefers-color-scheme: dark) {
  .n { background: rgba(48,49,52,.94); color: #ececee; box-shadow: 0 0 0 1px rgba(255,255,255,.08), 0 6px 20px -6px rgba(0,0,0,.5); }
  button { background: #ececee; color: #1f1f1f; }
  button:focus-visible { outline-color: #ececee; }
}
@media (prefers-reduced-motion: reduce) { .n { transition: none; } }
`;

const SVG_NS = "http://www.w3.org/2000/svg";

/** The pop-up icon, built node by node: no innerHTML, which Trusted Types
 * pages such as Gmail refuse. */
function icon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  const attrs: Record<string, string> = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" };
  for (const [name, value] of Object.entries(attrs)) svg.setAttribute(name, value);
  for (const d of ["M9.5 2.5h4v4", "M13.5 2.5 8 8", "M12 9.5v3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3"]) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}

const text = (key: string, fallback: string): string => browser.i18n.getMessage(key) || fallback;

let shown = false;

/** Shows the notice once per page; later blocks on the same page stay quiet. */
export function showPopupNotice(url: string | null): void {
  if (shown || !document.documentElement) return;
  shown = true;

  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = CSS;
  const pill = document.createElement("div");
  pill.className = "n";
  pill.setAttribute("role", "status");
  const label = document.createElement("span");
  label.textContent = text("popupNoticeBlocked", "Pop-up blocked");
  const allow = document.createElement("button");
  allow.type = "button";
  allow.textContent = text("popupNoticeAllow", "Allow");
  pill.append(icon(), label, allow);
  root.append(style, pill);
  document.documentElement.append(host);

  let timer = 0;
  const hideIn = (ms: number): void => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      pill.classList.remove("show");
      setTimeout(() => host.remove(), 300);
    }, ms);
  };
  requestAnimationFrame(() => requestAnimationFrame(() => pill.classList.add("show")));
  hideIn(SHOW_MS);
  // Kept while the pointer is on it, so a slow reader isn't cut off.
  pill.addEventListener("pointerenter", () => clearTimeout(timer));
  pill.addEventListener("pointerleave", () => hideIn(SHOW_MS));

  allow.addEventListener("click", (event) => {
    if (!event.isTrusted) return;
    const message: AllowPopupsMessage = { type: "allow-popups", url };
    browser.runtime.sendMessage(message).catch(() => {});
    label.textContent = text("popupNoticeAllowed", "Pop-ups allowed here");
    pill.classList.add("done");
    hideIn(DONE_MS);
  });
}

export function listenForPopupNotice(): void {
  browser.runtime.onMessage.addListener((message: unknown) => {
    const notice = message as PopupNoticeMessage | null;
    if (notice?.type !== "popup-notice") return;
    showPopupNotice(typeof notice.url === "string" ? notice.url : null);
  });
}
