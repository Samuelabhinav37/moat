// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { startProceduralCosmetic } from "./proceduralCosmetic";
import type { ProceduralRule } from "../types";

const rule = (partial: Partial<ProceduralRule> & { s: string }): ProceduralRule => ({
  t: [],
  x: partial.s + JSON.stringify(partial.t ?? []),
  ...partial,
});

const isHidden = (el: Element | null) => !!el && (el as HTMLElement).style.display === "none";
const settle = () => new Promise((r) => setTimeout(r, 20));

afterEach(() => {
  document.body.innerHTML = "";
});

describe("startProceduralCosmetic — task types", () => {
  it(":has-text hides the matching element", () => {
    document.body.innerHTML = `<div class="card">buy now</div><div class="card">Sponsored content</div>`;
    startProceduralCosmetic(document, [rule({ s: ".card", t: [["has-text", "Sponsored"]] })]);
    const cards = document.querySelectorAll(".card");
    expect(isHidden(cards[0]!)).toBe(false);
    expect(isHidden(cards[1]!)).toBe(true);
  });

  it(":has-text accepts a /regex/ argument", () => {
    document.body.innerHTML = `<p class="x">AD BREAK</p><p class="x">news</p>`;
    startProceduralCosmetic(document, [rule({ s: ".x", t: [["has-text", "/^ad\\b/i"]] })]);
    expect(isHidden(document.querySelectorAll(".x")[0]!)).toBe(true);
    expect(isHidden(document.querySelectorAll(".x")[1]!)).toBe(false);
  });

  it(":min-text-length filters by trimmed text length", () => {
    document.body.innerHTML = `<div class="q">short</div><div class="q">${"x".repeat(60)}</div>`;
    startProceduralCosmetic(document, [rule({ s: ".q", t: [["min-text-length", 50]] })]);
    expect(isHidden(document.querySelectorAll(".q")[0]!)).toBe(false);
    expect(isHidden(document.querySelectorAll(".q")[1]!)).toBe(true);
  });

  it(":upward(n) walks up to an ancestor and hides that", () => {
    document.body.innerHTML = `<section id="wrap"><div><span class="tag">Ad</span></div></section>`;
    startProceduralCosmetic(document, [rule({ s: ".tag", t: [["has-text", "Ad"], ["upward", 2]] })]);
    expect(isHidden(document.getElementById("wrap"))).toBe(true);
  });

  it(":upward(selector) hides the nearest matching ancestor", () => {
    document.body.innerHTML = `<div class="promo-box"><p><a class="lnk">x</a></p></div>`;
    startProceduralCosmetic(document, [rule({ s: ".lnk", t: [["upward-sel", ".promo-box"]] })]);
    expect(isHidden(document.querySelector(".promo-box"))).toBe(true);
  });

  it(":xpath with no prefix selects from the document", () => {
    document.body.innerHTML = `<div id="a" data-ad="1">x</div><div id="b">y</div>`;
    startProceduralCosmetic(document, [rule({ s: "", t: [["xpath", "//div[@data-ad]"]] })]);
    expect(isHidden(document.getElementById("a"))).toBe(true);
    expect(isHidden(document.getElementById("b"))).toBe(false);
  });

  it("a bare selector:remove() removes matching elements", () => {
    document.body.innerHTML = `<div class="banner">x</div><div class="keep">y</div>`;
    startProceduralCosmetic(document, [rule({ s: ".banner", t: [], r: 1 })]);
    expect(document.querySelector(".banner")).toBeNull();
    expect(document.querySelector(".keep")).not.toBeNull();
  });

  it("never removes <html>, <head> or <body>", () => {
    startProceduralCosmetic(document, [rule({ s: "body", t: [], r: 1 })]);
    expect(document.body).not.toBeNull();
  });
});

// Regression coverage for the regex-compilation cache: a /pattern/ literal is
// now parsed once per pattern string and reused across every element/pass,
// instead of being re-parsed from scratch every time. A cached RegExp with a
// global or sticky flag advances its own lastIndex as a side effect of
// test() -- reusing the *same instance* across several elements or passes
// without resetting it first would make later test() calls on later
// elements/passes see the wrong (stale-lastIndex) result. These would have
// been fine before caching, since every call used to build a brand-new
// RegExp; they're only a real risk once the cache reuses one.
describe("startProceduralCosmetic — regex cache correctness", () => {
  it("matches every element with a /pattern/g has-text, not just alternating ones", () => {
    document.body.innerHTML = `
      <div class="card">Sponsored one</div>
      <div class="card">Sponsored two</div>
      <div class="card">Sponsored three</div>
    `;
    startProceduralCosmetic(document, [rule({ s: ".card", t: [["has-text", "/Sponsored/g"]] })]);
    const cards = document.querySelectorAll(".card");
    expect([...cards].every((el) => isHidden(el))).toBe(true);
  });

  it("keeps matching correctly on a second pass with the same cached pattern", async () => {
    document.body.innerHTML = `<div class="card">Sponsored</div>`;
    startProceduralCosmetic(document, [rule({ s: ".card", t: [["has-text", "/Sponsored/g"]] })], {
      flushDelayMs: 0,
    });
    expect(isHidden(document.querySelector(".card"))).toBe(true);

    // A second element added after the first pass exercises the same cached
    // RegExp instance again, on a later pass.
    const el = document.createElement("div");
    el.className = "card";
    el.textContent = "Sponsored again";
    document.body.append(el);
    await settle();
    expect(isHidden(el)).toBe(true);
  });

  it("gives an unrelated pattern its own independent cache entry", () => {
    document.body.innerHTML = `<div class="a">Sponsored</div><div class="b">Promoted</div>`;
    startProceduralCosmetic(document, [
      rule({ s: ".a", t: [["has-text", "/Sponsored/gi"]] }),
      rule({ s: ".b", t: [["has-text", "/Promoted/gi"]] }),
    ]);
    expect(isHidden(document.querySelector(".a"))).toBe(true);
    expect(isHidden(document.querySelector(".b"))).toBe(true);
  });

  it(":matches-css also stays correct with a global-flagged value pattern", () => {
    document.body.innerHTML = `<div class="x" style="color: rgb(255, 0, 0)">a</div><div class="x" style="color: rgb(0, 128, 0)">b</div>`;
    startProceduralCosmetic(document, [
      rule({ s: ".x", t: [["matches-css", "", "color: /rgb\\(255, 0, 0\\)/g"]] }),
    ]);
    const els = document.querySelectorAll(".x");
    expect(isHidden(els[0]!)).toBe(true);
    expect(isHidden(els[1]!)).toBe(false);
  });
});

describe("startProceduralCosmetic — lifecycle", () => {
  it("applies to nodes added later, and still does after slowing down", async () => {
    const handle = startProceduralCosmetic(document, [rule({ s: ".late", t: [["has-text", "promo"]] })], {
      flushDelayMs: 0,
      maxFlushDelayMs: 30,
      quietFlushesToSlowDown: 2,
      fastWindowMs: 0,
    });

    const el = document.createElement("div");
    el.className = "late";
    el.textContent = "promo here";
    document.body.append(el);
    await settle();
    expect(isHidden(el)).toBe(true);

    // Well past the quiet threshold: the observer slows down but stays.
    for (let i = 0; i < 5; i += 1) {
      document.body.append(document.createElement("span"));
      await settle();
    }
    const late2 = document.createElement("div");
    late2.className = "late";
    late2.textContent = "promo two";
    document.body.append(late2);
    await new Promise((r) => setTimeout(r, 80));
    expect(isHidden(late2)).toBe(true);
    handle.stop();
  });

  it("keeps to the slowest pace once its passes have used their time budget", async () => {
    const handle = startProceduralCosmetic(document, [rule({ s: ".late", t: [["has-text", "promo"]] })], {
      flushDelayMs: 0,
      maxFlushDelayMs: 150,
      passBudgetMs: 0,
      fastWindowMs: 0,
    });
    document.body.append(document.createElement("span"));
    await settle();
    const el = document.createElement("div");
    el.className = "late";
    el.textContent = "promo";
    document.body.append(el);
    await new Promise((r) => setTimeout(r, 40));
    expect(isHidden(el)).toBe(false);
    await new Promise((r) => setTimeout(r, 200));
    expect(isHidden(el)).toBe(true);
    handle.stop();
  });

  it("stop() disconnects the observer", async () => {
    const handle = startProceduralCosmetic(document, [rule({ s: ".z", t: [["has-text", "x"]] })], { flushDelayMs: 0 });
    handle.stop();
    const el = document.createElement("div");
    el.className = "z";
    el.textContent = "x";
    document.body.append(el);
    await settle();
    expect(isHidden(el)).toBe(false);
  });

  it("drops invalid rules and is a no-op when none are valid", () => {
    const handle = startProceduralCosmetic(document, [
      rule({ s: "a".repeat(400), t: [["has-text", "x"]] }), // prefix too long
      rule({ s: ".a", t: [["xpath", "//a<b"]] }), // unsafe xpath arg
      rule({ s: "", t: [] }), // empty + no remove
    ]);
    // No throw, inert handle.
    expect(() => handle.stop()).not.toThrow();
  });

  it("one throwing rule doesn't stop the others", () => {
    document.body.innerHTML = `<div class="ok">Sponsored</div>`;
    startProceduralCosmetic(document, [
      rule({ s: ":::bad-css", t: [["has-text", "x"]] }), // querySelectorAll throws
      rule({ s: ".ok", t: [["has-text", "Sponsored"]] }),
    ]);
    expect(isHidden(document.querySelector(".ok"))).toBe(true);
  });
});

describe("startProceduralCosmetic — next-frame passes while the page loads", () => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));

  it("hides a slot added during the window by the next frame, before the debounced flush", async () => {
    const handle = startProceduralCosmetic(document, [rule({ s: ".slot", t: [["has-text", "Advertisement"]] })], {
      flushDelayMs: 60_000,
    });
    const el = document.createElement("div");
    el.className = "slot";
    el.textContent = "Advertisement";
    document.body.append(el);
    await frame();
    await frame();
    expect(isHidden(el)).toBe(true);
    handle.stop();
  });

  it("waits for the debounced flush once the window is over", async () => {
    const handle = startProceduralCosmetic(document, [rule({ s: ".slot", t: [["has-text", "Advertisement"]] })], {
      flushDelayMs: 60_000,
      fastWindowMs: 0,
    });
    const el = document.createElement("div");
    el.className = "slot";
    el.textContent = "Advertisement";
    document.body.append(el);
    await frame();
    await frame();
    expect(isHidden(el)).toBe(false);
    handle.stop();
  });

  it("stops next-frame passes once they've used their time budget", async () => {
    // Every performance.now() call jumps 60 ms, so the first pass alone uses
    // up the 50 ms budget and later slots wait for the debounced flush.
    let now = 0;
    const spy = vi.spyOn(performance, "now").mockImplementation(() => (now += 60));
    const handle = startProceduralCosmetic(document, [rule({ s: ".slot", t: [["has-text", "Advertisement"]] })], {
      flushDelayMs: 60_000,
    });
    const add = () => {
      const el = document.createElement("div");
      el.className = "slot";
      el.textContent = "Advertisement";
      document.body.append(el);
      return el;
    };
    const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));
    const first = add();
    await frame(); await frame();
    const second = add();
    await frame(); await frame();
    spy.mockRestore();
    expect(isHidden(first)).toBe(true);
    expect(isHidden(second)).toBe(false);
    handle.stop();
  });

  it("a flush after a busy next-frame pass doesn't count as quiet", async () => {
    // quietFlushesToSlowDown 1: if the flush counted the frame-pass batch as
    // quiet, the next wait would double to 200 ms and the second slot, added
    // after the next-frame window, would still be visible at 150 ms.
    const handle = startProceduralCosmetic(document, [rule({ s: ".slot", t: [["has-text", "Advertisement"]] })], {
      flushDelayMs: 100,
      maxFlushDelayMs: 2_000,
      quietFlushesToSlowDown: 1,
      fastWindowMs: 100,
    });
    const add = () => {
      const el = document.createElement("div");
      el.className = "slot";
      el.textContent = "Advertisement";
      document.body.append(el);
      return el;
    };
    add();
    await new Promise((r) => setTimeout(r, 130));
    const second = add();
    await new Promise((r) => setTimeout(r, 150));
    expect(isHidden(second)).toBe(true);
    handle.stop();
  });
});
