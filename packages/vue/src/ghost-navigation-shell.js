/**
 * Named widths at which `GhostNavigationShell` switches to the wide layout.
 * `@ghostvue/themes` repeats them in its media queries, because a stylesheet
 * cannot read a value from JavaScript; a test keeps the two equal.
 */
export const ghostNavigationShellBreakpoints = {
    md: '48rem',
    lg: '64rem',
};
export const navigationShellContextKey = Symbol('ghost-navigation-shell');
const LENGTH_PATTERN = /^(?:\d+|\d*\.\d+)(?:px|rem|em)$/;
/** Resolves a `breakpoint` prop, or returns `null` when it is not valid. */
export function resolveNavigationShellBreakpoint(breakpoint) {
    if (breakpoint === 'md' || breakpoint === 'lg') {
        return {
            name: breakpoint,
            length: ghostNavigationShellBreakpoints[breakpoint],
        };
    }
    return LENGTH_PATTERN.test(breakpoint)
        ? { name: 'custom', length: breakpoint }
        : null;
}
/**
 * Whether a click that bubbled to `event.currentTarget` follows a link that
 * navigates this page. `defaultPrevented` is ignored on purpose: router links
 * prevent the default action to navigate themselves.
 */
export function isNavigationClick(event) {
    if (event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)) {
        return false;
    }
    const link = event.target.closest('a[href], area[href]');
    if (!link || link.hasAttribute('download')) {
        return false;
    }
    const target = link.getAttribute('target')?.toLowerCase() ?? '';
    return target === '' || target === '_self';
}
