import { describe, expect, it, vi } from "vitest";

vi.mock("webextension-polyfill", () => ({ default: {} }));
import { cleanKaiStyle, DEFAULT_KAI_STYLE } from "./kaiStyle";

describe("cleanKaiStyle", () => {
  it("keeps a valid style", () => {
    expect(cleanKaiStyle({ look: "pirate", temper: "cheeky", name: " Mochi ", stand: "snow" })).toEqual({ look: "pirate", temper: "cheeky", name: "Mochi", stand: "snow" });
  });
  it("falls back for anything unknown and caps the name", () => {
    expect(cleanKaiStyle(undefined)).toEqual(DEFAULT_KAI_STYLE);
    expect(cleanKaiStyle({ look: "dragon", temper: 3, name: "x".repeat(40), stand: "lava" })).toEqual({ look: "plain", temper: "chatty", name: "x".repeat(16), stand: "meadow" });
  });
});
