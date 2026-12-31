import { watch } from 'vue'

/** What a recipe has to know about its element, and when. */
interface LayoutUpdates {
  /** Runs before the first paint, and after a change of the content. */
  update: () => void
  /** Runs after `update`, when the element is new or has another size. */
  onResize?: () => void
  /** Another element whose size counts, beside the element itself. */
  container?: Element | null
}

/**
 * Keeps a measurement of a themed component right: when it mounts, when its
 * size or the size of its container changes, when its text or its `size` prop
 * changes, and when a font arrives.
 *
 * Write the result as a private custom property on the element. It is then
 * there before the paint, and the component does not render again.
 */
export function useLayoutUpdates(
  getRoot: () => HTMLElement | null,
  getSize: () => unknown,
  setup: (root: HTMLElement) => LayoutUpdates,
): void {
  watch(
    [getRoot, getSize] as const,
    ([root], _previous, onCleanup) => {
      if (!root) return
      const { update, onResize, container } = setup(root)

      const resize = (): void => {
        update()
        onResize?.()
      }
      resize()

      // One frame later, because an update can change the size it observes.
      let frame = 0
      const sizes =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(() => {
              cancelAnimationFrame(frame)
              frame = requestAnimationFrame(resize)
            })
      sizes?.observe(root)
      if (container) sizes?.observe(container)
      const content = new MutationObserver(update)
      content.observe(root, {
        childList: true,
        characterData: true,
        subtree: true,
      })
      // jsdom has no `fonts`.
      const fonts = document.fonts as FontFaceSet | undefined
      fonts?.addEventListener('loadingdone', update)

      onCleanup(() => {
        cancelAnimationFrame(frame)
        sizes?.disconnect()
        content.disconnect()
        fonts?.removeEventListener('loadingdone', update)
      })
    },
    { flush: 'post' },
  )
}
