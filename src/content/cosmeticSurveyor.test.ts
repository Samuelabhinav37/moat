// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { collectTokens, startSurveyor, tokensOfElement, type ResolveHashes } from "./cosmeticSurveyor";
import { tokenHash } from "../shared/tokenHash";

/** A short pause -- enough for the MutationObserver microtask under normal
 * conditions. Used only where the expectation is that *nothing* happened. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 10));

/** Poll `predicate` until it holds or the timeout elapses. Robust against a
 * loaded machine slipping the 0ms flush timer + async resolveHashes hop past
 * a fixed sleep (this suite runs alongside 60+ other files). */
async function waitFor(predicate: () => boolean, timeout = 1000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`waitFor: condition not met within ${timeout}ms`);
}

/** Fake of the service-worker get-cosmetic-generics lookup: a
 * genericByHash-style map, plus selectors this host excepts. */
const resolver =
  (byHash: Record<string, string[]>, excluded: string[] = []): ResolveHashes =>
  async (hashes) => {
    const out = new Set<string>();
    for (const hash of hashes) {
      for (const selector of byHash[hash] ?? []) {
        if (!excluded.includes(selector)) out.add(selector);
      }
    }
    return [...out];
  };

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("tokensOfElement", () => {
  it("returns the id and every class", () => {
    const el = document.createElement("div");
    el.id = "main";
    el.className = "ad promoted big";
    expect(tokensOfElement(el).sort()).toEqual(["ad", "big", "main", "promoted"]);
  });

  it("returns nothing for an element with no class or id", () => {
    expect(tokensOfElement(document.createElement("span"))).toEqual([]);
  });
});

describe("collectTokens", () => {
  it("gathers tokens from the root and its descendants that carry a class or id", () => {
    const root = document.createElement("section");
    root.className = "wrap";
    root.innerHTML = '<div class="a"></div><p>text</p><span id="b"><i class="c"></i></span>';
    expect(collectTokens(root).sort()).toEqual(["a", "b", "c", "wrap"]);
  });
});

describe("startSurveyor", () => {
  it("emits the token-anchored selectors for tokens already in the DOM at start", async () => {
    document.body.innerHTML = '<div class="ad-slot"></div>';
    const onNew = vi.fn();
    startSurveyor(document, [], resolver({ [tokenHash("ad-slot")]: [".ad-slot"] }), onNew, { flushDelayMs: 0 });
    await waitFor(() => onNew.mock.calls.length > 0);
    expect(onNew).toHaveBeenCalledWith([".ad-slot"]);
  });

  it("emits selectors when a matching token appears via a later mutation", async () => {
    const onNew = vi.fn();
    startSurveyor(document, [], resolver({ [tokenHash("promo-card")]: [".promo-card"] }), onNew, { flushDelayMs: 0 });
    await tick();
    expect(onNew).not.toHaveBeenCalled();

    const el = document.createElement("div");
    el.className = "promo-card";
    document.body.append(el);
    await waitFor(() => onNew.mock.calls.length > 0);

    expect(onNew).toHaveBeenCalledWith([".promo-card"]);
  });

  it("never re-emits a selector already injected up front", async () => {
    document.body.innerHTML = '<div class="ad"></div>';
    const onNew = vi.fn();
    startSurveyor(document, [".ad"], resolver({ [tokenHash("ad")]: [".ad", ".ad-wrap"] }), onNew, { flushDelayMs: 0 });
    await waitFor(() => onNew.mock.calls.length > 0);
    expect(onNew).toHaveBeenCalledWith([".ad-wrap"]);
  });

  it("respects the exceptions the resolver applies for this domain", async () => {
    document.body.innerHTML = '<div class="ad"></div>';
    const onNew = vi.fn();
    startSurveyor(
      document,
      [],
      resolver({ [tokenHash("ad")]: [".ad", ".ad-wrap"] }, [".ad-wrap"]),
      onNew,
      { flushDelayMs: 0 }
    );
    await waitFor(() => onNew.mock.calls.length > 0);
    expect(onNew).toHaveBeenCalledWith([".ad"]);
  });

  it("keeps only one resolveHashes call in flight at a time", async () => {
    let active = 0;
    let maxActive = 0;
    const slow: ResolveHashes = async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 10));
      active -= 1;
      return [];
    };
    startSurveyor(document, [], slow, vi.fn(), { flushDelayMs: 0 });
    for (let i = 0; i < 4; i += 1) {
      const el = document.createElement("div");
      el.className = `t-${i}`;
      document.body.append(el);
      await new Promise((r) => setTimeout(r, 1));
    }
    await new Promise((r) => setTimeout(r, 80));
    expect(maxActive).toBe(1);
  });

  it("stop() disconnects: no further emissions after a later mutation", async () => {
    const onNew = vi.fn();
    const handle = startSurveyor(document, [], resolver({ [tokenHash("late")]: [".late"] }), onNew, { flushDelayMs: 0 });
    handle.stop();

    const el = document.createElement("div");
    el.className = "late";
    document.body.append(el);
    await tick();

    expect(onNew).not.toHaveBeenCalled();
  });

  it("slows down after quiet flushes but still catches an ad added later", async () => {
    const onNew = vi.fn();
    startSurveyor(document, [], resolver({ [tokenHash("wanted")]: [".wanted"] }), onNew, {
      flushDelayMs: 0,
      maxFlushDelayMs: 40,
      quietFlushesToSlowDown: 2,
    });

    // Well past the threshold, even if some appends coalesce into one flush.
    for (let i = 0; i < 8; i += 1) {
      const el = document.createElement("div");
      el.className = `noise-${i}`;
      document.body.append(el);
      await new Promise((r) => setTimeout(r, 15));
    }

    const el = document.createElement("div");
    el.className = "wanted";
    document.body.append(el);
    await waitFor(() => onNew.mock.calls.length > 0);
    expect(onNew).toHaveBeenCalledWith([".wanted"]);
  });

  it("spaces flushes further apart while they find nothing", async () => {
    const calls: number[] = [];
    const counting: ResolveHashes = async () => {
      calls.push(Date.now());
      return [];
    };
    // Fake timers: real 2 ms timers are ~15 ms on Windows, which changed the count.
    vi.useFakeTimers();
    try {
      startSurveyor(document, [], counting, vi.fn(), { flushDelayMs: 5, maxFlushDelayMs: 80, quietFlushesToSlowDown: 1 });
      await vi.advanceTimersByTimeAsync(10);
      calls.length = 0;
      // A feed adding a new row every 2 ms for 400 ms.
      for (let i = 0; i < 200; i += 1) {
        const el = document.createElement("div");
        el.className = `row-${i}`;
        document.body.append(el);
        await vi.advanceTimersByTimeAsync(2);
      }
      // Without slowing down that's about 400 / 5 = 80 lookups.
      expect(calls.length).toBeLessThan(20);
      const gaps = calls.slice(1).map((t, i) => t - calls[i]!);
      expect(Math.max(...gaps)).toBeGreaterThanOrEqual(60);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reads a row's tokens once per batch, skipping rows already removed", async () => {
    const seen: string[][] = [];
    const recording: ResolveHashes = async (hashes) => {
      seen.push(hashes);
      return [];
    };
    startSurveyor(document, [], recording, vi.fn(), { flushDelayMs: 20 });
    await tick();
    seen.length = 0;
    const kept = document.createElement("div");
    kept.className = "kept";
    const gone = document.createElement("div");
    gone.className = "gone";
    document.body.append(kept, gone);
    gone.remove();
    await waitFor(() => seen.length > 0);
    expect(seen.flat()).toEqual([tokenHash("kept")]);
  });
});
