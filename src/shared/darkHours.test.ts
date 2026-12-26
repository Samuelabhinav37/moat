import { describe, expect, it } from "vitest";
import { isNight, wantsDark } from "./darkHours";

// Published sunrise and sunset times, checked 25 minutes to either side.
const SUN: [string, string, string, string][] = [
  ["New York, 21 June", "America/New_York", "2026-06-21T09:25Z", "2026-06-22T00:31Z"],
  ["New York, 21 December", "America/New_York", "2026-12-21T12:17Z", "2026-12-21T21:32Z"],
  ["London, 21 March", "Europe/London", "2026-03-21T06:02Z", "2026-03-21T18:14Z"],
  ["Sydney, 21 December", "Australia/Sydney", "2026-12-20T18:41Z", "2026-12-21T09:05Z"],
  ["Kolkata under Chrome's old name", "Asia/Calcutta", "2026-12-21T00:42Z", "2026-12-21T11:27Z"],
];

describe("dark mode's Auto", () => {
  it.each(SUN)("turns with the sun in %s", (_name, zone, sunrise, sunset) => {
    const at = (iso: string, minutes: number) => isNight(new Date(Date.parse(iso) + minutes * 60_000), zone);
    expect([at(sunrise, -25), at(sunrise, 25), at(sunset, -25), at(sunset, 25)]).toEqual([true, false, false, true]);
  });

  it("copes with places where the sun stays up or down, and unknown zones", () => {
    expect(isNight(new Date("2026-06-21T23:00Z"), "Arctic/Longyearbyen")).toBe(false);
    expect(isNight(new Date("2026-12-21T11:00Z"), "Arctic/Longyearbyen")).toBe(true);
    expect(typeof isNight(new Date(), "Not/AZone")).toBe("boolean");
  });

  it("On is always dark and Off never", () => {
    expect([wantsDark("on"), wantsDark("off")]).toEqual([true, false]);
  });
});
