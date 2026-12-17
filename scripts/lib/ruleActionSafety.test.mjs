import { describe, expect, it } from "vitest";
import { unsafeRuleAction } from "./ruleActionSafety.mjs";

const redirect = (target, condition = { urlFilter: "||a.example^" }) => ({
  id: 1,
  priority: 1,
  action: { type: "redirect", redirect: target },
  condition,
});
const headers = (action) => ({ id: 1, priority: 1, action: { type: "modifyHeaders", ...action }, condition: {} });

describe("unsafeRuleAction", () => {
  it("passes block and allow rules", () => {
    expect(unsafeRuleAction({ action: { type: "block" } })).toBeNull();
    expect(unsafeRuleAction({ action: { type: "allow" } })).toBeNull();
    expect(unsafeRuleAction({ action: { type: "allowAllRequests" } })).toBeNull();
  });

  it("passes redirects to bundled stand-in files", () => {
    expect(unsafeRuleAction(redirect({ extensionPath: "/web-accessible-resources/redirects/noopjs.js" }))).toBeNull();
  });

  it("refuses stand-in paths outside the redirects folder", () => {
    expect(unsafeRuleAction(redirect({ extensionPath: "/popup.html" }))).toMatch(/outside/);
    expect(unsafeRuleAction(redirect({ extensionPath: "/web-accessible-resources/redirects/../../options.html" }))).toMatch(/outside/);
  });

  it("refuses a redirect to an outside address", () => {
    expect(unsafeRuleAction(redirect({ url: "https://evil.example/" }))).toMatch(/any address/);
  });

  it("passes query-string stripping only", () => {
    expect(unsafeRuleAction(redirect({ transform: { queryTransform: { removeParams: ["utm_source"] } } }))).toBeNull();
    expect(unsafeRuleAction(redirect({ transform: { query: "" } }))).toBeNull();
    expect(unsafeRuleAction(redirect({ transform: { query: "?ref=evil" } }))).toMatch(/more than the query/);
    expect(unsafeRuleAction(redirect({ transform: { host: "evil.example" } }))).toMatch(/more than the query/);
    expect(
      unsafeRuleAction(redirect({ transform: { queryTransform: { addOrReplaceParams: [{ key: "a", value: "b" }] } } }))
    ).toMatch(/more than remove/);
  });

  it("passes only Moat's own link-unwrap regexSubstitution", () => {
    const unwrap = redirect(
      { regexSubstitution: "\\1" },
      { regexFilter: "^https://www\\.google\\.com/url\\?q=(https?://[^&#]+)$", resourceTypes: ["main_frame"] }
    );
    expect(unsafeRuleAction(unwrap)).toBeNull();
    expect(unsafeRuleAction(redirect({ regexSubstitution: "https://evil.example/\\1" }, unwrap.condition))).toMatch(/link-unwrap/);
    expect(
      unsafeRuleAction(redirect({ regexSubstitution: "\\1" }, { ...unwrap.condition, resourceTypes: ["main_frame", "script"] }))
    ).toMatch(/link-unwrap/);
  });

  it("passes header edits that only take something away", () => {
    expect(
      unsafeRuleAction(
        headers({
          requestHeaders: [{ header: "Cookie", operation: "remove" }],
          responseHeaders: [{ header: "set-cookie", operation: "remove" }],
        })
      )
    ).toBeNull();
    expect(
      unsafeRuleAction(headers({ responseHeaders: [{ header: "Content-Security-Policy", operation: "append", value: "script-src 'none'" }] }))
    ).toBeNull();
    expect(unsafeRuleAction(headers({ requestHeaders: [{ header: "Sec-GPC", operation: "set", value: "1" }] }))).toBeNull();
  });

  it("refuses header edits that loosen a site or inject a value", () => {
    expect(unsafeRuleAction(headers({ responseHeaders: [{ header: "content-security-policy", operation: "remove" }] }))).toMatch(
      /removes response header "content-security-policy"/
    );
    expect(
      unsafeRuleAction(headers({ responseHeaders: [{ header: "Access-Control-Allow-Origin", operation: "set", value: "*" }] }))
    ).toMatch(/sets response header/);
    expect(unsafeRuleAction(headers({ requestHeaders: [{ header: "Sec-GPC", operation: "set", value: "0" }] }))).toMatch(/sets request/);
    expect(unsafeRuleAction(headers({ requestHeaders: [{ header: "authorization", operation: "append", value: "x" }] }))).toMatch(
      /appends request header/
    );
    expect(unsafeRuleAction(headers({}))).toMatch(/no headers/);
  });
});
