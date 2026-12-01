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
 * The blocks the fallback fades: each direct child of a section's content
 * wrapper (a header, a panel, a column), as in `landing-page.css`. Hero
 * blocks are left out: they are on screen at load, and the fallback cannot
 * tell a block that has not arrived yet from one that has already left.
 */
export const LANDING_FADE_BLOCKS =
  '.ghost-landing__section:not(.ghost-landing__section--hero) > .ghost-landing__inner > *'

/**
 * Fallback for engines without CSS scroll-driven animations. Writes
 * `data-landing-fade="out"` on each content block that is outside the
 * reading band, and `in` once it is inside, and `landing-page.css` fades the
 * block between the two. Engines with `animation-timeline` leave the
 * attribute unset and fade by scroll position instead.
 *
 * Blocks start with no attribute, so content is visible until an observer
 * has measured it, and nothing is written in `static` mode.
 */
export function useLandingSectionFades(
  root: Ref<HTMLElement | null>,
  motionMode: Ref<LandingMotionMode>,
): void {
  let observer: IntersectionObserver | undefined
  let stopWatch: (() => void) | undefined
  let frame = 0

  function blocks(): HTMLElement[] {
    return Array.from(
      root.value?.querySelectorAll<HTMLElement>(LANDING_FADE_BLOCKS) ?? [],
    )
  }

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
    for (const block of blocks()) block.removeAttribute('data-landing-fade')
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
    for (const block of blocks()) observer.observe(block)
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
 * `rootMargin` for the fallback's reading band: the visible area below the
 * fixed nav without its top and bottom 30%, the same edges over which the
 * scroll-driven fades in `landing-page.css` run. Pixels rather than
 * percentages, so the band does not depend on how an engine resolves
 * vertical percentages.
 */
export function landingFadeRootMargin(
  viewportHeight: number,
  navHeight: number,
): string {
  const visible = Math.max(0, viewportHeight - navHeight)
  const edge = Math.floor(visible * 0.3)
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

/**
 * How far the rail ghost has travelled, 0 at the first ring and 1 at the
 * last. Ring `i` stands for the scroll position a link to section `i` lands
 * on (`targets[i]`), so after a rail click the ghost rests exactly on that
 * section's ring, and between two landings it moves in proportion to the
 * scroll. A section the page cannot scroll all the way to (the last ones on
 * a short page) lands at the end of the scroll range instead.
 */
export function resolveLandingRailProgress(
  targets: readonly number[],
  scrollTop: number,
  scrollRange: number,
): number {
  const last = targets.length - 1
  if (last < 1 || !(scrollRange > 0)) return 0
  const stops: number[] = []
  for (const [index, target] of targets.entries()) {
    const clamped = index === 0 ? 0 : Math.min(scrollRange, Math.max(0, target))
    stops.push(Math.max(clamped, stops[index - 1] ?? 0))
  }
  const y = Math.min(scrollRange, Math.max(0, scrollTop))
  let segment = 0
  while (segment < last && y >= (stops[segment + 1] ?? Infinity)) segment += 1
  if (segment >= last) return 1
  const start = stops[segment] ?? 0
  const span = (stops[segment + 1] ?? start) - start
  const within = span > 0 ? (y - start) / span : 1
  return (segment + Math.min(1, Math.max(0, within))) / last
}
