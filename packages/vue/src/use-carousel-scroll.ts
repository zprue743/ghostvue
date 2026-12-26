import { onBeforeUnmount, watch, type ShallowRef } from 'vue'

import { prefersReducedMotion } from './reduced-motion'

/** Without `scrollend`, a scroll has settled when nothing moved for this long. */
const SETTLE_DELAY = 120

const USER_EVENTS = ['touchstart', 'wheel', 'pointerdown', 'keydown'] as const

export interface CarouselScrollOptions {
  /** The scrolling element. Its children are the slides, each as wide as it. */
  viewport: Readonly<ShallowRef<HTMLElement | null>>
  index: () => number
  /** The user started to scroll. `onSettle` follows. */
  onScrollStart: () => void
  /** The scroll of the user came to rest at this slide. */
  onSettle: (index: number) => void
}

/**
 * Keeps the scroll position of a snapping row of slides and the current index in
 * step, in both directions. Scrolling is the browser's; this only tells whether
 * the user or `align` moved the row.
 */
export function useCarouselScroll(options: CarouselScrollOptions): {
  /** Scrolls to the current slide, unless it is there. */
  align: (isAnimated: boolean) => void
} {
  const { viewport } = options
  /** `align` is scrolling, and the user has not taken over. */
  let isAligning = false
  /** The scroll of `align` ended on its way once, and was started again. */
  let isResumed = false
  let isTouching = false
  let isUserScrolling = false
  let width = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let stop: (() => void) | undefined

  /** Scroll position of each slide. Negative in right-to-left text. */
  function getOffsets(element: HTMLElement): number[] {
    const slides = Array.from(element.children) as HTMLElement[]
    return slides.map(
      (slide) => slide.offsetLeft - (slides[0]?.offsetLeft ?? 0),
    )
  }

  function align(isAnimated: boolean): void {
    const element = viewport.value
    if (!element) return
    const left = getOffsets(element)[options.index()] ?? 0
    // Not while an animation passes it on the way to another slide. A snap position
    // on a scaled screen can be half a pixel off.
    if (!isAligning && Math.abs(element.scrollLeft - left) < 1) return
    isAligning = true
    isResumed = false
    scrollToOffset(element, left, isAnimated)
    // Also when the browser ends the scroll without an event.
    scheduleSettle()
  }

  function scrollToOffset(
    element: HTMLElement,
    left: number,
    isAnimated: boolean,
  ): void {
    const behavior =
      isAnimated && !prefersReducedMotion() ? 'smooth' : 'instant'
    if (typeof element.scrollTo === 'function') {
      element.scrollTo({ left, behavior })
    }
  }

  /** Whether the size changed, which moves the slides without a scroll. */
  function followWidth(): boolean {
    const next = viewport.value?.clientWidth ?? 0
    if (next === width) return false
    width = next
    align(false)
    return true
  }

  function scheduleSettle(): void {
    clearTimeout(timer)
    timer = setTimeout(settle, SETTLE_DELAY, true)
  }

  function clearSettle(): void {
    clearTimeout(timer)
    timer = undefined
  }

  /** `isQuiet` when nothing moved for a while, not only at the end of a scroll. */
  function settle(isQuiet: boolean): void {
    clearSettle()
    const element = viewport.value
    if (!element || isTouching || followWidth()) return
    const offsets = getOffsets(element)
    const distances = offsets.map((offset) =>
      Math.abs(offset - element.scrollLeft),
    )
    const current = options.index()
    const nearest = distances.indexOf(Math.min(...distances))
    // Equal where nothing is laid out.
    const index = distances[nearest] === distances[current] ? current : nearest
    if (isAligning) {
      if ((distances[current] ?? 0) >= 1) {
        // A new `align` ends the scroll of the one before it on its way.
        if (!isQuiet) {
          scheduleSettle()
          return
        }
        // Safari stops between two slides when Tab moves focus into the new one.
        // Once only: a slide can be out of reach, as with a style of the consumer.
        if (!isResumed) {
          isResumed = true
          scrollToOffset(element, offsets[current] ?? 0, true)
          scheduleSettle()
          return
        }
      }
      if (index === current) isAligning = isUserScrolling = false
      return
    }
    isUserScrolling = false
    options.onSettle(index)
  }

  function handleScroll(): void {
    // A narrower viewport can move the slides before the observer reports it.
    if (followWidth()) return
    if (!isAligning && !isUserScrolling) {
      isUserScrolling = true
      options.onScrollStart()
    }
    if (timer !== undefined || !('onscrollend' in window)) scheduleSettle()
  }

  function handleScrollEnd(): void {
    settle(false)
  }

  function handleUser(event: Event): void {
    isAligning = false
    // `scrollend` tells when the user is done, also after a pause on the way.
    if ('onscrollend' in window) clearSettle()
    if (event.type === 'touchstart') isTouching = true
  }

  function handleTouchEnd(event: TouchEvent): void {
    if (event.touches.length > 0) return
    isTouching = false
    // The scroll may have ended under the finger, so that no event follows.
    if (isUserScrolling) scheduleSettle()
  }

  // The viewport comes and goes with the slides.
  watch(
    viewport,
    (element) => {
      stop?.()
      stop = undefined
      if (!element) return
      width = element.clientWidth
      align(false)

      element.addEventListener('scroll', handleScroll, { passive: true })
      element.addEventListener('scrollend', handleScrollEnd)
      element.addEventListener('touchend', handleTouchEnd)
      element.addEventListener('touchcancel', handleTouchEnd)
      for (const type of USER_EVENTS) {
        element.addEventListener(type, handleUser, { passive: true })
      }
      const observer =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(followWidth)
      observer?.observe(element)
      stop = () => {
        observer?.disconnect()
        clearSettle()
        element.removeEventListener('scroll', handleScroll)
        element.removeEventListener('scrollend', handleScrollEnd)
        element.removeEventListener('touchend', handleTouchEnd)
        element.removeEventListener('touchcancel', handleTouchEnd)
        for (const type of USER_EVENTS) {
          element.removeEventListener(type, handleUser)
        }
        isAligning = isTouching = isUserScrolling = false
      }
    },
    { flush: 'post' },
  )

  onBeforeUnmount(() => {
    stop?.()
  })

  return { align }
}
