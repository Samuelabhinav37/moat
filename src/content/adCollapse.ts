// Collapses the empty rectangle a network-blocked ad leaves behind. The DNR
// rules already stopped the request, so the <iframe>/<img> is in the DOM but
// never painted content; the page often still reserves its slot height,
// leaving a visible gap the cosmetic selectors didn't catch. This does one
// pass (plus a delayed second for lazy slots) over the handful of elements
// that could be a blocked ad -- iframe[src] / img[src] whose host is a known
// ad network (rules/ad-networks.json), and empty <ins class="adsbygoogle">
// -- hides them, and collapses an ancestor that was only holding the ad.
//
// Two timed passes, not a watcher on the whole page. Only the few boxes a pass
// hid are watched (revealWhenFilled): a box is empty when it's looked at, not
// for good, and until 0.11.410 one that filled in later stayed hidden.
import { domainChain } from "../shared/domainChain";
import { pageMarker } from "./pageMarker";

// Common IAB / display-ad slot dimensions (WxH). An ancestor whose own box
// matches one of these, or is at least MIN_RESERVED_PX tall with nothing in
// it but the blocked ad, is treated as reserved ad space and collapsed.
const AD_SLOT_SIZES = new Set([
  "300x250", "336x280", "728x90", "970x250", "970x90", "320x50", "320x100",
  "300x600", "160x600", "300x1050", "468x60", "234x60", "120x600", "250x250",
  "200x200", "180x150", "300x50", "320x480", "250x360", "580x400", "888x244",
]);
const MIN_RESERVED_PX = 20;
const MAX_ANCESTOR_WALK = 3;
const SECOND_PASS_DELAY_MS = 2500;
export const HANDLED_ATTR = `data-${pageMarker()}`;
export const STYLE_ID = pageMarker();

/** hostname of an absolute URL string, lowercased; "" for a relative or
 * unparseable src (a blocked ad is essentially always absolute cross-origin). */
export function hostOf(src: string): string {
  try {
    return new URL(src).hostname.toLowerCase();
  } catch {
    return "";
  }
}

/** True if `host` is one of `adNetworks`, or a subdomain of one. */
export function isAdNetworkHost(host: string, adNetworks: ReadonlySet<string>): boolean {
  if (!host) return false;
  return domainChain(host).some((domain) => adNetworks.has(domain));
}

/** An <ins class="adsbygoogle"> that never got filled (AdSense writes an
 * <iframe> child and sets data-ad-status="filled" when a creative loads). */
function isUnfilledAdsbygoogle(el: Element): boolean {
  return (
    el.tagName === "INS" &&
    el.classList.contains("adsbygoogle") &&
    el.getAttribute("data-ad-status") !== "filled" &&
    el.querySelector("iframe") === null
  );
}

// Ad slots named for what they are. EasyList and uBO's generic hiding leave
// these names alone on purpose (".advertisement" or ".sponsored-content" also
// wrap real, labelled content on many sites), so they're collapsed here only
// when nothing is left in them but, at most, the "Advertisement" label: the
// box a blocked ad leaves behind (user test, Dec 23: three such boxes stayed).
const PLACEHOLDER_NAMES = [
  "ad", "ads", "advert", "adverts", "advertisement", "advertising", "ad-banner", "banner-ad", "ad-container",
  "ad-slot", "adslot", "ad-unit", "adunit", "ad-wrapper", "ad-wrap", "ad-box", "adbox", "ad-placeholder",
  "sponsored", "sponsored-content", "sponsored-ad",
];
const PLACEHOLDER_SELECTOR = PLACEHOLDER_NAMES.map((n) => `.${n},#${n}`).join(",");
// The label an empty slot keeps, in Moat's languages.
const AD_LABEL = /^(advertisement|advertising|advert|ads?|sponsored( content)?|anzeige|werbung|publicit[ée]|publicidad|annonce|anuncio)?$/i;
const PLACEHOLDER_TAGS = new Set(["DIV", "ASIDE", "SECTION", "INS", "FIGURE", "CENTER"]);
// A labelled box shorter than this is a label, not a slot.
const MIN_LABELLED_SLOT_PX = 50;
// Anything a person could read, press or watch.
const CONTENT = "a[href],button,input,select,textarea,video,audio,canvas,form,picture,svg,img,iframe,object,embed,h1,h2,h3,h4,p,li,table";

/** An ad-named box with nothing left in it but at most its "Advertisement"
 * label, and images or frames only from ad networks (blocked anyway). */
export function isEmptyAdPlaceholder(el: Element, adNetworks: ReadonlySet<string>): boolean {
  // Boxes only: a "Sponsored" <span> is the label on a real sponsored post,
  // and hiding it would hide the disclosure and leave the ad.
  if (!PLACEHOLDER_TAGS.has(el.tagName)) return false;
  const text = ((el as HTMLElement).innerText ?? el.textContent ?? "").replace(/\s+/g, " ").trim();
  if (!AD_LABEL.test(text)) return false;
  // A box that holds only the label is the same label as a block, unless it
  // still reserves the slot's space.
  if (text && el.getBoundingClientRect().height < MIN_LABELLED_SLOT_PX) return false;
  return ![...el.querySelectorAll(CONTENT)].some((node) => isRealContent(node, adNetworks));
}

/** A CONTENT element that isn't an image or frame from an ad network. */
function isRealContent(el: Element, adNetworks: ReadonlySet<string>): boolean {
  if (el.tagName !== "IFRAME" && el.tagName !== "IMG") return true;
  const src = el.getAttribute("src");
  return !!src && !isAdNetworkHost(hostOf(src), adNetworks);
}

const UNREADABLE = "script,style,noscript,template";

/** Whether `node`, just added to or changed in a hidden box, is something a
 * person could read or use. Works on hidden elements, where innerText also
 * returns the source of scripts. */
function bringsContent(node: Node, adNetworks: ReadonlySet<string>): boolean {
  if (node instanceof Text) return !node.parentElement?.closest(UNREADABLE) && !AD_LABEL.test(node.data.replace(/\s+/g, " ").trim());
  if (!(node instanceof Element) || node.closest(UNREADABLE)) return false;
  if ([node, ...node.querySelectorAll(CONTENT)].some((el) => el.matches(CONTENT) && isRealContent(el, adNetworks))) return true;
  return [...node.childNodes].some((child) => bringsContent(child, adNetworks));
}

/** Shows a hidden box, and the hidden boxes around it, once content arrives. */
function revealWhenFilled(boxes: Element[], adNetworks: ReadonlySet<string>): void {
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      const changed = record.type === "childList" ? [...record.addedNodes] : [record.target];
      if (!changed.some((node) => node.isConnected && bringsContent(node, adNetworks))) continue;
      const from = record.target instanceof Element ? record.target : record.target.parentElement;
      for (let box = from?.closest(`[${HANDLED_ATTR}]`); box; box = box.parentElement?.closest(`[${HANDLED_ATTR}]`)) box.removeAttribute(HANDLED_ATTR);
    }
  });
  for (const box of boxes) observer.observe(box, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["src"] });
}

/** The elements on the page that are a blocked/empty ad slot. */
export function findAdElements(doc: Document, adNetworks: ReadonlySet<string>): Element[] {
  const out: Element[] = [];
  for (const el of doc.querySelectorAll<HTMLElement>(PLACEHOLDER_SELECTOR)) {
    if (el.hasAttribute(HANDLED_ATTR)) continue;
    // The outermost named box is enough; a named box inside it goes with it.
    if (out.some((outer) => outer.contains(el))) continue;
    if (isEmptyAdPlaceholder(el, adNetworks)) out.push(el);
  }
  for (const el of doc.querySelectorAll<HTMLElement>(
    "iframe[src], img[src], ins.adsbygoogle"
  )) {
    if (el.hasAttribute(HANDLED_ATTR)) continue;
    if (isUnfilledAdsbygoogle(el)) {
      out.push(el);
      continue;
    }
    const src = el.getAttribute("src");
    if (src && isAdNetworkHost(hostOf(src), adNetworks)) out.push(el);
  }
  return out;
}

interface Geometry {
  /** Rendered height of an element, in CSS px. */
  heightOf(el: Element): number;
  /** Whether an element takes up space / isn't hidden. */
  isRendered(el: Element): boolean;
}

function domGeometry(win: Window): Geometry {
  return {
    heightOf: (el) => el.getBoundingClientRect().height,
    isRendered: (el) => {
      const style = win.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 || rect.height > 0;
    },
  };
}

/** Whether `ancestor` is holding nothing but the (about-to-be-hidden) ad
 * chain and was reserving space for it -- so collapsing it removes a gap
 * rather than real content. */
export function shouldCollapseAncestor(ancestor: Element, adChain: Set<Element>, geom: Geometry): boolean {
  const tag = ancestor.tagName;
  if (tag === "BODY" || tag === "HTML" || tag === "MAIN" || tag === "ARTICLE" || tag === "SECTION") return false;
  const role = ancestor.getAttribute("role");
  if (role === "main" || role === "navigation" || role === "banner" || role === "contentinfo") return false;

  for (const child of ancestor.children) {
    if (adChain.has(child)) continue;
    const t = child.tagName;
    if (t === "SCRIPT" || t === "STYLE" || t === "LINK" || t === "TEMPLATE" || t === "NOSCRIPT") continue;
    if ((child as HTMLElement).hidden) continue;
    if (geom.isRendered(child)) return false; // real sibling content -- leave the ancestor alone
  }

  const height = geom.heightOf(ancestor);
  if (height >= MIN_RESERVED_PX) return true;
  const rect = ancestor.getBoundingClientRect();
  return AD_SLOT_SIZES.has(`${Math.round(rect.width)}x${Math.round(rect.height)}`);
}

function collapse(el: Element): void {
  el.setAttribute(HANDLED_ATTR, "");
}

function ensureStyle(doc: Document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `[${HANDLED_ATTR}]{display:none!important}`;
  (doc.head || doc.documentElement).append(style);
}

/** One collapse pass. Exported for tests; startAdCollapse schedules it. */
export function runAdCollapsePass(doc: Document, adNetworks: ReadonlySet<string>, geom: Geometry): number {
  const targets = findAdElements(doc, adNetworks);
  if (targets.length === 0) return 0;
  ensureStyle(doc);

  const boxes: Element[] = [];
  for (const ad of targets) {
    collapse(ad);
    if (ad.tagName !== "IFRAME" && ad.tagName !== "IMG") boxes.push(ad);
    const chain = new Set<Element>([ad]);
    let node: Element | null = ad.parentElement;
    for (let i = 0; i < MAX_ANCESTOR_WALK && node; i += 1) {
      if (!shouldCollapseAncestor(node, chain, geom)) break;
      collapse(node);
      boxes.push(node);
      chain.add(node);
      node = node.parentElement;
    }
  }
  revealWhenFilled(boxes, adNetworks);
  return targets.length;
}

/** Wire the two passes. No-op cleanup handle for symmetry with the surveyor. */
export function startAdCollapse(win: Window, adNetworks: ReadonlySet<string>): void {
  if (adNetworks.size === 0) return;
  const doc = win.document;
  const geom = domGeometry(win);
  const pass = (): void => {
    try {
      runAdCollapsePass(doc, adNetworks, geom);
    } catch {
      // A collapse pass is best-effort; never let it break the page.
    }
  };
  if (doc.readyState === "complete") pass();
  else win.addEventListener("load", pass, { once: true });
  win.setTimeout(pass, SECOND_PASS_DELAY_MS);
}
