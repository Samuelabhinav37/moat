import { describe, expect, it } from "vitest";
import { LIST_LABELS } from "./filterListLabels";

describe("filter list labels", () => {
  it("names every list the build ships", () => {
    for (const group of ["ads", "popups", "oisd", "trackers", "url-tracking", "phishing-urls", "scam", "malicious-urls", "badware", "cookie-notices", "social-widgets", "annoyances"]) {
      expect(LIST_LABELS[group], group).toBeDefined();
    }
  });
});
