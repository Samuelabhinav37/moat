// @vitest-environment jsdom
import { beforeAll, expect, it, vi } from "vitest";

const sent: { passwords: string[]; used: boolean }[] = [];
let answer: (blocked: boolean) => void = () => {};
vi.mock("webextension-polyfill", () => ({
  default: { runtime: { sendMessage: (m: { passwords: string[]; used: boolean }) => (sent.push(m), new Promise((r) => (answer = r))) } },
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
it("ignores typing made by the page", () => {
  const box = document.querySelector("input")!;
  box.value = "page-made-guess";
  const before = sent.length;
  on.input!({ isTrusted: false, composedPath: () => [box] });
  expect(sent.length).toBe(before);
});
