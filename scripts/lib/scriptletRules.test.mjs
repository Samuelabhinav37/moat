import { describe, expect, it } from "vitest";
import { adgArgs, buildScriptletBundles, parseScriptletRules, scriptletSource } from "./scriptletRules.mjs";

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

  it("keeps name.* as one key", () => {
    const { rules } = parseScriptletRules(["site.*##+js(aopr, x)"]);
    expect(Object.keys(rules)).toEqual(["site.*"]);
  });
});

it("adgArgs keeps backslashes in regex arguments but unescapes the quote", () => {
  expect(adgArgs(String.raw`'set-constant', 'a\'b', '/\d+/'`)).toEqual(["set-constant", "a'b", String.raw`/\d+/`]);
});

it("scriptletSource gives a function that runs on its own", () => {
  const src = scriptletSource("abort-on-property-read");
  expect(src.startsWith("function abortOnPropertyRead(source, args)")).toBe(true);
});

it("puts each scriptlet in its own bundle, registered on every site", () => {
  const parsed = parseScriptletRules(["a.com##+js(set, x, false)\nb.com##+js(aopr, y)\nc.com##+js(set, z, 0)"]);
  const bundles = buildScriptletBundles(parsed, 4);
  expect(bundles.filter((b) => b.code)).toHaveLength(2);
  // A site list here is copied into every renderer by Chrome: the bundle checks the site.
  expect(bundles[0].patterns).toEqual(["<all_urls>"]);
  expect(bundles[2].patterns).toEqual([]);
  expect(bundles[1].code).not.toContain("setConstant");
  expect(() => buildScriptletBundles(parsed, 1)).toThrow(/slots/);
});

it("a page bundle runs its rule on the listed site and its subdomains only", async () => {
  const { runInNewContext } = await import("node:vm");
  const parsed = parseScriptletRules(["shop.com,~m.shop.com##+js(set, adsEnabled, false)"]);
  const bundles = buildScriptletBundles(parsed, 4);
  const mine = bundles.find((b) => b.code);
  const run = (hostname) => {
    const win = { location: { hostname }, adsEnabled: true };
    win.window = win;
    runInNewContext(mine.code, win);
    return win.adsEnabled;
  };
  expect(run("www.shop.com")).toBe(false);
  expect(run("m.shop.com")).toBe(true);
  expect(run("other.com")).toBe(true);
  expect(run("shop.com.evil.net")).toBe(true);
});

it("a name.* rule runs on the common endings only, at the site's own name", async () => {
  const { runInNewContext } = await import("node:vm");
  const parsed = parseScriptletRules(["dood.*,a.com,b.com,c.com,d.com##+js(set, adsEnabled, false)"]);
  const mine = buildScriptletBundles(parsed, 4).find((b) => b.code);
  const run = (hostname) => {
    const win = { location: { hostname }, adsEnabled: true };
    win.window = win;
    runInNewContext(mine.code, win);
    return win.adsEnabled;
  };
  expect(run("dood.to")).toBe(false);
  expect(run("www.dood.xyz")).toBe(false);
  expect(run("c.com")).toBe(false);
  expect(run("dood.example.com")).toBe(true);
  expect(run("dood.co.uk")).toBe(true);
  expect(run("e.com")).toBe(true);
});

describe("uBO aliases", () => {
  it("runs uBO's nobab as AdGuard's prevent-bab", () => {
    const { names, rules } = parseScriptletRules(["a.com##+js(nobab)"]);
    expect(names).toEqual(["prevent-bab"]);
    expect(Object.keys(rules)).toEqual(["a.com"]);
  });
});

describe("replaced requests keep their headers", () => {
  it.each(["json-prune-xhr-response", "ubo-xml-prune", "ubo-m3u-prune"])("%s copies them", (name) => {
    expect(scriptletSource(name)).toContain("forgedRequest.getAllResponseHeaders()");
  });

  it("a page reads the content type of a pruned reply", async () => {
    class XMLHttpRequest extends EventTarget {
      responseType = "";
      open() {}
      setRequestHeader() {}
      getResponseHeader(header) {
        return this.sent ? { "content-type": "application/json" }[header] : null;
      }
      getAllResponseHeaders() {
        return this.sent ? "content-type: application/json" : "";
      }
      send() {
        this.sent = true;
        Object.assign(this, { readyState: 4, status: 200, statusText: "OK", responseURL: "https://x.com/Home", responseXML: null });
        this.response = this.responseText = '{"ad":1,"post":2}';
        this.dispatchEvent(new Event("readystatechange"));
        this.dispatchEvent(new Event("load"));
      }
    }
    const { runInNewContext } = await import("node:vm");
    const win = { XMLHttpRequest, Event, Response, Request, Headers, setTimeout, console, location: { hostname: "x.com", href: "https://x.com/" }, document: {}, fetch() {} };
    win.window = win;
    const args = ["ad", "", "url:/Home"];
    runInNewContext(`(${scriptletSource("json-prune-xhr-response")})({ name: "t", args: ${JSON.stringify(args)}, engine: "extension", version: "", verbose: false }, ${JSON.stringify(args)})`, win);
    const xhr = new XMLHttpRequest();
    const loaded = new Promise((done) => xhr.addEventListener("load", done));
    xhr.open("GET", "https://x.com/Home");
    xhr.send();
    await loaded;
    expect(xhr.sent).toBeUndefined(); // the scriptlet's own request was sent instead
    expect(xhr.getResponseHeader("content-type")).toBe("application/json");
    expect(xhr.getAllResponseHeaders()).toContain("application/json");
    expect(JSON.parse(xhr.responseText)).toEqual({ post: 2 });
  });
});
