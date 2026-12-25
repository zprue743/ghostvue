import { toValue, type MaybeRefOrGetter } from 'vue'
import type { ReferenceElement } from '@floating-ui/dom'

import { fitAvailableHeight } from './fit-available-height'
import {
  useFloatingWithMiddleware,
  type UseFloatingOptions,
  type UseFloatingReturn,
} from './use-floating'
import type { MenuLevel } from './use-ghost-menu-branch'
import { belongsToMenu } from './use-ghost-menu-collection'

/**
 * Positions one menu level and tells CSS how much room it has.
 *
 * `data-overflow` says whether the items need more room than that, so a recipe
 * can make only a long menu scroll. A scrolling surface clips the submenus
 * rendered inside it, and an ordinary menu must not.
 */
export function useMenuFloating(
  anchor: MaybeRefOrGetter<ReferenceElement | null | undefined>,
  surface: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: UseFloatingOptions,
  level: () => MenuLevel,
): UseFloatingReturn {
  return useFloatingWithMiddleware(
    anchor,
    surface,
    options,
    fitAvailableHeight({
      property: '--ghost-menu-available-height',
      activeItem(element) {
        const active = element.ownerDocument.activeElement
        return active instanceof HTMLElement &&
          active !== element &&
          element.contains(active) &&
          belongsToMenu(element, active)
          ? active
          : null
      },
      onFit(element, height) {
        // Measured without the cap, which would hide how tall the items are.
        // Lifting it resets the scroll position, so put that back.
        const { scrollTop } = element
        element.dataset['overflow'] = 'none'
        if (element.offsetHeight > height) {
          element.dataset['overflow'] = 'vertical'
        }
        if (scrollTop > 0) element.scrollTop = scrollTop
        level().clips.value = getComputedStyle(element).overflowY !== 'visible'
      },
      onCleanup(element) {
        delete element.dataset['overflow']
        if (!toValue(surface)) level().clips.value = false
      },
    }),
  )
}
