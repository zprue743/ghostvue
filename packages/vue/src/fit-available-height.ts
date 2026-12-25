import { size } from '@floating-ui/dom'

import { isRevealedInContainer, revealInContainer } from './reveal-in-container'
import type { AdditionalFloatingMiddleware } from './use-floating'

interface FitAvailableHeightOptions {
  /** Public custom property that carries the room, in pixels. */
  property: string
  /** The item the user is on, kept in view when the room changes. */
  activeItem: (surface: HTMLElement) => HTMLElement | null
  /** Runs once the property is current, before the item is revealed. */
  onFit?: (surface: HTMLElement, availableHeight: number) => void
  onCleanup?: (surface: HTMLElement) => void
}

/**
 * Publishes the room a floating surface has on the side it opened on. Runs
 * after flip, so a surface that fits on either side keeps its full height and
 * a longer one gets the room of the side it opened on.
 */
export function fitAvailableHeight(
  options: FitAvailableHeightOptions,
): AdditionalFloatingMiddleware {
  return {
    create: (isCurrent) =>
      size({
        apply({ availableHeight, elements }) {
          if (!isCurrent()) return
          const surface = elements.floating
          const item = options.activeItem(surface)
          const wasRevealed =
            item !== null && isRevealedInContainer(item, surface)
          const height = Math.max(0, availableHeight)
          surface.style.setProperty(options.property, `${String(height)}px`)
          options.onFit?.(surface, height)
          // A shorter window must not hide the item the user is on. One they
          // already scrolled away from stays where they left it.
          if (wasRevealed) revealInContainer(item, surface, 'nearest')
        },
      }),
    cleanup(surface) {
      surface.style.removeProperty(options.property)
      options.onCleanup?.(surface)
    },
  }
}
