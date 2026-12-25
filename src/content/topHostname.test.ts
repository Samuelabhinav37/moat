// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

const sendMessage = vi.fn();
vi.mock("webextension-polyfill", () => ({ default: { runtime: { sendMessage } } }));
const { topHostname } = await import("./topHostname");

/** Runs as a frame on pay.example whose browser reports these ancestors. */
function inFrame(ancestorOrigins: string[] | undefined): void {
  vi.stubGlobal("window", { top: {} });
  vi.stubGlobal("location", { hostname: "pay.example", ancestorOrigins });
}

afterEach(() => {
  vi.unstubAllGlobals();
  sendMessage.mockReset();
});

describe("topHostname", () => {
  it("uses the browser's own answer, the outermost page", async () => {
    inFrame(["https://widget.example", "https://shop.example"]);
    expect(await topHostname()).toBe("shop.example");
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it.each([["an older Firefox", undefined], ["a frame that isn't told", ["null"]]])("asks the background worker in %s", async (_name, origins) => {
    inFrame(origins as string[] | undefined);
    sendMessage.mockResolvedValue("shop.example");
    expect(await topHostname()).toBe("shop.example");
  });

  it("falls back to the frame's own address when nobody answers", async () => {
    inFrame(undefined);
    sendMessage.mockRejectedValue(new Error("worker restarting"));
    expect(await topHostname()).toBe("pay.example");
  });
});
