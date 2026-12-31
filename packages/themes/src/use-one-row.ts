import { useLayoutUpdates } from './use-layout-updates'

const OTHER_PAGES = '--_ghost-pagination-other-pages'

/** The nearest ancestor with a box. The themed scope around the root has none. */
function getContainer(root: HTMLElement): Element | null {
  let container = root.parentElement
  while (container && getComputedStyle(container).display === 'contents') {
    container = container.parentElement
  }
  return container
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
  useLayoutUpdates(getRoot, getSize, (root) => ({
    container: getContainer(root),
    update() {
      const controls = root.querySelector('ul')?.children ?? []
      const first = controls[0] as HTMLElement | undefined
      const last = controls[controls.length - 1] as HTMLElement | undefined
      // The whole row decides, so show it for a moment. Nothing paints here.
      root.style.removeProperty(OTHER_PAGES)
      if (first && last && last.offsetTop > first.offsetTop) {
        root.style.setProperty(OTHER_PAGES, 'none')
      }
    },
  }))
}
