// First-run welcome, shown once in a tab background/firstRunTour.ts opens on a
// fresh install (docs/mockups/kai-designer, approved 2026-12-09). Moat already
// blocks before this page loads. First the visitor makes Kai theirs (look,
// mood, name: saved by ui/kai/kaiStyle.ts and worn in the popup and on Home),
// then three tour stops: pin, see the difference, if a site breaks.
import browser from "webextension-polyfill";
import { applyStaticI18n } from "../shared/i18n";
import { dismissOnboarding } from "../background/updateNotice";
import "../ui/kai/kaiLife.js";
import type { KaiAction } from "../ui/kai/kaiLife";
import "../ui/kai/kaiCostumes.js";
import "../ui/kai/kaiExtras.js";
import { KAI_LOOKS, KAI_NAME_MAX, applyKaiStyle, loadKaiStyle, saveKaiStyle, type KaiLook, type KaiStyle, type KaiTemper } from "../ui/kai/kaiStyle";
import { KAI_STANDS, mountKaiStand, type KaiStand } from "../ui/kai/kaiStand";

const msg = (key: string, subs?: string | string[]) => browser.i18n.getMessage(key, subs);
applyStaticI18n(document, msg);
document.documentElement.lang = browser.i18n.getUILanguage();

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const reduced = !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

const kai = window.Kai?.($("kai"), { src: "characters/", imgWidth: 640, auto: true, calm: true });
const style: KaiStyle = { look: "plain", temper: "chatty", name: "", stand: "meadow" };
const save = () => void saveKaiStyle(style).catch(() => {});

// Each look's voice, one message per look: name|tag|hi|poke|pin|watch|break|bye.
const voice = (look: KaiLook) => {
  const [name, tag, hi, poke, pin, watch, brk, bye] = msg(`kaiLook${look[0]!.toUpperCase()}${look.slice(1)}`).split("|");
  return { name, tag, hi, poke, pin, watch, brk, bye };
};
const kaiName = () => style.name || "Kai";
const pool = (key: string, subs?: string) => msg(key, subs).split("|");

// ---------- Kai speaks ----------

let lastLine = "";
let typing = 0;
function say(lines: (string | undefined)[], act?: KaiAction): void {
  const options = lines.filter((l): l is string => !!l && l !== lastLine);
  const line = options[Math.floor(Math.random() * options.length)] ?? lines[0] ?? "";
  lastLine = line;
  const bubble = $("bubble");
  clearInterval(typing);
  bubble.classList.remove("pop");
  void bubble.offsetWidth; // restart the pop animation
  bubble.classList.add("pop");
  if (act) kai?.do(act);
  if (reduced) { bubble.textContent = line; return; }
  let i = 0;
  bubble.textContent = " ";
  typing = window.setInterval(() => {
    bubble.textContent = line.slice(0, ++i);
    if (i >= line.length) clearInterval(typing);
  }, 26);
}

// ---------- The steps ----------

const STEPS = ["hello", "look", "stand", "mood", "name", "pin", "watch", "break", "done"] as const;
type Step = (typeof STEPS)[number];
const TOUR: Step[] = ["pin", "watch", "break"];
const BUTTON: Record<Step, string> = { hello: "kdStart", look: "kdNext", stand: "kdNext", mood: "kdNext", name: "kdNext", pin: "kdNext", watch: "kdNext", break: "kdNext", done: "tourFinish" };
const ENTER: Record<Step, () => void> = {
  hello: () => say(pool("kdSayHello"), "wave"),
  look: () => say(pool("kdSayLook"), "tilt"),
  stand: () => say(pool("kdSayStand"), "nod"),
  mood: () => say([voice(style.look).hi], "nod"),
  name: () => say(pool("kdSayName"), "shy"),
  pin: () => { say([voice(style.look).pin], "tilt"); void watchPin(); },
  watch: () => playSite(0),
  break: () => say([voice(style.look).brk], "nod"),
  done: () => { kai?.setMood("joyful", 2000); say([voice(style.look).bye], "celebrate"); confetti(); },
};

let at = 0;
let flips = 0;
function show(i: number): void {
  at = Math.max(0, Math.min(STEPS.length - 1, i));
  flips = 0;
  stopSites();
  const step = STEPS[at]!;
  $("stage").classList.add("swap");
  setTimeout(() => {
    for (const el of document.querySelectorAll<HTMLElement>("[data-step]")) el.hidden = el.dataset.step !== step;
    for (const el of document.querySelectorAll<HTMLElement>("[data-panel]")) el.hidden = el.dataset.panel !== step;
    const tourAt = TOUR.indexOf(step);
    $("progress").querySelectorAll("i").forEach((d, j) => { d.classList.toggle("on", j === at); d.classList.toggle("done", j < at); });
    $("show").classList.toggle("touring", tourAt >= 0);
    $("show").classList.toggle("at-look", step === "look");
    document.body.classList.toggle("at-look", step === "look");
    document.body.classList.toggle("at-done", step === "done");
    document.body.classList.toggle("at-watch", step === "watch");
    document.body.classList.toggle("tour", at >= STEPS.indexOf("pin"));
    $("next").textContent = msg(BUTTON[step]);
    $("back").hidden = at === 0 || step === "done";
    if (step === "done") $("done-lead").textContent = msg("tourSetLead", kaiName());
    caption();
    $("stage").classList.remove("swap");
    ENTER[step]();
  }, reduced ? 0 : 220);
}

function caption(): void {
  const v = voice(style.look);
  const i = KAI_LOOKS.indexOf(style.look);
  $("look-dashes").querySelectorAll("i").forEach((d, j) => d.classList.toggle("on", j === i));
  $("cap-name").textContent = STEPS[at] === "hello" ? "Kai" : style.name && at >= STEPS.indexOf("name") ? style.name : v.name!;
  $("cap-tag").textContent = v.tag ?? "";
}

function confetti(): void {
  if (reduced) return;
  const colors = ["var(--id-ink)", "var(--id-quiet)", "var(--id-line)"];
  $("confetti").replaceChildren(...Array.from({ length: 30 }, (_, i) => {
    const c = document.createElement("i");
    const a = (i / 30) * Math.PI * 2;
    c.style.background = colors[i % 3]!;
    c.style.setProperty("--x", `${Math.cos(a) * (140 + (i % 5) * 26)}px`);
    c.style.setProperty("--y", `${Math.sin(a) * (120 + (i % 4) * 26)}px`);
    c.style.setProperty("--r", `${i * 47}deg`);
    return c;
  }));
}

// ---------- Look ----------

function radio(k: string, label: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "opt";
  b.setAttribute("role", "radio");
  b.setAttribute("aria-checked", "false");
  b.dataset.k = k;
  b.textContent = label;
  return b;
}
const mark = (group: HTMLElement, k: string) => group.querySelectorAll<HTMLElement>(".opt").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.k === k)));

$("looks").append(...KAI_LOOKS.map((k) => radio(k, voice(k).name!)));
$("look-dashes").append(...KAI_LOOKS.map(() => document.createElement("i")));

function setLook(look: KaiLook): void {
  if (style.look === look) { say(pool("kdSaySame"), "nod"); return; }
  style.look = look;
  applyKaiStyle(kai, style);
  applyKaiStyle(popKai, style);
  mark($("looks"), look);
  caption();
  save();
  if (++flips >= 6) { flips = 0; say(pool("kdSayFlip"), "shrug"); return; }
  say([voice(look).hi], look === "king" || look === "hero" ? "celebrate" : "hop");
}
$("looks").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>(".opt");
  if (b) setLook(b.dataset.k as KaiLook);
});
const stepLook = (by: number) => setLook(KAI_LOOKS[(KAI_LOOKS.indexOf(style.look) + by + KAI_LOOKS.length) % KAI_LOOKS.length]!);
$("prev-look").addEventListener("click", () => stepLook(-1));
$("next-look").addEventListener("click", () => stepLook(1));
document.addEventListener("keydown", (e) => {
  if (STEPS[at] !== "look" || (e.target as HTMLElement).matches("input")) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") stepLook(e.key === "ArrowLeft" ? -1 : 1);
});

// ---------- Stand ----------

const STAND_NAME = (k: KaiStand) => msg(`kaiStand${k[0]!.toUpperCase()}${k.slice(1)}`) || k;
$("stands").append(...KAI_STANDS.map((k) => radio(k, STAND_NAME(k))));
mark($("stands"), style.stand);
const fig = mountKaiStand($("kai-fig"), $("kai"), kai, style.stand);
$("stands").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>(".opt");
  if (!b) return;
  const stand = b.dataset.k as KaiStand;
  if (stand === style.stand) return;
  style.stand = stand;
  fig.setStand(stand);
  mark($("stands"), stand);
  save();
  say(pool("kdSayStand"), "hop");
});

// ---------- Mood ----------

const MOOD_ACT: Record<KaiTemper, () => void> = {
  quiet: () => kai?.do("nodSmall"),
  chatty: () => { kai?.do("wave"); setTimeout(() => kai?.do("hop"), 1400); },
  cheeky: () => { kai?.do("wink"); setTimeout(() => kai?.do("wiggle"), 700); },
};
$("moods").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>(".opt");
  if (!b) return;
  const temper = b.dataset.k as KaiTemper;
  style.temper = temper;
  applyKaiStyle(kai, style);
  mark($("moods"), temper);
  save();
  MOOD_ACT[temper]();
  say([msg(`kdSay${temper[0]!.toUpperCase()}${temper.slice(1)}`)]);
});

// ---------- Name ----------

const NAMES = ["Kai", "Pixel", "Mochi", "Bolt"];
const SYLLABLES = ["mo", "ki", "pi", "zu", "bo", "la", "ne", "to", "ru", "chi", "pa", "fu"];
const nameInput = $<HTMLInputElement>("name");
nameInput.maxLength = KAI_NAME_MAX;
$("names").append(...NAMES.map((n) => radio(n, n)));
function setName(name: string, typed = false): void {
  style.name = name === "Kai" ? "" : name;
  if (!typed) nameInput.value = style.name;
  mark($("names"), kaiName());
  caption();
  save();
}
$("names").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>(".opt");
  if (!b) return;
  setName(b.dataset.k!);
  say(pool("kdSayNamed", b.dataset.k), "celebrate");
});
nameInput.addEventListener("input", () => setName(nameInput.value.trim(), true));
$("dice").addEventListener("click", () => {
  const pick = () => SYLLABLES[Math.floor(Math.random() * SYLLABLES.length)]!;
  const n = pick() + pick();
  setName(n[0]!.toUpperCase() + n.slice(1));
  say(pool("kdSayDice", kaiName()), "hop");
});

// ---------- Tour stop 1: pin ----------

function pinned(): void {
  if ($("show").classList.contains("pinned")) return;
  $("show").classList.add("pinned");
  say([msg("tourPinned")], "hop");
}
$("pin").addEventListener("click", pinned);
// Chrome tells us when Moat really gets pinned (action.getUserSettings, Chrome 91+;
// the change event from Chrome 130). Elsewhere the fake pin button is all there is.
type ActionSettings = { isOnToolbar?: boolean };
const action = (globalThis as { chrome?: { action?: { getUserSettings?: () => Promise<ActionSettings>; onUserSettingsChanged?: { addListener(cb: (s: ActionSettings) => void): void } } } }).chrome?.action;
action?.onUserSettingsChanged?.addListener((s) => { if (s.isOnToolbar && STEPS[at] === "pin") pinned(); });
async function watchPin(): Promise<void> {
  const s = await action?.getUserSettings?.().catch(() => undefined);
  if (s?.isOnToolbar) $("show").classList.add("pinned");
}

// ---------- Tour stop 2: see the difference ----------

// Two made-up sites in tabs. Each opens with its ads; a blue line sweeps down
// and each ad folds away as the line passes it. Kai talks through it.
const SITES = [
  { k: "news", say: ["tourSayNewsAds", "tourSayNewsClean"] },
  { k: "video", say: ["tourSayVideoAds", "tourSayVideoClean"] },
] as const;
let siteTimers: number[] = [];
function stopSites(): void {
  siteTimers.forEach(clearTimeout);
  siteTimers = [];
}
function later(ms: number, fn: () => void): void {
  siteTimers.push(window.setTimeout(fn, reduced ? 0 : ms));
}
function playSite(i: number): void {
  stopSites();
  const s = SITES[i]!;
  const view = $("sd-view");
  let page: HTMLElement | undefined;
  for (const t of document.querySelectorAll<HTMLElement>("#sd .tab")) t.setAttribute("aria-selected", String(t.dataset.site === s.k));
  for (const el of view.querySelectorAll<HTMLElement>(".site")) {
    el.hidden = el.dataset.site !== s.k;
    if (!el.hidden) page = el;
  }
  const ads = [...page!.querySelectorAll<HTMLElement>(".ad")];
  ads.forEach((ad) => ad.classList.remove("gone"));
  $("sd-url").textContent = page!.dataset.url ?? "";
  $("tally").textContent = msg("tourAdsBlocked", String(ads.length));
  view.classList.remove("clear", "done");
  kai?.setMood("curious");
  say([msg(s.say[0])], "tilt");
  later(1600, () => {
    kai?.setMood("focused");
    say([msg("tourSayWatchThis")], "scan");
    void view.offsetWidth;
    view.classList.add("clear");
    const top = view.getBoundingClientRect().top;
    // the line takes 1.2 s top to bottom; each ad goes as it passes
    for (const ad of ads) {
      const y = Math.max(0, Math.min(1, (ad.getBoundingClientRect().top - top) / view.clientHeight));
      later(y * 1100, () => ad.classList.add("gone"));
    }
  });
  later(3200, () => {
    view.classList.add("done");
    kai?.setMood("happy");
    say([msg(s.say[1])], "hop");
  });
  // then the other tab, until Next; with reduced motion it stays put
  if (!reduced) later(6400, () => playSite((i + 1) % SITES.length));
}
document.querySelectorAll<HTMLElement>("#sd .tab").forEach((t, i) => t.addEventListener("click", () => playSite(i)));

// ---------- Tour stop 3: if a site breaks ----------

// The real popup's look (popup.html): its Kai, wearing the picked costume, gets the red cross when off.
const popKai = window.Kai?.($("pop-kai"), { src: "characters/", imgWidth: 160, lite: true, calm: true });
const blocked = () => msg("idPopupBlocked", "4");
$("state").textContent = blocked();
$("toggle").addEventListener("click", () => {
  const off = !$("popup").classList.contains("off");
  $("popup").classList.toggle("off", off);
  popKai?.setOff?.(off);
  $("state").textContent = off ? msg("idPopupOffHere") : blocked();
  $("toggle").textContent = msg(off ? "popupTurnBackOn" : "idPopupTurnOff");
  say([msg(off ? "tourSitOut" : "tourBackOn")], off ? "nodSmall" : "hop");
});

// ---------- Moving through ----------

async function finish(): Promise<void> {
  await saveKaiStyle(style).catch(() => {});
  // The popup's one-line first-run card says what this page already did.
  await dismissOnboarding();
  const tab = await browser.tabs.getCurrent();
  if (tab?.id !== undefined) await browser.tabs.remove(tab.id);
}

$("next").addEventListener("click", () => (STEPS[at] === "done" ? void finish() : show(at + 1)));
$("back").addEventListener("click", () => show(at - 1));
$("skip").addEventListener("click", () => show(STEPS.length - 1));
$("kai").addEventListener("click", () => say(STEPS[at] === "hello" ? pool("kdSayHello") : [voice(style.look).poke], "startle"));

// A reopened welcome page starts from what was picked before.
void loadKaiStyle()
  .then((saved) => {
    Object.assign(style, saved);
    applyKaiStyle(kai, style);
    applyKaiStyle(popKai, style);
    mark($("looks"), style.look);
    mark($("moods"), style.temper);
    nameInput.value = style.name;
    mark($("names"), kaiName());
    mark($("stands"), style.stand);
    fig.setStand(style.stand);
    caption();
  })
  .catch(() => {})
  .finally(() => show(0));
