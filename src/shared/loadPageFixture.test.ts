import { expect, it } from "vitest";
import { stopPageTimers } from "./loadPageFixture";

it("leaves no page timer running once the tests are done", async () => {
  let fired = 0;
  setInterval(() => fired++, 5);
  setTimeout(() => fired++, 5);
  stopPageTimers();
  await new Promise((resolve) => setTimeout(resolve, 40));
  expect(fired).toBe(0);
});
