import { size, type ElementRects } from '@floating-ui/dom'

import { isRevealedInContainer, revealInContainer } from './reveal-in-container'
import type { AdditionalFloatingMiddleware } from './use-floating'

/** More room than any window has, so a cap built on the property is lifted. */
const UNLIMITED = '99999px'

interface FitAvailableHeightOptions {
  /** Public custom property that carries the room, in pixels. */
  property: string
  /** The item the user is on, kept in view when the room changes. */
  activeItem: (surface: HTMLElement) => HTMLElement | null
  /** Runs before the surface is measured at its full height. */
  onMeasure?: (surface: HTMLElement) => void
  /** Runs while the surface still has its measured height. */
  onFit?: (
    surface: HTMLElement,
    availableHeight: number,
    rects: ElementRects,
  ) => void
  /** Runs once the surface has its final height. */
  onFitted?: (surface: HTMLElement) => void
  onCleanup?: (surface: HTMLElement) => void
}

interface ScrollSnapshot {
  offsets: (readonly [scroller: Element, top: number])[]
  revealedItem: HTMLElement | null
}

/**
 * Publishes the room a floating surface has on the side it opened on. Runs
 * after flip, so a surface that fits on either side keeps its full height and
 * a longer one gets the room of the side it opened on.
 */
export function fitAvailableHeight(
  options: FitAvailableHeightOptions,
): AdditionalFloatingMiddleware {
  let snapshot: ScrollSnapshot | undefined

  function takeSnapshot(surface: HTMLElement): ScrollSnapshot {
    const item = options.activeItem(surface)
    return {
      // An app can cap a box of its own, at any depth, with the property.
      offsets: [surface, ...surface.querySelectorAll('*')]
        .map((scroller) => [scroller, scroller.scrollTop] as const)
        .filter(([, top]) => top > 0),
      revealedItem: item && isRevealedInContainer(item, surface) ? item : null,
    }
  }

  return {
    create(isCurrent, surface) {
      // Lift the last cap, or flip would choose a side for the capped height
      // and leave a surface scrolling that has all its room on the other one.
      // That drops the scroll position. An update that replaces an unfinished
      // one keeps its snapshot, which still has the position.
      const current = (snapshot ??= takeSnapshot(surface))
      surface.style.setProperty(options.property, UNLIMITED)
      options.onMeasure?.(surface)

      return size({
        apply({ availableHeight, rects }) {
          if (!isCurrent()) return
          const height = Math.max(0, availableHeight)
          options.onFit?.(surface, height, rects)
          surface.style.setProperty(options.property, `${String(height)}px`)
          for (const [scroller, top] of current.offsets) {
            scroller.scrollTop = top
          }
          // Restored, so the next measurement takes a new one.
          snapshot = undefined
          // A shorter window must not hide the item the user is on. One they
          // already scrolled away from stays where they left it.
          if (current.revealedItem) {
            revealInContainer(current.revealedItem, surface, 'nearest')
          }
          options.onFitted?.(surface)
        },
      })
    },
    cleanup(surface, isDone) {
      // For new options `create` lifts the cap and keeps the scroll position.
      if (!isDone) return
      snapshot = undefined
      surface.style.removeProperty(options.property)
      options.onCleanup?.(surface)
    },
  }
}
