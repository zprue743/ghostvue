/*
 * The text order of every DataTable. One shared collator: `localeCompare`
 * without a cached collator re-resolves the locale per comparison, which
 * dominates 10k-row sorts. Default locale matches `String#localeCompare`; SSR
 * and client locales can still differ. Internal: not exported from the package
 * entry.
 */
let compareText;
export function getCompareText() {
    compareText ??= new Intl.Collator().compare;
    return compareText;
}
