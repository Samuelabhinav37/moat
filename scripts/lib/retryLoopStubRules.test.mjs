import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { buildRetryLoopStubRules, isRetryLoopStubRule, RETRY_LOOP_STUBS, retryLoopStubResources } from "./retryLoopStubRules.mjs";

describe("buildRetryLoopStubRules", () => {
  it("redirects each stub to its bundled empty resource, above plain blocks", () => {
    const [rule] = buildRetryLoopStubRules();
    expect(rule).toEqual({
      id: 1,
      priority: 1001,
      action: { type: "redirect", redirect: { extensionPath: "/web-accessible-resources/redirects/noopjson.json" } },
      condition: { urlFilter: "||cdn-media.brightline.tv/config/", resourceTypes: ["xmlhttprequest"], initiatorDomains: ["cnn.com"] },
    });
  });

  it("is the only kind of fetch stand-in allowed, and only as built", () => {
    const [rule] = buildRetryLoopStubRules();
    expect(isRetryLoopStubRule(rule)).toBe(true);
    expect(isRetryLoopStubRule({ ...rule, condition: { ...rule.condition, initiatorDomains: undefined } })).toBe(false);
    expect(isRetryLoopStubRule({ ...rule, condition: { ...rule.condition, initiatorDomains: ["cnn.com", "evil.example"] } })).toBe(false);
  });

  it("answers fetch/XHR only on the site each stub was measured on", () => {
    for (const stub of RETRY_LOOP_STUBS.filter((s) => s.resourceTypes.includes("xmlhttprequest"))) {
      expect(stub.initiatorDomains?.length, stub.urlFilter).toBeGreaterThan(0);
      expect(stub.resourceTypes).toEqual(["xmlhttprequest"]);
    }
  });

  it("answers anything else only as a script (Google's ad loaders)", () => {
    const others = RETRY_LOOP_STUBS.filter((s) => !s.resourceTypes.includes("xmlhttprequest"));
    expect(others.map((s) => s.resourceTypes)).toEqual([["script"], ["script"]]);
  });

  it("gives every rule a unique id", () => {
    const ids = buildRetryLoopStubRules().map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("only uses resources that @adguard/scriptlets ships", () => {
    for (const name of retryLoopStubResources()) {
      expect(existsSync(`node_modules/@adguard/scriptlets/dist/redirect-files/${name}`), name).toBe(true);
    }
    expect(RETRY_LOOP_STUBS.length).toBeGreaterThan(0);
  });
});
