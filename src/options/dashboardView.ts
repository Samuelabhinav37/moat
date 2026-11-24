// The Dashboard's parts, after Cluster's (homeDashboard.ts): four tiles that
// pick what one bar chart shows, a half ring of bars for shares, and top
// lists with a share bar under each name. Plain DOM, no state of its own;
// options.ts feeds them the usage summary.
import type { Translate } from "./overviewView";

const SVG_NS = "http://www.w3.org/2000/svg";

function el<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, className = "", text?: string): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgIcon(doc: Document, d: string, className = "db-i"): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", className);
  svg.setAttribute("aria-hidden", "true");
  const path = doc.createElementNS(SVG_NS, "path");
  path.setAttribute("d", d);
  svg.append(path);
  return svg;
}

const ARROW = "M7 17 17 7M8 7h9v9";
const DOTS = "M5 12h.01M12 12h.01M19 12h.01";

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const n = (value: number) => value.toLocaleString();

/** The change from `before` to `now` in whole percent, or null when there is
 * no earlier figure to compare with. */
export function change(now: number, before: number | null | undefined): number | null {
  if (!before) return null;
  return Math.round(((now - before) / before) * 100);
}

/** The weekday with the most on average over `days` (oldest first, ending
 * on `end`), as 0-6, or null when every day is 0. */
export function busiestWeekday(days: readonly number[], end: Date): number | null {
  if (sum(days) === 0) return null;
  const total = new Array<number>(7).fill(0);
  const seen = new Array<number>(7).fill(0);
  days.forEach((count, i) => {
    const d = new Date(end);
    d.setDate(d.getDate() - (days.length - 1 - i));
    total[d.getDay()]! += count;
    seen[d.getDay()]! += 1;
  });
  const avg = total.map((t, i) => (seen[i] ? t / seen[i]! : 0));
  return avg.indexOf(Math.max(...avg));
}

/** A round number at or above `max` for the chart's top line. */
export function niceMax(max: number): number {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return ([1, 2, 2.5, 5, 10].find((k) => k * p >= max) ?? 10) * p;
}

export interface Tile {
  name: string;
  /** Per day over the range, oldest first. */
  days: number[];
  /** The same number of days before the range; undefined when they weren't counted. */
  before?: number;
  /** Said under a 0 instead of the range ("Nothing stopped"). */
  calm?: string;
  /** Opens the tile's page. */
  open: () => void;
  openLabel: string;
}

/** Four tiles. The picked one is blue and drives the chart; ↗ opens its page. */
export function buildTiles(doc: Document, tiles: Tile[], picked: number, range: number, t: Translate, onPick: (i: number) => void): HTMLElement {
  const row = el(doc, "div", "db-tiles");
  tiles.forEach((tile, i) => {
    const value = sum(tile.days);
    const box = el(doc, "div", `db-tile${i === picked ? " is-on" : ""}${value === 0 ? " is-zero" : ""}`);
    const pick = el(doc, "button", "db-pick");
    pick.type = "button";
    pick.setAttribute("aria-pressed", String(i === picked));
    pick.setAttribute("aria-label", t("dbShowOnChart", `${tile.name}: show on the chart`, tile.name));
    pick.addEventListener("click", () => onPick(i));
    const go = el(doc, "button", "db-go");
    go.type = "button";
    go.title = tile.openLabel;
    go.setAttribute("aria-label", tile.openLabel);
    go.append(svgIcon(doc, ARROW));
    go.addEventListener("click", tile.open);
    const foot = el(doc, "div", "db-foot");
    const pct = change(value, tile.before);
    if (value === 0 && tile.calm) foot.append(el(doc, "span", "", tile.calm));
    else if (pct !== null) {
      // Neutral grey either way: more blocked can just mean more browsing.
      foot.append(el(doc, "span", "db-badge", `${pct >= 0 ? "↑" : "↓"} ${Math.abs(pct)}%`), el(doc, "span", "db-vs", t("dbVsBefore", `vs the ${range} days before`, String(range))));
    } else foot.append(el(doc, "span", "", t("dbLastDays", `last ${range} days`, String(range))));
    box.append(pick, el(doc, "span", "db-name", tile.name), go, el(doc, "b", "db-num", n(value)), foot);
    row.append(box);
  });
  return row;
}

export interface ChartDay {
  value: number;
  /** "Mon, Nov 3" or "Today", for the tip. */
  label: string;
  /** More lines for the tip, e.g. "Ads 120". */
  detail?: string[];
}

/** One bar a day with the scale on the right and a tip on hover or focus. */
export function buildDayChart(doc: Document, days: ChartDay[], ariaLabel: string, axis: [string, string, string]): HTMLElement {
  const wrap = el(doc, "div", "db-chart");
  const max = niceMax(Math.max(...days.map((d) => d.value)));
  const plot = el(doc, "div", "db-plot");
  plot.style.gridTemplateColumns = `repeat(${days.length}, minmax(0, 1fr))`;
  plot.setAttribute("role", "img");
  plot.setAttribute("aria-label", ariaLabel);
  for (const f of [0, 0.5, 1]) {
    const line = el(doc, "i", "db-grid");
    line.style.bottom = `${f * 100}%`;
    const y = el(doc, "span", "db-y", n(max * f));
    y.style.bottom = `${f * 100}%`;
    plot.append(line, y);
  }
  const tip = el(doc, "div", "db-tip");
  tip.hidden = true;
  days.forEach((day, i) => {
    const bar = el(doc, "button", `db-bar${i === days.length - 1 ? " is-today" : ""}`);
    bar.type = "button";
    bar.style.height = `${Math.max(0.6, (day.value / max) * 100)}%`;
    bar.setAttribute("aria-label", `${day.label}: ${n(day.value)}`);
    const show = () => {
      tip.replaceChildren(el(doc, "span", "", day.label), el(doc, "b", "", n(day.value)), ...(day.detail ?? []).map((line) => el(doc, "span", "db-tip-sub", line)));
      tip.hidden = false;
      tip.style.left = `${bar.offsetLeft + bar.offsetWidth / 2}px`;
      tip.style.top = `${bar.offsetTop}px`;
    };
    bar.addEventListener("mouseenter", show);
    bar.addEventListener("focus", show);
    bar.addEventListener("mouseleave", () => (tip.hidden = true));
    bar.addEventListener("blur", () => (tip.hidden = true));
    plot.append(bar);
  });
  plot.append(tip);
  const x = el(doc, "div", "db-x");
  for (const label of axis) x.append(el(doc, "span", "", label));
  wrap.append(plot, x);
  return wrap;
}

export interface GaugePart {
  label: string;
  /** Hover text for the legend entry. */
  title?: string;
  count: number;
  onPick?: () => void;
}

/** A half ring of rounded bars shared out between the parts by count
 * (largest remainder), the total in the middle, and a legend that lights
 * its part. Shades of one blue: --db-g1 to --db-g4. */
export function buildGauge(doc: Document, parts: GaugePart[], unit: string): HTMLElement {
  const BARS = 26;
  const total = sum(parts.map((p) => p.count));
  const raw = parts.map((p) => (total ? (p.count / total) * BARS : 0));
  const alloc = raw.map(Math.floor);
  let left = BARS - sum(alloc);
  raw
    .map((r, i) => [r - alloc[i]!, i] as const)
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (total && left-- > 0) alloc[i]! += 1;
    });
  const owner = alloc.flatMap((count, i) => new Array<number>(count).fill(i));
  const box = el(doc, "div", "db-gauge");
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 300 168");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", parts.map((p) => `${p.label} ${n(p.count)}`).join(", "));
  const lines: SVGLineElement[] = [];
  for (let j = 0; j < BARS; j++) {
    const a = Math.PI - ((j + 0.5) / BARS) * Math.PI;
    const line = doc.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", String(150 + 96 * Math.cos(a)));
    line.setAttribute("y1", String(150 - 96 * Math.sin(a)));
    line.setAttribute("x2", String(150 + 132 * Math.cos(a)));
    line.setAttribute("y2", String(150 - 132 * Math.sin(a)));
    const k = owner[j];
    line.setAttribute("class", k === undefined ? "db-g0" : `db-g${(k % 4) + 1}`);
    line.dataset.part = String(k ?? -1);
    svg.append(line);
    lines.push(line);
  }
  const big = doc.createElementNS(SVG_NS, "text");
  big.setAttribute("x", "150");
  big.setAttribute("y", "128");
  big.setAttribute("class", "db-g-num");
  big.textContent = n(total);
  const small = doc.createElementNS(SVG_NS, "text");
  small.setAttribute("x", "150");
  small.setAttribute("y", "152");
  small.setAttribute("class", "db-g-unit");
  small.textContent = unit;
  svg.append(big, small);
  const legend = el(doc, "div", "db-legend");
  parts.forEach((part, i) => {
    const item = el(doc, "button", "");
    item.type = "button";
    if (part.title) item.title = part.title;
    item.append(el(doc, "i", `db-dot db-g${(i % 4) + 1}`), doc.createTextNode(part.label), el(doc, "b", "", n(part.count)));
    const light = (on: boolean) => lines.forEach((l) => l.classList.toggle("is-dim", on && l.dataset.part !== String(i)));
    item.addEventListener("mouseenter", () => light(true));
    item.addEventListener("focus", () => light(true));
    item.addEventListener("mouseleave", () => light(false));
    item.addEventListener("blur", () => light(false));
    if (part.onPick) item.addEventListener("click", part.onPick);
    legend.append(item);
  });
  box.append(svg, legend);
  return box;
}

export interface ListRow {
  icon: HTMLElement;
  name: string;
  /** Hover text, e.g. the site's full address. */
  title?: string;
  count?: number;
  /** Shown instead of a count, e.g. "Fake shop". */
  note?: string;
  open: () => void;
  /** A ⋯ button beside the row. */
  menu?: (button: HTMLButtonElement) => void;
  menuLabel?: string;
}

/** Top rows with a share bar under each name, scaled to the first row. */
export function buildList(doc: Document, rows: ListRow[]): HTMLElement {
  const list = el(doc, "ul", "db-list");
  const max = Math.max(1, ...rows.map((r) => r.count ?? 0));
  for (const row of rows) {
    const li = el(doc, "li", "");
    const btn = el(doc, "button", "db-row");
    btn.type = "button";
    if (row.title) btn.title = row.title;
    const who = el(doc, "span", "db-who");
    who.append(el(doc, "span", "db-row-name", row.name));
    if (row.count !== undefined) {
      const bar = el(doc, "i", "db-share");
      bar.style.width = `${Math.max(4, (row.count / max) * 100)}%`;
      who.append(bar);
    }
    btn.append(row.icon, who, row.count !== undefined ? el(doc, "span", "db-count", n(row.count)) : el(doc, "span", "db-note", row.note ?? ""));
    btn.addEventListener("click", row.open);
    li.append(btn);
    if (row.menu) {
      const more = el(doc, "button", "db-more");
      more.type = "button";
      more.setAttribute("aria-haspopup", "menu");
      more.setAttribute("aria-label", row.menuLabel ?? "More");
      more.append(svgIcon(doc, DOTS));
      more.addEventListener("click", () => row.menu!(more));
      li.append(more);
    }
    list.append(li);
  }
  return list;
}

/** A card: a heading, an optional "Show all", then the body. */
export function buildCard(doc: Document, title: string, body: HTMLElement, more?: { label: string; href: string }, extra?: HTMLElement): HTMLElement {
  const card = el(doc, "section", "ov-card db-card");
  const head = el(doc, "div", "db-card-head");
  head.append(el(doc, "h2", "", title));
  if (extra) head.append(extra);
  if (more) {
    const a = el(doc, "a", "db-all", more.label);
    a.href = more.href;
    head.append(a);
  }
  card.append(head, body);
  return card;
}
