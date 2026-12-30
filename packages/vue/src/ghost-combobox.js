import { resolvePopoverHtmlElement } from './ghost-popover';
/** @see resolvePopoverHtmlElement */
export const resolveComboboxHtmlElement = resolvePopoverHtmlElement;
/**
 * Id of the `role="listbox"` element inside the content with `contentId`.
 * The input's and trigger's `aria-controls` must name the popup itself (see
 * the specification); the content root is a presentational positioning
 * wrapper.
 */
export function ghostComboboxListboxId(contentId) {
    return `${contentId}-listbox`;
}
export const ghostComboboxContextKey = Symbol('ghost-combobox');
/** Id of the external form that owns the root's submitted value, if any. */
export const ghostComboboxFormKey = Symbol('ghost-combobox-form');
export const ghostComboboxGroupLabelKey = Symbol('ghost-combobox-group-label');
