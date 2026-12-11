// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { KAI_STANDS, mountKaiStand } from "./kaiStand";

describe("mountKaiStand", () => {
  it("puts Kai over a stand, switches stands and lands Kai when off", () => {
    document.body.innerHTML = '<div id="host"><span id="kai"></span></div>';
    const host = document.getElementById("host")!;
    const kai = document.getElementById("kai")!;
    const fig = mountKaiStand(host, kai, undefined, "meadow");
    expect(host.classList.contains("kai-fig")).toBe(true);
    expect(kai.parentElement?.className).toBe("kai-fig-hover");
    expect(host.dataset.stand).toBe("meadow");
    expect(host.querySelector(".kai-fig-stand svg")).not.toBeNull();
    for (const s of KAI_STANDS) {
      fig.setStand(s);
      expect(host.dataset.stand).toBe(s);
      expect(host.querySelector(".kai-fig-stand svg")).not.toBeNull();
    }
    fig.setOff(true);
    expect(host.classList.contains("is-off")).toBe(true);
    // No Kai and no motion support here: no scene actors are left behind.
    expect(host.querySelectorAll(".kai-actor")).toHaveLength(0);
    fig.destroy();
  });
});
