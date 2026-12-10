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
  /** Whether Moat blocks on a site, and turning that on or off. */
  siteOn: (hostname: string) => boolean;
  setSiteOn: (hostname: string, on: boolean) => void;
  /** The setting behind a kind's switch, if it has one (Trackers doesn't). */
  kindSwitch: (kind: HomeKind) => { label: string; on: boolean; set: (on: boolean) => void } | null;
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const n = (value: number) => value.toLocaleString();
const KINDS: HomeKind[] = ["ads", "trackers", "popups", "scams"];
const allKinds = (k: BlockKinds) => k.ads + k.trackers + k.popups;
let kind: HomeKind = "ads";
let last: { data: HomeData; t: Translate; today: Date } | null = null;
/** The site or kind page open over Home, kept across re-renders. */
let detail: { site: string } | { kind: HomeKind } | null = null;

const days = (data: HomeData) => (data.period === "today" ? 1 : data.period);
/** One value per bar for the chosen kind: hours for Today, else days. */
function series(data: HomeData, k: HomeKind): number[] {
  if (data.period === "today") return data.todayHours.map((h) => (k === "scams" ? 0 : h[k]));
  return k === "scams" ? data.dailyDanger.slice(-data.period) : data.dailyKinds.slice(-data.period).map((d) => d[k]);
}
/** The kind's total for the period (Today: today's day, not the hours). */
function total(data: HomeData, k: HomeKind): number {
  return k === "scams" ? sum(data.dailyDanger.slice(-days(data))) : sum(data.dailyKinds.slice(-days(data)).map((d) => d[k]));
}
/** A kind's sites on the given days, most first (scam sites have no count). */
function kindSites(data: HomeData, k: HomeKind, dayLists: number[]): { hostname: string; count: number | null }[] {
  const shown = data.dailySites.slice(-Math.max(7, days(data)));
  if (k === "scams") {
    const danger = data.dailyDangerSites.slice(-shown.length);
    return [...new Set(dayLists.flatMap((d) => danger[d] ?? []))].map((hostname) => ({ hostname, count: null }));
  }
  const counts = new Map<string, number>();
  for (const d of dayLists) for (const s of shown[d] ?? []) if (s.kinds[k] > 0) counts.set(s.hostname, (counts.get(s.hostname) ?? 0) + s.kinds[k]);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([hostname, count]) => ({ hostname, count }));
}
/** Day indexes into kindSites' window for the period, and for bar i of it. */
function periodDays(data: HomeData): number[] {
  const win = Math.max(7, days(data));
  return Array.from({ length: days(data) }, (_, j) => win - days(data) + j);
}
function barDays(data: HomeData, i: number): number[] {
  return data.period === "today" ? periodDays(data) : [Math.max(7, days(data)) - days(data) + i];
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

  $("id-period").textContent = periodName(data, t, false);
  for (const k of KINDS) {
    $(`id-n-${k}`).textContent = n(total(data, k));
    doc.querySelector(`[data-id-kind="${k}"]`)?.setAttribute("aria-checked", String(k === kind));
  }
  renderHomeChart(doc);
  if (detail) renderDetail(doc);
}

function periodName(data: HomeData, t: Translate, lower: boolean): string {
  if (data.period === "today") return lower ? t("idStatToday", "today") : t("idToday", "Today");
  if (data.period === 7) return lower ? t("idStatWeek", "this week") : t("idThisWeek", "This week");
  return lower ? t("idStatMonth", "this month") : t("idThisMonth", "This month");
}

function placePill(doc: Document): void {
  const seg = doc.querySelector<HTMLElement>("#id-home .id-seg");
  const on = seg?.querySelector<HTMLElement>('[aria-checked="true"]');
  const pill = seg?.querySelector<HTMLElement>(".id-seg-pill");
  if (!seg || !on || !pill) return;
  pill.style.width = `${on.offsetWidth}px`;
  pill.style.transform = `translateX(${on.offsetLeft - 3}px)`;
}

function renderHomeChart(doc: Document): void {
  if (!last) return;
  const { data, t } = last;
  drawChart(doc, "id-plot", "id-axis", series(data, kind), data.period === "today", (i) => renderSites(doc, "id-sites", kindSites(data, kind, barDays(data, i))));
  void t;
}

/** Bars with a dashed "usual" line; picking one shows its tip and calls onPick. */
function drawChart(doc: Document, plotId: string, axisId: string, values: number[], hours: boolean, onPick: (i: number) => void): void {
  const { t, today } = last!;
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

  const plot = doc.getElementById(plotId)!;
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

  const axis = doc.getElementById(axisId)!;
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
    onPick(i);
  }
  pick(values.lastIndexOf(Math.max(...values)));
}

function renderSites(doc: Document, boxId: string, list: { hostname: string; count: number | null }[]): void {
  const { data, t } = last!;
  const box = doc.getElementById(boxId)!;
  box.replaceChildren(
    ...(list.length
      ? list.map((site) => {
          const row = Object.assign(doc.createElement("button"), { type: "button", className: "id-site" });
          row.append(data.siteIcon(site.hostname), Object.assign(doc.createElement("span"), { textContent: data.siteName(site.hostname), title: site.hostname }));
          if (site.count !== null) row.append(Object.assign(doc.createElement("b"), { textContent: n(site.count) }));
          row.addEventListener("click", () => openHomeSite(doc, site.hostname));
          return row;
        })
      : [Object.assign(doc.createElement("p"), { className: "id-empty", textContent: t("idNone", "None") })])
  );
  box.scrollTop = 0;
  fade(box);
}
/** A fade at the bottom of a sites list while there are more below. */
export function fade(box: HTMLElement): void {
  box.classList.toggle("more", box.scrollHeight - box.scrollTop - box.clientHeight > 4);
}

/** Picks which kind the chart shows (the list beside it). */
export function pickHomeKind(doc: Document, k: HomeKind): void {
  kind = k;
  if (!last) return;
  for (const b of doc.querySelectorAll<HTMLElement>("[data-id-kind]")) b.setAttribute("aria-checked", String(b.dataset.idKind === k));
  doc.getElementById("id-open-kind")!.textContent = doc.querySelector(`[data-id-kind="${k}"] span`)?.textContent ?? "";
  renderHomeChart(doc);
}

/** A site's own page: its logo and name, its count, a chart and one switch. */
export function openHomeSite(doc: Document, hostname: string): void {
  detail = { site: hostname };
  renderDetail(doc, true);
}
/** A kind's own page (the tabs switch between the four). */
export function openHomeKind(doc: Document, k: HomeKind = kind): void {
  detail = { kind: k };
  renderDetail(doc, true);
}
export function closeHomeDetail(doc: Document): void {
  detail = null;
  doc.getElementById("id-home")!.classList.remove("in-detail");
  doc.getElementById("id-detail")!.hidden = true;
}

function renderDetail(doc: Document, opening = false): void {
  if (!last || !detail) return;
  const { data, t } = last;
  const $ = (id: string) => doc.getElementById(id)!;
  $("id-home").classList.add("in-detail");
  $("id-detail").hidden = false;
  if (opening) scrollTo({ top: 0 });
  const tabs = $("id-tabs");
  tabs.hidden = !("kind" in detail);
  $("id-d-list").hidden = !("kind" in detail);
  $("id-d-period").textContent = periodName(data, t, true);
  // Sites have no hourly counts, so a site's chart shows days even on Today.
  const win = Math.max(7, days(data));
  if ("site" in detail) {
    const host = detail.site;
    const name = data.siteName(host);
    $("id-d-icon").replaceChildren(data.siteIcon(host));
    $("id-d-name").textContent = name;
    const perDay = data.dailySites.slice(-win).map((list) => allKinds(list.find((s) => s.hostname === host)?.kinds ?? { ads: 0, trackers: 0, popups: 0 }));
    $("id-d-num").textContent = n(sum(perDay.slice(-days(data))));
    drawChart(doc, "id-plot2", "id-axis2", perDay.slice(-Math.max(7, days(data))), false, () => {});
    setSwitch(doc, t("idBlockAdsOn", `Block ads on ${name}`, name), data.siteOn(host), (on) => data.setSiteOn(host, on));
    return;
  }
  const k = detail.kind;
  for (const b of tabs.querySelectorAll<HTMLElement>("[data-id-tab]")) b.toggleAttribute("aria-current", b.dataset.idTab === k);
  const on = tabs.querySelector<HTMLElement>("[aria-current]")!;
  const line = tabs.querySelector<HTMLElement>("i")!;
  line.style.width = `${on.offsetWidth}px`;
  line.style.transform = `translateX(${on.offsetLeft}px)`;
  $("id-d-icon").replaceChildren();
  $("id-d-name").textContent = on.textContent;
  $("id-d-num").textContent = n(total(data, k));
  const values = series(data, k);
  drawChart(doc, "id-plot2", "id-axis2", values, data.period === "today", () => {});
  renderSites(doc, "id-d-sites", kindSites(data, k, periodDays(data)));
  const sw = data.kindSwitch(k);
  $("id-d-row").hidden = !sw;
  if (sw) setSwitch(doc, sw.label, sw.on, sw.set);
}

function setSwitch(doc: Document, label: string, on: boolean, set: (on: boolean) => void): void {
  doc.getElementById("id-d-row")!.hidden = false;
  doc.getElementById("id-d-label")!.textContent = label;
  const sw = doc.getElementById("id-d-sw")!;
  sw.setAttribute("aria-checked", String(on));
  sw.onclick = () => {
    const next = sw.getAttribute("aria-checked") !== "true";
    sw.setAttribute("aria-checked", String(next));
    set(next);
  };
}

/** Sites where Moat is off: logo, name (opens the site's page) and a switch to block ads there again. */
export function renderAllowedSites(doc: Document, hosts: readonly string[], name: (host: string) => string, icon: (host: string) => HTMLElement, t: Translate, onBlock: (host: string) => void, onOpen: (host: string) => void): void {
  const list = doc.getElementById("id-allowed")!;
  list.className = "id-scrolly id-allowed";
  list.replaceChildren(
    ...(hosts.length
      ? hosts.map((host) => {
          const row = Object.assign(doc.createElement("div"), { className: "id-site id-allowed-row" });
          const open = Object.assign(doc.createElement("button"), { type: "button", className: "id-allowed-open", title: host });
          open.append(icon(host), Object.assign(doc.createElement("span"), { textContent: name(host) }));
          open.addEventListener("click", () => onOpen(host));
          const sw = Object.assign(doc.createElement("button"), { type: "button", className: "id-sw" });
          sw.setAttribute("role", "switch");
          sw.setAttribute("aria-checked", "false");
          sw.setAttribute("aria-label", t("idBlockAdsOn", `Block ads on ${name(host)}`, name(host)));
          sw.addEventListener("click", () => {
            sw.setAttribute("aria-checked", "true");
            row.classList.add("going");
            setTimeout(() => onBlock(host), 350);
          });
          row.append(open, sw);
          return row;
        })
      : [Object.assign(doc.createElement("p"), { className: "id-empty", textContent: t("idAllowedNone", "None. Moat blocks ads everywhere.") })])
  );
  fade(list);
}
