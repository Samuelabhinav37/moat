// Runtime engine for procedural (extended-selector) cosmetic rules --
// :has-text(), :matches-css(), :xpath(), :upward(), :min-text-length(),
// :remove(). A plain <style> can't express these: they depend on the live
// DOM's text / computed style / structure, so they need JS re-evaluating as
// the page mutates.
//
// The rules come from cosmetics-meta.json via the get-procedural-rules
// message (background/cosmeticIndex.ts), built from the filter lists by
// scripts/lib/parseProceduralSelector.mjs. Every rule is re-validated here
// (isSafeProcedural*) before it runs, and each rule's whole evaluation is
// wrapped so a bad one can't break the page or the other rules.
//
// Budgeted like cosmeticSurveyor.ts: an initial pass, then a batched
// MutationObserver that slows down once it stops finding anything (each
// quiet flush doubles the wait, up to MAX_FLUSH_DELAY_MS) and keeps to the
// slowest pace once its passes have used PASS_BUDGET_MS in all. It never
// stops on its own, so a "Sponsored" post an endless feed adds minutes
// later is still hidden.
import { isSafeProceduralPrefix, isSafeProceduralTask } from "../shared/proceduralSafety";
import type { ProceduralRule, ProceduralTask } from "../types";
import { pageMarker } from "./pageMarker";

const FLUSH_DELAY_MS = 300;
const QUIET_FLUSHES_TO_SLOW_DOWN = 6;
const MAX_FLUSH_DELAY_MS = 10_000;
// Total time the debounced passes may take before they keep to the slowest
// pace. A pass is usually 0.3 ms or less, so this is thousands of passes on
// an ordinary page and about a hundred on a huge one with a broad rule.
const PASS_BUDGET_MS = 1_000;
// While the page is first loading (and often re-rendering itself, as React
// sites do on hydration), a slot the debounced flush hides 300 ms later has
// already painted, and hiding it then shifts the page (weather.com's
// ".bg-gray-100:has-text(Advertisement)" moved everything 298px, twice).
// For this window each mutation batch also gets a pass in the next animation
// frame, which runs before that frame paints. These passes are extra: the
// debounced flush still runs and sets the pace.
const FAST_WINDOW_MS = 3000;
const MAX_FAST_PASSES = 120;
// A pass with a site's real rules took 0.3 ms or less (median) on the busiest
// sites measured; this caps what a huge page with a broad rule could cost.
const FAST_BUDGET_MS = 50;
export const HIDDEN_ATTR = `data-${pageMarker()}`;

// A rule's task patterns are static strings fixed at parse time -- the same
// pattern gets re-parsed by toRegExp() on every element, on every pass, for
// as long as the observer stays alive, which is pure waste once compiled the
// first time. Cached by pattern string rather than
// precomputed once per rule up front, since the same literal pattern can
// legitimately appear in more than one rule's tasks.
const regexCache = new Map<string, RegExp | null>();

function toRegExp(pattern: string): RegExp | null {
  const cached = regexCache.get(pattern);
  if (cached !== undefined) return cached;
  const m = pattern.match(/^\/(.*)\/([a-z]*)$/is);
  let compiled: RegExp | null = null;
  if (m) {
    try {
      compiled = new RegExp(m[1] ?? "", m[2] ?? "");
    } catch {
      compiled = null;
    }
  }
  regexCache.set(pattern, compiled);
  return compiled;
}

// Resetting lastIndex before every test() is what makes reusing one cached
// RegExp instance across many calls safe: a /pattern/g or /pattern/y match
// advances lastIndex as a side effect, and a *fresh* RegExp (what this file
// used to create on every single call, before caching) never carried that
// state between calls in the first place. A no-op for the vastly more common
// non-global/non-sticky pattern, so this costs nothing to always do.
function testRegExp(re: RegExp, text: string): boolean {
  re.lastIndex = 0;
  return re.test(text);
}

function textMatches(text: string, pattern: string): boolean {
  const re = toRegExp(pattern);
  return re ? testRegExp(re, text) : text.includes(pattern);
}

function xpathFrom(doc: Document, context: Node, expr: string): Element[] {
  const out: Element[] = [];
  const result = doc.evaluate(expr, context, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < result.snapshotLength; i += 1) {
    const node = result.snapshotItem(i);
    if (node instanceof Element) out.push(node);
  }
  return out;
}

function runTask(task: ProceduralTask, els: Element[], doc: Document): Element[] {
  switch (task[0]) {
    case "has-text":
      return els.filter((el) => textMatches(el.textContent ?? "", task[1]));
    case "min-text-length":
      return els.filter((el) => (el.textContent ?? "").trim().length >= task[1]);
    case "upward": {
      const seen = new Set<Element>();
      for (const el of els) {
        let cur: Element | null = el;
        for (let i = 0; i < task[1] && cur; i += 1) cur = cur.parentElement;
        if (cur) seen.add(cur);
      }
      return [...seen];
    }
    case "upward-sel": {
      const seen = new Set<Element>();
      for (const el of els) {
        // Strictly an ancestor -- start the closest() search at the parent.
        const found = el.parentElement?.closest(task[1]) ?? null;
        if (found) seen.add(found);
      }
      return [...seen];
    }
    case "matches-css": {
      const pseudo = task[1] || null;
      const spec = task[2];
      const colon = spec.indexOf(":");
      const prop = spec.slice(0, colon).trim();
      const wantRaw = spec.slice(colon + 1).trim();
      const wantRe = toRegExp(wantRaw);
      return els.filter((el) => {
        const got = getComputedStyle(el, pseudo).getPropertyValue(prop).trim();
        return wantRe ? testRegExp(wantRe, got) : got === wantRaw;
      });
    }
    case "xpath": {
      const seen = new Set<Element>();
      for (const el of els) for (const found of xpathFrom(doc, el, task[1])) seen.add(found);
      return [...seen];
    }
    default:
      return [];
  }
}

/** The elements a rule currently selects, or [] on any error. */
function selectFor(rule: ProceduralRule, doc: Document): Element[] {
  try {
    let els: Element[];
    if (rule.s === "") {
      // Parser guarantees a prefix unless the chain starts with :xpath().
      const first = rule.t[0];
      if (!first || first[0] !== "xpath") return [];
      els = xpathFrom(doc, doc, first[1]);
      for (let i = 1; i < rule.t.length; i += 1) {
        const task = rule.t[i];
        if (!task) break;
        els = runTask(task, els, doc);
        if (els.length === 0) return [];
      }
      return els;
    }
    els = [...doc.querySelectorAll(rule.s)];
    for (const task of rule.t) {
      els = runTask(task, els, doc);
      if (els.length === 0) return [];
    }
    return els;
  } catch {
    return [];
  }
}

const NEVER_REMOVE = new Set(["HTML", "HEAD", "BODY"]);

function isValid(rule: ProceduralRule): boolean {
  if (rule.s !== "" && !isSafeProceduralPrefix(rule.s)) return false;
  if (!Array.isArray(rule.t)) return false;
  // Empty task chain is only meaningful as a bare `selector:remove()`.
  if (rule.t.length === 0) return rule.r === 1 && rule.s !== "";
  return rule.t.every((task) => Array.isArray(task) && isSafeProceduralTask(task));
}

export interface ProceduralHandle {
  stop(): void;
}

export interface ProceduralOptions {
  flushDelayMs?: number;
  maxFlushDelayMs?: number;
  quietFlushesToSlowDown?: number;
  passBudgetMs?: number;
  /** How long after start mutations also get a next-frame pass; 0 turns it off. */
  fastWindowMs?: number;
}

/**
 * Start applying `rules` to `doc` and keep them applied as it mutates.
 * Returns a handle whose stop() disconnects everything. A no-op (returns an
 * inert handle) when there are no valid rules.
 */
export function startProceduralCosmetic(
  doc: Document,
  rules: ProceduralRule[],
  options: ProceduralOptions = {}
): ProceduralHandle {
  const flushDelayMs = options.flushDelayMs ?? FLUSH_DELAY_MS;
  const maxFlushDelayMs = Math.max(flushDelayMs, options.maxFlushDelayMs ?? MAX_FLUSH_DELAY_MS);
  const quietFlushesToSlowDown = options.quietFlushesToSlowDown ?? QUIET_FLUSHES_TO_SLOW_DOWN;
  const passBudgetMs = options.passBudgetMs ?? PASS_BUDGET_MS;
  const fastUntil = Date.now() + (options.fastWindowMs ?? FAST_WINDOW_MS);
  const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : undefined;

  const active = rules.filter(isValid);
  if (active.length === 0) return { stop() {} };

  let stopped = false;
  let quietFlushes = 0;
  let passSpentMs = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame: number | undefined;
  let fastPasses = 0;
  let fastSpentMs = 0;
  // Elements the next-frame passes acted on since the last flush, so the
  // flush still counts that batch as busy rather than quiet.
  let fastActed = 0;

  function actOn(rule: ProceduralRule, els: Element[]): number {
    let acted = 0;
    for (const el of els) {
      try {
        if (rule.r) {
          if (el !== doc.documentElement && !NEVER_REMOVE.has(el.tagName) && el.isConnected) {
            el.remove();
            acted += 1;
          }
        } else if (!el.hasAttribute(HIDDEN_ATTR)) {
          el.setAttribute(HIDDEN_ATTR, "");
          (el as HTMLElement).style.setProperty("display", "none", "important");
          acted += 1;
        }
      } catch {
        // one element failing shouldn't abort the rest of the rule
      }
    }
    return acted;
  }

  function pass(): number {
    let acted = 0;
    for (const rule of active) acted += actOn(rule, selectFor(rule, doc));
    return acted;
  }

  function stop(): void {
    if (stopped) return;
    stopped = true;
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
    observer.disconnect();
  }

  /** The wait before the next debounced pass: normal while passes find
   * something, then doubling with each quiet one, and the slowest pace for
   * good once the passes have used their time budget. */
  function currentDelay(): number {
    if (passSpentMs >= passBudgetMs) return maxFlushDelayMs;
    const extra = quietFlushes - quietFlushesToSlowDown;
    if (extra < 0) return flushDelayMs;
    return Math.min(maxFlushDelayMs, Math.max(flushDelayMs, 1) * 2 ** (extra + 1));
  }

  function flush(): void {
    timer = undefined;
    if (stopped) return;
    const t0 = performance.now();
    const acted = pass() + fastActed;
    passSpentMs += performance.now() - t0;
    fastActed = 0;
    quietFlushes = acted > 0 ? 0 : quietFlushes + 1;
  }

  function fastFlush(): void {
    frame = undefined;
    if (stopped) return;
    fastPasses += 1;
    const t0 = performance.now();
    fastActed += pass();
    fastSpentMs += performance.now() - t0;
  }

  function schedule(): void {
    if (stopped) return;
    if (timer === undefined) timer = setTimeout(flush, currentDelay());
    if (raf && frame === undefined && fastPasses < MAX_FAST_PASSES && fastSpentMs < FAST_BUDGET_MS && Date.now() < fastUntil) frame = raf(fastFlush);
  }

  const observer = new MutationObserver(() => {
    if (!stopped) schedule();
  });

  // First pass now; then watch for the DOM changing under it.
  pass();
  observer.observe(doc.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "style"],
  });

  return { stop };
}
