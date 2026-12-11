import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NETWORK_FLOWS } from "./networkFlows";

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

describe("NETWORK_FLOWS stays in step with the About page and the privacy policy", () => {
  it("has exactly one About row per flow", () => {
    const html = read("../options/options.html");
    const rows = [...html.matchAll(/class="[^"]*\bflow-row\b[^"]*"[^>]*data-flow="([a-z]+)"/g)].map((m) => m[1]);
    expect(rows.sort()).toEqual(NETWORK_FLOWS.map((flow) => flow.id).sort());
  });

  it("names every recipient in PRIVACY.md", () => {
    const policy = read("../../PRIVACY.md");
    for (const flow of NETWORK_FLOWS) {
      if (flow.recipient) expect(policy, `${flow.id} recipient`).toContain(flow.recipient);
    }
  });
});

