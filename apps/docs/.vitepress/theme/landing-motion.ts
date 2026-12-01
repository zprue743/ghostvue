import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/**
 * Ordered landing sections. The motion fallback observes each one by id, so
 * every section the page renders must be listed here.
 */
export const landingSections = [
  { id: 'hero' },
  { id: 'layers' },
  { id: 'progression' },
  { id: 'theming' },
  { id: 'components' },
  { id: 'tooling' },
  { id: 'get-started' },
] as const

/** Where a section sits relative to the viewport band that counts as "in view". */
export type LandingSectionPhase = 'before' | 'active' | 'after'

/**
 * How section motion is driven. `static` is the server render, reduced
 * motion, and every case where nothing should be hidden. `timeline` means CSS
 * scroll-driven animations own the motion. `observer` is the
 * IntersectionObserver fallback for engines without `animation-timeline`.
 */
export type LandingMotionMode = 'static' | 'timeline' | 'observer'

/**
 * Fallback phase for one observed section. A section that is not intersecting
 * the observed band is either still below it (intro pending) or already above
 * it (outro played), which is what lets the motion reverse on the way back.
 */
export function resolveSectionPhase(
  isIntersecting: boolean,
  sectionTop: number,
  bandTop: number,
): LandingSectionPhase {
  if (isIntersecting) return 'active'
  return sectionTop > bandTop ? 'before' : 'after'
}

function supportsViewTimeline(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: view()')
  )
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** Shrinks the observed band so a section must be well inside to count. */
const OBSERVER_ROOT_MARGIN = '-18% 0px -18% 0px'

export interface LandingScrollState {
  /** See {@link LandingMotionMode}. Stays `static` on the server. */
  motionMode: Ref<LandingMotionMode>
}

/**
 * Chooses how landing section intro/outro runs: CSS view timelines when
 * supported, otherwise `IntersectionObserver`, or `static` for reduced motion.
 */
export function useLandingScroll(): LandingScrollState {
  const motionMode = ref<LandingMotionMode>('static')

  let observer: IntersectionObserver | undefined
  let motionQuery: MediaQueryList | undefined

  function sectionElements(): HTMLElement[] {
    return landingSections
      .map((section) => document.getElementById(section.id))
      .filter((element): element is HTMLElement => element !== null)
  }

  function stopObserver(): void {
    observer?.disconnect()
    observer = undefined
    for (const element of sectionElements()) {
      element.removeAttribute('data-landing-phase')
    }
  }

  function startObserver(): void {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const bandTop = entry.rootBounds?.top ?? 0
          entry.target.setAttribute(
            'data-landing-phase',
            resolveSectionPhase(
              entry.isIntersecting,
              entry.boundingClientRect.top,
              bandTop,
            ),
          )
        }
      },
      { rootMargin: OBSERVER_ROOT_MARGIN },
    )
    for (const element of sectionElements()) observer.observe(element)
  }

  function syncMotionMode(): void {
    stopObserver()
    if (motionQuery?.matches) {
      motionMode.value = 'static'
    } else if (supportsViewTimeline()) {
      motionMode.value = 'timeline'
    } else if (typeof IntersectionObserver === 'function') {
      motionMode.value = 'observer'
      startObserver()
    } else {
      motionMode.value = 'static'
    }
  }

  onMounted(() => {
    motionQuery = window.matchMedia(REDUCED_MOTION_QUERY)
    motionQuery.addEventListener('change', syncMotionMode)
    syncMotionMode()
  })

  onBeforeUnmount(() => {
    motionQuery?.removeEventListener('change', syncMotionMode)
    stopObserver()
  })

  return { motionMode }
}
