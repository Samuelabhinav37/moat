// Runs in Twitch's MAIN world at document_start, before any page script.
// Registered by background/optionalContentScripts.ts while "Twitch ads" is
// on, leaving out paused sites.
//
// Twitch's player fetches the stream's playlists inside a worker it starts
// from a blob: URL, so this starts that worker with twitchWorkerPrelude in
// front of the page's own script: a new blob made of the prelude and the
// page's blob, so nothing is fetched twice and the page's blob is never read.
import { stripTwitchAds, twitchWorkerPrelude } from "./twitchAdPlaylist";
import { nativeMethod } from "./nativeToString";

const PRELUDE = `(${twitchWorkerPrelude.toString()})(${stripTwitchAds.toString()});\n`;
const blobs = new Map<string, Blob>();

const createObjectURL = URL.createObjectURL;
URL.createObjectURL = nativeMethod<typeof createObjectURL>(createObjectURL, function (this: unknown, object: Blob | MediaSource) {
  const url = createObjectURL.call(URL, object);
  if (object instanceof Blob) blobs.set(url, object);
  return url;
});
const revokeObjectURL = URL.revokeObjectURL;
URL.revokeObjectURL = nativeMethod<typeof revokeObjectURL>(revokeObjectURL, function (this: unknown, url: string) {
  blobs.delete(String(url));
  revokeObjectURL.call(URL, url);
});

const NativeWorker = window.Worker;
window.Worker = new Proxy(NativeWorker, {
  construct(target, args: unknown[], newTarget) {
    const options = args[1] as WorkerOptions | undefined;
    const page = typeof args[0] === "string" || args[0] instanceof URL ? blobs.get(String(args[0])) : undefined;
    // shortcut: classic blob: workers only (what Twitch's player uses); a module or URL worker starts as the page asked.
    if (page && options?.type !== "module") {
      const url = createObjectURL.call(URL, new Blob([PRELUDE, page], { type: "text/javascript" }));
      try {
        return Reflect.construct(target, [url, ...args.slice(1)], newTarget) as Worker;
      } catch {
        // e.g. a CSP refusing the new blob: start the page's own worker below.
      } finally {
        setTimeout(() => revokeObjectURL.call(URL, url), 30_000);
      }
    }
    return Reflect.construct(target, args, newTarget) as Worker;
  },
});
