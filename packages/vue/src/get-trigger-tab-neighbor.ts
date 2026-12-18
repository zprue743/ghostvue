import { findTabRoutedLayer } from './dismissable-layer-stack'
import { getTabbableElements } from './get-tabbable-elements'
import { getActiveFocusTrap } from './use-focus-scope'

/**
 * Internal (not exported from the package entry): the Tab stop right after
 * (`backward: false`) or before (`backward: true`) `trigger`, ignoring the
 * Tab stops inside `surfaces`.
 *
 * Overlays whose surface is portaled measure Tab order from their trigger, as
 * if the surface were not in the document (menus and `GhostSelect`, which
 * close on Tab) or sat inline right after the trigger (`GhostPopover` and
 * `GhostHoverCard`, which stay open). A portaled surface is usually the last
 * node in the document, so the browser's own order is not usable.
 *
 * - Inside the active focus trap (a modal `GhostDialog`) only the trap's stops
 *   count, and its wrap rule applies at the edges, as it would for inline
 *   content.
 * - When `trigger` sits in another portaled, Tab-routed surface (a popover in
 *   a popover) and the neighbor would leave that surface, the answer is that
 *   surface's own exit, so nesting follows the inline order too.
 * - A named native radio group is one stop (see `getTabbableElements`).
 *
 * Returns `null` when no stop exists in that direction (or `trigger` is not a
 * Tab stop itself), leaving the browser's default.
 */
export function getTriggerTabNeighbor(
  trigger: HTMLElement,
  backward: boolean,
  surfaces: readonly HTMLElement[],
): HTMLElement | null {
  const trap = getActiveFocusTrap(trigger)
  const stops = getTabbableElements(trap?.root ?? trigger.ownerDocument).filter(
    (stop) => !surfaces.some((surface) => surface.contains(stop)),
  )
  const index = stops.indexOf(trigger)
  if (index < 0) {
    return null
  }
  const neighbor = stops[index + (backward ? -1 : 1)]

  const enclosing = findTabRoutedLayer(trigger)
  if (enclosing && !(neighbor && enclosing.element.contains(neighbor))) {
    // Keep this call's exclusions: a nested portaled surface may sit after
    // the enclosing trigger in the document and must not count as its next
    // stop.
    return enclosing.tab.exit(backward, surfaces)
  }
  if (neighbor) {
    return neighbor
  }
  if (trap?.loop) {
    return (backward ? stops.at(-1) : stops[0]) ?? null
  }
  return null
}
