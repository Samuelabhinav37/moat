// Home and the short Settings screen of the new look
// (docs/mockups/editorial/index.html). Both only fill markup that
// options.html already holds; the full settings stay underneath.
import type { BlockKinds } from "../types";
import type { Translate } from "./overviewView";

export type HomePeriod = "today" | 7 | 30;
export type HomeKind = "ads" | "trackers" | "popups" | "scams";

export interface HomeData {
  period: HomePeriod;
  /** Per day, oldest first, ending today (the usage summary's range). */
  dailyKinds: BlockKinds[];
  dailyDanger: number[];
  dailySites: Array<Array<{ hostname: string; kinds: BlockKinds }>>;
  dailyDangerSites: string[][];
  /** Today by local hour, 24 entries. */
  todayHours: BlockKinds[];
  enabled: boolean;
  siteName: (hostname: string) => string;
  siteIcon: (hostname: string) => HTMLElement;
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const n = (value: number) => value.toLocaleString();
const KINDS: HomeKind[] = ["ads", "trackers", "popups", "scams"];
let kind: HomeKind = "ads";
let last: { data: HomeData; t: Translate; today: Date } | null = null;

/** One value per bar for the chosen kind: hours for Today, else days. */
function series(data: HomeData, k: HomeKind): number[] {
  if (data.period === "today") return data.todayHours.map((h) => (k === "scams" ? 0 : h[k]));
  return k === "scams" ? data.dailyDanger.slice(-data.period) : data.dailyKinds.slice(-data.period).map((d) => d[k]);
}
/** The kind's total for the period (Today: today's day, not the hours). */
function total(data: HomeData, k: HomeKind): number {
  const days = data.period === "today" ? 1 : data.period;
  return k === "scams" ? sum(data.dailyDanger.slice(-days)) : sum(data.dailyKinds.slice(-days).map((d) => d[k]));
}
/** The sites behind bar i: that day's sites (Today: today's), most first. */
function sitesFor(data: HomeData, k: HomeKind, i: number): { hostname: string; count: number | null }[] {
  const days = data.period === "today" ? 1 : data.period;
  const day = data.period === "today" ? days - 1 : i;
  if (k === "scams") return (data.dailyDangerSites.slice(-days)[day] ?? []).map((hostname) => ({ hostname, count: null }));
  return (data.dailySites.slice(-days)[day] ?? [])
    .filter((s) => s.kinds[k] > 0)
    .sort((a, b) => b.kinds[k] - a.kinds[k])
    .map((s) => ({ hostname: s.hostname, count: s.kinds[k] }));
}

/** Home (docs/mockups/editorial-v3): screen one is the headline and Kai,
 * screen two the chart, the sites behind the picked bar and the four kinds. */
export function renderHome(doc: Document, data: HomeData, t: Translate, today = new Date()): void {
  last = { data, t, today };
  const $ = (id: string) => doc.getElementById(id)!;
  $("id-home").classList.toggle("is-paused", !data.enabled);
  for (const b of doc.querySelectorAll<HTMLElement>("[data-home-range]")) b.setAttribute("aria-checked", String(b.dataset.homeRange === String(data.period)));
  placePill(doc);

  // "2,104 ads blocked": the number blurs from the old value to the new one.
  const ads = total(data, "ads");
  const MARK = "\u0001";
  const [before = "", after = ""] = t("idAdsBlocked", `${MARK} ads blocked`, MARK).split(MARK);
  const num = Object.assign(doc.createElement("span"), { className: "id-num" });
  const statement = $("id-total");
  const was = statement.querySelector<HTMLElement>(".id-num")?.dataset.v;
  num.dataset.v = n(ads);
  num.append(...[...n(ads)].map((ch, i) => Object.assign(doc.createElement("span"), { className: was && was !== n(ads) ? "id-dg" : "", textContent: ch, style: `animation-delay:${i * 45}ms` })));
  statement.replaceChildren(before, num, after);

  $("id-period").textContent = data.period === "today" ? t("idToday", "Today") : data.period === 7 ? t("idThisWeek", "This week") : t("idThisMonth", "This month");
  for (const k of KINDS) {
    $(`id-n-${k}`).textContent = n(total(data, k));
    doc.querySelector(`[data-id-kind="${k}"]`)?.setAttribute("aria-checked", String(k === kind));
  }
  renderChart(doc, data, t, today);
}

function placePill(doc: Document): void {
  const seg = doc.querySelector<HTMLElement>("#id-home .id-seg");
  const on = seg?.querySelector<HTMLElement>('[aria-checked="true"]');
  const pill = seg?.querySelector<HTMLElement>(".id-seg-pill");
  if (!seg || !on || !pill) return;
  pill.style.width = `${on.offsetWidth}px`;
  pill.style.transform = `translateX(${on.offsetLeft - 3}px)`;
}

function renderChart(doc: Document, data: HomeData, t: Translate, today: Date): void {
  const values = series(data, kind);
  const hours = data.period === "today";
  const max = Math.max(1, ...values);
  const counted = hours ? values.slice(0, today.getHours() + 1) : values;
  const avg = sum(counted) / Math.max(1, counted.length);
  const dayOf = (i: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (values.length - 1 - i));
    return d;
  };
  const hourLabel = (h: number) => new Date(2024, 0, 1, h).toLocaleTimeString(undefined, { hour: "numeric" });
  const label = (i: number) => (hours ? hourLabel(i) : dayOf(i).toLocaleDateString(undefined, values.length <= 7 ? { weekday: "long" } : { month: "short", day: "numeric" }));

  const plot = doc.getElementById("id-plot")!;
  const usual = Object.assign(doc.createElement("div"), { className: "id-usual" });
  usual.style.bottom = `calc((100% - 34px) * ${avg / max})`;
  usual.hidden = avg <= 0;
  const row = Object.assign(doc.createElement("div"), { className: "id-bars" + (values.length > 7 ? " many" : "") });
  const buttons = values.map((value, i) => {
    const b = Object.assign(doc.createElement("button"), { type: "button", className: "id-cbar" });
    b.style.setProperty("--h", `${Math.max(value > 0 ? 1.5 : 0.6, (value / max) * 100)}%`);
    b.setAttribute("aria-label", `${label(i)}: ${n(value)}`);
    b.append(doc.createElement("i"));
    b.addEventListener("click", () => pick(i));
    b.addEventListener("keydown", (e) => {
      const to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1;
      if (buttons[to]) {
        e.preventDefault();
        buttons[to]!.focus();
        pick(to);
      }
    });
    return b;
  });
  row.append(...buttons);
  plot.replaceChildren(usual, row);

  const axis = doc.getElementById("id-axis")!;
  axis.classList.toggle("week", values.length === 7);
  const short = (i: number) => dayOf(i).toLocaleDateString(undefined, values.length === 7 ? { weekday: "short" } : { month: "short", day: "numeric" });
  const ticks = hours ? [0, 6, 12, 18, 23].map(hourLabel) : values.length === 7 ? values.map((_, i) => short(i)) : [short(0), short(Math.floor((values.length - 1) / 2)), t("ovToday", "Today")];
  axis.replaceChildren(...ticks.map((text) => Object.assign(doc.createElement("span"), { textContent: text })));

  function pick(i: number): void {
    buttons.forEach((b, j) => {
      b.classList.toggle("on", j === i);
      b.setAttribute("aria-pressed", String(j === i));
      b.querySelector(".id-tip")?.remove();
    });
    if (values[i]! > 0) buttons[i]!.append(Object.assign(doc.createElement("span"), { className: "id-tip", textContent: n(values[i]!) }));
    renderSites(doc, data, t, sitesFor(data, kind, i));
  }
  pick(values.lastIndexOf(Math.max(...values)));
}

function renderSites(doc: Document, data: HomeData, t: Translate, list: { hostname: string; count: number | null }[]): void {
  const box = doc.getElementById("id-sites")!;
  box.replaceChildren(
    ...(list.length
      ? list.map((site) => {
          const row = Object.assign(doc.createElement("div"), { className: "id-site" });
          row.append(data.siteIcon(site.hostname), Object.assign(doc.createElement("span"), { textContent: data.siteName(site.hostname), title: site.hostname }));
          if (site.count !== null) row.append(Object.assign(doc.createElement("b"), { textContent: n(site.count) }));
          return row;
        })
      : [Object.assign(doc.createElement("p"), { className: "id-empty", textContent: t("idNone", "None") })])
  );
  box.scrollTop = 0;
  fade(box);
}
/** A fade at the bottom of the sites list while there are more below. */
export function fade(box: HTMLElement): void {
  box.classList.toggle("more", box.scrollHeight - box.scrollTop - box.clientHeight > 4);
}

/** Picks which kind the chart shows (the list beside it). */
export function pickHomeKind(doc: Document, k: HomeKind): void {
  kind = k;
  if (!last) return;
  for (const b of doc.querySelectorAll<HTMLElement>("[data-id-kind]")) b.setAttribute("aria-checked", String(b.dataset.idKind === k));
  renderChart(doc, last.data, last.t, last.today);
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
