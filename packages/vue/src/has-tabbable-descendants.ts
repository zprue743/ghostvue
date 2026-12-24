import { getTabbableElements } from './get-tabbable-elements'

/**
 * Attributes that can change what {@link hasTabbableDescendants} returns. Every
 * viewport with the overflow tab-stop rule observes them, so all of them react
 * to the same changes.
 */
export const FOCUSABILITY_ATTRIBUTES = [
  'disabled',
  'tabindex',
  'inert',
  'hidden',
  'aria-hidden',
  'contenteditable',
  'href',
  'controls',
  'type',
]

/** Whether `root` contains a tab stop other than itself. */
export function hasTabbableDescendants(root: HTMLElement): boolean {
  return getTabbableElements(root).some(
    (element) => element !== root && root.contains(element),
  )
}
