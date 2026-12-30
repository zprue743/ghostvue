import { resolvePopoverHtmlElement } from './ghost-popover';
/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el`).
 */
export function resolveGhostLinkHtmlElement(target) {
    return resolvePopoverHtmlElement(target);
}
/**
 * Adds `noopener` and `noreferrer` when opening a new browsing context.
 * Preserves any other rel tokens the consumer already set.
 */
export function mergeLinkRel(target, rel) {
    if (target !== '_blank') {
        return rel;
    }
    const tokens = new Set((rel ?? '').split(/\s+/).filter(Boolean));
    tokens.add('noopener');
    tokens.add('noreferrer');
    const merged = [...tokens].join(' ');
    return merged.length > 0 ? merged : undefined;
}
