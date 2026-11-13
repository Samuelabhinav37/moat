import { describe, expect, it } from "vitest";
import { answersPatch } from "./answers";
import { PRESETS } from "../shared/filterPresets";

describe("answersPatch", () => {
  it("changes nothing until something is answered", () => {
    expect(answersPatch({})).toEqual({});
  });

  it("maps the wish to a level", () => {
    expect(answersPatch({ level: "strict" })).toMatchObject({ enabled: true, fingerprintResistance: true, filterGroups: PRESETS.strict.filterGroups });
  });

  it("keeps the device disguise and cookie block off for people who get bot checks, even on Strict", () => {
    const patch = answersPatch({ level: "strict", botChecks: true });
    expect(patch.fingerprintResistance).toBe(false);
    expect(patch.blockThirdPartyCookies).toBe(false);
    expect(answersPatch({ botChecks: false })).toEqual({});
  });

});
