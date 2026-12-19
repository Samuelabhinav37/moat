// ClickFix paste guard, in the page's own world at document_start (top frame):
// a page script putting a run command on the clipboard with
// navigator.clipboard.writeText gets an empty clipboard instead, and the
// isolated world (content/signInCheck.ts) shows the card. Copies through
// execCommand("copy") and the copy event are caught there, on the event.
import { isClickFixCommand, PASTE_GUARD_EVENT } from "../shared/pageGuards";
import { nativeMethod } from "./nativeToString";

const clip = globalThis.Clipboard?.prototype;
const writeText = clip?.writeText;
if (clip && writeText) {
  clip.writeText = nativeMethod<typeof writeText>(writeText, function (this: Clipboard, data: unknown) {
    const text = String(data);
    if (!isClickFixCommand(text, document.body?.innerText.slice(0, 20000) ?? "")) return writeText.call(this, text);
    document.dispatchEvent(new CustomEvent(PASTE_GUARD_EVENT));
    return writeText.call(this, "");
  });
}
// shortcut: Clipboard.write(ClipboardItem) isn't checked; no ClickFix sample uses it, add it if one does.
