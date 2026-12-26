// Filter lists named for what they stop, the way people think about them
// ("Pop-up ads", "Phishing"), grouped into Ads, Tracking, Dangerous sites and
// Annoyances. The list's own published name stays on the row as its credit,
// so the source is never hidden. A list this table doesn't know (a new one
// added to update-filters.mjs) still shows, under its own name.

export type ListSection = "ads" | "tracking" | "security" | "annoyance";

export interface ListLabel {
  section: ListSection;
  nameKey: string;
  name: string;
  descKey: string;
  desc: string;
  icon: "ad" | "popup" | "globe" | "tracker" | "link" | "phishing" | "scam" | "malware" | "download" | "cookie" | "social" | "promo";
}

export const LIST_LABELS: Record<string, ListLabel> = {
  ads: { section: "ads", nameKey: "listAdsName", name: "Ads", descKey: "listAdsDesc", desc: "Banners, video ads and ad scripts.", icon: "ad" },
  popups: { section: "ads", nameKey: "listPopupsName", name: "Pop-up ads", descKey: "listPopupsDesc", desc: "New tabs and pop-unders.", icon: "popup" },
  oisd: { section: "ads", nameKey: "listOisdName", name: "Extra ad and tracker sites", descKey: "listOisdDesc", desc: "Catches what the lists above miss.", icon: "globe" },
  "ad-pages": { section: "ads", nameKey: "listAdPagesName", name: "Ad and tracker sites", descKey: "listAdPagesDesc", desc: "Stops their pages too, like a router blocker.", icon: "globe" },
  trackers: { section: "tracking", nameKey: "listTrackersName", name: "Trackers", descKey: "listTrackersDesc", desc: "Analytics and ad-tech scripts.", icon: "tracker" },
  "tracker-cookies": { section: "tracking", nameKey: "listTrackerCookiesName", name: "Tracker cookies", descKey: "listTrackerCookiesDesc", desc: "Needed services load without their tracking cookies.", icon: "cookie" },
  "url-tracking": { section: "tracking", nameKey: "listUrlTrackingName", name: "Tracking in links", descKey: "listUrlTrackingDesc", desc: "Strips click IDs from links.", icon: "link" },
  "phishing-urls": { section: "security", nameKey: "listPhishingName", name: "Phishing", descKey: "listPhishingDesc", desc: "Fake sign-in pages.", icon: "phishing" },
  scam: { section: "security", nameKey: "listScamName", name: "Scams", descKey: "listScamDesc", desc: "Fake shops and giveaways.", icon: "scam" },
  "malicious-urls": { section: "security", nameKey: "listMalwareName", name: "Malware", descKey: "listMalwareDesc", desc: "Sites that spread viruses.", icon: "malware" },
  badware: { section: "security", nameKey: "listBadwareName", name: "Risky downloads", descKey: "listBadwareDesc", desc: "Bundled and fake software.", icon: "download" },
  "cookie-notices": { section: "annoyance", nameKey: "listCookieName", name: "Hide cookie banners", descKey: "listCookieDesc", desc: "For banners with no Reject button. The Reject cookie banners setting handles the rest.", icon: "cookie" },
  "social-widgets": { section: "annoyance", nameKey: "listSocialName", name: "Social buttons", descKey: "listSocialDesc", desc: "Like and Share widgets.", icon: "social" },
  annoyances: { section: "annoyance", nameKey: "listPromoName", name: "Promos and copy blockers", descKey: "listPromoDesc", desc: "Newsletter boxes and no-copy scripts.", icon: "promo" },
};
