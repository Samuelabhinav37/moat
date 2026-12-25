// Remembers the last link a person clicked (or right-clicked, for "Open in new
// tab") in this frame, and tells the background when it asks. That is how
// popupGuard.ts tells a tab the person opened from an ad's pop-up; uBlock
// Origin draws the same line (uBlock issues 2919 and 1912). Kept in the page
// and asked for only when a new tab is about to be closed, so ordinary clicks
// cost nothing.
import browser from "webextension-polyfill";
import type { WasLinkClickedMessage } from "../types";

let clicked: { link: HTMLAnchorElement | HTMLAreaElement; href: string } | null = null;

function remember(event: Event): void {
  if (!event.isTrusted) return;
  const link = event.composedPath().find((n): n is HTMLAnchorElement | HTMLAreaElement => n instanceof HTMLAnchorElement || n instanceof HTMLAreaElement);
  clicked = link?.href ? { link, href: link.href } : null;
}

/** True when `url` is where the last clicked link goes, as it was at the
 * click or as the page rewrote it while handling the click. */
export function wasLinkClicked(url: string): boolean {
  return clicked !== null && (clicked.href === url || clicked.link.href === url);
}

export function rememberClickedLinks(): void {
  for (const type of ["click", "auxclick", "contextmenu"]) window.addEventListener(type, remember, true);
  browser.runtime.onMessage.addListener((message: unknown) => {
    const ask = message as WasLinkClickedMessage | null;
    return ask?.type === "was-link-clicked" ? Promise.resolve(wasLinkClicked(ask.url)) : undefined;
  });
}
