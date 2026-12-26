import { describe, expect, it } from "vitest";
import { isGroupOn } from "./filterPresets";

describe("isGroupOn", () => {
  it("reads an untouched list as on, except page blocking, which waits to be asked", () => {
    expect(isGroupOn({}, "ads")).toBe(true);
    expect(isGroupOn({}, "ad-pages")).toBe(false);
    expect(isGroupOn({ "ad-pages": true }, "ad-pages")).toBe(true);
  });
});
