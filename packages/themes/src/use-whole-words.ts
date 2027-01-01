import { useLayoutUpdates } from './use-layout-updates'

/*
 * Columns as wide as the longest word of each label, without padding. `display`
 * covers a root that an app turned into flex, and the word is 0 because WebKit
 * would add the last measurement to the next.
 */
const NARROWEST =
  'display:grid;grid-auto-flow:column;grid-auto-columns:min-content;--_ghost-segmented-word:0px;--_ghost-segmented-padding:0px;--_ghost-segmented-spare:0px;--_ghost-segmented-wrap:normal'

const CHECKED = '[aria-pressed="true"]'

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
  useLayoutUpdates(getRoot, getSize, (root, listen) => {
    const { style } = root
    let previousWord = 0
    let previousChecked: Element | null = null

    function update(): void {
      const items = [
        ...root.querySelectorAll<HTMLElement>('.ghost-segmented-control-item'),
      ]
      const checked = root.querySelector(CHECKED)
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
        // A percentage in a flex item means the whole root, not its segment.
        if (display.endsWith('flex'))
          style.setProperty(
            '--_ghost-segmented-track',
            flexDirection === 'row'
              ? `calc(100% / ${String(items.length)})`
              : '100%',
          )
        else style.removeProperty('--_ghost-segmented-track')
        if (word !== previousWord) {
          previousWord = word
          // A trace more, so that no rounding in the layout breaks a word.
          style.setProperty(
            '--_ghost-segmented-word',
            `${String(word + 0.1)}px`,
          )
          // The highlight stays on its segment, and slides only to another.
          if (checked === previousChecked || !previousChecked) {
            style.setProperty('--_ghost-segmented-travel', '0s')
          }
        }
        previousChecked = checked
        const scrolls = root.scrollWidth > root.clientWidth
        style.setProperty(
          '--_ghost-segmented-overflow',
          scrolls ? 'auto' : 'visible',
        )
        style.removeProperty('--_ghost-segmented-travel')
        // Browsers put a scroll box in the Tab order. The segments are there
        // already. When all are disabled, the box is the stop: the arrow keys
        // then scroll to the labels that are out of view.
        const usable = items.some(
          (item) => !item.matches(':disabled, [aria-disabled="true"]'),
        )
        if (scrolls) root.tabIndex = usable ? -1 : 0
        else root.removeAttribute('tabindex')
      }
      root.scrollLeft = scrollLeft
    }

    /** Scrolls the control only. `scrollIntoView` would move the page too. */
    function reveal(segment: HTMLElement | null): void {
      if (!segment) return
      const start = segment.offsetLeft - root.scrollLeft
      const room = root.clientWidth - segment.offsetWidth
      if (start < 0 || start > room) {
        root.scrollLeft = segment.offsetLeft - room / 2
      }
    }

    // The arrow keys move focus without scrolling. A press must not move the
    // segment away from the pointer, so that one waits for the click.
    listen(root, 'focusin', () => {
      reveal(root.querySelector(':focus-visible'))
    })
    listen(root, 'click', ({ target }) => {
      reveal((target as Element).closest('.ghost-segmented-control-item'))
    })

    return {
      update,
      onResize() {
        reveal(root.querySelector(':focus') ?? root.querySelector(CHECKED))
      },
    }
  })
}
