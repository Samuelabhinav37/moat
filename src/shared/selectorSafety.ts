// Shared, side-effect-free check for a cosmetic-filter selector string before
// it is persisted. Imported by both places a selector can enter storage:
// settingsPortability.ts (untrusted import file) and settings.ts's
// addSelectorRule (the live element-picker save path). Kept here so the two
// can't drift -- they feed the same sink.
//
// cosmeticSelectors.ts's buildStyleText/buildGrayscaleStyleText join selectors
// with "," and wrap them in one `{...}` block, then set it via
// styleEl.textContent (never innerHTML, so a "<script>" can't smuggle
// through -- textContent doesn't re-enter the HTML parser). What an
// unvalidated selector still CAN do: a "}" closes that block early and a
// following "{...}" opens a new one, turning a hide/gray rule into an
// arbitrary extra CSS rule injected into every matching page. None of
// `{ } < \`` has any legitimate role in a CSS *selector* (as opposed to a
// full rule).

//
// Braces aren't the only way out. The joined text goes to
// scripting.insertCSS as a stylesheet of its own, so a selector that begins
// "@import url(https://x.example/a.css);" turns the first rule into an
// @import that loads a remote stylesheet on every page it applies to --
// which tells that server each page you visit and lets attribute selectors
// in it read the page. So, outside a quoted attribute value, "@", ";" and
// "/*" are refused too (none of them belong in a selector), as are line
// breaks and an unterminated quote, which would swallow the rest of the
// stylesheet.

export const MAX_SELECTOR_LENGTH = 500;

const SELECTOR_DISALLOWED = /[{}<`\n\r\f]/;

/** True when the text has no "@", ";" or comment start outside a quoted
 * string, and every quote it opens is closed. */
function hasOnlySelectorSyntax(value: string): boolean {
  let quote: string | null = null;
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i];
    if (ch === "\\") {
      i += 1; // an escaped character is part of a name or string, never syntax
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "@" || ch === ";") return false;
    else if (ch === "/" && value[i + 1] === "*") return false;
  }
  return quote === null;
}

export function isSafeCosmeticSelector(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= MAX_SELECTOR_LENGTH &&
    !SELECTOR_DISALLOWED.test(value) &&
    hasOnlySelectorSyntax(value)
  );
}
