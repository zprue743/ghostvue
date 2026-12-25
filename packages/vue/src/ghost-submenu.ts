import type { GhostPortalTarget } from './ghost-portal'

/** Open state for a submenu within an active menu. */
export interface GhostSubmenuProps {
  /** Controlled open state. Omit to use the local model. */
  open?: boolean | undefined
  /** Initial state for an uncontrolled submenu. */
  defaultOpen?: boolean
}

/** Properties for a submenu's menu item trigger. */
export interface GhostSubmenuTriggerProps {
  /** Skips the trigger during keyboard navigation and prevents entry. */
  disabled?: boolean
}

/** Placement of a submenu's menu surface in the document. */
export interface GhostSubmenuContentProps {
  /** Teleport the child menu out of the ancestor's DOM subtree. */
  portal?: boolean
  /**
   * Teleport target when `portal` is `true`. When not set, the nearest
   * `GhostConfigProvider` decides, then `'body'`.
   */
  portalTo?: GhostPortalTarget | undefined
}
