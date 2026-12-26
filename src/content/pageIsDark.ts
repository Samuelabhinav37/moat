import { parseColor, relativeLuminance } from "../shared/colorContrast";

/** Whether an element paints dark or light; null when you see through it. */
function shade(element: Element): boolean | null {
  const color = parseColor(getComputedStyle(element).backgroundColor);
  return color && color.a >= 0.9 ? relativeLuminance(color.r, color.g, color.b) < 0.18 : null;
}

/** The box that fills the whole page, for apps that colour a wrapper instead
 * of the body. A dark banner over a longer light page doesn't count. */
function wrapper(): boolean | null {
  const root = document.documentElement;
  let element = document.elementFromPoint?.(innerWidth / 2, innerHeight / 2) ?? null;
  for (; element && element !== document.body && element !== root; element = element.parentElement) {
    const box = element.getBoundingClientRect();
    if (box.width < innerWidth * 0.9 || box.height < Math.max(innerHeight, root.scrollHeight) * 0.9) continue;
    const dark = shade(element);
    if (dark !== null) return dark;
  }
  return null;
}

/** The same, on a page Dark Reader already repainted: its styles are lifted
 * while measuring, before anything is painted. */
export function pageIsDarkUnderneath(): boolean {
  const sheets = [...document.querySelectorAll<HTMLStyleElement>("style.darkreader")].flatMap((style) => (style.sheet && !style.sheet.disabled ? [style.sheet] : []));
  for (const sheet of sheets) sheet.disabled = true;
  try {
    return pageIsDark();
  } finally {
    for (const sheet of sheets) sheet.disabled = false;
  }
}

/** Whether the page is dark by itself. `cover` is Moat's own waiting style,
 * lifted while measuring, before anything is painted. */
export function pageIsDark(cover?: HTMLStyleElement | null): boolean {
  const css = cover?.textContent ?? "";
  // Without this a page that fades its colours would still measure as dark.
  if (cover) cover.textContent = "*{transition:none!important}";
  try {
    const root = document.documentElement;
    const found = wrapper() ?? (document.body && shade(document.body)) ?? shade(root);
    if (found !== null) return found;
    const scheme = getComputedStyle(root).colorScheme ?? "";
    return scheme.includes("dark") && (!scheme.includes("light") || matchMedia("(prefers-color-scheme: dark)").matches);
  } finally {
    if (cover) cover.textContent = css;
  }
}
