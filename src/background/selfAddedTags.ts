// Tracking tags a site adds to its own address stay. The tag rules
// ($removeparam, scripts/lib/arrivalTags.mjs) leave moves within a site
// alone, but Chrome judges a redirect by where the visit started, so a typed
// address or a link from elsewhere still counts as an arrival. ssa.gov/myaccount
// sends you to itself with utm tags: Moat took them off, the site put them
// back, and Chrome gave up (2026-12-26). Brave and Firefox skip same-site
// redirects too.
//
// So when a site redirects to itself with a tag it just added, a session rule
// lets that tag through on that host. The rule is in place within
// milliseconds, before the loop runs out of redirects, and ends with the browser.
//
// shortcut: a loop through a second site (A -> B -> A?tag) isn't seen; add it
// if a site does that. "Always block" on such a site misses addresses with
// that tag until the browser restarts.
import browser from "webextension-polyfill";
import { SELF_TAG_PRIORITY } from "../shared/rulePriorities";
import { siteOf } from "../shared/siteOf";

export const SELF_TAG_ID_START = 991_000;
const SELF_TAG_IDS = 1_000;

/** The host and first tag a site added to its own address, or null. */
export function selfAddedTag(from: string, to: string): { host: string; tag: string } | null {
  if (!URL.canParse(from) || !URL.canParse(to)) return null;
  const before = new URL(from);
  const after = new URL(to);
  if (siteOf(before.hostname) !== siteOf(after.hostname)) return null;
  // Plain names only: * ^ | mean something else in a urlFilter.
  const tag = [...after.searchParams.keys()].find((name) => /^[\w.-]+$/.test(name) && !before.searchParams.has(name));
  return tag ? { host: after.hostname, tag } : null;
}

/** The same host and tag always get the same id, so nothing needs storing.
 * Two that share one replace each other and are learned again when needed. */
function ruleId(key: string): number {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return SELF_TAG_ID_START + (hash % SELF_TAG_IDS);
}

/** Must run at the service worker's top level, so a redirect can wake it. */
export function startSelfAddedTags(): void {
  browser.webRequest?.onBeforeRedirect?.addListener(
    ({ url, redirectUrl }) => {
      const added = selfAddedTag(url, redirectUrl);
      if (!added) return;
      const id = ruleId(`${added.host} ${added.tag}`);
      const resourceTypes: ("main_frame" | "sub_frame")[] = ["main_frame", "sub_frame"];
      browser.declarativeNetRequest
        .updateSessionRules({
          removeRuleIds: [id],
          addRules: [{ id, priority: SELF_TAG_PRIORITY, action: { type: "allow" }, condition: { requestDomains: [added.host], urlFilter: `^${added.tag}=`, resourceTypes } }],
        })
        .catch((error) => console.error("[Moat] couldn't keep a site's own tag", error));
    },
    { urls: ["<all_urls>"], types: ["main_frame", "sub_frame"] }
  );
}
