// Distinct from `ghostDialogContextKey` so a GhostDialog nested inside a
// GhostDrawer (or vice versa) always injects its own root.
export const ghostDrawerContextKey = Symbol('ghost-drawer');
function readDir(element) {
    const value = element?.getAttribute('dir')?.trim().toLowerCase();
    return value === 'rtl' || value === 'ltr' ? value : null;
}
function closestDirAncestor(start, root) {
    let current = start ?? null;
    while (current && current !== root) {
        const value = readDir(current);
        if (value) {
            return value;
        }
        current = current.parentElement;
    }
    return null;
}
/**
 * Resolves the effective writing direction for a drawer, SSR-safe.
 *
 * Priority: explicit `dir` → nearest `[dir]` ancestor of the content → nearest
 * `[dir]` ancestor (or self) of the trigger → `<html dir>` → `'ltr'`.
 *
 * The document root is deliberately skipped in the ancestor walks: a drawer
 * portaled to `<body>` would otherwise always resolve to `<html dir>` and never
 * see a localized `<div dir="rtl">` wrapping its trigger. `dir="auto"` and
 * other values are ignored so resolution falls through to the next source.
 */
export function resolveDrawerDir(options = {}) {
    if (options.dir === 'ltr' || options.dir === 'rtl') {
        return options.dir;
    }
    const root = options.documentElement !== undefined
        ? options.documentElement
        : typeof document === 'undefined'
            ? null
            : document.documentElement;
    return (closestDirAncestor(options.contentElement?.parentElement, root) ??
        closestDirAncestor(options.triggerElement, root) ??
        readDir(root) ??
        'ltr');
}
