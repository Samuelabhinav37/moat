// Home and the short Settings screen of the new look
// (docs/mockups/editorial/index.html). Both only fill markup that
// options.html already holds; the full settings stay underneath.
import { busiestWeekday } from "./dashboardView";
import type { Translate } from "./overviewView";

export interface HomeData {
  range: number;
  kinds: { ads: number; trackers: number; popups: number }[];
  sites: { name: string; count: number }[];
  enabled: boolean;
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const n = (value: number) => value.toLocaleString();

export function renderHome(doc: Document, data: HomeData, t: Translate, today = new Date()): void {
  const $ = (id: string) => doc.getElementById(id)!;
  const ads = data.kinds.map((k) => k.ads);
  const total = sum(ads);
  $("id-total").textContent = t("idAdsBlocked", `${n(total)} ads blocked`, n(total));
  $("id-n-ads").textContent = n(total);
  $("id-n-trackers").textContent = n(sum(data.kinds.map((k) => k.trackers)));
  $("id-n-popups").textContent = n(sum(data.kinds.map((k) => k.popups)));
  $("id-home").classList.toggle("is-paused", !data.enabled);
  for (const b of doc.querySelectorAll<HTMLElement>("[data-home-range]")) b.setAttribute("aria-checked", String(Number(b.dataset.homeRange) === data.range));

  const week = data.range <= 7;
  $("id-chart-h").textContent = week ? t("idYourWeek", "Your week") : t("idYourMonth", "Your month");
  const busy = week ? busiestWeekday(ads, today) : null;
  // 2024-01-07 was a Sunday, so 7 + busy is that weekday.
  $("id-busiest").textContent =
    total === 0
      ? ""
      : busy !== null
        ? t("idBusiestDay", `${new Date(2024, 0, 7 + busy).toLocaleDateString(undefined, { weekday: "long" })} had the most ads`, new Date(2024, 0, 7 + busy).toLocaleDateString(undefined, { weekday: "long" }))
        : t("idBusiestCount", `Your busiest day had ${n(Math.max(...ads))} ads`, n(Math.max(...ads)));

  const max = Math.max(1, ...ads);
  const dayOf = (i: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (ads.length - 1 - i));
    return d;
  };
  const bars = ads.map((value, i) => {
    const bar = doc.createElement("i");
    bar.style.height = `${Math.max(2, (value / max) * 100)}%`;
    bar.title = `${dayOf(i).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}: ${n(value)}`;
    return bar;
  });
  const days = $("id-days");
  days.classList.toggle("week", week);
  days.setAttribute("aria-label", $("id-busiest").textContent || $("id-chart-h").textContent!);
  days.replaceChildren(...bars);
  const label = (d: Date) => (week ? d.toLocaleDateString(undefined, { weekday: "short" }) : d.toLocaleDateString(undefined, { month: "short", day: "numeric" }));
  const ticks = week ? ads.map((_, i) => label(dayOf(i))) : [label(dayOf(0)), label(dayOf(Math.floor((ads.length - 1) / 2))), t("ovToday", "Today")];
  const axis = $("id-axis");
  axis.classList.toggle("week", week);
  axis.replaceChildren(...ticks.map((text) => Object.assign(doc.createElement("span"), { textContent: text })));

  const top = data.sites.slice(0, 5);
  const most = Math.max(1, ...top.map((s) => s.count));
  $("id-sites").replaceChildren(
    ...(top.length
      ? top.map((site) => {
          const row = doc.createElement("div");
          row.className = "id-row";
          const share = Object.assign(doc.createElement("span"), { className: "id-share", textContent: site.name });
          const bar = Object.assign(doc.createElement("span"), { className: "id-bar" });
          const fill = doc.createElement("i");
          fill.style.width = `${(site.count / most) * 100}%`;
          bar.append(fill);
          share.append(bar);
          row.append(share, Object.assign(doc.createElement("span"), { className: "id-n", textContent: n(site.count) }));
          return row;
        })
      : [Object.assign(doc.createElement("p"), { className: "id-empty", textContent: t("idNothingYet", "Nothing blocked yet. Browse a few sites and this fills in.") })])
  );
}

/** Sites where Moat is off, each with a button that turns it back on there. */
export function renderAllowedSites(doc: Document, hosts: readonly string[], name: (host: string) => string, t: Translate, onBlock: (host: string) => void): void {
  const list = doc.getElementById("id-allowed")!;
  const open = list.dataset.open === "true";
  const SHOWN = 4;
  const more = Object.assign(doc.createElement("button"), { type: "button", className: "id-link id-more-sites", textContent: t("idShowAllSites", `Show all ${hosts.length}`, String(hosts.length)) });
  more.addEventListener("click", () => {
    list.dataset.open = "true";
    renderAllowedSites(doc, hosts, name, t, onBlock);
  });
  list.replaceChildren(
    ...(hosts.length
      ? (open ? hosts : hosts.slice(0, SHOWN)).map((host) => {
          const row = doc.createElement("div");
          row.className = "id-row";
          const label = Object.assign(doc.createElement("span"), { textContent: name(host), title: host });
          const button = Object.assign(doc.createElement("button"), { type: "button", className: "id-link", textContent: t("idBlockAgain", "Block ads again") });
          button.addEventListener("click", () => onBlock(host));
          row.append(label, button);
          return row;
        })
      : [Object.assign(doc.createElement("p"), { className: "id-empty", textContent: t("idAllowedNone", "None. Moat blocks ads everywhere.") })]),
    ...(!open && hosts.length > SHOWN ? [more] : [])
  );
}
