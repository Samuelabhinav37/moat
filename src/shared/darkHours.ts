// Dark mode's Auto: dark from sunset to sunrise, like Apple's. Where the sun
// is comes from the device's time zone, so nobody is asked for a location;
// near the edge of a wide zone that can be off by an hour or so.
import type { Settings } from "../types";
import { TIME_ZONE_PLACES } from "./timeZonePlaces";

const RAD = Math.PI / 180;
/** The sun's centre when its top edge touches the horizon. */
const SUNSET_DEGREES = -0.833;

function placeOf(zone: string, now: Date): [number, number] {
  const entry = ` ${TIME_ZONE_PLACES}`.split(` ${zone},`)[1]?.split(" ")[0]?.split(",").map(Number);
  // An unknown zone: the longitude its clock implies, at a middle latitude.
  return entry ? [entry[0]!, entry[1]!] : [35, -now.getTimezoneOffset() / 4];
}

export function isNight(now: Date, zone = Intl.DateTimeFormat().resolvedOptions().timeZone): boolean {
  const [latitude, longitude] = placeOf(zone, now);
  const day = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 1)) / 864e5;
  const year = (2 * Math.PI * (day - 81)) / 365;
  const tilt = 23.44 * Math.sin(year) * RAD;
  const clockMinutes = 9.87 * Math.sin(2 * year) - 7.53 * Math.cos(year) - 1.5 * Math.sin(year);
  const solarHour = now.getUTCHours() + (now.getUTCMinutes() + clockMinutes) / 60 + longitude / 15;
  const hourAngle = (solarHour - 12) * 15 * RAD;
  const height = Math.sin(latitude * RAD) * Math.sin(tilt) + Math.cos(latitude * RAD) * Math.cos(tilt) * Math.cos(hourAngle);
  return height < Math.sin(SUNSET_DEGREES * RAD);
}

export function wantsDark(mode: Settings["darkMode"], now = new Date()): boolean {
  return mode === "on" || (mode === "auto" && isNight(now));
}
