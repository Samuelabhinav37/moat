import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NETWORK_FLOWS } from "./networkFlows";

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

describe("NETWORK_FLOWS stays in step with the privacy policy", () => {
  it("names every recipient in PRIVACY.md", () => {
    const policy = read("../../PRIVACY.md");
    for (const flow of NETWORK_FLOWS) {
      if (flow.recipient) expect(policy, `${flow.id} recipient`).toContain(flow.recipient);
    }
  });
});

