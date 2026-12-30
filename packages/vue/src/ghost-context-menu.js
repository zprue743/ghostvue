export const ghostContextMenuContextKey = Symbol('ghost-context-menu');
export const ghostContextMenuRadioGroupContextKey = Symbol('ghost-context-menu-radio-group');
/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el`).
 */
export function resolveContextMenuHtmlElement(target) {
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
/** Builds a zero-size virtual reference for {@link useFloating}. */
export function createContextMenuVirtualReference(getPosition) {
    return {
        getBoundingClientRect() {
            const { x, y } = getPosition();
            return {
                width: 0,
                height: 0,
                x,
                y,
                top: y,
                left: x,
                right: x,
                bottom: y,
            };
        },
    };
}
/** @internal */
export const ghostContextMenuCompositeKey = Symbol('ghost-context-menu-composite');
/** @internal */
export const ghostContextMenuFocusStateKey = Symbol('ghost-context-menu-focus-state');
