import { describe, expect, it } from "vitest";
import { mayHoldAds, pruneYouTubeAds } from "./youtubeAdPrune";

describe("pruneYouTubeAds", () => {
  it("removes ad fields from player data and keeps the video", () => {
    const data = { videoDetails: { videoId: "x" }, adPlacements: [1], playerAds: [2] };
    expect(pruneYouTubeAds(data)).toBe(true);
    expect(data).toEqual({ videoDetails: { videoId: "x" } });
  });

  it("keeps adSlots and the heartbeat, without which YouTube holds the video back", () => {
    const data = { adPlacements: [1], adSlots: [3], adBreakHeartbeatParams: "x" };
    expect(pruneYouTubeAds(data)).toBe(true);
    expect(data).toEqual({ adSlots: [3], adBreakHeartbeatParams: "x" });
  });

  it("reaches into a wrapped playerResponse", () => {
    const data = { playerResponse: { adPlacements: [], streamingData: {} } };
    expect(pruneYouTubeAds(data)).toBe(true);
    expect(data.playerResponse).toEqual({ streamingData: {} });
  });

  it("leaves other JSON alone", () => {
    const data = { items: [{ adPlacements: "nested, not player data" }] };
    expect(pruneYouTubeAds(data)).toBe(false);
    expect(data.items[0]).toEqual({ adPlacements: "nested, not player data" });
    expect(pruneYouTubeAds(null)).toBe(false);
    expect(pruneYouTubeAds("adPlacements")).toBe(false);
  });

  it("spots ad fields in text before parsing", () => {
    expect(mayHoldAds('{"adPlacements":[]}')).toBe(true);
    expect(mayHoldAds('{"videoDetails":{}}')).toBe(false);
  });
});
