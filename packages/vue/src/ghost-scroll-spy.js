export const ghostScrollSpyContextKey = Symbol('ghost-scroll-spy');
/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el`).
 */
export function resolveScrollSpyHtmlElement(target) {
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
/** Strips a leading `#` from fragment targets. */
export function normalizeScrollSpyTargetId(target) {
    return target.startsWith('#') ? target.slice(1) : target;
}
/** Whether the activation should run scroll, hash, and focus side effects. */
export function isScrollSpyPlainActivation(event) {
    if (event instanceof MouseEvent) {
        return (event.button === 0 &&
            !event.metaKey &&
            !event.ctrlKey &&
            !event.shiftKey &&
            !event.altKey);
    }
    return event.key === 'Enter';
}
