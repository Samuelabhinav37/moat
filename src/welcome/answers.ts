// The welcome's two questions, each setting something real. Unanswered
// questions change nothing, and the answers are applied together, so picking
// a level after "Yes, I get bot checks" keeps the device disguise off.
//   - What do you want most? Just stay safe / fewer ads / more privacy:
//     Light, Balanced or Strict.
//   - Do you often get "Verify you're human" checks? Yes keeps the device
//     disguise and the browser-wide cookie block off (both trip bot checks).
// The router question went with the 2026-11 one-screen welcome; the ad-pages
// list stays off until someone turns it on in Settings.
import { presetPatch, type PresetName } from "../shared/filterPresets";
import type { Settings } from "../types";

export interface TourAnswers {
  level?: Exclude<PresetName, "off" | "essential">;
  botChecks?: boolean;
}

export function answersPatch(answers: TourAnswers): Partial<Settings> {
  const patch: Partial<Settings> = answers.level ? presetPatch(answers.level) : {};
  if (answers.botChecks) {
    patch.fingerprintResistance = false;
    patch.blockThirdPartyCookies = false;
  }
  return patch;
}
