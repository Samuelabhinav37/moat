// Runs in YouTube's MAIN world at document_start, before any page script.
// Registered by background/optionalContentScripts.ts, which leaves out
// paused sites.
//
// In-stream ads come from the same servers as the video, so a network rule
// can't stop them. They are chosen by ad fields in the player data
// (youtubeAdPrune.ts): this removes those fields wherever the player gets
// its data, so it has no ad to play. youtube-ad-dimmer.js still mutes and
// skips any ad that gets through (YouTube changes its player often).
import { pruneYouTubeAds } from "./youtubeAdPrune";
import { nativeMethod } from "./nativeToString";

// 1. The first video's data, set by an inline script: `var ytInitialPlayerResponse = {...}`.
//    A var declaration keeps an existing accessor, so the assignment runs the setter.
try {
  let held: unknown;
  Object.defineProperty(window, "ytInitialPlayerResponse", {
    configurable: true,
    get: () => held,
    set: (value: unknown) => {
      pruneYouTubeAds(value);
      held = value;
    },
  });
} catch {
  // The page already made it non-configurable: the other two paths still apply.
}

// 2. Data parsed from text (later videos, embeds).
const parse = JSON.parse;
JSON.parse = nativeMethod<typeof JSON.parse>(parse, function (this: unknown, ...args: unknown[]) {
  const result = parse.apply(this, args as Parameters<typeof JSON.parse>);
  pruneYouTubeAds(result);
  return result;
});

// 3. Data read straight from a fetch response (/youtubei/v1/player, /next).
const json = Response.prototype.json;
Response.prototype.json = nativeMethod<typeof json>(json, function (this: Response) {
  return json.call(this).then((result: unknown) => {
    pruneYouTubeAds(result);
    return result;
  });
});
