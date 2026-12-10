// How old the published live lists are, so a stuck daily job gets noticed
// (security-live.yml). From 18 Nov to 10 Dec 2026 nothing published and
// nothing said so: every day went to a review pull request instead.

/** Hours since the manifest's `generated` time, or null if it has none. */
export function ageHours(manifest, now = Date.now()) {
  const t = Date.parse(manifest?.generated ?? "");
  return Number.isFinite(t) ? (now - t) / 3_600_000 : null;
}
