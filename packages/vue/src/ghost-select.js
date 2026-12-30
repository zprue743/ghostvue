import { resolvePopoverHtmlElement } from './ghost-popover';
/** @see resolvePopoverHtmlElement */
export const resolveSelectHtmlElement = resolvePopoverHtmlElement;
/**
 * Id of the `role="listbox"` element inside the content with `contentId`.
 * The trigger's `aria-controls` must name the popup itself; the content root
 * is a presentational positioning wrapper.
 */
export function ghostSelectListboxId(contentId) {
    return `${contentId}-listbox`;
}
export const ghostSelectContextKey = Symbol('ghost-select');
