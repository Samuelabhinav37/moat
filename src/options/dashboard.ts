// The Moat page: Home or Settings, picked by the URL hash so Back and
// bookmarks work. Both sections stay in the page; this marks the one shown
// and the CSS hides the other.

export const PAGE_KEYS = ["overview", "settings", "kai"] as const;
export type PageKey = (typeof PAGE_KEYS)[number];
export const DEFAULT_PAGE: PageKey = "overview";

/** Screens that were removed, so old links and bookmarks still land:
 * Trackers, Sites and Security went Home (0.11.360); Exceptions, its tabs
 * and the old Settings tabs went to Settings, whose site list now holds
 * every site with something changed. */
const MOVED: Record<string, PageKey> = {
  trackers: "overview",
  sites: "overview",
  security: "overview",
  exceptions: "settings",
  paused: "settings",
  hidden: "settings",
  rules: "settings",
  protection: "settings",
  backup: "settings",
  about: "settings",
  blocking: "settings",
  privacy: "settings",
  filters: "settings",
};

export function pageFromHash(hash: string): PageKey {
  const key = hash.replace(/^#/, "");
  if (MOVED[key]) return MOVED[key];
  return (PAGE_KEYS as readonly string[]).includes(key) ? (key as PageKey) : DEFAULT_PAGE;
}

/** Shows one screen's sections, hides the rest, and marks the Settings gear
 * when Settings is open. identity.css keys the top bar off data-page. */
export function showPage(key: PageKey, root: Document = document): void {
  root.documentElement.dataset.page = key;
  for (const section of root.querySelectorAll<HTMLElement>("section[data-page]")) section.classList.toggle("dash-off", section.dataset.page !== key);
  for (const a of root.querySelectorAll<HTMLElement>("a[data-page]")) {
    if (a.dataset.page === key) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

export function initDashboard(win: Window = window): void {
  const show = () => {
    showPage(pageFromHash(win.location.hash), win.document);
    win.scrollTo?.(0, 0);
  };
  win.addEventListener("hashchange", show);
  show();
}
