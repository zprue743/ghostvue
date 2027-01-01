import {
  onScopeDispose,
  readonly,
  shallowRef,
  watch,
  type Ref,
  type WatchSource,
} from 'vue'

/**
 * `true` from the moment a disclosure opens until its panel has been painted
 * once. Themes start a panel from no height only with this marker:
 * `@starting-style` alone also runs when a page loads with an open panel, and
 * each time a hidden parent is shown again.
 *
 * It belongs to the root, not to the panel, because an app may create the
 * panel only when it opens.
 */
export function useOpeningMark(
  isOpen: WatchSource<boolean>,
): Readonly<Ref<boolean>> {
  const opening = shallowRef(false)
  let frame: number | undefined

  function clear(): void {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
    opening.value = false
  }

  // Before the render that opens the panel, so a new panel starts with it.
  watch(
    isOpen,
    (open) => {
      clear()
      // Sync watchers also run on the server, which paints nothing.
      if (!open || typeof requestAnimationFrame !== 'function') return
      opening.value = true
      // The first frame ends with the paint that needs the marker.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(clear)
      })
    },
    { flush: 'sync' },
  )
  onScopeDispose(clear)

  return readonly(opening)
}

/** What a panel renders for {@link useOpeningMark}. Private, not a hook. */
export function openingMarkAttrs(opening: boolean): Record<string, string> {
  return opening ? { 'data-ghost-opening': '' } : {}
}
