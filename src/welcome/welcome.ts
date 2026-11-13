// First-run welcome: one screen, shown once, in a tab
// background/firstRunTour.ts opens on a fresh install. Moat is already
// blocking before this page loads; the two questions (welcome/answers.ts)
// change nothing unless one is answered. Field review 2026-11: the five-step
// tour became this one screen, to ask less of people on day one.
import browser from "webextension-polyfill";
import { applyStaticI18n } from "../shared/i18n";
import { dismissOnboarding } from "../background/updateNotice";
import { getEffectiveSettings } from "../background/settings";
import { answersPatch, type TourAnswers } from "./answers";
import { detectPreset, presetDifference } from "../shared/filterPresets";
import type { SetSettingsPatchMessage } from "../types";
import "../ui/kai/kaiLife.js";

// Kai floats beside the text and follows the pointer (the full engine:
// this page is quiet, unlike Settings, so Kai may float here).
const kai = window.Kai?.(document.getElementById("kai") as HTMLElement, { src: "characters/", imgWidth: 320, auto: true, sleepAfter: 600000 });

applyStaticI18n(document, (key: string, subs?: string | string[]) => browser.i18n.getMessage(key, subs));
document.documentElement.lang = browser.i18n.getUILanguage();

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

async function finish(openSettings: boolean): Promise<void> {
  // The popup's one-line first-run card says what this page already did.
  await dismissOnboarding();
  if (openSettings) await browser.runtime.openOptionsPage();
  const tab = await browser.tabs.getCurrent();
  if (tab?.id !== undefined) await browser.tabs.remove(tab.id);
}

$("next").addEventListener("click", () => void finish(false));
$("skip").addEventListener("click", () => void finish(true));

// ---------- The two questions ----------

const answers: TourAnswers = {};
// Each answer saves at once, with every earlier answer reapplied on top.
async function saveAnswers(): Promise<void> {
  const message: SetSettingsPatchMessage = { type: "set-settings-patch", patch: answersPatch(answers) };
  await browser.runtime.sendMessage(message);
  $("level-saved").hidden = false;
}

for (const group of document.querySelectorAll<HTMLElement>("[data-answer]")) {
  for (const button of group.querySelectorAll<HTMLButtonElement>("button")) {
    button.addEventListener("click", () => {
      for (const other of group.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === button));
      answers[group.dataset.answer as "botChecks"] = button.dataset.value === "yes";
      void saveAnswers();
    });
  }
}


const levelCards = Array.from(document.querySelectorAll<HTMLButtonElement>(".level-card"));
const markLevel = (level: string) => {
  for (const card of levelCards) {
    const on = card.dataset.level === level;
    card.setAttribute("aria-checked", String(on));
    card.tabIndex = on ? 0 : -1;
  }
};
// Shows the level Moat is on (Balanced on a fresh install).
void getEffectiveSettings()
  .then((settings) => {
    // A customized level shows as the level it was changed from.
    const preset = detectPreset(settings);
    const shown = preset === "custom" ? presetDifference(settings).base : preset;
    markLevel(levelCards.some((card) => card.dataset.level === shown) ? shown : "standard");
  })
  .catch(() => markLevel("standard"));
for (const card of levelCards) {
  card.addEventListener("click", () => {
    markLevel(card.dataset.level!);
    answers.level = card.dataset.level as TourAnswers["level"];
    void saveAnswers();
  });
  // Arrow keys move between the cards, as in any radio group.
  card.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const i = levelCards.indexOf(card);
    const next = levelCards[(i + (event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : levelCards.length - 1)) % levelCards.length]!;
    next.focus();
    next.click();
  });
}

// Kai cheers once, on arrival.
kai?.setMood("joyful", 1600);
kai?.do("hop");
