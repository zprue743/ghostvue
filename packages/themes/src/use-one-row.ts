import { useLayoutUpdates } from './use-layout-updates'

const OTHER_PAGES = '--_ghost-pagination-other-pages'

/**
 * Everything whose width can make room. The nearest box is not enough: with a
 * width that fits its content, it stays small once the pages are hidden.
 */
function getAround(root: HTMLElement): Set<Element> {
  const around = new Set<Element>()
  let box = root.parentElement
  // The themed scope around the root has no box.
  while (box && getComputedStyle(box).display === 'contents') {
    box = box.parentElement
  }
  // Content beside the pagination can give room back, too.
  for (const sibling of box?.children ?? []) around.add(sibling)
  for (; box; box = box.parentElement) around.add(box)
  return around
}

/**
 * Leaves the pages beside the current one out when the row of a themed
 * pagination does not fit. A container query can't do it: whether the row fits
 * depends on the number of pages, their digits and the size of the controls,
 * and as a query container the component would have no width of its own beside
 * other content in a flex row.
 */
export function useOneRow(
  getRoot: () => HTMLElement | null,
  getSize: () => unknown,
): void {
  useLayoutUpdates(getRoot, getSize, (root, signal) => {
    let kept: HTMLElement | undefined

    function update(): void {
      const controls = [
        ...(root.querySelector('ul')?.children ?? []),
      ] as HTMLElement[]
      const first = controls[0]
      const last = controls.at(-1)
      // The whole row decides, so show it for a moment. Nothing paints here.
      root.style.removeProperty(OTHER_PAGES)
      kept?.style.removeProperty(OTHER_PAGES)
      kept = undefined
      if (first && last && last.offsetTop > first.offsetTop) {
        // A page that has focus stays, or focus falls back to the document.
        kept = controls.find((item) => item.contains(document.activeElement))
        kept?.style.setProperty(OTHER_PAGES, 'list-item')
        root.style.setProperty(OTHER_PAGES, 'none')
      }
    }

    // A press moves focus before the click. If the page left at once, the
    // pressed control would move away from the pointer and miss its click.
    root.addEventListener(
      'focusout',
      () => {
        if (!kept) return
        for (const release of ['keyup', 'pointerup']) {
          document.addEventListener(release, () => setTimeout(update), {
            once: true,
            signal,
          })
        }
      },
      { signal },
    )

    return { update, around: getAround(root) }
  })
}
