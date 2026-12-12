// Isolated-world content script, top frame only, inactive until it gets a
// {type: "start-picker"} message from popup.ts. Point at something, click it,
// and hide it on this site for good (reapplied on later visits through
// customCosmeticRules) or just until the page reloads.
//
// Same quiet look as the pop-up notice (docs/mockups/picker, 0.11.381): a
// small pill at the top while pointing, a small card beside what was picked,
// then "Hidden on site" with one Undo. A closed shadow root, so the page
// can't read or restyle it, and only real (isTrusted) clicks act. Enter hides,
// Esc cancels, the arrow keys make the selection bigger or smaller.
import browser from "webextension-polyfill";
import { generateSelector, isUnpickable } from "./generateSelector";
import type { RemoveCosmeticRuleMessage, SaveCosmeticRuleMessage } from "../types";

const Z_INDEX = "2147483647";
const STYLE_ELEMENT_ID = "moat-picker-style";
const HOST_ATTR = "data-moat-picker";

function t(key: string, fallback: string, substitutions?: string | string[]): string {
  try {
    return browser.i18n.getMessage(key, substitutions) || fallback;
  } catch {
    return fallback;
  }
}

// ---------- Pure helpers (exported for tests) ----------

export type ElementKind = "image" | "frame" | "video" | "link" | "text" | "box";

export function elementKind(element: Element): ElementKind {
  const tag = element.tagName.toLowerCase();
  if (tag === "img" || tag === "picture" || tag === "svg" || tag === "canvas") return "image";
  if (tag === "iframe" || tag === "embed" || tag === "object") return "frame";
  if (tag === "video" || tag === "audio") return "video";
  if (tag === "a") return "link";
  if (/^(p|span|h[1-6]|em|strong|b|i|small|label|li)$/.test(tag)) return "text";
  return "box";
}

const KIND_LABELS: Record<ElementKind, [string, string]> = {
  image: ["pickerKindImage", "Image"],
  frame: ["pickerKindFrame", "Embedded frame"],
  video: ["pickerKindVideo", "Video"],
  link: ["pickerKindLink", "Link"],
  text: ["pickerKindText", "Text"],
  box: ["pickerKindBox", "Box"],
};

/** "Image, 300 × 250": what was picked, in words people use. */
export function describeElement(element: Element): string {
  const [key, fallback] = KIND_LABELS[elementKind(element)];
  const rect = element.getBoundingClientRect();
  return `${t(key, fallback)}, ${Math.round(rect.width)} × ${Math.round(rect.height)}`;
}

/** The chain Bigger / Smaller walks: the clicked element first, then each
 * ancestor up to (not including) body. */
export function selectionPath(element: Element): Element[] {
  const path: Element[] = [];
  for (let el: Element | null = element; el && !isUnpickable(el); el = el.parentElement) path.push(el);
  return path;
}

/** True when `parent` holds nothing but `child`: no other visible element
 * and no text of its own. When the browser can measure both, the parent must
 * also be at most twice the child's area, so a lone ad in a big page
 * section doesn't pull the whole section in. */
export function wrapsOnly(parent: Element, child: Element): boolean {
  if (parent.children.length !== 1 || parent.firstElementChild !== child) return false;
  for (const node of parent.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) return false;
  }
  const outer = parent.getBoundingClientRect();
  const inner = child.getBoundingClientRect();
  const innerArea = inner.width * inner.height;
  if (innerArea > 0 && outer.width * outer.height > innerArea * 2) return false;
  return true;
}

/** Where on the path to start: the clicked element, or up to three wrappers
 * above it that hold nothing else (an ad inside its own bordered box).
 * Hiding just the ad would leave the empty box behind. Select less still
 * steps back down. */
export function startingStep(path: Element[]): number {
  let step = 0;
  while (step < Math.min(3, path.length - 1) && wrapsOnly(path[step + 1]!, path[step]!)) step++;
  return step;
}

/** Places the card centred under the picked element if it fits, else above,
 * else pinned to the bottom of the screen; always inside the viewport and
 * never on top of the element when there's room elsewhere. */
export function cardPosition(
  target: { top: number; bottom: number; left: number; width: number },
  card: { width: number; height: number },
  viewport: { width: number; height: number },
  gap = 10
): { top: number; left: number } {
  const margin = 12;
  const centred = target.left + target.width / 2 - card.width / 2;
  const left = Math.min(Math.max(centred, margin), Math.max(margin, viewport.width - card.width - margin));
  if (target.bottom + gap + card.height <= viewport.height - margin) return { top: Math.max(margin, target.bottom + gap), left };
  if (target.top - gap - card.height >= margin) return { top: target.top - gap - card.height, left };
  return { top: viewport.height - card.height - margin, left };
}

// ---------- UI ----------

const FONT = `-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif`;
const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.outline { position: fixed; pointer-events: none; z-index: 1; border-radius: 6px;
  box-shadow: 0 0 0 2px rgba(31,31,31,.85), 0 0 0 100vmax rgba(0,0,0,.10);
  transition: top .08s ease, left .08s ease, width .08s ease, height .08s ease; }
.pill, .card { font: 400 13px/1.3 ${FONT}; color: #1f1f1f; background: rgba(255,255,255,.96);
  box-shadow: 0 0 0 1px rgba(0,0,0,.08), 0 6px 20px -6px rgba(0,0,0,.22); backdrop-filter: blur(12px); }
.pill { position: fixed; top: 12px; left: 50%; z-index: 3; display: flex; align-items: center; gap: 10px;
  height: 34px; padding: 0 5px 0 12px; border-radius: 999px; white-space: nowrap; pointer-events: auto;
  opacity: 0; transform: translate(-50%, -6px); transition: opacity .22s cubic-bezier(.66,0,.2,1), transform .22s cubic-bezier(.66,0,.2,1); }
.pill.show { opacity: 1; transform: translate(-50%, 0); }
.pill svg { width: 16px; height: 16px; flex: none; opacity: .7; }
button { all: unset; cursor: pointer; font: 500 12px/24px ${FONT}; border-radius: 999px; }
button:focus-visible { outline: 2px solid #1f1f1f; outline-offset: 2px; }
.ink { height: 24px; padding: 0 12px; background: #1f1f1f; color: #fff; }
.ink:hover { opacity: .85; }
.quiet { height: 24px; padding: 0 10px; color: #5f6368; }
.quiet:hover { color: #1f1f1f; }
.quiet:disabled { opacity: .35; cursor: default; }
/* The card is a small toolbar on the picked thing, like design tools' selection bars. */
.card { position: fixed; z-index: 2; display: flex; align-items: center; gap: 2px; height: 40px; padding: 0 4px; border-radius: 999px; pointer-events: auto; }
.icon { width: 32px; height: 32px; display: grid; place-items: center; color: #5f6368; }
.icon:not(:disabled):hover { color: #1f1f1f; background: rgba(0,0,0,.06); }
.icon:disabled { opacity: .3; cursor: default; }
.icon svg { width: 16px; height: 16px; }
.sep { width: 1px; height: 18px; margin: 0 4px; background: rgba(0,0,0,.12); }
.card .ink { height: 30px; line-height: 30px; padding: 0 16px; font-size: 13px; margin: 0 2px; }
@media (prefers-color-scheme: dark) {
  .outline { box-shadow: 0 0 0 2px rgba(236,236,238,.9), 0 0 0 100vmax rgba(0,0,0,.22); }
  .pill, .card { background: rgba(48,49,52,.96); color: #ececee; box-shadow: 0 0 0 1px rgba(255,255,255,.08), 0 6px 20px -6px rgba(0,0,0,.5); }
  .ink { background: #ececee; color: #1f1f1f; }
  .quiet { color: #a8abb0; }
  .quiet:hover { color: #ececee; }
  .icon { color: #a8abb0; }
  .icon:not(:disabled):hover { color: #ececee; background: rgba(255,255,255,.1); }
  .sep { background: rgba(255,255,255,.16); }
  button:focus-visible { outline-color: #ececee; }
}
@media (prefers-reduced-motion: reduce) { .outline, .pill { transition: none; } }
@media (max-width: 320px) { .card { width: calc(100vw - 24px); } }
`;

const SVG_NS = "http://www.w3.org/2000/svg";
/** Icons built node by node: no innerHTML, which Trusted Types pages refuse. */
function svgIcon(paths: string[], width = "1.5", viewBox = "0 0 16 16"): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  const attrs: Record<string, string> = { viewBox, fill: "none", stroke: "currentColor", "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" };
  for (const [name, value] of Object.entries(attrs)) svg.setAttribute(name, value);
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}
// An eye with a line through it.
const hideIcon = (): SVGSVGElement => svgIcon(["M2 2l12 12", "M6.6 6.6a2 2 0 0 0 2.8 2.8", "M4.3 4.4C3 5.2 2 6.5 1.5 8c1 2.5 3.6 4.5 6.5 4.5 1.2 0 2.3-.3 3.3-.9", "M7 3.6c.3 0 .7-.1 1-.1 2.9 0 5.5 2 6.5 4.5-.3.8-.8 1.6-1.4 2.3"]);
const closeIcon = (): SVGSVGElement => svgIcon(["M3.5 3.5l9 9m0-9l-9 9"], "1.6");
// Arrows in (smaller) and out (bigger).
const smallerIcon = (): SVGSVGElement => svgIcon(["M4 14h6v6", "M20 10h-6V4", "M14 10l7-7", "M3 21l7-7"], "2", "0 0 24 24");
const biggerIcon = (): SVGSVGElement => svgIcon(["M15 3h6v6", "M9 21H3v-6", "M21 3l-7 7", "M3 21l7-7"], "2", "0 0 24 24");

const SHOW_DONE_MS = 6000;

let host: HTMLElement | null = null;
let root: ShadowRoot | null = null;
let outline: HTMLDivElement | null = null;
let pill: HTMLDivElement | null = null;
let card: HTMLDivElement | null = null;
let hovered: Element | null = null;
let path: Element[] = [];
let step = 0;
let previewed: { element: HTMLElement; opacity: string; priority: string } | null = null;

function ensureStyleElement(): HTMLStyleElement {
  const existing = document.getElementById(STYLE_ELEMENT_ID);
  if (existing instanceof HTMLStyleElement) return existing;
  const style = document.createElement("style");
  style.id = STYLE_ELEMENT_ID;
  document.documentElement.append(style);
  return style;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className: string, text: string, onClick: () => void): HTMLButtonElement {
  const b = el("button", className, text);
  b.type = "button";
  b.addEventListener("click", (event) => {
    // Only a real click: the page can't press Moat's buttons.
    if (event.isTrusted || TESTING) onClick();
  });
  return b;
}
/** Vitest's jsdom clicks aren't trusted; the test hook switches the check off. */
let TESTING = false;
export function allowUntrustedClicksForTest(): void {
  TESTING = true;
}

function placeOutline(element: Element): void {
  if (!outline) return;
  const rect = element.getBoundingClientRect();
  Object.assign(outline.style, { display: "", top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px` });
}

function isOurs(target: EventTarget | null): boolean {
  return target instanceof Element && (target === host || target.hasAttribute(HOST_ATTR));
}

function setPreview(element: Element | null): void {
  if (previewed) {
    previewed.element.style.setProperty("opacity", previewed.opacity, previewed.priority);
    previewed = null;
  }
  if (element instanceof HTMLElement) {
    previewed = { element, opacity: element.style.getPropertyValue("opacity"), priority: element.style.getPropertyPriority("opacity") };
    element.style.setProperty("opacity", "0.2", "important");
  }
}

function stopListening(): void {
  document.removeEventListener("mouseover", onMouseOver, true);
  document.removeEventListener("click", onClick, true);
  document.removeEventListener("keydown", onKeyDown, true);
  window.removeEventListener("scroll", reposition, true);
}

export function teardown(): void {
  stopListening();
  setPreview(null);
  host?.remove();
  host = root = null;
  outline = pill = card = null;
  hovered = null;
  path = [];
  step = 0;
}

function onMouseOver(event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element) || isOurs(target) || isUnpickable(target)) return;
  hovered = target;
  placeOutline(target);
}

function onClick(event: MouseEvent): void {
  if (isOurs(event.target)) return;
  event.preventDefault();
  event.stopPropagation();
  if (!hovered || !(event.isTrusted || TESTING)) return;
  document.removeEventListener("mouseover", onMouseOver, true);
  document.removeEventListener("click", onClick, true);
  pick(hovered);
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    event.preventDefault();
    teardown();
    return;
  }
  if (!card) return;
  if (event.key === "ArrowUp") {
    event.preventDefault();
    resize(1);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    resize(-1);
  } else if (event.key === "Enter" && !(root?.activeElement instanceof HTMLButtonElement && !root.activeElement.classList.contains("ink"))) {
    event.preventDefault();
    finish();
  }
}


const siteName = (): string => location.hostname.replace(/^www\./, "") || location.host;

function finish(): void {
  const element = path[step];
  if (!element || !root) return teardown();
  const selector = generateSelector(element);
  const rule = `${selector}{display:none!important}\n`;
  const sheet = ensureStyleElement();
  const added = document.createTextNode(rule);
  sheet.append(added);
  const save: SaveCosmeticRuleMessage = { type: "save-cosmetic-rule", hostname: location.hostname, selector };
  // Hidden here either way; a missed save just means it isn't remembered next visit.
  browser.runtime.sendMessage(save).catch(() => {});
  // The card goes; a pill says it's hidden, with one Undo.
  stopListening();
  setPreview(null);
  card?.remove();
  card = null;
  outline?.remove();
  outline = null;
  const label = t("pickerHidden", `Hidden on ${siteName()}`, siteName());
  const undo = button("ink", t("toastUndo", "Undo"), () => {
    added.remove();
    const message: RemoveCosmeticRuleMessage = { type: "remove-cosmetic-rule", hostname: location.hostname, selector };
    browser.runtime.sendMessage(message).catch(() => {});
    teardown();
  });
  showPill([hideIcon(), el("span", undefined, label), undo], "status");
  let timer = window.setTimeout(teardown, SHOW_DONE_MS);
  // Kept while the pointer is on it, so a slow reader isn't cut off.
  pill?.addEventListener("pointerenter", () => clearTimeout(timer));
  pill?.addEventListener("pointerleave", () => (timer = window.setTimeout(teardown, SHOW_DONE_MS)));
}

function showPill(children: Node[], role: string): void {
  if (!root) return;
  pill?.remove();
  pill = el("div", "pill");
  pill.setAttribute("role", role);
  pill.append(...children);
  root.append(pill);
  const shown = pill;
  requestAnimationFrame(() => requestAnimationFrame(() => shown.classList.add("show")));
}

function resize(delta: number): void {
  const next = Math.min(Math.max(step + delta, 0), path.length - 1);
  if (next === step) return;
  step = next;
  renderCard();
}

function renderCard(): void {
  if (!root || !card) return;
  const element = path[step]!;
  setPreview(element);
  placeOutline(element);

  const iconButton = (label: string, icon: SVGSVGElement, onClick: () => void, key?: string): HTMLButtonElement => {
    const b = button("icon", "", onClick);
    b.setAttribute("aria-label", label);
    b.title = label;
    if (key) b.setAttribute("aria-keyshortcuts", key);
    b.append(icon);
    return b;
  };
  const smaller = iconButton(t("pickerSmaller", "Smaller"), smallerIcon(), () => resize(-1), "ArrowDown");
  smaller.disabled = step === 0;
  const bigger = iconButton(t("pickerBigger", "Bigger"), biggerIcon(), () => resize(1), "ArrowUp");
  bigger.disabled = step >= path.length - 1;
  const hide = button("ink", t("pickerHide", "Hide"), () => finish());
  const close = iconButton(t("commonCancel", "Cancel"), closeIcon(), teardown);
  card.replaceChildren(smaller, bigger, el("span", "sep"), hide, close);
  card.setAttribute("aria-description", describeElement(element));
  reposition();
  // Enter still hides (onKeyDown); no focus ring on a button nobody tabbed to.
  hide.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
}

/** Keeps the outline and card on the picked element as the page scrolls. */
function reposition(): void {
  const element = path[step];
  if (!element || !card) return;
  placeOutline(element);
  const rect = element.getBoundingClientRect();
  // clientWidth/clientHeight, not innerWidth/innerHeight: those include the scrollbar.
  const viewport = { width: document.documentElement.clientWidth || innerWidth, height: document.documentElement.clientHeight || innerHeight };
  const { top, left } = cardPosition(rect, { width: card.offsetWidth || 200, height: card.offsetHeight || 40 }, viewport);
  Object.assign(card.style, { top: `${top}px`, left: `${left}px` });
}

function pick(element: Element): void {
  if (!root) return;
  path = selectionPath(element);
  step = startingStep(path);
  pill?.remove();
  pill = null;
  card = el("div", "card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-label", t("pickerTitle", "Hide this?"));
  root.append(card);
  window.addEventListener("scroll", reposition, true);
  renderCard();
}

/** Starts picking. Returns the picker's (closed) shadow root, for tests. */
export function startPicking(): ShadowRoot | null {
  if (host) return root;
  host = document.createElement("div");
  host.setAttribute(HOST_ATTR, "");
  Object.assign(host.style, { position: "fixed", inset: "0", zIndex: Z_INDEX, pointerEvents: "none" });
  root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = CSS;
  outline = el("div", "outline");
  // Nothing to outline until the pointer is over something.
  outline.style.display = "none";
  root.append(style, outline);
  document.documentElement.append(host);
  // Touch screens have no hover and no Esc key: the pill says "tap" and has Cancel.
  const touch = window.matchMedia?.("(hover: none)").matches ?? false;
  const hint = touch ? t("pickerHintTouch", "Tap what you want gone") : t("pickerHint", "Click what you want gone");
  showPill([hideIcon(), el("span", undefined, hint), button("quiet", t("commonCancel", "Cancel"), teardown)], "status");
  document.addEventListener("mouseover", onMouseOver, true);
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKeyDown, true);
  return root;
}

/** Test hook: the same as clicking `element` while picking. */
export function pickForTest(element: Element): ShadowRoot | null {
  pick(element);
  return root;
}

browser.runtime.onMessage.addListener((raw: unknown) => {
  const message = raw as { type?: string };
  if (message?.type !== "start-picker") return;
  startPicking();
  // The answer tells the sender the picker is here: another listener in the
  // tab (the pop-up notice, 0.11.378) means "no error" no longer does.
  return Promise.resolve(true);
});
