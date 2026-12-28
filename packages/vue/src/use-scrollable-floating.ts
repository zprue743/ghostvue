import { shallowRef, type MaybeRefOrGetter, type Ref } from 'vue'
import type { ReferenceElement } from '@floating-ui/dom'

import { fitAvailableHeight } from './fit-available-height'
import {
  useFloatingWithMiddleware,
  type UseFloatingOptions,
  type UseFloatingReturn,
} from './use-floating'

interface UseScrollableFloatingOptions extends UseFloatingOptions {
  /** Public custom property that carries the room, in pixels. */
  property: string
  /** What the surface is about. It starts at its top again when this changes. */
  subject?: () => unknown
}

interface UseScrollableFloatingReturn extends UseFloatingReturn {
  /**
   * Whether the surface itself scrolls, with the recipe or with the app's own
   * CSS. It then has to be a Tab stop: no key scrolls it from a text field in
   * Firefox, and text can follow its last control.
   */
  isScrollable: Readonly<Ref<boolean>>
}

/**
 * Positions a popover or hover card and tells CSS how much room it has.
 *
 * `data-overflow` says whether the content needs more room than that, so a
 * recipe can make only a long surface scroll. Scrolling clips the menus and
 * lists rendered inline in it, and an ordinary surface must not.
 */
export function useScrollableFloating(
  anchor: MaybeRefOrGetter<ReferenceElement | null | undefined>,
  surface: MaybeRefOrGetter<HTMLElement | null | undefined>,
  { property, subject, ...options }: UseScrollableFloatingOptions,
): UseScrollableFloatingReturn {
  const isScrollable = shallowRef(false)
  let shownSubject: unknown

  const floating = useFloatingWithMiddleware(
    anchor,
    surface,
    options,
    fitAvailableHeight({
      property,
      activeItem: (element) => element.querySelector<HTMLElement>(':focus'),
      onMeasure(element) {
        element.dataset['overflow'] = 'none'
        shownSubject = subject?.()
      },
      onFit(element, height) {
        // Runs again once the cap applies, so it never goes back to `none`.
        if (element.offsetHeight > height) {
          element.dataset['overflow'] = 'vertical'
        }
      },
      onFitted(element) {
        // Both heights are rounded, so one pixel between them is no overflow.
        isScrollable.value =
          element.scrollHeight - element.clientHeight > 1 &&
          /auto|scroll/.test(getComputedStyle(element).overflowY)
      },
      onCleanup(element) {
        // Before it stops scrolling: browsers keep the position of a box that
        // no longer scrolls, and restore it when it does again.
        if (subject?.() !== shownSubject) element.scrollTop = 0
        delete element.dataset['overflow']
        isScrollable.value = false
      },
    }),
  )

  return { ...floating, isScrollable }
}
