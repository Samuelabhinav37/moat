import { expect, it, vi } from "vitest";
import timer from "./index";

it("starts the list job on master, and fails loudly when GitHub refuses", async () => {
  const fetchStub = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchStub);
  await timer.scheduled(null, { GITHUB_TOKEN: "t" });
  const [url, init] = fetchStub.mock.calls[0]!;
  expect(url).toContain("/workflows/security-live.yml/dispatches");
  expect(init).toMatchObject({ method: "POST", body: '{"ref":"master"}', headers: { authorization: "Bearer t" } });

  fetchStub.mockResolvedValueOnce(new Response(null, { status: 401 }));
  await expect(timer.scheduled(null, { GITHUB_TOKEN: "expired" })).rejects.toThrow("401");
});
