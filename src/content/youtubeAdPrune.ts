// Pure part of youtubeAds.ts, importable in tests. YouTube's player reads
// which ads to play from fields in its player data (the page's
// ytInitialPlayerResponse and every /youtubei/v1/player response). With
// those fields gone the player has no ad to play. Same fields uBlock
// Origin's YouTube filters remove.

const AD_KEYS = ["adPlacements", "adSlots", "playerAds", "adBreakHeartbeatParams"] as const;

/** Removes YouTube's ad fields from player data, in place. True if any
 * were there. Only touches objects that look like player data, so other
 * JSON on the page is left alone. */
export function pruneYouTubeAds(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  let changed = false;
  for (const target of [data, (data as { playerResponse?: unknown }).playerResponse]) {
    if (!target || typeof target !== "object") continue;
    for (const key of AD_KEYS) {
      if (key in target) {
        delete (target as Record<string, unknown>)[key];
        changed = true;
      }
    }
  }
  return changed;
}

/** Cheap text check before parsing anything again. */
export function mayHoldAds(text: string): boolean {
  return text.includes('"adPlacements"') || text.includes('"playerAds"') || text.includes('"adSlots"');
}
