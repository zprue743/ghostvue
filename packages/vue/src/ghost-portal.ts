import type { InjectionKey } from 'vue'

/** Target CSS selector, DOM element, or `null` when unavailable. */
export type GhostPortalTarget = string | Element | null

/** Props for the {@link GhostPortal} component. */
export interface GhostPortalProps {
  /**
   * Target CSS selector or DOM element to teleport children into.
   * When not set, the nearest `GhostConfigProvider` decides, then `'body'`.
   */
  to?: GhostPortalTarget | undefined
  /**
   * Render slot content inline instead of teleporting.
   * @default false
   */
  disabled?: boolean
  /**
   * Defer target lookup until after the current mount or update cycle so
   * targets rendered later in the same tree can be found.
   * @default false
   */
  defer?: boolean
}

/**
 * Whether the nearest containing portal has no move pending, its own or from a
 * portal around it. Nested portals wait for this to stack above it. Internal.
 */
export const ghostPortalSettledKey: InjectionKey<{
  readonly value: boolean
}> = Symbol('ghostPortalSettled')

/**
 * Filled in by the portal a dialog part renders. `raise` moves that portal to
 * the end of its target, above every overlay that is open. Call it only while
 * the portal's slot renders nothing. Internal.
 */
export interface GhostPortalRaiser {
  raise?: () => void
}

export const ghostPortalRaiseKey: InjectionKey<GhostPortalRaiser | undefined> =
  Symbol('ghostPortalRaise')
