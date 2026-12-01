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
  let frame = 0

  function scheduleSync(): void {
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0
        sync()
      })
    }
  }

  function stop(): void {
    window.removeEventListener('resize', scheduleSync)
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
    // The band is in pixels, so it is rebuilt when the viewport resizes.
    window.addEventListener('resize', scheduleSync, { passive: true })
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.setAttribute(
            'data-landing-fade',
            entry.isIntersecting ? 'in' : 'out',
          )
        }
      },
      {
        rootMargin: landingFadeRootMargin(window.innerHeight, readNavHeight()),
      },
    )
    for (const section of sections()) observer.observe(section)
  }

  onMounted(() => {
    sync()
    stopWatch = watch(motionMode, sync)
  })

  onBeforeUnmount(() => {
    stopWatch?.()
    if (frame) cancelAnimationFrame(frame)
    window.removeEventListener('resize', scheduleSync)
    observer?.disconnect()
  })
}

/**
 * `rootMargin` for the fallback's reading band: the middle fifth of the
 * visible area below the fixed nav, the same band the scroll-driven ranges
 * in `landing-page.css` keep fully shown. Pixels rather than percentages,
 * so the band does not depend on how an engine resolves vertical
 * percentages, and so the nav is left out as the view timeline's inset is.
 */
export function landingFadeRootMargin(
  viewportHeight: number,
  navHeight: number,
): string {
  const visible = Math.max(0, viewportHeight - navHeight)
  const edge = Math.floor(visible * 0.4)
  return `-${String(navHeight + edge)}px 0px -${String(edge)}px 0px`
}

function readNavHeight(): number {
  const value = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(
      '--vp-nav-height',
    ),
  )
  return Number.isFinite(value) ? value : 64
}

function supportsScrollTimelines(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: view()')
  )
}
