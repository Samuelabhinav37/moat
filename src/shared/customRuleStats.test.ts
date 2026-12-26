import { describe, expect, it } from "vitest";
import { customRuleStatKey } from "./customRuleStats";

describe("customRuleStatKey", () => {
  it("distinguishes hide vs gray for the same hostname/selector", () => {
    expect(customRuleStatKey("hide", "example.com", ".ad")).not.toBe(customRuleStatKey("gray", "example.com", ".ad"));
  });

  it("distinguishes different hostnames or selectors", () => {
    expect(customRuleStatKey("hide", "example.com", ".ad")).not.toBe(customRuleStatKey("hide", "other.com", ".ad"));
    expect(customRuleStatKey("hide", "example.com", ".ad")).not.toBe(customRuleStatKey("hide", "example.com", ".ad2"));
  });
});
