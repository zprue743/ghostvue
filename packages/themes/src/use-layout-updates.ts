import { watch } from 'vue'

/** What a recipe has to know about its element, and when. */
interface LayoutUpdates {
  /** Runs before the first paint, and after a change of the content. */
  update: () => void
  /** Runs after `update`, when the element is new or has another size or font. */
  onResize?: () => void
  /** Other elements whose width counts, beside the element itself. */
  around?: Iterable<Element>
}

/** Adds a listener until the element leaves or `setup` runs again. */
type Listen = (
  target: EventTarget,
  type: string,
  listener: (event: Event) => void,
) => void

/**
 * Keeps a measurement of a themed component right: when it mounts, when its
 * size or the width of something around it changes, when its text, its `size`
 * prop or what is disabled in it changes, and when a font arrives.
 *
 * Write the result as a private custom property on the element. It is then
 * there before the paint, and the component does not render again.
 *
 * `setup` adds its listeners with `listen`. An `AbortSignal` would be shorter,
 * but jsdom refuses the one of Node, and apps mount components in jsdom.
 */
export function useLayoutUpdates(
  getRoot: () => HTMLElement | null,
  getSize: () => unknown,
  setup: (root: HTMLElement, listen: Listen) => LayoutUpdates,
): void {
  watch(
    [getRoot, getSize] as const,
    ([root], _previous, onCleanup) => {
      if (!root) return
      const removals: (() => void)[] = []
      const listen: Listen = (target, type, listener) => {
        target.addEventListener(type, listener)
        removals.push(() => {
          target.removeEventListener(type, listener)
        })
      }
      const { update, onResize, around = [] } = setup(root, listen)

      const resize = (): void => {
        update()
        onResize?.()
      }
      resize()

      // Not at once, because an update can change the size it observes.
      let timer: ReturnType<typeof setTimeout> | undefined
      const previous = new Map<Element, string>()
      const sizes =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver((entries) => {
              let changed = false
              for (const { target, contentRect } of entries) {
                // A larger text size can show in the height of the root only.
                const size = `${String(contentRect.width)} ${
                  target === root ? String(contentRect.height) : ''
                }`
                changed ||= previous.get(target) !== size
                previous.set(target, size)
              }
              if (!changed) return
              clearTimeout(timer)
              timer = setTimeout(resize)
            })
      for (const element of [root, ...around]) sizes?.observe(element)
      const content = new MutationObserver(update)
      content.observe(root, {
        childList: true,
        characterData: true,
        subtree: true,
        attributeFilter: ['disabled', 'aria-disabled'],
      })
      // jsdom has no `fonts`.
      const fonts = document.fonts as FontFaceSet | undefined
      if (fonts) listen(fonts, 'loadingdone', resize)

      onCleanup(() => {
        for (const remove of removals) remove()
        clearTimeout(timer)
        sizes?.disconnect()
        content.disconnect()
      })
    },
    { flush: 'post' },
  )
}
