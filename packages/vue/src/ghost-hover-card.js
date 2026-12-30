import { resolvePopoverHtmlElement } from './ghost-popover';
export const ghostHoverCardContextKey = Symbol('ghost-hover-card');
/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el`).
 */
export function resolveHoverCardHtmlElement(target) {
    return resolvePopoverHtmlElement(target);
}
/**
 * Returns whether `relatedTarget` is contained by the trigger or card content.
 */
export function hoverCardFocusStaysInside(relatedTarget, trigger, content) {
    if (!(relatedTarget instanceof Node)) {
        return false;
    }
    if (trigger?.contains(relatedTarget)) {
        return true;
    }
    if (content?.contains(relatedTarget)) {
        return true;
    }
    return false;
}
