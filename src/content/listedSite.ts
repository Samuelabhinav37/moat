// Site lookup for page scripts that carry their list built in (mainWorldGuard.ts).

/** Whether a host or a parent domain of it is in the sorted list. */
export function onListedSite(host: string, sites: readonly string[]): boolean {
  const labels = host.split(".");
  for (let i = 0; i < labels.length - 1; i++) {
    const key = labels.slice(i).join(".");
    let lo = 0;
    let hi = sites.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (sites[mid] === key) return true;
      if ((sites[mid] ?? "") < key) lo = mid + 1;
      else hi = mid;
    }
  }
  return false;
}
