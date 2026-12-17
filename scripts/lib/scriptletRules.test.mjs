import { describe, expect, it } from "vitest";
import { adgArgs, buildScriptletBundles, keyPatterns, parseScriptletRules, scriptletSource } from "./scriptletRules.mjs";

describe("parseScriptletRules", () => {
  it("reads uBO and AdGuard rules into one map by host, under one name per function", () => {
    const { names, rules } = parseScriptletRules([
      "example.com##+js(aopr, ads.init)\n! a comment\nnews.org,~m.news.org#%#//scriptlet('abort-on-property-read', 'ads.init')",
    ]);
    expect(names).toEqual(["ubo-aopr"]);
    expect(rules["example.com"]).toEqual([[0, ["ads.init"]]]);
    expect(rules["news.org"]).toEqual([[0, ["ads.init"], ["m.news.org"]]]);
  });

  it("drops a rule an exception names, and turns everything off for #@#+js()", () => {
    const { rules, off } = parseScriptletRules([
      "a.com,b.com##+js(set, ads, false)\nb.com#@#+js(set, ads, false)\nc.com##+js(aopr, x)\nc.com#@#+js()",
    ]);
    expect(Object.keys(rules)).toEqual(["a.com"]);
    expect(off).toEqual(["c.com"]);
  });

  it("leaves out rules for every site, path-limited ones, window.open and trusted scriptlets", () => {
    const { rules } = parseScriptletRules([
      "##+js(aopr, x)\n[$path=/a]a.com##+js(aopr, x)\na.com##+js(nowoif)\na.com#%#//scriptlet('trusted-set-constant', 'a', '1')\na.com##+js(no-such-scriptlet)",
    ]);
    expect(rules).toEqual({});
  });

  it("keeps trusted-replace-argument (uBO's Ad Shield fix) but no other trusted scriptlet", () => {
    const { names, rules } = parseScriptletRules([
      "a.com#%#//scriptlet('trusted-replace-argument', 'Element.prototype.setAttribute', '1', 'replace:/error-report/', '')\nb.com#%#//scriptlet('trusted-set-constant', 'x', '1')",
    ]);
    expect(names).toEqual(["trusted-replace-argument"]);
    expect(Object.keys(rules)).toEqual(["a.com"]);
  });

  it("leaves YouTube to Moat's own handling", () => {
    const { rules } = parseScriptletRules(["youtube.com,m.youtube.com,youtube.*,example.com##+js(set, ytInitialPlayerResponse.adSlots, undefined)"]);
    expect(Object.keys(rules)).toEqual(["example.com"]);
  });

  it("keeps name.* as one key, with a match pattern per common ending", () => {
    const { rules } = parseScriptletRules(["site.*##+js(aopr, x)"]);
    expect(Object.keys(rules)).toEqual(["site.*"]);
    expect(keyPatterns("site.*")).toContain("*://*.site.net/*");
    expect(keyPatterns("a.com")).toEqual(["*://*.a.com/*"]);
  });
});

it("adgArgs keeps backslashes in regex arguments but unescapes the quote", () => {
  expect(adgArgs(String.raw`'set-constant', 'a\'b', '/\d+/'`)).toEqual(["set-constant", "a'b", String.raw`/\d+/`]);
});

it("scriptletSource gives a function that runs on its own", () => {
  const src = scriptletSource("abort-on-property-read");
  expect(src.startsWith("function abortOnPropertyRead(source, args)")).toBe(true);
});

it("puts each site in one bundle, with the code of every scriptlet it uses", () => {
  const parsed = parseScriptletRules(["a.com##+js(set, x, false)\nb.com##+js(aopr, y)\nc.com##+js(set, z, 0)\nc.com##+js(aopr, w)"]);
  const bundles = buildScriptletBundles(parsed, 4);
  const withCode = bundles.filter((b) => b.code);
  expect(withCode).toHaveLength(2);
  // set-constant is the bigger function, so c.com goes with a.com
  expect(bundles[0].patterns).toEqual(["*://*.a.com/*", "*://*.c.com/*"]);
  expect(bundles[1].patterns).toEqual(["*://*.b.com/*"]);
  expect(bundles[0].code).toContain("setConstant");
  expect(bundles[0].code).toContain("abortOnPropertyRead");
  expect(bundles[1].code).not.toContain("setConstant");
  // no site registered twice
  const all = withCode.flatMap((b) => b.patterns);
  expect(new Set(all).size).toBe(all.length);
  expect(() => buildScriptletBundles(parsed, 1)).toThrow(/slots/);
});

it("leaves out a subdomain's pattern when its site's pattern already covers it", () => {
  const parsed = parseScriptletRules(["shop.com,m.shop.com##+js(set, x, false)\nm.shop.com##+js(set, y, 0)"]);
  const mine = buildScriptletBundles(parsed, 4).find((b) => b.code);
  expect(mine.patterns).toEqual(["*://*.shop.com/*"]);
});

it("runs every rule for a site and its parent, each scriptlet in turn", async () => {
  const { runInNewContext } = await import("node:vm");
  const parsed = parseScriptletRules(["shop.com##+js(set, a, false)\nm.shop.com##+js(set, b, false)\nm.shop.com##+js(aopr, c)"]);
  const bundles = buildScriptletBundles(parsed, 4).filter((b) => b.code);
  const run = (hostname) => {
    const win = { location: { hostname }, a: true, b: true };
    win.window = win;
    for (const b of bundles) runInNewContext(b.code, win);
    let readC = true;
    try {
      void win.c;
    } catch {
      readC = false;
    }
    return { a: win.a, b: win.b, readC, hasC: Object.getOwnPropertyDescriptor(win, "c") !== undefined };
  };
  expect(run("m.shop.com")).toMatchObject({ a: false, b: false, hasC: true });
  expect(run("www.shop.com")).toMatchObject({ a: false, b: true, hasC: false });
});

it("a page bundle runs its rule on the listed site and its subdomains only", async () => {
  const { runInNewContext } = await import("node:vm");
  const parsed = parseScriptletRules(["shop.com,~m.shop.com##+js(set, adsEnabled, false)"]);
  const bundles = buildScriptletBundles(parsed, 4);
  const mine = bundles.find((b) => b.code);
  expect(mine.patterns).toEqual(["*://*.shop.com/*"]);
  const run = (hostname) => {
    const win = { location: { hostname }, adsEnabled: true };
    win.window = win;
    runInNewContext(mine.code, win);
    return win.adsEnabled;
  };
  expect(run("www.shop.com")).toBe(false);
  expect(run("m.shop.com")).toBe(true);
  expect(run("other.com")).toBe(true);
});

describe("uBO aliases", () => {
  it("runs uBO's nobab as AdGuard's prevent-bab", () => {
    const { names, rules } = parseScriptletRules(["a.com##+js(nobab)"]);
    expect(names).toEqual(["prevent-bab"]);
    expect(Object.keys(rules)).toEqual(["a.com"]);
  });
});
