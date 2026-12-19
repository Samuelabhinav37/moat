import { describe, expect, it } from "vitest";
import { findCulprits } from "./bisect.mjs";

const items = Array.from({ length: 40 }, (_, i) => `rule${i}`);

describe("findCulprits", () => {
  it("finds one culprit in few tries", async () => {
    let tries = 0;
    const got = await findCulprits(items, async (off) => (tries++, off.includes("rule27")));
    expect(got).toEqual(["rule27"]);
    expect(tries).toBeLessThanOrEqual(12);
  });
  it("finds two that only break the page together... or apart", async () => {
    // Page breaks if either is on: both must be off.
    expect(await findCulprits(items, async (off) => off.includes("rule3") && off.includes("rule31"))).toEqual(["rule3", "rule31"]);
  });
  it("returns nothing when turning everything off doesn't help", async () => {
    expect(await findCulprits(items, async () => false)).toEqual([]);
  });
});
