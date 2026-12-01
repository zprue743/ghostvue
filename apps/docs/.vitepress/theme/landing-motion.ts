import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'

/** The rail and the split-flap display share the page's section order. */
export const landingSections = [
  { id: 'hero', label: 'Overview' },
  { id: 'layers', label: 'Headless or themed' },
  { id: 'progression', label: 'Escape hatches' },
  { id: 'theming', label: 'Theming' },
  { id: 'components', label: 'Components' },
  { id: 'tooling', label: 'Agents and tooling' },
  { id: 'get-started', label: 'Get started' },
] as const

export type LandingSectionId = (typeof landingSections)[number]['id']

export function landingSectionNumber(index: number): string {
  return String(index + 1).padStart(2, '0')
}

/**
 * The hero and section number can animate after mount when the reader allows
 * motion. Section content stays visible in both modes, including during SSR.
 */
export type LandingMotionMode = 'static' | 'hero'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** Motion mode for a reduced-motion preference. */
export function resolveLandingMotionMode(
  prefersReducedMotion: boolean,
): LandingMotionMode {
  return prefersReducedMotion ? 'static' : 'hero'
}

export interface LandingMotionState {
  /** See {@link LandingMotionMode}. Stays `static` on the server. */
  motionMode: Ref<LandingMotionMode>
}

/**
 * Chooses the landing motion mode after mount and follows reduced-motion
 * changes for the rest of the visit, including during a replay or a flip.
 */
export function useLandingMotion(): LandingMotionState {
  const motionMode = ref<LandingMotionMode>('static')

  let motionQuery: MediaQueryList | undefined

  function syncMotionMode(): void {
    motionMode.value = resolveLandingMotionMode(motionQuery?.matches ?? true)
  }

  onMounted(() => {
    motionQuery = window.matchMedia(REDUCED_MOTION_QUERY)
    motionQuery.addEventListener('change', syncMotionMode)
    syncMotionMode()
  })

  onBeforeUnmount(() => {
    motionQuery?.removeEventListener('change', syncMotionMode)
  })

  return { motionMode }
}

/**
 * Where each section's marker sits on the rail, as a fraction of the page's
 * scroll range (0 at the top, 1 at the end). It is the same scale the
 * browser scrollbar uses, so the rail ghost, which rides
 * `--ghost-scroll-spy-progress`, reaches a marker exactly when a fragment
 * link to that section has scrolled the page there.
 *
 * `targets` are the scroll positions a fragment link lands on. A section
 * that cannot be scrolled to the top (the last ones on a short page) pins at
 * 1. A page with no scroll range falls back to even spacing, as does the
 * server render, where nothing has been measured.
 */
export function resolveLandingMarkerPositions(
  targets: readonly number[],
  scrollRange: number,
): number[] {
  if (!(scrollRange > 0)) return evenMarkerPositions(targets.length)
  return targets.map((target) => Math.min(1, Math.max(0, target / scrollRange)))
}

/** Evenly spaced positions for `count` markers, first at 0 and last at 1. */
export function evenMarkerPositions(count: number): number[] {
  if (count <= 1) return Array.from({ length: count }, () => 0)
  return Array.from({ length: count }, (_, index) => index / (count - 1))
}

/**
 * Fallback for engines without CSS scroll-driven animations. Writes
 * `data-landing-fade="out"` on each section that has left the middle band
 * of the viewport, and `in` once it is back, and `landing-page.css` fades
 * the section's content between the two. Engines with `animation-timeline`
 * leave the attribute unset and fade by scroll position instead.
 *
 * Sections start with no attribute, so content is visible until an
 * observer has measured it, and nothing is written in `static` mode.
 */
export function useLandingSectionFades(
  root: Ref<HTMLElement | null>,
  motionMode: Ref<LandingMotionMode>,
): void {
  let observer: IntersectionObserver | undefined
  let stopWatch: (() => void) | undefined

  function stop(): void {
    observer?.disconnect()
    observer = undefined
    for (const section of sections())
      section.removeAttribute('data-landing-fade')
  }

  function sections(): HTMLElement[] {
    return Array.from(
      root.value?.querySelectorAll<HTMLElement>('.ghost-landing__section') ??
        [],
    )
  }

  function sync(): void {
    stop()
    if (
      motionMode.value === 'static' ||
      typeof IntersectionObserver === 'undefined' ||
      supportsScrollTimelines()
    ) {
      return
    }
    // The band matches the scroll-driven ranges in `landing-page.css`:
    // content in the middle fifth of the viewport is never faded.
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.setAttribute(
            'data-landing-fade',
            entry.isIntersecting ? 'in' : 'out',
          )
        }
      },
      { rootMargin: '-40% 0px -40% 0px' },
    )
    for (const section of sections()) observer.observe(section)
  }

  onMounted(() => {
    sync()
    stopWatch = watch(motionMode, sync)
  })

  onBeforeUnmount(() => {
    stopWatch?.()
    observer?.disconnect()
  })
}

function supportsScrollTimelines(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: view()')
  )
}
