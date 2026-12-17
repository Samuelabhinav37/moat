// Progressive generic-cosmetic injection. cosmeticFilter.ts injects the
// always-on generic slice (genericHigh) and the domain-scoped rules up
// front; this surveys the DOM for the class/id tokens that actually appear
// on the page and asks the service worker for the token-anchored generic
// selectors filed under them -- so a page's style engine evaluates the
// handful of generic selectors relevant to it, not the whole ~17k set.
//
// Mirrors uBlock Origin's low-level-token surveyor: an initial pass, then a
// batched MutationObserver. When it stops finding anything new, or once it
// has walked MAX_SURVEY_NODES nodes (a mutation flood), it slows down
// instead of stopping: flushes come further apart, up to MAX_FLUSH_DELAY_MS,
// so an ad that an endless feed adds minutes later is still caught. The
// observer only notes which elements changed; their tokens are read at
// flush time, once per batch, so a slowed-down surveyor costs next to
// nothing between flushes.
//
// The token -> selector lookup lives in the service worker
// (background/cosmeticIndex.ts, reached via get-cosmetic-generics) so the
// ~684 KB generic index is never fetched or parsed on the page thread; this
// module only collects tokens, hashes them, and applies what comes back.
import { tokenHash } from "../shared/tokenHash";

const MAX_SURVEY_NODES = 100_000;
const FLUSH_DELAY_MS = 250;
// After this many consecutive flushes that turned up no new selector, each
// further quiet flush doubles the delay, up to MAX_FLUSH_DELAY_MS. A busy SPA
// feed that never adds an ad-relevant class costs one batch every 8 s.
const QUIET_FLUSHES_TO_SLOW_DOWN = 8;
const MAX_FLUSH_DELAY_MS = 8_000;
// Elements noted between flushes. Past this, the next flush reads the whole
// page once instead (cheaper than holding on to a flood of nodes).
const MAX_PENDING_ELEMENTS = 5_000;

/** The class and id tokens on one element. */
export function tokensOfElement(el: Element): string[] {
  const out: string[] = [];
  if (el.id) out.push(el.id);
  const classList = el.classList;
  for (let i = 0; i < classList.length; i += 1) {
    const token = classList[i];
    if (token) out.push(token);
  }
  return out;
}

/** Every class/id token on `root` and its descendants (only elements that
 * carry a class or id are visited). */
export function collectTokens(root: Element | Document | DocumentFragment): string[] {
  const out: string[] = [];
  if (root instanceof Element && (root.id || root.classList.length)) {
    out.push(...tokensOfElement(root));
  }
  const withAttr = root.querySelectorAll("[class],[id]");
  for (let i = 0; i < withAttr.length; i += 1) {
    const el = withAttr[i];
    if (el) out.push(...tokensOfElement(el));
  }
  return out;
}

export interface SurveyorHandle {
  stop(): void;
}

export interface SurveyorOptions {
  flushDelayMs?: number;
  maxFlushDelayMs?: number;
  maxSurveyNodes?: number;
  quietFlushesToSlowDown?: number;
}

/** Resolve a batch of class/id token hashes to the bundled generic selectors
 * filed under them (minus the current hostname's exceptions). Wired by
 * cosmeticFilter.ts to a get-cosmetic-generics message; rejects if the
 * service worker is momentarily unreachable. */
export type ResolveHashes = (hashes: string[]) => Promise<string[]>;

/**
 * Start surveying `doc` for cosmetic-relevant tokens. `alreadyInjected` is
 * the set of generic selectors cosmeticFilter.ts has already put on the page
 * (the genericHigh slice) so they're never re-emitted. `resolveHashes` turns
 * a batch of token hashes into selectors; `onNewSelectors` is called,
 * batched, with each new group to add.
 */
export function startSurveyor(
  doc: Document,
  alreadyInjected: Iterable<string>,
  resolveHashes: ResolveHashes,
  onNewSelectors: (selectors: string[]) => void,
  options: SurveyorOptions = {}
): SurveyorHandle {
  const flushDelayMs = options.flushDelayMs ?? FLUSH_DELAY_MS;
  const maxFlushDelayMs = Math.max(flushDelayMs, options.maxFlushDelayMs ?? MAX_FLUSH_DELAY_MS);
  const maxSurveyNodes = options.maxSurveyNodes ?? MAX_SURVEY_NODES;
  const quietFlushesToSlowDown = options.quietFlushesToSlowDown ?? QUIET_FLUSHES_TO_SLOW_DOWN;

  const seenHashes = new Set<string>();
  const injected = new Set(alreadyInjected);
  let nodesSurveyed = 0;
  let quietFlushes = 0;
  let stopped = false;
  // One resolveHashes call in flight at a time: keeps seenHashes / injected
  // bookkeeping and the quiet-flush count race-free across the await.
  let flushing = false;
  // Elements added or re-classed since the last flush, read at flush time.
  let pendingElements = new Set<Element>();
  let rescanPage = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function stop(): void {
    if (stopped) return;
    stopped = true;
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    pendingElements.clear();
    observer.disconnect();
  }

  /** How long to wait before the next flush: the normal delay while flushes
   * keep finding something, then doubling with each quiet one, and the
   * slowest pace for good once a mutation flood has used up the node budget. */
  function currentDelay(): number {
    if (nodesSurveyed >= maxSurveyNodes) return maxFlushDelayMs;
    const extra = quietFlushes - quietFlushesToSlowDown;
    if (extra < 0) return flushDelayMs;
    return Math.min(maxFlushDelayMs, Math.max(flushDelayMs, 1) * 2 ** (extra + 1));
  }

  /** Not-yet-seen token hashes from `tokens`, marked seen as they're pulled. */
  function newHashesFrom(tokens: string[]): string[] {
    const fresh: string[] = [];
    for (const token of tokens) {
      const hash = tokenHash(token);
      if (!seenHashes.has(hash)) {
        seenHashes.add(hash);
        fresh.push(hash);
      }
    }
    return fresh;
  }

  /** Tokens of everything noted since the last flush, in one walk each. */
  function takePendingTokens(): string[] {
    const elements = pendingElements;
    const wholePage = rescanPage;
    pendingElements = new Set();
    rescanPage = false;
    if (wholePage) {
      const tokens = collectTokens(doc);
      nodesSurveyed += doc.getElementsByTagName("*").length;
      return tokens;
    }
    const tokens: string[] = [];
    for (const el of elements) {
      // Gone again before the flush (a feed recycling its rows): nothing to hide.
      if (!el.isConnected) continue;
      tokens.push(...collectTokens(el));
      nodesSurveyed += 1 + el.getElementsByTagName("*").length;
    }
    return tokens;
  }

  /** Resolve `hashes` to selectors and inject the ones not already on the
   * page. Returns whether anything new was added. Holds `flushing` for the
   * duration so only one request is in flight at a time. */
  async function consume(hashes: string[]): Promise<boolean> {
    if (hashes.length === 0) return false;
    flushing = true;
    try {
      const selectors = await resolveHashes(hashes);
      if (stopped) return false;
      const fresh = selectors.filter((selector) => !injected.has(selector));
      if (fresh.length === 0) return false;
      for (const selector of fresh) injected.add(selector);
      onNewSelectors(fresh);
      return true;
    } catch {
      // A dropped message (service worker restarting) just means this
      // batch's generics don't land this round. The tokens stay marked seen
      // so we don't hammer a struggling worker with the same request;
      // genericHigh and the domain-scoped rules are already on the page.
      return false;
    } finally {
      flushing = false;
    }
  }

  function hasPending(): boolean {
    return rescanPage || pendingElements.size > 0;
  }

  async function flush(): Promise<void> {
    timer = undefined;
    if (stopped || flushing) return;
    const added = await consume(newHashesFrom(takePendingTokens()));
    if (stopped) return;
    quietFlushes = added ? 0 : quietFlushes + 1;
    if (hasPending()) schedule();
  }

  function schedule(): void {
    if (timer === undefined && !stopped && !flushing) timer = setTimeout(() => void flush(), currentDelay());
  }

  function note(el: Element): void {
    if (rescanPage) return;
    if (pendingElements.size >= MAX_PENDING_ELEMENTS) {
      pendingElements.clear();
      rescanPage = true;
      return;
    }
    pendingElements.add(el);
  }

  const observer = new MutationObserver((records) => {
    if (stopped) return;
    for (const record of records) {
      if (record.type === "attributes") {
        // Only the element itself changed: no need to walk its subtree.
        if (record.target instanceof Element && !rescanPage) {
          for (const token of tokensOfElement(record.target)) if (!seenHashes.has(tokenHash(token))) {
            note(record.target);
            break;
          }
        }
        continue;
      }
      for (const node of record.addedNodes) if (node instanceof Element) note(node);
    }
    if (hasPending()) schedule();
  });

  // Initial pass over whatever the parser has produced so far (at
  // document_start that's usually just <html><head>; the rest arrives as
  // mutations). Kicked immediately rather than after flushDelayMs, and
  // outside the quiet-flush accounting -- an empty first pass isn't a "quiet
  // flush". If mutations land while it's in flight, pick them up after.
  void consume(newHashesFrom(collectTokens(doc))).then(() => {
    if (!stopped && hasPending()) schedule();
  });
  observer.observe(doc.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "id"],
  });

  return { stop };
}
