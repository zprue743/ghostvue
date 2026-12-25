import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type ComputedRef,
  type ShallowRef,
} from 'vue'

import { prefersReducedMotion } from './reduced-motion'

export interface CarouselAutoplayOptions {
  root: Readonly<ShallowRef<HTMLElement | null>>
  playButton: Readonly<ShallowRef<HTMLElement | null>>
  viewport: Readonly<ShallowRef<HTMLElement | null>>
  /** Milliseconds per slide, or 0 for no autoplay. */
  duration: () => number
  /** `value` of the current slide. A change starts its time again. */
  current: () => string | undefined
  /** Whether there is no slide to advance to. */
  isAtEnd: () => boolean
  advance: () => void
  restart: () => void
}

/** Whether `element` is part of a slide's content, and not a slide itself. */
export function isInSlide(
  viewport: HTMLElement | null,
  element: Element | null,
): boolean {
  return (
    element !== viewport &&
    element?.parentElement !== viewport &&
    Boolean(viewport?.contains(element))
  )
}

/**
 * Autoplay that yields to its user. It *waits* for things that pass, such as the
 * pointer over the carousel, and *stops* for good when the user takes over.
 */
export function useCarouselAutoplay(options: CarouselAutoplayOptions): {
  /** Whether slides advance, also while that waits. */
  isPlaying: ComputedRef<boolean>
  toggle: () => void
  stop: () => void
  /** Waits while the user scrolls. */
  setScrolling: (isScrolling: boolean) => void
  /** Listeners for the root. */
  rootListeners: Record<string, (event: never) => void>
} {
  const isStarted = shallowRef(false)
  const isPlaying = computed(() => isStarted.value && options.duration() > 0)
  const isHovered = shallowRef(false)
  const isScrolling = shallowRef(false)
  const isHidden = shallowRef(false)
  const isOutOfView = shallowRef(false)
  const isWaiting = computed(
    () =>
      isHovered.value ||
      isScrolling.value ||
      isHidden.value ||
      isOutOfView.value,
  )
  /** The autoplay button is being pressed, which can focus it. */
  let isPressing = false
  let timer: ReturnType<typeof setTimeout> | undefined

  function stop(): void {
    isStarted.value = false
  }

  function toggle(): void {
    isPressing = false
    if (isPlaying.value) {
      stop()
      return
    }
    if (options.isAtEnd()) options.restart()
    isStarted.value = true
  }

  watch(
    () =>
      [
        isPlaying.value && !isWaiting.value,
        options.duration(),
        options.current(),
      ] as const,
    ([isRunning, duration]) => {
      clearTimeout(timer)
      if (!isRunning) return
      const run = (): void => {
        // A parent that ignores the change gets another one.
        timer = setTimeout(run, duration)
        if (options.isAtEnd()) stop()
        else options.advance()
      }
      timer = setTimeout(run, duration)
    },
    { flush: 'post' },
  )

  // Nothing is left to play. After the DOM update, when a parent has answered.
  watch(
    () => isPlaying.value && options.isAtEnd(),
    (isDone) => {
      if (isDone) stop()
    },
    { flush: 'post' },
  )

  function handleVisibility(): void {
    isHidden.value = document.visibilityState === 'hidden'
  }

  function handleMotionChange(): void {
    if (prefersReducedMotion()) stop()
  }

  let observer: IntersectionObserver | undefined
  let motionQuery: MediaQueryList | undefined

  onMounted(() => {
    handleVisibility()
    document.addEventListener('visibilitychange', handleVisibility)
    if (typeof window.matchMedia === 'function') {
      motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      motionQuery.addEventListener('change', handleMotionChange)
    }
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver((entries) => {
        isOutOfView.value = !entries.at(-1)?.isIntersecting
      })
    }
    watch(
      options.root,
      (element, _previous, onCleanup) => {
        if (!element) return
        observer?.observe(element)
        onCleanup(() => {
          observer?.unobserve(element)
          isHovered.value = isOutOfView.value = false
        })
      },
      { immediate: true, flush: 'post' },
    )
    // Also when the app turns it on later.
    watch(
      () => options.duration() > 0,
      (isOn) => {
        isStarted.value =
          isOn &&
          !prefersReducedMotion() &&
          !options.root.value?.contains(document.activeElement)
      },
      { immediate: true },
    )
  })

  onBeforeUnmount(() => {
    clearTimeout(timer)
    observer?.disconnect()
    document.removeEventListener('visibilitychange', handleVisibility)
    motionQuery?.removeEventListener('change', handleMotionChange)
  })

  return {
    isPlaying,
    toggle,
    stop,
    setScrolling(value) {
      isScrolling.value = value
    },
    rootListeners: {
      pointerenter: () => {
        isHovered.value = true
      },
      pointerleave: () => {
        isHovered.value = false
      },
      pointerdown: (event: PointerEvent) => {
        isPressing = Boolean(
          options.playButton.value?.contains(event.target as Node),
        )
      },
      keydown: () => {
        isPressing = false
      },
      focusin: ({ target }: FocusEvent) => {
        const element = target as Element
        if (isPressing && element === options.playButton.value) return
        if (
          isInSlide(options.viewport.value, element) ||
          element.matches(':focus-visible')
        ) {
          stop()
        }
      },
    },
  }
}
