/** Where a clipped item lands: the middle, or the closest edge. */
export type RevealAlignment = 'center' | 'nearest'

function scrollOffset(
  item: HTMLElement,
  scroller: HTMLElement,
  align: RevealAlignment,
): number {
  const outer = scroller.getBoundingClientRect()
  const rect = item.getBoundingClientRect()
  const style = getComputedStyle(scroller)
  // Rects are painted sizes and `scrollTop` is a layout length. They differ
  // while an enter transition scales the surface, by enough to miss the item
  // in a long list. `offsetHeight` is rounded, so less than a pixel between
  // them is no scale. The style height has the fraction, which also shows the
  // last steps of a transition: under a pixel for the surface, but up to two
  // for an item at its far end. It is another box, and further off, where it
  // leaves out padding or a scrollbar.
  let height = parseFloat(style.height)
  let rounding = 0.01
  if (!(Math.abs(height - scroller.offsetHeight) < 1)) {
    height = scroller.offsetHeight
    rounding = 1
  }
  const scale =
    Math.abs(outer.height - height) < rounding ? 1 : outer.height / height
  // `scroll-padding` keeps an outline drawn outside the item clear of the edge.
  const inset = parseFloat(style.scrollPaddingBlockStart) || 0
  const top = (rect.top - outer.top) / scale - scroller.clientTop - inset
  const itemHeight = rect.height / scale
  const room = scroller.clientHeight - 2 * inset - itemHeight
  // Engines snap `scrollTop` to whole or device pixels, so an item can stay
  // clipped by a fraction of one after a reveal. That counts as shown.
  if (top > -1 && top < room + 1) {
    return 0
  }
  if (align === 'center') {
    return top - Math.max(0, room / 2)
  }
  // An item taller than the scroller shows its start. Rounded away from the
  // item, so snapping does not leave its edge clipped.
  return top < 0 || room < 0 ? Math.floor(top) : Math.ceil(top - room)
}

/** Scroll containers between `item` and `container`, innermost first. */
function scrollersWithin(
  item: HTMLElement,
  container: HTMLElement,
): HTMLElement[] {
  const scrollers: HTMLElement[] = []
  for (
    let element = item.parentElement;
    element && container.contains(element);
    element = element.parentElement
  ) {
    if (element.scrollHeight > element.clientHeight) {
      scrollers.push(element)
    }
  }
  return scrollers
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
  for (const scroller of scrollersWithin(item, container)) {
    // A box that overflows without scrolling ignores the write.
    scroller.scrollTop += scrollOffset(item, scroller, align)
  }
}

/** Whether no scroll container up to `container` clips `item`. */
export function isRevealedInContainer(
  item: HTMLElement,
  container: HTMLElement,
): boolean {
  return scrollersWithin(item, container).every(
    (scroller) => scrollOffset(item, scroller, 'nearest') === 0,
  )
}
