import type { HTMLAttributes, InjectionKey } from 'vue'

/** Text that {@link GhostTagProps.messages} can replace. */
export interface GhostTagMessages {
  /**
   * Complete accessible name of the remove button. Without it, the name is
   * "Remove" plus the tag's text.
   */
  removeLabel: string
}

/** Props of the unstyled tag. */
export interface GhostTagProps {
  /** Renders the remove button. */
  removable?: boolean
  /**
   * The remove button stays focusable, is announced as unavailable and ignores
   * activation. No effect without `removable`.
   */
  disabled?: boolean
  /** Text overrides. */
  messages?: Partial<GhostTagMessages> | undefined
}

/** Handle returned by a tag's template ref. */
export interface GhostTagExposed {
  /** `<li>` inside a group, else `<span>`. Null while unmounted. */
  readonly element: HTMLElement | null
  /** Focuses the remove button. Does nothing without one. */
  focus(): void
}

/**
 * Props of the tag list. It declares none of its own, and needs `aria-label` or
 * `aria-labelledby`.
 */
export type GhostTagGroupProps = HTMLAttributes

/** Handle returned by a tag group's template ref. */
export interface GhostTagGroupExposed {
  /** The `<ul>`, or null while unmounted. */
  readonly element: HTMLUListElement | null
}

/** What a mounted tag tells its group. */
export interface GhostTagRegistration {
  readonly element: HTMLElement | null
  readonly removeButton: HTMLButtonElement | null
}

export interface GhostTagGroupContext {
  register: (tag: GhostTagRegistration) => void
  /** Call before the tag leaves the DOM, so the group can still find focus. */
  unregister: (tag: GhostTagRegistration) => void
}

export const ghostTagGroupContextKey: InjectionKey<GhostTagGroupContext> =
  Symbol('ghost-tag-group')
