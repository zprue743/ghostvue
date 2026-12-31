import { useLayoutUpdates } from './use-layout-updates'

/*
 * Columns as wide as the longest word of each label, without padding. `display`
 * covers a root that an app turned into flex.
 */
const NARROWEST =
  'display:grid;grid-auto-flow:column;grid-auto-columns:min-content;--_ghost-segmented-padding-inline:0px;--_ghost-segmented-wrap:normal'

/**
 * Tells the recipe of the segmented control how wide the longest word of its
 * labels is. CSS can't find that out: equal segments need the largest of the
 * smallest widths, and a grid with less room than its labels only knows their
 * sum. The recipe does the rest with the width of the container.
 *
 * It also turns on scrolling when the segments don't fit, because a scroll box
 * cuts off the shadow of the highlight, and brings the checked segment into view.
 */
export function useWholeWords(
  getRoot: () => HTMLElement | null,
  getSize: () => unknown,
): void {
  useLayoutUpdates(getRoot, getSize, (root) => {
    const { style } = root
    let previousWord = 0

    function update(): void {
      const items = [
        ...root.querySelectorAll<HTMLElement>('.ghost-segmented-control-item'),
      ]
      const before = style.cssText
      const { scrollLeft } = root
      const { display, flexDirection, width, height } = getComputedStyle(root)
      // At its present size, so that nothing around the control moves.
      style.cssText += `;width:${width};height:${height};${NARROWEST}`
      // Not a client rect: the scale of an opening popover changes that.
      const word = Math.max(
        0,
        ...items.map((item) => parseFloat(getComputedStyle(item).width) || 0),
      )
      style.cssText = before
      // Nothing to measure while the control is hidden.
      if (word > 0) {
        // A percentage in a flex item means the whole track, not its segment.
        style.setProperty(
          '--_ghost-segmented-share',
          display.endsWith('flex') && flexDirection === 'row'
            ? String(items.length)
            : '1',
        )
        if (word !== previousWord) {
          previousWord = word
          // A trace more, so that no rounding in the layout breaks a word.
          style.setProperty(
            '--_ghost-segmented-word',
            `${String(word + 0.1)}px`,
          )
          // The highlight takes its new place at once.
          style.setProperty('--_ghost-segmented-travel', '0s')
        }
        style.setProperty(
          '--_ghost-segmented-overflow',
          root.scrollWidth > root.clientWidth ? 'auto' : 'visible',
        )
        style.removeProperty('--_ghost-segmented-travel')
      }
      root.scrollLeft = scrollLeft
    }

    /** Scrolls the control only. `scrollIntoView` would move the page too. */
    function reveal(): void {
      const segment = root.querySelector<HTMLElement>(
        root.contains(document.activeElement)
          ? ':focus'
          : '[aria-pressed="true"]',
      )
      if (segment) {
        root.scrollLeft =
          segment.offsetLeft + (segment.offsetWidth - root.clientWidth) / 2
      }
    }

    // The arrow keys move focus without scrolling. A press on a segment must
    // not move it away from the pointer, so only visible focus counts.
    root.addEventListener('focusin', () => {
      if (root.querySelector(':focus-visible')) reveal()
    })

    return { update, onResize: reveal }
  })
}
