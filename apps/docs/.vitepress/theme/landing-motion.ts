import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/**
 * Whether the landing page's one motion moment may play. `static` is the
 * server render, reduced motion, and every case where nothing should move.
 * `hero` lets the hero logo play its load sequence (`LandingHeroMark`).
 *
 * The rest of the page has no motion mode on purpose: sections are always in
 * their final state, so a reader (or a full-page capture) never meets content
 * that is still waiting to appear or has faded out behind them.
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
 * changes for the rest of the visit. Turning reduced motion on stops the hero
 * sequence at once. The sequence itself still plays only once per load:
 * `LandingHeroMark` keys it to an attribute whose CSS animations do not
 * repeat, so scrolling back to the hero never replays it.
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
