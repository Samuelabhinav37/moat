import { describe, expect, it } from "vitest";
import { ageHours } from "./liveFreshness.mjs";

describe("ageHours", () => {
  it("measures from the manifest's generated time", () => {
    expect(ageHours({ generated: "2026-11-18T13:10:45.000Z" }, Date.parse("2026-12-10T13:10:45.000Z"))).toBe(22 * 24);
  });
  it("is null for a manifest without a time", () => {
    expect(ageHours({})).toBeNull();
    expect(ageHours(null)).toBeNull();
  });
});
