// A small site icon beside each hostname in the Settings lists, so a long
// list can be scanned by logo. On Chrome it comes from the browser's own
// favicon cache (the "favicon" permission and the extension's /_favicon/
// endpoint): no network request, nothing leaves the device. Where that
// isn't available (Firefox), or the browser has no icon for the site yet,
// a tile with the site's first letter stands in.
//
// Two things the cache does that need handling, both read from the icon's
// pixels (the /_favicon/ URL is the extension's own origin, so a canvas can
// read it):
// - For a site it has no icon for, Chrome returns its grey globe, not an
//   error, so the letter tile would never show. The globe is recognized by
//   comparing against the icon Chrome gives for a site that can't exist.
// - Some sites serve a white logo to dark themes (GitHub). On the usual
//   white plate that's invisible, so a light icon gets a dark plate.
//
// Each icon sits on a rounded plate tinted with the icon's own colour, the
// way an app icon carries its brand colour (plateTint). A letter sits on a
// plain grey plate, so only real logos bring colour into a list.
import { siteName } from "../shared/siteName";

/** The first letter or digit of the site's name ("M" for store.manutd.com). */
export function siteInitial(hostname: string): string {
  const name = siteName(hostname);
  const match = name.match(/[\p{L}\p{N}]/u);
  return match ? match[0].toUpperCase() : "?";
}

/** The browser's cached icon for a site, or null where there isn't a cache to ask. */
export function faviconUrl(hostname: string, getURL: (path: string) => string, supported: boolean): string | null {
  if (!supported) return null;
  const url = new URL(getURL("/_favicon/"));
  url.searchParams.set("pageUrl", `https://${hostname}/`);
  // 64 so the icon stays sharp on its plate on high-density screens.
  url.searchParams.set("size", "64");
  return url.toString();
}

/** A reserved name (RFC 2606) no one can own, so Chrome has no icon for it
 * and answers with its default globe. */
export const NO_ICON_HOSTNAME = "moat-no-icon.invalid";

const SAMPLE = 16;

// One canvas for every icon on the page, marked for frequent reads so its
// pixels stay on the CPU. A new canvas per icon read back from the GPU
// each time, which cost Overview most of a second on load.
let sampler: { doc: Document; context: CanvasRenderingContext2D } | null = null;

/** The icon's pixels at a fixed small size, or null when they can't be
 * read (no canvas, or a cross-origin image). */
export function readPixels(doc: Document, img: HTMLImageElement): Uint8ClampedArray | null {
  try {
    if (!sampler || sampler.doc !== doc) {
      const canvas = doc.createElement("canvas");
      canvas.width = SAMPLE;
      canvas.height = SAMPLE;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return null;
      sampler = { doc, context };
    }
    const { context } = sampler;
    context.clearRect(0, 0, SAMPLE, SAMPLE);
    context.drawImage(img, 0, 0, SAMPLE, SAMPLE);
    return context.getImageData(0, 0, SAMPLE, SAMPLE).data;
  } catch {
    return null;
  }
}

/** Same picture, pixel for pixel. */
export function samePixels(a: Uint8ClampedArray | null, b: Uint8ClampedArray | null): boolean {
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** True when the icon's visible pixels are mostly very light, so it would
 * vanish on a white plate. Transparent pixels don't count. */
export function isLightIcon(pixels: Uint8ClampedArray): boolean {
  let visible = 0;
  let light = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]! < 128) continue;
    visible++;
    const luminance = 0.2126 * pixels[i]! + 0.7152 * pixels[i + 1]! + 0.0722 * pixels[i + 2]!;
    if (luminance > 215) light++;
  }
  return visible > 0 && light / visible > 0.8;
}

/** A light tint of the icon's main colour for its plate, or null for an
 * icon that is all greys (it keeps the plain white plate). White and near
 * black pixels are skipped, and colourful pixels count more. */
export function plateTint(pixels: Uint8ClampedArray): string | null {
  let r = 0;
  let g = 0;
  let b = 0;
  let weight = 0;
  let colourful = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]! < 160) continue;
    const pr = pixels[i]!;
    const pg = pixels[i + 1]!;
    const pb = pixels[i + 2]!;
    const max = Math.max(pr, pg, pb);
    const sat = (max - Math.min(pr, pg, pb)) / 255;
    if ((max > 235 && sat < 0.12) || max < 30) continue;
    if (sat > 0.25) colourful++;
    const w = 0.2 + sat;
    r += pr * w;
    g += pg * w;
    b += pb * w;
    weight += w;
  }
  if (!weight || !colourful) return null;
  const mix = (c: number) => Math.round(c / weight + (255 - c / weight) * 0.84);
  return `rgb(${mix(r)} ${mix(g)} ${mix(b)})`;
}

let defaultIcon: Promise<Uint8ClampedArray | null> | null = null;

/** The pixels of Chrome's default globe, read once per page. */
function defaultIconPixels(doc: Document, src: string): Promise<Uint8ClampedArray | null> {
  if (!defaultIcon) {
    const url = new URL(src);
    url.searchParams.set("pageUrl", `https://${NO_ICON_HOSTNAME}/`);
    defaultIcon = new Promise((resolve) => {
      const probe = doc.createElement("img");
      probe.addEventListener("load", () => resolve(readPixels(doc, probe)));
      probe.addEventListener("error", () => resolve(null));
      probe.src = url.toString();
    });
  }
  return defaultIcon;
}

const verdicts = new Map<string, "globe" | "light" | "ok">();
const tints = new Map<string, string | null>();

/** The same icon URL for the site's www. page, or null if it already is one.
 * Chrome keys cached icons by page, so a bare domain (cnn.com) often has none
 * while www.cnn.com does. */
export function withWww(iconUrl: string): string | null {
  const url = new URL(iconUrl);
  const page = url.searchParams.get("pageUrl");
  if (!page) return null;
  const pageUrl = new URL(page);
  if (pageUrl.hostname.startsWith("www.")) return null;
  pageUrl.hostname = `www.${pageUrl.hostname}`;
  url.searchParams.set("pageUrl", pageUrl.toString());
  return url.toString();
}

export function buildSiteIcon(doc: Document, hostname: string, first: string | null): HTMLElement {
  let src = first;
  const tile = doc.createElement("span");
  tile.className = "site-icon";
  tile.setAttribute("aria-hidden", "true");
  tile.textContent = siteInitial(hostname);
  tile.dataset.letter = "";
  if (src) {
    const img = doc.createElement("img");
    img.alt = "";
    img.width = 16;
    img.height = 16;
    img.decoding = "async";
    img.src = src;
    // Keep the letter until the icon has loaded and turned out to be the
    // site's own.
    img.addEventListener("load", () => {
      const url = src!;
      // Off the critical path: the letter tile shows until the browser is idle.
      const idle = (doc.defaultView as (Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }) | null)?.requestIdleCallback;
      const later = (cb: () => void) => (idle ? idle(cb, { timeout: 1500 }) : setTimeout(cb, 0));
      later(() => void defaultIconPixels(doc, url).then((globe) => {
        // The same site shows up in several lists: check its icon once.
        let verdict = verdicts.get(url);
        if (!verdict) {
          const pixels = readPixels(doc, img);
          verdict = samePixels(pixels, globe) ? "globe" : pixels && isLightIcon(pixels) ? "light" : "ok";
          verdicts.set(url, verdict);
        }
        if (verdict === "globe") {
          // One more try at the www. page before settling on the letter.
          const www = withWww(url);
          if (www) img.src = src = www;
          return;
        }
        if (verdict === "ok" && !tints.has(url)) {
          const pixels = readPixels(doc, img);
          tints.set(url, pixels ? plateTint(pixels) : null);
        }
        const tint = verdict === "ok" ? tints.get(url) : null;
        if (tint) tile.style.setProperty("--plate", tint);
        tile.textContent = "";
        delete tile.dataset.letter;
        tile.classList.add("has-img");
        if (verdict === "light") tile.classList.add("light-img");
        tile.append(img);
      }));
    });
  }
  return tile;
}
