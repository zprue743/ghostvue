export const ghostCollapsibleContextKey = Symbol('ghost-collapsible');
/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el` so themed wrappers resolve to
 * their inner control).
 */
const COLLAPSIBLE_ANIMATION_SHELL_HOSTS = new Set([
    'div',
    'section',
    'article',
    'aside',
    'nav',
    'main',
    'header',
    'footer',
]);
/**
 * Themed height animation uses an inner grid row only on block hosts. List and
 * definition hosts keep a direct slot so `as="ul"` / `"ol"` / `"dl"` stay valid.
 */
export function collapsibleHostAllowsAnimationShell(as) {
    if (typeof as === 'string') {
        return COLLAPSIBLE_ANIMATION_SHELL_HOSTS.has(as);
    }
    return true;
}
export function resolveCollapsibleHtmlElement(target) {
    if (typeof HTMLElement === 'undefined') {
        return null;
    }
    if (target instanceof HTMLElement) {
        return target;
    }
    if (typeof target === 'object' && target !== null) {
        if ('element' in target && target.element instanceof HTMLElement) {
            return target.element;
        }
        if ('$el' in target && target.$el instanceof HTMLElement) {
            return target.$el;
        }
    }
    return null;
}
