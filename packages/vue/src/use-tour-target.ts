import { getOverflowAncestors } from '@floating-ui/dom'
import {
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type ShallowRef,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostTourStep, GhostTourTarget } from './ghost-tour'
import { prefersReducedMotion } from './reduced-motion'
import { useFloatingWithMiddleware } from './use-floating'

/** Space between the target and the dialog. Leaves room for a ring. */
const GAP = 12
/** Space between the dialog and the edges of the viewport. */
const EDGE = 8

// Along the edge of the target, SHIFT makes room, so that is no reason to flip.
const FLIP = {
  padding: EDGE,
  crossAxis: false,
  fallbackAxisSideDirection: 'end',
} as const
// Both axes, so the dialog stays in the viewport with a target outside of it.
const SHIFT = { padding: EDGE, crossAxis: true } as const

interface Rect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** Where the dialog is, and the target it is about. */
export interface TourPlace {
  readonly x: number
  readonly y: number
  readonly target: Rect
}

function hasSize(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect()
  return width > 0 && height > 0
}

function overlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

/** What can scroll or clip `target`, other than the page. */
function getScrollContainers(target: Element): Element[] {
  return getOverflowAncestors(target).filter(
    (ancestor): ancestor is HTMLElement =>
      ancestor instanceof HTMLElement && ancestor !== document.body,
  )
}

/** Whether `target` is in view, and the dialog has room above or below it. */
function isInPlace(target: Element, dialogHeight: number): boolean {
  const { top, right, bottom, left } = target.getBoundingClientRect()
  const { clientWidth, clientHeight } = document.documentElement
  if (
    Math.max(top, clientHeight - bottom) < dialogHeight + GAP + EDGE ||
    top < 0 ||
    left < 0 ||
    right > clientWidth ||
    bottom > clientHeight
  ) {
    return false
  }
  return getScrollContainers(target).every((container) => {
    const box = container.getBoundingClientRect()
    return (
      top >= box.top &&
      left >= box.left &&
      right <= box.right &&
      bottom <= box.bottom
    )
  })
}

/** An instant scroll to where the page is ends a smooth one under way. */
function stopScrolling(): void {
  const { scrollX: left, scrollY: top } = window
  window.scrollTo({ left, top, behavior: 'instant' })
}

/** Returns whether there was something to scroll. */
function scrollToTarget(target: Element, dialogHeight: number): boolean {
  if (isInPlace(target, dialogHeight)) return false
  const { width, height } = target.getBoundingClientRect()
  const { clientWidth, clientHeight } = document.documentElement
  // In the middle there is as much room on one side as on the other. Without
  // enough of it, the start of the target matters more.
  const fits = height / 2 + dialogHeight + GAP + EDGE <= clientHeight / 2
  target.scrollIntoView({
    block: fits ? 'center' : 'start',
    inline: width > clientWidth ? 'start' : 'nearest',
    // Firefox does not scroll a container smoothly while it is inert, as the
    // page is during the tour.
    behavior:
      prefersReducedMotion() || getScrollContainers(target).length > 0
        ? 'instant'
        : 'smooth',
  })
  return true
}

/**
 * Finds the target of the current step, scrolls to it, and places the dialog
 * next to it. While the target is missing, it watches the document for it.
 */
export function useTourTarget(options: {
  /** Whether the tour is open. False while the dialog leaves. */
  open: () => boolean
  /** The current step, also while closed. */
  step: () => GhostTourStep | undefined
  /** The dialog while it is mounted, also while it leaves. */
  dialog: () => HTMLElement | null
}): {
  /**
   * Null while there is no target to point at, and undefined between opening and
   * the first measurement. Kept while the dialog leaves.
   */
  place: Readonly<ShallowRef<TourPlace | null | undefined>>
  /** The target of the current step, or of the last one after the end. */
  target: Readonly<ShallowRef<Element | null>>
} {
  const target = shallowRef<Element | null>(null)
  const place = shallowRef<TourPlace | null>()

  let mutations: MutationObserver | undefined
  let sizes: ResizeObserver | undefined

  function stopWatching(): void {
    mutations?.disconnect()
    sizes?.disconnect()
    mutations = sizes = undefined
  }

  let reported: string | undefined

  function matches(wanted: GhostTourTarget): Element[] {
    if (typeof wanted === 'function') {
      const element = wanted()
      return element ? [element] : []
    }
    try {
      return Array.from(document.querySelectorAll(wanted))
    } catch {
      if (process.env.NODE_ENV !== 'production' && reported !== wanted) {
        reported = wanted
        logGhostCode('GHOST227', { selector: wanted })
      }
      return []
    }
  }

  /** Looks for the target of the current step, now and until it is there. */
  function find(): void {
    const wanted = options.step()?.target
    const found = wanted === undefined ? [] : matches(wanted)
    target.value =
      found.find((element) => element.isConnected && hasSize(element)) ?? null
    if (target.value) {
      stopWatching()
      return
    }
    place.value = null
    if (wanted === undefined) {
      stopWatching()
      return
    }
    if (!mutations) {
      mutations = new MutationObserver(find)
      mutations.observe(document, {
        attributes: true,
        childList: true,
        subtree: true,
      })
    }
    // Style sheets and images give a size to a match without changing the
    // document.
    sizes?.disconnect()
    if (typeof ResizeObserver !== 'undefined') {
      sizes ??= new ResizeObserver(find)
      for (const element of found) sizes.observe(element)
    }
  }

  onMounted(() => {
    watch(
      [options.open, () => options.step()?.value, () => options.step()?.target],
      ([open], [wasOpen]) => {
        // The dialog keeps its place while it leaves.
        if (!open) {
          stopWatching()
          return
        }
        if (!wasOpen) place.value = undefined
        find()
      },
      { immediate: true },
    )

    let scrolled = false
    // After the update, so the dialog has the height of the new step.
    watch(
      [options.open, () => options.step()?.value, target, options.dialog],
      ([open, , element, dialog]) => {
        if (!open || !dialog) return
        if (scrolled) stopScrolling()
        scrolled =
          element !== null && scrollToTarget(element, dialog.offsetHeight)
      },
      { flush: 'post' },
    )
  })

  onBeforeUnmount(stopWatching)

  useFloatingWithMiddleware(
    target,
    options.dialog,
    {
      placement: () => options.step()?.placement ?? 'bottom',
      strategy: 'fixed',
      offset: GAP,
      flip: FLIP,
      shift: SHIFT,
    },
    {
      create: (isCurrent) => ({
        name: 'ghostTour',
        fn({ x, y, rects, elements }) {
          if (!isCurrent()) return {}
          if (!hasSize(elements.reference as Element)) {
            // Gone. It may have been replaced by another match.
            if (options.open()) find()
            return {}
          }
          // No side has room, so the dialog covers the end of the target and not
          // its start.
          const { width, height } = rects.floating
          if (overlap({ x, y, width, height }, rects.reference)) {
            y = Math.max(
              EDGE,
              document.documentElement.clientHeight - height - EDGE,
            )
          }
          place.value = { x, y, target: { ...rects.reference } }
          return { x, y }
        },
      }),
      cleanup: () => undefined,
    },
  )

  return { place, target }
}
