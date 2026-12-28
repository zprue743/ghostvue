/** Where a clipped item lands: the middle, or the closest edge. */
export type RevealAlignment = 'center' | 'nearest'

/**
 * What turns a painted length in `scroller` into a layout length. NaN without a
 * height: a box without a layout, and every box in an app's jsdom tests.
 *
 * Rects are painted sizes and `scrollTop` is a layout length. They differ while
 * an enter transition scales the surface, by enough to miss an item in a long
 * list. The style height of a border box is the exact layout height, which even
 * shows the last steps of a transition: under a pixel for the surface, but up
 * to two for an item at its far end. For a content box, or where it leaves out
 * a scrollbar, `offsetHeight` stands in. That one is rounded, so less than a
 * pixel between it and the painted height is no scale.
 */
export function getLayoutScale(scroller: HTMLElement): number {
  const outer = scroller.getBoundingClientRect()
  const style = getComputedStyle(scroller)
  const { offsetHeight } = scroller
  const height =
    style.boxSizing === 'border-box' ? parseFloat(style.height) : outer.height
  return (
    (Math.abs(height - offsetHeight) < 1 ? height : offsetHeight) / outer.height
  )
}

function scrollOffset(
  item: HTMLElement,
  scroller: HTMLElement,
  align: RevealAlignment,
): number {
  const scale = getLayoutScale(scroller)
  const outer = scroller.getBoundingClientRect()
  const style = getComputedStyle(scroller)
  const rect = item.getBoundingClientRect()
  // `scroll-padding` keeps an outline drawn outside the item clear of the edge.
  const inset = parseFloat(style.scrollPaddingBlockStart) || 0
  const top = (rect.top - outer.top) * scale - scroller.clientTop - inset
  const room = scroller.clientHeight - 2 * inset - rect.height * scale
  // Engines snap `scrollTop` to whole or device pixels, so an item can stay
  // clipped by a fraction of one after a reveal. That counts as shown. So does
  // NaN, which is on neither side: without a height there is nothing to show.
  if (!(top <= -1 || top >= room + 1)) {
    return 0
  }
  if (align === 'center') {
    return top - Math.max(0, room / 2)
  }
  // An item taller than the scroller shows its start. Rounded away from the
  // item, so snapping does not leave its edge clipped.
  return top < 0 || room < 0 ? Math.floor(top) : Math.ceil(top - room)
}

/**
 * Scrolls `item` into view inside `container`, whichever element between them
 * scrolls. Unlike `scrollIntoView`, it never moves an ancestor of `container`,
 * so an overlay can reveal an item without scrolling the page under it.
 */
export function revealInContainer(
  item: HTMLElement,
  container: HTMLElement,
  align: RevealAlignment,
): void {
  let box = item.parentElement
  while (box && container.contains(box)) {
    // A box that does not scroll ignores the write.
    box.scrollTop += scrollOffset(item, box, align)
    box = box.parentElement
  }
}

/** Whether no scroll container up to `container` clips `item`. */
export function isRevealedInContainer(
  item: HTMLElement,
  container: HTMLElement,
): boolean {
  let box = item.parentElement
  while (box && container.contains(box)) {
    const scrolls = box.scrollHeight > box.clientHeight
    if (scrolls && scrollOffset(item, box, 'nearest') !== 0) return false
    box = box.parentElement
  }
  return true
}
