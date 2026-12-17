// What a bundled rule is allowed to do beyond blocking or allowing.
//
// Moat ships a few hundred thousand rules built from third-party lists
// (mostly @adguard/dnr-rulesets) at release time. A block rule can at worst
// break a site. A redirect or a header edit can do more: send every visit to
// some page to another address, strip a site's Content-Security-Policy, or
// rewrite a request header. None of today's lists do that (checked
// 2026-12-17 against @adguard/dnr-rulesets 5.0.20261207004145: every redirect
// goes to a bundled stub file or only strips the query string, and every
// header edit removes a cookie/referer/user-agent/location or appends a
// stricter CSP or Permissions-Policy). This check keeps it that way: if an
// upstream list, a compromised package or a bad local change ever ships a
// rule that does something else, the build fails instead of shipping it.
//
// Widening the allowlist is a deliberate, reviewed code change.

/** Redirect targets: only Moat's own bundled stand-in files. */
const STUB_PATH = /^\/web-accessible-resources\/redirects\/[A-Za-z0-9._-]+$/;

/** `${side}:${header}:${operation}` for every header edit a rule may make.
 * Removing a header or appending a stricter policy only ever takes something
 * away from a site; nothing here can loosen a site's own protections. */
export const ALLOWED_HEADER_EDITS = new Set([
  "request:cookie:remove",
  "request:referer:remove",
  "request:user-agent:remove",
  "response:set-cookie:remove",
  "response:location:remove",
  "response:content-security-policy:append",
  "response:permissions-policy:append",
]);

/** Exact header values a rule may `set` (Moat's own Global Privacy Control
 * signal). Anything else set to a value is refused. */
const ALLOWED_HEADER_SETS = new Map([["request:sec-gpc", "1"]]);

/** The one regexSubstitution Moat writes itself (scripts/lib/linkRules.mjs):
 * "\1" replaces a wrapped tracking link with the destination it already
 * names, on a top-level navigation only. */
const LINK_UNWRAP_SUBSTITUTION = "\\1";

function redirectProblem(rule) {
  const redirect = rule.action.redirect;
  if (!redirect || typeof redirect !== "object") return "redirect rule has no target";
  const keys = Object.keys(redirect);
  if (keys.length !== 1) return `redirect has more than one target (${keys.join(", ")})`;
  const [kind] = keys;

  if (kind === "extensionPath") {
    return STUB_PATH.test(redirect.extensionPath)
      ? null
      : `redirects to ${JSON.stringify(redirect.extensionPath)}, outside /web-accessible-resources/redirects/`;
  }

  if (kind === "transform") {
    const transform = redirect.transform ?? {};
    const transformKeys = Object.keys(transform);
    if (transformKeys.length === 1 && transformKeys[0] === "query" && transform.query === "") return null;
    if (transformKeys.length === 1 && transformKeys[0] === "queryTransform") {
      const qt = transform.queryTransform ?? {};
      const qtKeys = Object.keys(qt);
      if (
        qtKeys.length === 1 &&
        qtKeys[0] === "removeParams" &&
        Array.isArray(qt.removeParams) &&
        qt.removeParams.every((p) => typeof p === "string")
      ) {
        return null;
      }
      return `queryTransform does more than remove parameters (${qtKeys.join(", ")})`;
    }
    return `transform changes more than the query string (${transformKeys.join(", ")})`;
  }

  if (kind === "regexSubstitution") {
    const types = rule.condition?.resourceTypes ?? [];
    const topLevelOnly = types.length === 1 && types[0] === "main_frame";
    if (redirect.regexSubstitution === LINK_UNWRAP_SUBSTITUTION && topLevelOnly && rule.condition?.regexFilter?.startsWith("^https://")) {
      return null;
    }
    return `regexSubstitution ${JSON.stringify(redirect.regexSubstitution)} is not the link-unwrap rule`;
  }

  return `redirects with "${kind}", which can send a visit to any address`;
}

function headerProblem(rule) {
  const edits = [
    ...(rule.action.requestHeaders ?? []).map((h) => ["request", h]),
    ...(rule.action.responseHeaders ?? []).map((h) => ["response", h]),
  ];
  if (edits.length === 0) return "modifyHeaders rule edits no headers";
  for (const [side, entry] of edits) {
    const header = String(entry?.header ?? "").toLowerCase();
    const operation = String(entry?.operation ?? "");
    if (operation === "set") {
      const wanted = ALLOWED_HEADER_SETS.get(`${side}:${header}`);
      if (wanted === undefined || entry.value !== wanted) {
        return `sets ${side} header "${header}" to ${JSON.stringify(entry?.value)}`;
      }
      continue;
    }
    if (!ALLOWED_HEADER_EDITS.has(`${side}:${header}:${operation}`)) {
      return `${operation}s ${side} header "${header}"`;
    }
  }
  return null;
}

/**
 * Why this rule does something a bundled rule shouldn't, or null if it's
 * fine. Block, allow, allowAllRequests and upgradeScheme rules always pass;
 * their action type is checked elsewhere.
 * @param {{action?: {type?: string}}} rule
 * @returns {string | null}
 */
export function unsafeRuleAction(rule) {
  const type = rule?.action?.type;
  if (type === "redirect") return redirectProblem(rule);
  if (type === "modifyHeaders") return headerProblem(rule);
  return null;
}
