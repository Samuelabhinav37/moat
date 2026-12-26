import type { DynamicThemeFix } from "darkreader";

/** Black drawings on a see-through background, which vanish on a dark page:
 * Wikipedia's logo and icons. From Dark Reader's own list (MIT). */
export const DARK_FIXES: DynamicThemeFix = {
  invert: [
    ".mw-logo-wordmark",
    ".mw-logo-tagline",
    ".mw-wiki-logo",
    ".central-textlogo__image",
    ".central-featured-logo-text",
    ".minerva-footer-logo img",
    ".minerva-icon",
    ".cdx-button--icon-only .vector-icon",
    ".vector-menu-content .vector-icon",
    ".cdx-search-input .cdx-text-input__icon",
    ".cdx-button__icon",
    ".mwe-math-fallback-image-inline",
    ".mwe-math-fallback-image-display",
  ],
  css: "",
  ignoreInlineStyle: [],
  ignoreImageAnalysis: [],
  disableStyleSheetsProxy: false,
  ignoreCSSUrl: [],
};
