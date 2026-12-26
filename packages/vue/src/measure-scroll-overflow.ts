import type {
  GhostScrollAreaOrientation,
  GhostScrollAreaOverflowState,
} from './ghost-scroll-area'

/**
 * Compares scroll and client metrics for the axes allowed by `orientation`.
 * Callers stub layout in unit tests when jsdom reports zero sizes.
 *
 * `blockSlack` is extra height in px that does not count as overflow, for
 * content whose glyphs can stand a little taller than their line.
 */
export function measureScrollOverflow(
  element: HTMLElement,
  orientation: GhostScrollAreaOrientation,
  blockSlack = 0,
): GhostScrollAreaOverflowState {
  const verticalOverflow =
    (orientation === 'vertical' || orientation === 'both') &&
    element.scrollHeight > element.clientHeight + blockSlack
  const horizontalOverflow =
    (orientation === 'horizontal' || orientation === 'both') &&
    element.scrollWidth > element.clientWidth

  if (verticalOverflow && horizontalOverflow) {
    return 'both'
  }
  if (verticalOverflow) {
    return 'vertical'
  }
  if (horizontalOverflow) {
    return 'horizontal'
  }
  return 'none'
}
