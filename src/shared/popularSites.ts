// Which sites are widely used (rules/popular-sites.bin, from Google's Chrome
// UX Report by scripts/update-popular-sites.mjs): sorted 32-bit hashes, little
// endian. A whole site is stored as ".example.com"; one address of a site that
// many people publish on (weebly.com) as "www-less.host" alone, so being on a
// popular free host never makes someone's page there popular.
import { siteOf } from "./siteOf";
import { tokenHash } from "./tokenHash";

export const popularHash = (name: string): number => parseInt(tokenHash(name), 36);
export const plainHost = (host: string): string => host.toLowerCase().replace(/\.$/, "").replace(/^www\./, "");

export function isPopularSite(host: string, hashes: DataView): boolean {
  return has(hashes, popularHash(plainHost(host))) || has(hashes, popularHash(`.${siteOf(host)}`));
}

function has(hashes: DataView, wanted: number): boolean {
  let low = 0;
  let high = hashes.byteLength / 4 - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const value = hashes.getUint32(middle * 4, true);
    if (value === wanted) return true;
    if (value < wanted) low = middle + 1;
    else high = middle - 1;
  }
  return false;
}
