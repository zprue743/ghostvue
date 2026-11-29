import type { ComputedRef, InjectionKey } from 'vue'

/** Props for {@link GhostTooltipProvider}. */
export interface GhostTooltipProviderProps {
  /**
   * Default open delay for descendant {@link GhostTooltip} roots that omit
   * their own `delayDuration`.
   * @default 700
   */
  delayDuration?: number
  /**
   * Milliseconds after a descendant tooltip closes during which the next
   * pointer-driven show may skip the open delay.
   * @default 300
   */
  skipDelayDuration?: number
}

/** Injection context shared by {@link GhostTooltipProvider} descendants. */
export interface GhostTooltipProviderContext {
  /** Provider default `delayDuration`. */
  delayDuration: ComputedRef<number>
  /** Provider `skipDelayDuration` window. */
  skipDelayDuration: ComputedRef<number>
  /**
   * Resolves the open delay for one tooltip instance.
   *
   * @param tooltipDelay - Per-root `delayDuration`, or `undefined` to inherit
   *   the provider default.
   * @param viaPointer - When `false`, skip-delay is never applied so keyboard
   *   focus timing stays per-root.
   */
  resolveOpenDelay: (
    tooltipDelay: number | undefined,
    viaPointer: boolean,
  ) => number
  /**
   * Called when a descendant tooltip transitions to open.
   *
   * @param dismiss - Hides that tooltip immediately. The provider calls it
   *   when a different descendant opens, so only one tooltip in the group is
   *   visible at a time.
   */
  onTooltipDidOpen: (dismiss?: () => void) => void
  /**
   * Called when a descendant tooltip transitions to closed.
   *
   * @param dismiss - The same callback passed to `onTooltipDidOpen`, so the
   *   provider stops tracking that tooltip.
   */
  onTooltipDidClose: (dismiss?: () => void) => void
}

export const ghostTooltipProviderContextKey: InjectionKey<GhostTooltipProviderContext> =
  Symbol('ghost-tooltip-provider')
