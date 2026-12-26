// Pure key-building + staleness logic for background/customRuleStats.ts,
// same "browser-free, testable" split as usageStatsState.ts.
export type CustomRuleKind = "hide" | "gray";

/** hostname/selector come straight from the user's own saved hide
 * rules (settings.customCosmeticRules/customGrayscaleRules) -- neither ever
 * contains a literal ":" in normal use (selectors are validated by
 * shared/selectorSafety.ts before they're ever saved), so a plain join is
 * unambiguous enough for an internal storage key. */
export function customRuleStatKey(kind: CustomRuleKind, hostname: string, selector: string): string {
  return `${kind}:${hostname}:${selector}`;
}
