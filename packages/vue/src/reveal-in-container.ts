/** Where a clipped item lands: the middle, or the closest edge. */
export type RevealAlignment = 'center' | 'nearest'

function scrollOffset(
  item: HTMLElement,
  scroller: HTMLElement,
  align: RevealAlignment,
): number {
  const outer = scroller.getBoundingClientRect()
  const rect = item.getBoundingClientRect()
  // Rects are painted sizes and `scrollTop` is a layout length. They differ
  // while an enter transition scales the surface, by enough to miss the item
  // in a long list.
  const scale = outer.height / scroller.offsetHeight || 1
  const top = (rect.top - outer.top) / scale - scroller.clientTop
  const height = rect.height / scale
  const room = scroller.clientHeight - height
  if (top >= 0 && top <= room) {
    return 0
  }
  if (align === 'center') {
    return top - Math.max(0, room / 2)
  }
  // An item taller than the scroller shows its start.
  return top < 0 || room < 0 ? top : top - room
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
