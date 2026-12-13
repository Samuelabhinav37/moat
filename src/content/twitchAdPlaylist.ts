// Twitch stitches its video ads into the live stream's own HLS playlists:
// an ad segment is titled after the ad (`#EXTINF:2.002,DCM|266577563`), a
// stream segment `live`, and ad date ranges (CLASS="twitch-stitched-ad",
// "twitch-ad-quartile"...) tell the player to show the ad label. Seen live
// on 2026-12-12.
//
// stripTwitchAds takes the ad segments and their date ranges out, so the
// player only has the stream to play. During a break with nothing but ad
// segments, the player waits for the stream instead of showing the ad.
//
// Both functions are shipped into Twitch's player worker as source text
// (Function.prototype.toString, see twitchAds.ts), so each must stay
// self-contained: no imports, nothing from outside its own body.

/** The playlist without its ad segments, and how many it dropped. A
 * playlist without ads comes back as the same string.
 *
 * The player numbers segments by EXT-X-MEDIA-SEQUENCE plus position, so a
 * gap in the middle would renumber the stream after it and stall playback
 * once the ads are gone. So this keeps one unbroken run of stream segments
 * (the ones after the last ad, or else the ones before the first) and sets
 * the sequence to that run's real first number. */
export function stripTwitchAds(text: string): { text: string; removed: number } {
  if (!/stitched-ad|X-TV-TWITCH-AD/.test(text)) return { text, removed: 0 };
  const adRange = /^#EXT-X-DATERANGE:.*CLASS="twitch-(?:stitched-ad|ad-quartile|stream-source|trigger)"/;
  const header: string[] = [];
  const segments: { lines: string[]; live: boolean }[] = [];
  let pending: string[] = [];
  let inSegments = false;
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (adRange.test(line)) continue;
    const segment = /^#EXTINF:[^,]*,(.*)$/.exec(line);
    if (segment) {
      inSegments = true;
      const own = [...pending, line];
      if (i + 1 < lines.length && !lines[i + 1]!.startsWith("#")) own.push(lines[++i]!);
      segments.push({ lines: own, live: segment[1]!.trim() === "live" });
      pending = [];
    } else if (!inSegments && !/^#EXT-X-(?:PROGRAM-DATE-TIME|DISCONTINUITY$)/.test(line)) {
      header.push(line);
    } else {
      pending.push(line);
    }
  }
  const firstAd = segments.findIndex((s) => !s.live);
  if (firstAd === -1) return { text: [...header, ...segments.flatMap((s) => s.lines), ...pending].join("\n"), removed: 0 };
  let lastAd = segments.length - 1;
  while (segments[lastAd]!.live) lastAd--;
  // shortcut: an ad break in the middle drops the stream segments before it too; they've already been played.
  let start = lastAd + 1 < segments.length ? lastAd + 1 : 0;
  let end = lastAd + 1 < segments.length ? segments.length : firstAd;
  if (start === end) start = end = segments.length; // nothing but ads: an empty window, numbered past them
  const base = Number(/^#EXT-X-MEDIA-SEQUENCE:(\d+)/m.exec(text)?.[1] ?? 0);
  const out = header.map((line) => (line.startsWith("#EXT-X-MEDIA-SEQUENCE:") ? `#EXT-X-MEDIA-SEQUENCE:${base + start}` : line));
  for (const segment of segments.slice(start, end)) out.push(...segment.lines);
  out.push(...pending.filter((line) => !line.startsWith("#EXT-X-PROGRAM-DATE-TIME")));
  return { text: out.join("\n"), removed: segments.length - (end - start) };
}

/** Runs first in Twitch's player worker: its playlist fetches answer with
 * the ads taken out. `strip` is stripTwitchAds. */
/* eslint-disable @typescript-eslint/no-explicit-any -- worker globals, untyped here */
export function twitchWorkerPrelude(strip: (text: string) => { text: string; removed: number }): void {
  const g = globalThis as any;
  const nativeFetch = g.fetch;
  if (typeof nativeFetch !== "function") return;
  const isPlaylist = (url: string): boolean => /^https:\/\/[^/]+\.(?:ttvnw\.net|hls\.live-video\.net)\/[^?]*\.m3u8(?:\?|$)/.test(url);
  const patched = function fetch(this: unknown, input: any, init?: any): Promise<any> {
    const url = typeof input === "string" ? input : input instanceof g.URL ? input.href : input?.url;
    const response = nativeFetch.call(this, input, init);
    if (typeof url !== "string" || !isPlaylist(url)) return response;
    return response.then(async (res: any) => {
      if (!res.ok) return res;
      const text: string = await res.clone().text();
      const result = strip(text);
      if (result.text === text) return res;
      // Nothing but ads: the player asks again at once, many times a second.
      // Answer after one segment's time instead, like a normal live poll.
      if (!result.text.includes("#EXTINF")) await new Promise((resolve) => g.setTimeout(resolve, 2000));
      return new g.Response(result.text, { status: res.status, statusText: res.statusText, headers: res.headers });
    });
  };
  Object.defineProperty(patched, "toString", { value: () => "function fetch() { [native code] }" });
  g.fetch = patched;
}
/* eslint-enable @typescript-eslint/no-explicit-any */
