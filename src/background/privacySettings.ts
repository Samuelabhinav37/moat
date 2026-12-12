// Applies the two opt-in browser-wide privacy toggles via the `privacy`
// API. These are the only settings in this extension that reach outside
// the pages it protects, so unlike everything else here they're off by
// default and only take effect once the user explicitly flips them on.
//
// Chrome and Firefox expose third-party-cookie blocking under genuinely
// different shapes (Chrome: a plain `thirdPartyCookiesAllowed` boolean;
// Firefox: a `cookieConfig` object with a `behavior` enum) -- @types/
// webextension-polyfill only models Firefox's, so the Chrome path below is
// runtime-feature-detected and cast rather than statically typed.
import browser from "webextension-polyfill";
import type { Settings } from "../types";

/** Chrome-only ad and link-ping switches an extension may only turn off. */
interface ChromeAdSwitches {
  hyperlinkAuditingEnabled?: { set(details: { value: boolean }): Promise<void>; clear(details: object): Promise<void> };
  topicsEnabled?: { set(details: { value: boolean }): Promise<void>; clear(details: object): Promise<void> };
  fledgeEnabled?: { set(details: { value: boolean }): Promise<void>; clear(details: object): Promise<void> };
  adMeasurementEnabled?: { set(details: { value: boolean }): Promise<void>; clear(details: object): Promise<void> };
}

interface ChromeThirdPartyCookies {
  thirdPartyCookiesAllowed?: { set(details: { value: boolean }): Promise<void>; clear(details: object): Promise<void> };
}

async function apply<T>(
  setting: { set(details: { value: T }): Promise<void> } | undefined,
  value: T
): Promise<void> {
  if (!setting) return;
  try {
    await setting.set({ value });
  } catch {
    // Locked by enterprise policy, unsupported on this browser/version, or
    // this profile is Incognito (some privacy.* settings reject that scope)
    // -- none of that should take the rest of the extension down with it.
  }
}

// Like `apply`, but for the two opt-in toggles: `.set()` with the "off"
// value still marks the setting "controlled by this extension" in
// chrome://settings, which isn't the same as leaving it alone. `.clear()`
// actually relinquishes control back to the browser/another extension/OS
// default when the toggle is off, so a fresh install with every toggle at
// its default takes ownership of nothing.
async function applyOrClear<T>(
  // `clear`'s details shape differs (and is all-optional) across the three
  // settings this is called with; typing it exactly isn't worth the
  // friction for an internal helper.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above
  setting: { set(details: { value: T }): Promise<void>; clear(details: any): Promise<void> } | undefined,
  isOn: boolean,
  onValue: T
): Promise<void> {
  if (!setting) return;
  try {
    if (isOn) await setting.set({ value: onValue });
    else await setting.clear({});
  } catch {
    // Same reasoning as `apply`'s catch above.
  }
}

export async function applyPrivacySettings(settings: Settings): Promise<void> {
  const privacy = browser.privacy;
  if (!privacy) return;

  // Only the default route, like uBlock Origin: a VPN user's real address can't
  // leak through another adapter, and calls still connect. disable_non_proxied_udp
  // gave no routes at all and broke every call (live test 2026-12-12).
  await applyOrClear(
    privacy.network?.webRTCIPHandlingPolicy,
    settings.webrtcLeakProtection,
    "default_public_interface_only"
  );

  // The browser-wide cookie block only while Moat is on: with Moat switched
  // off, the browser's own cookie setting comes back (field report
  // 2026-10-14: it stayed on with Moat off and kept breaking sign-ins).
  // A pause can't exempt one site from it, which its toggle says.
  const blockCookies = settings.enabled && settings.blockThirdPartyCookies;
  const websites = privacy.websites as (typeof privacy.websites & ChromeThirdPartyCookies & ChromeAdSwitches) | undefined;
  if (websites?.thirdPartyCookiesAllowed) {
    await applyOrClear(websites.thirdPartyCookiesAllowed, blockCookies, false);
  } else {
    await applyOrClear(websites?.cookieConfig, blockCookies, {
      behavior: "reject_third_party",
    });
  }

  // Firefox-only: both undefined on Chrome, so applyOrClear's own `if
  // (!setting) return` already makes this a no-op there -- see these two
  // settings' own doc comment in types.ts for why an extension can't
  // replicate either one itself.
  await applyOrClear(websites?.resistFingerprinting, settings.firefoxResistFingerprinting, true);
  await applyOrClear(websites?.firstPartyIsolate, settings.firefoxFirstPartyIsolate, true);

  // Browser-wide, so only switches that can't break a site (a pause can't
  // exempt one): <a ping> beacons, and Chrome's ad interest, auction and
  // ad-measurement APIs (Topics, Protected Audience, Attribution
  // Reporting), which Google is retiring anyway. Off while Moat is on,
  // the browser's own value back when it's off.
  for (const setting of [
    websites?.hyperlinkAuditingEnabled,
    websites?.topicsEnabled,
    websites?.fledgeEnabled,
    websites?.adMeasurementEnabled,
  ]) {
    await applyOrClear(setting, settings.enabled, false);
  }

  // Firefox-only native setting that makes it send the GPC signal (and
  // expose navigator.globalPrivacyControl) itself, on top of the DNR header
  // rule and page-context patch we apply everywhere. Not gated by an
  // opt-in toggle -- it's the same signal we already send, just also
  // reported through the browser's own, likely more complete, mechanism.
  await apply(privacy.network?.globalPrivacyControl, true);
}
