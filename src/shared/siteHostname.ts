// One check for "a site someone typed or a page reported", shared by the
// Settings box and the background, so junk ("settings", ".com", "ex ample.com")
// never lands in a list where it shows up but never takes effect.

const LABELS = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/;
const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

/** True for a real site name: dotted labels (punycode form), localhost or an IPv4 address. */
export function isSiteHostname(host: unknown): host is string {
  if (typeof host !== "string" || host.length === 0 || host.length > 253) return false;
  if (host === "localhost" || IPV4.test(host) || /^\[[0-9a-f:.]+\]$/.test(host)) return true;
  // The last label can't be all digits (that's a broken IP, not a site).
  return LABELS.test(host) && !/\.\d+$/.test(host);
}

/** Also true for a one-word address on a home or office network ("nas"). Only
 * for a host taken from an open page: typed into a box, one word is junk. */
export function isPageHostname(host: unknown): host is string {
  return isSiteHostname(host) || (typeof host === "string" && /^[a-z0-9](?:[a-z0-9_-]{0,61}[a-z0-9])?$/.test(host) && !/^\d+$/.test(host));
}

/** What someone typed ("Example.COM", "https://a.com/path", "münchen.de")
 * as a site name, or null when it isn't one. */
export function siteFromInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 500 || /\s/.test(trimmed)) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  if (hasScheme && !/^https?:\/\//i.test(trimmed)) return null;
  try {
    const url = new URL(hasScheme ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/\.$/, "");
    // The URL parser reads "1.2.3" as the IP 1.2.0.3; a number-only host must already be a full IPv4.
    const typed = (trimmed.replace(/^[a-z]+:\/\//i, "").split(/[/?#:]/)[0] ?? "").replace(/\.$/, "");
    if (/^[\d.]+$/.test(typed) && typed !== host) return null;
    return isSiteHostname(host) ? host : null;
  } catch {
    return null;
  }
}
