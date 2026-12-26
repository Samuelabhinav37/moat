// Tells the background worker what is typed in a password box, in every frame:
// Apple and some banks put their sign-in in one. The worker decides and keeps
// no password (background/passwordGuard.ts). Password managers fill a box from
// a script, which looks the same as the page doing it: those get a few checks
// only, so a page can't feed Moat guesses of its own.
import browser from "webextension-polyfill";
import { asksForPassword } from "../shared/passwordBox";

declare const __MOAT_ACCOUNTS__: [name: string, sites: string[]][];
const MIN_LENGTH = 8;

/** Boxes someone used. Kept by the box, as "show password" turns it into a text box. */
const used = new Set<HTMLInputElement>();
let lastSent = "";

const send = (message: object): Promise<unknown> => browser.runtime.sendMessage(message).catch(() => undefined);
const boxOf = (e: Event): HTMLInputElement | null => {
  const box = e.composedPath()[0]; // inside a web component, target is the component
  if (!(box instanceof HTMLInputElement)) return null;
  return used.has(box) || box.type === "password" || asksForPassword(box) ? box : null;
};
const visiblePasswordBox = (): boolean => [...document.querySelectorAll("input[type=password]")].some((e) => e.checkVisibility?.({ visibilityProperty: true }) ?? true);

async function tell(boxes: HTMLInputElement[], isUsed: boolean, filled = false): Promise<void> {
  const passwords = [...new Set(boxes.map((b) => b.value))].filter((v) => v.length >= MIN_LENGTH);
  if (!passwords.length) return;
  const blocked = await send({ type: "password-typed", passwords, used: isUsed, filled });
  if (blocked === true) for (const box of boxes) box.value = "";
}

let filling: ReturnType<typeof setTimeout> | undefined;
let lastFilled = "";
/** A manager sends several events for one fill: check once, when they stop. */
function onFill(box: HTMLInputElement): void {
  clearTimeout(filling);
  filling = setTimeout(() => {
    if (box.value === lastFilled) return;
    lastFilled = box.value;
    void tell([box], false, true);
  }, 50);
}

function onType(e: Event): void {
  const box = boxOf(e);
  if (!box) return;
  if (!e.isTrusted) return onFill(box);
  used.add(box);
  waiting = box;
  if (!checking) void checkTyping();
}

// One check at a time, always of the newest text: on a busy computer a check
// a key would fall behind the typing.
let waiting: HTMLInputElement | null = null;
let checking = false;
async function checkTyping(): Promise<void> {
  checking = true;
  for (let box = waiting; box; box = waiting) {
    waiting = null;
    await tell([box], false);
  }
  checking = false;
}

function onSend(): void {
  // A box the browser filled may never have been touched.
  const boxes = [...new Set([...used, ...document.querySelectorAll<HTMLInputElement>("input[type=password]")])].filter((b) => b.isConnected && b.value.length >= MIN_LENGTH);
  const now = boxes.map((b) => b.value).join("\n");
  if (!now || now === lastSent) return;
  lastSent = now;
  void tell(boxes, true);
  // Pages that sign in without loading a new one.
  if (onAccountSite) setTimeout(() => void (visiblePasswordBox() || send({ type: "password-accepted" })), 4000);
}

const onAccountSite = __MOAT_ACCOUNTS__.some(([, sites]) => sites.some((s) => location.hostname === s || location.hostname.endsWith(`.${s}`)));

window.addEventListener("input", onType, true);
window.addEventListener("click", (e) => e.isTrusted && onSend(), true);
window.addEventListener("keydown", (e) => e.isTrusted && e.key === "Enter" && onSend(), true);
if (onAccountSite && window.top === window) setTimeout(() => void (visiblePasswordBox() || send({ type: "password-accepted" })), 1500);
