/** The top page's hostname, from inside any frame. The frame's own where the
 * browser doesn't say (Firefox has no ancestorOrigins). */
export function topHostname(): string {
  const origins = location.ancestorOrigins;
  const top = origins && origins.length ? origins[origins.length - 1]! : location.href;
  try {
    return new URL(top).hostname;
  } catch {
    return location.hostname;
  }
}
