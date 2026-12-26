// Moat's sign-in check on the page (shared/signInCheck.ts decides). Runs
// once the page is idle, top frame only, and again a moment later for pages
// that set their title late. Almost every page leaves at the first test:
// no brand in its title or address that isn't its own site.
// When it warns: a card over the page, the page itself inert behind it
// On free hosting, a page that also asks for a password, card or wallet phrase
// is blocked: the card has no way past it, because people press one when it's
// there (Felt et al., CHI 2015). "Allow here" is in Moat's popup, which the page can't reach.
// The same card warns about the Phase 1 page guards:
// a ClickFix command put on the clipboard, and a full-screen scareware page.
import browser from "webextension-polyfill";
import { isClickFixCommand, isScarewareText, PASTE_GUARD_EVENT } from "../shared/pageGuards";
import { asksForPassword } from "../shared/passwordBox";
import { blocksSignIn, claimedBrand, fakeMetaHelp, signInWarning, type Brand } from "../shared/signInCheck";

declare const __MOAT_SIGN_IN_BRANDS__: Brand[];
declare const __MOAT_KAI_WORRIED__: string;
const BRANDS = __MOAT_SIGN_IN_BRANDS__;
/** Sites someone said were real: no card there again. */
const TRUSTED_KEY = "signInTrusted";
/** Sites someone allowed from the popup. Its own list: waving a warning away doesn't open a block. */
const ALLOWED_KEY = "signInAllowed";
const SEED = /recovery phrase|seed phrase|secret phrase|12 words|24 words|mnemonic/i;
const msg = (key: string, fallback: string, subs?: string[]): string => browser.i18n.getMessage(key, subs) || fallback;

let shown = false;
/** Takes the card on screen away. */
let closeCard: (() => void) | null = null;
/** Takes the block away; set only while a sign-in is blocked. */
let unblock: (() => void) | null = null;

async function savedHosts(key: string): Promise<string[]> {
  const stored = await browser.storage.local.get(key).catch(() => ({}) as Record<string, unknown>);
  return Array.isArray(stored[key]) ? (stored[key] as string[]) : [];
}
async function saveHost(key: string): Promise<void> {
  const list = await savedHosts(key);
  await browser.storage.local.set({ [key]: [...new Set([...list, location.hostname])].slice(-500) }).catch(() => {});
}

async function check(): Promise<void> {
  if (shown || window.top !== window) return;
  const host = location.hostname;
  const meta = fakeMetaHelp(host, document.title);
  if (meta) {
    if (!(await savedHosts(ALLOWED_KEY)).includes(host) && !shown) blockSignIn(meta);
    return;
  }
  if (!claimedBrand(host, document.title, BRANDS)) return;
  const asksSeed = SEED.test(document.body?.textContent?.slice(0, 20000) ?? "");
  const brand = signInWarning(
    {
      host,
      title: document.title,
      linkHosts: Array.from(document.links, (a) => a.hostname).filter(Boolean).slice(0, 500),
      hasPassword: !!document.querySelector("input[type=password]") || plainPasswordBoxes().length > 0,
      asksSeed,
      asksField: !!document.querySelector("input:not([type]), input[type=text], input[type=email], input[type=tel], textarea"),
      ownPages: new Set(Array.from(document.links).filter((a) => a.hostname === host && a.pathname !== location.pathname).map((a) => a.pathname)).size,
    },
    BRANDS
  );
  if (!brand) return;
  const block = blocksSignIn(host, asksSecret(asksSeed));
  if ((await savedHosts(block ? ALLOWED_KEY : TRUSTED_KEY)).includes(host) || shown) return;
  if (block) blockSignIn(brand);
  else warnSignIn(brand);
}

function plainPasswordBoxes(): HTMLInputElement[] {
  return [...document.querySelectorAll<HTMLInputElement>("input:not([type]), input[type=text]")].filter(asksForPassword);
}

/** A field on screen for a password, a card number or, next to talk of one, a wallet phrase. */
function asksSecret(asksSeed: boolean): boolean {
  const onScreen = (e: Element): boolean => e.checkVisibility?.({ visibilityProperty: true }) ?? true;
  const seen = (selector: string): number => [...document.querySelectorAll(selector)].filter(onScreen).length;
  // A phrase goes in one big box or 12 small ones; a lone text field is a search box.
  return seen("input[type=password], input[autocomplete^=cc-]") > 0 || plainPasswordBoxes().some(onScreen) || (asksSeed && (seen("textarea") > 0 || seen("input:not([type]), input[type=text]") >= 12));
}

function blockSignIn([name, , sites]: Brand): void {
  const realSite = sites[0];
  unblock = showCard(
    msg("signInBlockTitle", `This isn't ${name}`, [name]),
    msg("signInBlockLine", "Moat blocked this sign-in"),
    [realSite ? ["go", msg("signInCheckGo", `Go to ${realSite}`, [realSite]), () => location.assign(`https://${realSite}/`)] : ["go", msg("signInCheckClose", "Close tab"), closeTab]],
    true
  );
}

function warnSignIn([name, , sites]: Brand): void {
  const realSite = sites[0] ?? "";
  showCard(msg("signInCheckTitle", `Is this really ${name}?`, [name]), msg("signInCheckLine", `This page isn't on ${realSite}, so don't sign in here`, [realSite]), [
    ["go", msg("signInCheckGo", `Go to ${realSite}`, [realSite]), () => location.assign(`https://${realSite}/`)],
    [
      "real",
      msg("signInCheckReal", "It's the real site"),
      (dismiss) => {
        void saveHost(TRUSTED_KEY);
        dismiss();
      },
    ],
  ]);
}

const closeTab = (): void => void browser.runtime.sendMessage({ type: "close-sender-tab" }).catch(() => {});

function warnPaste(): void {
  showCard(msg("pasteGuardTitle", "Don't paste that anywhere"), msg("pasteGuardLine", "This page copied a command that can install harmful software. Moat removed it from your clipboard"), [
    ["go", msg("signInCheckClose", "Close tab"), closeTab],
    ["close", msg("pasteGuardBack", "Back to page"), (dismiss) => dismiss()],
  ]);
}

function warnScareware(): void {
  // Out of full screen, sound off, before anything else: that's the pressure the page relies on.
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  for (const media of document.querySelectorAll("audio, video")) (media as HTMLMediaElement).pause();
  void browser.runtime.sendMessage({ type: "mute-sender-tab" }).catch(() => {});
  showCard(msg("scarewareTitle", "This is a fake alert"), msg("scarewareLine", "Your computer is fine. This page took over the screen to scare you into calling"), [
    ["go", msg("signInCheckClose", "Close tab"), closeTab],
    ["real", msg("scarewareStay", "Leave the page as it is"), (dismiss) => dismiss()],
  ]);
}

type CardButton = [cls: "go" | "close" | "real", label: string, onClick: (dismiss: () => void) => void];

/** `hold` puts the card back when the page takes it away. Returns what closes it. */
function showCard(titleText: string, lineText: string, buttons: CardButton[], hold = false): (() => void) | null {
  if (shown) return null;
  shown = true;
  const holder = document.createElement("div");
  const root = holder.attachShadow({ mode: "closed" });
  // DOM calls, not innerHTML: pages with Trusted Types refuse innerHTML.
  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial }
    .veil { position: fixed; inset: 0; z-index: 2147483646; background: rgba(10, 12, 14, .45); backdrop-filter: blur(6px) }
    .card { position: fixed; z-index: 2147483647; left: 50%; top: 53%; transform: translate(-50%, -50%); width: min(372px, calc(100vw - 32px)); box-sizing: border-box;
      background: #fff; color: #111; border-radius: 28px; padding: 104px 24px 24px; box-shadow: 0 24px 70px rgba(8, 10, 16, .34);
      font: 600 16px/1.45 "Segoe UI Variable Text", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; text-align: center }
    .kai-peek { position: absolute; left: 50%; top: -78px; width: 112px; height: 164px; margin-left: -56px }
    h1 { font: 600 25px/1.2 "Segoe UI Variable Display", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; letter-spacing: -.02em; text-wrap: balance; margin: 0 }
    p { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap } /* one line on screen; screen readers still hear why */
    .row { margin-top: 26px }
    button { display: block; width: 100%; min-height: 50px; padding: 0 16px; border: 0; border-radius: 99px; font: inherit; cursor: pointer }
    .go { background: #111; color: #fff }
    .close, .real { background: none; color: #55585f; margin: 4px 0 -4px }
    button:focus-visible { outline: 2px solid #4c8bf5; outline-offset: 2px }
    @media (prefers-color-scheme: dark) {
      .card { background: #1d1e21; color: #f3f4f6 }
      .close, .real { color: #a9acb3 }
      .go { background: #f3f4f6; color: #111 }
    }
  `;
  const el = (tag: string, cls = "", text = ""): HTMLElement => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.textContent = text;
    return e;
  };
  const card = el("div", "card");
  card.setAttribute("role", "alertdialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "t");
  card.setAttribute("aria-describedby", "d");
  const title = el("h1", "", titleText);
  title.id = "t";
  const line = el("p", "", lineText);
  line.id = "d";
  const row = el("div", "row");
  card.append(kaiPeek(), title, line, row);
  root.append(style, el("div", "veil"), card);
  // The page behind can't be clicked or typed into while the card is up.
  const body = document.body;
  const wasInert = body?.inert ?? false;
  if (body) body.inert = true;
  document.documentElement.append(holder);
  // A look twice a second, not an observer: a page fighting back can't lock the tab up.
  const guard = hold ? setInterval(() => {
    if (!holder.isConnected) document.documentElement.append(holder);
    if (document.body && !document.body.inert) document.body.inert = true;
  }, 500) : undefined;
  const dismiss = (): void => {
    clearInterval(guard);
    holder.remove();
    if (document.body) document.body.inert = wasInert;
    shown = false;
    closeCard = null;
  };
  closeCard = dismiss;
  for (const [cls, label, onClick] of buttons) {
    const button = el("button", cls, label);
    button.addEventListener("click", () => onClick(dismiss));
    row.append(button);
  }
  (row.firstElementChild as HTMLElement | null)?.focus();
  return dismiss;
}

/** Text a copy event will leave on the clipboard: what the page set, or the selection. */
function copiedText(e: ClipboardEvent): string {
  if (e.defaultPrevented) return e.clipboardData?.getData("text/plain") ?? "";
  const field = document.activeElement;
  if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) {
    return field.value.slice(field.selectionStart ?? 0, field.selectionEnd ?? 0);
  }
  return String(getSelection() ?? "");
}

if (window.top === window) {
  // Moat's popup asks whether a sign-in is blocked here, and can allow it.
  browser.runtime.onMessage.addListener((message: unknown) => {
    const { type, name, site } = (message ?? {}) as { type?: string; name?: string; site?: string };
    // The password guard (background/passwordGuard.ts): an account's password was typed here.
    if (type === "password-block" && name && site) {
      if (!unblock) {
        closeCard?.();
        blockSignIn([name, [], [site]]);
      }
      return undefined;
    }
    if (type === "sign-in-block-status") return unblock ? Promise.resolve(true) : undefined;
    if (type !== "allow-sign-in" || !unblock) return undefined;
    unblock();
    unblock = null;
    return saveHost(ALLOWED_KEY).then(() => true);
  });
  // Many fakes show the password box only after a click.
  document.addEventListener("focusin", (e) => {
    if (e.target instanceof HTMLInputElement && e.target.type === "password") void check();
  });
  document.addEventListener(PASTE_GUARD_EVENT, warnPaste);
  // Bubble phase on window: after the page's own copy handlers have set their text.
  window.addEventListener("copy", (e) => {
    if (!isClickFixCommand(copiedText(e), document.body?.innerText.slice(0, 20000) ?? "")) return;
    e.clipboardData?.setData("text/plain", "");
    e.preventDefault();
    warnPaste();
  });
  document.addEventListener("fullscreenchange", () => {
    const screen = document.fullscreenElement;
    if (screen && isScarewareText((screen as HTMLElement).innerText ?? "")) warnScareware();
  });
}

void check();
// Some pages set their title from script after load.
setTimeout(() => void check(), 2500);

/** Kai peeking over the card, worried: Moat's mark on the warning. A still of the real one, so no
 * motion. Painted from bytes in this script: no image file a page could load to tell Moat is
 * installed, and no address for the page's own image rules to refuse. Same picture as blocked.html. */
function kaiPeek(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.className = "kai-peek";
  canvas.width = 224;
  canvas.height = 328;
  canvas.setAttribute("aria-hidden", "true");
  void (async () => {
    const bytes = Uint8Array.from(atob(__MOAT_KAI_WORRIED__), (c) => c.charCodeAt(0));
    canvas.getContext("2d")?.drawImage(await createImageBitmap(new Blob([bytes], { type: "image/webp" })), 0, 0, 224, 328);
  })().catch(() => {});
  return canvas;
}
