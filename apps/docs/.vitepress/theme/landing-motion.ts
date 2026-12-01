import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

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
