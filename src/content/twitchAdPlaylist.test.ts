import { describe, expect, it, vi } from "vitest";
import { stripTwitchAds, twitchWorkerPrelude } from "./twitchAdPlaylist";

// The shape of a media playlist during a pre-roll, as seen live 2026-12-12.
const AD_PLAYLIST = [
  "#EXTM3U",
  "#EXT-X-VERSION:3",
  "#EXT-X-TARGETDURATION:6",
  "#EXT-X-MEDIA-SEQUENCE:100",
  '#EXT-X-DATERANGE:ID="playlist-session-1",CLASS="twitch-session",START-DATE="2026-12-12T16:51:59.507Z",END-ON-NEXT=YES',
  "#EXT-X-PROGRAM-DATE-TIME:2026-12-12T16:51:51.662Z",
  "#EXTINF:2.000,live",
  "https://video-edge.example.ttvnw.net/v1/segment/live-1.ts",
  "#EXT-X-DISCONTINUITY",
  '#EXT-X-DATERANGE:ID="stitched-ad-1-1",CLASS="twitch-stitched-ad",START-DATE="2026-12-12T16:51:53.664Z",DURATION=15.224,X-TV-TWITCH-AD-ROLL-TYPE="PREROLL"',
  '#EXT-X-DATERANGE:ID="quartile-1-0",CLASS="twitch-ad-quartile",START-DATE="2026-12-12T16:51:53.664Z",DURATION=2.002',
  "#EXT-X-PROGRAM-DATE-TIME:2026-12-12T16:51:53.664Z",
  "#EXTINF:2.002,DCM|266577563",
  "https://video-edge.example.ttvnw.net/v1/segment/ad-1.ts",
  "#EXT-X-PROGRAM-DATE-TIME:2026-12-12T16:51:55.665Z",
  "#EXTINF:2.002,DCM|266577563",
  "https://video-edge.example.ttvnw.net/v1/segment/ad-2.ts",
  "#EXT-X-DISCONTINUITY",
  "#EXT-X-PROGRAM-DATE-TIME:2026-12-12T16:51:57.667Z",
  "#EXTINF:2.000,live",
  "https://video-edge.example.ttvnw.net/v1/segment/live-2.ts",
  "",
].join("\n");

const seg = (name: string, title: string) => [`#EXT-X-PROGRAM-DATE-TIME:2026-12-12T16:00:${name}Z`, `#EXTINF:2.000,${title}`, `https://x.ttvnw.net/${name}.ts`];
const playlist = (...segments: string[][]) => ["#EXTM3U", "#EXT-X-MEDIA-SEQUENCE:100", '#EXT-X-DATERANGE:ID="s",CLASS="twitch-stitched-ad",DURATION=4', ...segments.flat()].join("\n");
const uris = (text: string) => text.split("\n").filter((l) => l.endsWith(".ts"));
const sequence = (text: string) => /MEDIA-SEQUENCE:(\d+)/.exec(text)![1];

describe("stripTwitchAds", () => {
  it("keeps the stream after a break with its real numbers, and the date ranges for other things", () => {
    const { text, removed } = stripTwitchAds(AD_PLAYLIST);
    expect(removed).toBe(3);
    expect(text).not.toMatch(/ad-\d\.ts|DCM|stitched-ad|ad-quartile|16:51:53|16:51:55/);
    expect(uris(text)).toEqual(["https://video-edge.example.ttvnw.net/v1/segment/live-2.ts"]);
    expect(sequence(text)).toBe("103"); // live-2 was the fourth segment from 100
    expect(text).toContain("#EXT-X-PROGRAM-DATE-TIME:2026-12-12T16:51:57.667Z\n#EXTINF:2.000,live");
    expect(text).toContain('CLASS="twitch-session"');
  });

  it("keeps the stream before a break that's still running, numbered as it was", () => {
    const { text } = stripTwitchAds(playlist(seg("01", "live"), seg("02", "live"), seg("03", "DCM|1")));
    expect(uris(text)).toEqual(["https://x.ttvnw.net/01.ts", "https://x.ttvnw.net/02.ts"]);
    expect(sequence(text)).toBe("100");
  });

  it("gives an empty window numbered past the ads when there's nothing else", () => {
    const { text, removed } = stripTwitchAds(playlist(seg("01", "DCM|1"), seg("02", "DCM|1")));
    expect(uris(text)).toEqual([]);
    expect(text).not.toContain("#EXTINF");
    expect(sequence(text)).toBe("102");
    expect(removed).toBe(2);
  });

  it("numbers every stream segment the same before and after the break leaves the window", () => {
    // Window 1 during the break, window 2 after it slid past.
    const during = stripTwitchAds(playlist(seg("01", "DCM|1"), seg("02", "DCM|1"), seg("03", "live"))).text;
    const after = ["#EXTM3U", "#EXT-X-MEDIA-SEQUENCE:102", ...seg("03", "live"), ...seg("04", "live")].join("\n");
    expect(Number(sequence(during)) + uris(during).indexOf("https://x.ttvnw.net/03.ts")).toBe(102);
    expect(stripTwitchAds(after).text).toBe(after);
  });

  it("returns a playlist without ads unchanged", () => {
    const plain = "#EXTM3U\n#EXTINF:2.000,live\nhttps://x.ttvnw.net/a.ts\n";
    expect(stripTwitchAds(plain)).toEqual({ text: plain, removed: 0 });
  });

  it("still works as source text, the way it reaches the worker", () => {
    const rebuilt = new Function(`return (${stripTwitchAds.toString()})`)() as typeof stripTwitchAds;
    expect(rebuilt(AD_PLAYLIST).removed).toBe(3);
  });
});

describe("twitchWorkerPrelude", () => {
  it("waits before answering a playlist that was nothing but ads, so the player doesn't ask again at once", async () => {
    vi.useFakeTimers();
    const original = globalThis.fetch;
    const onlyAds = AD_PLAYLIST.split("\n").filter((l) => !/live/.test(l)).join("\n");
    globalThis.fetch = vi.fn(async () => new Response(onlyAds, { status: 200 })) as typeof fetch;
    try {
      twitchWorkerPrelude(stripTwitchAds);
      let done = false;
      const pending = fetch("https://video-weaver.sea01.hls.ttvnw.net/v1/playlist/abc.m3u8").then(() => (done = true));
      await vi.advanceTimersByTimeAsync(1500);
      expect(done).toBe(false);
      await vi.advanceTimersByTimeAsync(600);
      await pending;
      expect(done).toBe(true);
    } finally {
      globalThis.fetch = original;
      vi.useRealTimers();
    }
  });

  it("answers a Twitch playlist fetch without the ads and leaves other fetches alone", async () => {
    const original = globalThis.fetch;
    const calls: string[] = [];
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      calls.push(String(input));
      return new Response(String(input).endsWith(".m3u8") ? AD_PLAYLIST : "{}", { status: 200 });
    }) as typeof fetch;
    try {
      twitchWorkerPrelude(stripTwitchAds);
      const playlist = await (await fetch("https://video-weaver.sea01.hls.ttvnw.net/v1/playlist/abc.m3u8")).text();
      expect(playlist).not.toContain("DCM");
      expect(await (await fetch("https://gql.twitch.tv/gql")).text()).toBe("{}");
      expect(calls).toHaveLength(2);
    } finally {
      globalThis.fetch = original;
    }
  });
});
