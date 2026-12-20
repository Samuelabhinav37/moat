// The brands the sign-in check knows (src/shared/signInCheck.ts): the
// lookalike list's brands plus ones seen on live fake sign-in pages
// (sign-in-brands-extra.json, crawl of 2026-12-18). Built into
// sign-in-check.js by scripts/build.mjs.
import { readFileSync } from "node:fs";
import { BRANDS } from "./lookalikes.mjs";

const extra = JSON.parse(readFileSync(new URL("./sign-in-brands-extra.json", import.meta.url), "utf8"));

/** [name, words, owned sites, words that aren't the brand] */
export function signInBrands() {
  return [...BRANDS.map(([name, words, sites, , notIt]) => (notIt ? [name, words, sites, notIt] : [name, words, sites])), ...extra];
}
