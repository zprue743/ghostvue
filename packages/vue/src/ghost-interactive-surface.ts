import type { MaybeRefOrGetter } from 'vue'

/** Combine any accents with one showcase (first one wins). */
export type InteractiveEffect =
  | 'spotlight'
  | 'edge-light'
  | 'tilt'
  | 'magnetic'
  | 'holographic'
  | 'x-ray'
  | 'deep-space'

export type InteractiveSurfaceState = 'off' | 'idle' | 'tracking'

export type InteractiveSurfaceElement = 'div' | 'article' | 'section' | 'aside'

/** Whether the artwork shows while no pointer is over the surface. */
export type InteractiveSurfaceRest = 'hidden' | 'visible'

/**
 * Attribute that carries off/idle/tracking. Dedicated surfaces use
 * `data-state`. Hosts that already own `data-state` (themed GhostButton) use
 * `data-interactive-state` so loading/disabled are not overwritten.
 */
export type InteractiveStateAttribute = 'data-state' | 'data-interactive-state'

/** Props for the unstyled {@link GhostInteractiveSurface} component. */
export interface GhostInteractiveSurfaceProps {
  /**
   * Root tag. Default `div`.
   * @default 'div'
   */
  as?: InteractiveSurfaceElement
  /**
   * Combine accents with at most one showcase. An empty list disables tracking.
   * @default ['spotlight']
   */
  effects?: readonly InteractiveEffect[]
  /**
   * `visible` shows the artwork, still, while no pointer is over the surface,
   * also on touch screens and with reduced motion.
   * @default 'hidden'
   */
  rest?: InteractiveSurfaceRest
}

/** Options for {@link useGhostInteractiveSurface}. `as` is a render concern. */
export interface UseGhostInteractiveSurfaceOptions {
  /** Recipes advertised on `data-interactive`. Default `['spotlight']`. */
  effects?: MaybeRefOrGetter<readonly InteractiveEffect[] | undefined>
  /**
   * Where to write off/idle/tracking. Default `data-state`.
   * @default 'data-state'
   */
  stateAttribute?: MaybeRefOrGetter<InteractiveStateAttribute | undefined>
}

/** Methods available from a template ref to {@link GhostInteractiveSurface}. */
export interface GhostInteractiveSurfaceExposed {
  /** The root element after mount, or `null` before mount. */
  readonly element: HTMLElement | null
}
