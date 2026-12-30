import { resolvePopoverHtmlElement } from './ghost-popover';
export const ghostTooltipContextKey = Symbol('ghost-tooltip');
/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el`).
 */
export function resolveTooltipHtmlElement(target) {
    return resolvePopoverHtmlElement(target);
}
/**
 * Merges consumer `aria-describedby` token(s) with the tooltip content id while open.
 */
export function mergeTooltipDescribedBy(consumer, tooltipContentId, open) {
    const tokens = [];
    if (typeof consumer === 'string' && consumer.length > 0) {
        for (const token of consumer.trim().split(/\s+/)) {
            if (token.length > 0) {
                tokens.push(token);
            }
        }
    }
    if (open && tooltipContentId.length > 0) {
        tokens.push(tooltipContentId);
    }
    const unique = [...new Set(tokens)];
    return unique.length > 0 ? unique.join(' ') : undefined;
}
