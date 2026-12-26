// @vitest-environment jsdom
import { beforeAll, expect, it, vi } from "vitest";

const sent: { passwords: string[]; used: boolean; filled?: boolean }[] = [];
let answer: (blocked: boolean) => void = () => {};
vi.mock("webextension-polyfill", () => ({
  default: { runtime: { sendMessage: (m: (typeof sent)[number]) => (sent.push(m), new Promise((r) => (answer = r))) } },
}));
const on: Record<string, (e: unknown) => void> = {};

beforeAll(async () => {
  vi.stubGlobal("__MOAT_ACCOUNTS__", []);
  vi.spyOn(window, "addEventListener").mockImplementation((type: string, listener: unknown) => void (on[type] = listener as (e: unknown) => void));
  await import("./passwordGuard");
});

it("fast typing never queues up: only the newest text waits", async () => {
  document.body.innerHTML = "<input type=password>";
  const box = document.querySelector("input")!;
  // jsdom can't make a trusted event, so the listener gets a stand-in.
  for (const text of ["password", "password-", "password-1", "password-12"]) {
    box.value = text;
    on.input!({ isTrusted: true, composedPath: () => [box] });
  }
  expect(sent.map((m) => m.passwords[0])).toEqual(["password"]);
  answer(false);
  await vi.waitFor(() => expect(sent.map((m) => m.passwords[0])).toEqual(["password", "password-12"]));
  answer(true);
  await vi.waitFor(() => expect(box.value).toBe(""));
});
it("checks what a password manager filled in once, and says a script did it", async () => {
  const box = document.querySelector("input")!;
  const before = sent.length;
  for (const text of ["filled-", "filled-secret", "filled-secret"]) {
    box.value = text;
    on.input!({ isTrusted: false, composedPath: () => [box] });
  }
  await vi.waitFor(() => expect(sent.length).toBe(before + 1));
  expect(sent.at(-1)).toMatchObject({ passwords: ["filled-secret"], used: false, filled: true });
  answer(true);
  await vi.waitFor(() => expect(box.value).toBe(""));
});
