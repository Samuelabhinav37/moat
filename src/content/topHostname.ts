import browser from "webextension-polyfill";
import type { GetTopHostnameMessage } from "../types";

/** The top page's hostname, from inside any frame. Asks the background worker
 * where the browser doesn't say: Firefox before 148, and in Firefox any frame
 * embedded with referrerpolicy="no-referrer". The frame's own if that fails. */
export async function topHostname(): Promise<string> {
  if (window === window.top) return location.hostname;
  const origins = location.ancestorOrigins;
  try {
    return new URL(origins[origins.length - 1]!).hostname;
  } catch {
    const answer = await browser.runtime.sendMessage({ type: "get-top-hostname" } satisfies GetTopHostnameMessage).catch(() => "");
    return typeof answer === "string" && answer ? answer : location.hostname;
  }
}
