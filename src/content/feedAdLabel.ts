// Pulled out of feedAdScanner.ts (which walks the live DOM and touches
// storage) so the actual matching logic is importable in tests without a
// browser environment.

// "Paid partnership" is left out: Instagram puts it on creators' own posts
// that a brand paid for, which people follow those creators to see. Hiding
// them took real posts out of the feed (2026-12-15).
const AD_LABELS = new Set(["sponsored", "ad", "promoted"]);

// Feeds commonly render the label sharing one text node with adjacent
// metadata -- e.g. Instagram's post header is "Sponsored · 2h" the same way
// an organic post's is "username · 2h", both as a single text node. Split
// on the separators these sites actually use between metadata segments and
// check each segment on its own, rather than only the whole node -- still
// an exact match per segment, so this doesn't degrade into a substring
// test. "Ad-free" stays rejected: with no separator present, the whole
// string is the only segment, and it isn't a match.
const SEGMENT_SEPARATOR = /[•·|]| - /;

function normalize(text: string): string {
  return text.replace(/\u00A0/g, " ").trim().toLowerCase();
}

export function isAdLabel(text: string): boolean {
  return text
    .split(SEGMENT_SEPARATOR)
    .map(normalize)
    .some((segment) => AD_LABELS.has(segment));
}

// The nearest ancestor considered a "whole post/card" worth hiding, tried
// in order. article covers Instagram's feed post/reel wrapper; the ytd-*
// renderers cover YouTube's various in-feed card types. LinkedIn's actual
// current post wrapper is `[role="listitem"]`, verified live against a real
// "Promoted" post (2026-08-23) -- [data-urn] and .feed-shared-update-v2
// didn't match on that same post despite being the commonly-documented
// selectors, apparently stale against LinkedIn's current markup, but kept
// as harmless fallbacks in case an older layout still uses them.
const AD_CONTAINER_SELECTOR = [
  "article",
  "ytd-rich-item-renderer",
  "ytd-video-renderer",
  "ytd-compact-video-renderer",
  "ytd-reel-item-renderer",
  "ytd-rich-shelf-renderer",
  "ytd-in-feed-ad-layout-renderer",
  '[role="listitem"]',
  "[data-urn]",
  ".feed-shared-update-v2",
  // Reddit's promoted posts, Facebook's feed posts.
  "shreddit-ad-post",
  "shreddit-post",
  "[aria-posinset]",
].join(",");

/** The element to hide for a label found on `labelHost`, or null if no
 * known "whole post/card" ancestor exists (nothing gets hidden in that
 * case, rather than guessing at the wrong container). */
export function findAdContainer(labelHost: Element): Element | null {
  return labelHost.closest(AD_CONTAINER_SELECTOR);
}

/** The rules that hide a marked post. Instagram only draws the posts near the
 * screen and works out which ones from each post's measured size. With
 * display:none the size is 0 and the feed goes blank a few posts later
 * (2026-12-21). At 1px, 40px or 100px it keeps adding and removing the same
 * posts and throws the reader back to them. 200px scrolled clean both ways
 * (live, 2026-12-26), so its posts (article) leave a gap that size. It
 * measures a post before a script can mark it, so its ads are also matched by
 * their link to facebook.com/ads (16 of 16 ads, 0 of 64 other posts). Reddit marks its
 * promoted posts by element name: no label needed. */
export function feedAdHideCss(hideClass: string): string {
  return (
    `.${hideClass}:not(article),shreddit-ad-post,shreddit-comments-page-ad{display:none!important}` +
    `article.${hideClass},article:has(a[href*="//www.facebook.com/ads/"]){height:200px!important;min-height:0!important;overflow:hidden!important;visibility:hidden!important}`
  );
}
