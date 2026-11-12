// Pulled out of mainWorldGuard.ts, which mutates window.open and navigator
// as soon as it's imported -- this pure check is importable in tests
// (jsdom) without any of that firing.

// How far up from the click target to look for a hiding overlay.
const MAX_ANCESTORS = 6;

function coversViewportUnseen(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width < window.innerWidth * 0.9 || rect.height < window.innerHeight * 0.9) return false;
  const style = getComputedStyle(el);
  return (
    parseFloat(style.opacity) < 0.05 ||
    style.visibility === "hidden" ||
    style.clipPath === "inset(100%)" ||
    style.clip === "rect(0px, 0px, 0px, 0px)"
  );
}

/**
 * True if `target` is, or sits inside, an invisible element covering the
 * whole viewport: the popunder trick of catching every click on the page
 * and treating it as "the" trigger for a window.open(). Any other click,
 * on a button or on plain text, is the user's own.
 */
export function isClickCatcher(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  let el: Element | null = target;
  for (let depth = 0; el && depth < MAX_ANCESTORS; depth++, el = el.parentElement) {
    if (el === document.body || el === document.documentElement) return false;
    if (coversViewportUnseen(el)) return true;
  }
  return false;
}
