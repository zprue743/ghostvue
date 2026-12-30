export const ghostMenubarMenuContextKey = Symbol('ghost-menubar-menu');
export const ghostMenubarMenuRadioGroupContextKey = Symbol('ghost-menubar-menu-radio-group');
export const ghostMenubarContextKey = Symbol('ghost-menubar');
/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el` so wrappers with a `display:
 * contents` scope resolve to their inner control).
 */
export function resolveMenubarHtmlElement(target) {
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
