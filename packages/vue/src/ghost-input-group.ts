import type { ComputedRef, InjectionKey } from 'vue'

import type { GhostFieldControlSlotProps } from './ghost-field'

/** Declared props of {@link GhostInputGroup}. */
export interface GhostInputGroupProps {
  /** ID of the control, not of the group element. Generated when omitted. */
  id?: string | undefined
  /** Disables the control and the press area around it. */
  disabled?: boolean
  /** Marks the control invalid. Wins over `disabled` in `data-state`. */
  invalid?: boolean
  /** Makes the control required. */
  required?: boolean
}

/**
 * Default slot props of {@link GhostInputGroup}. Bind all of them to the one
 * text control in the group.
 */
export type GhostInputGroupControlProps = Omit<
  GhostFieldControlSlotProps,
  'aria-invalid'
> & {
  /** `true` with `invalid`, otherwise the value set on the group. */
  'aria-invalid'?: boolean | 'grammar' | 'spelling'
}

/** Template ref contract of {@link GhostInputGroup}. */
export interface GhostInputGroupExposed {
  /** Group element after mount; null before mount. */
  readonly element: HTMLElement | null
  /** Focuses the control, not the group element. */
  focus(options?: FocusOptions): void
}

/** Declared props of {@link GhostInputGroupText}. */
export interface GhostInputGroupTextProps {
  /** Hides the text from assistive technology and from the description. */
  decorative?: boolean
}

/** Template ref contract of {@link GhostInputGroupText}. */
export interface GhostInputGroupTextExposed {
  /** Text element after mount; null before mount. */
  readonly element: HTMLElement | null
}

/** One mounted text, as the group sees it. Internal to the package. */
export interface GhostInputGroupTextEntry {
  readonly element: HTMLElement
  /** Undefined while the text is decorative. */
  readonly descriptionId: ComputedRef<string | undefined>
}

/** Group services for its texts. Internal to the package. */
export interface GhostInputGroupContext {
  /** Adds a mounted text and returns the function that removes it. */
  registerText(entry: GhostInputGroupTextEntry): () => void
}

/** Injection key for {@link GhostInputGroupContext}. Internal to the package. */
export const ghostInputGroupContextKey: InjectionKey<GhostInputGroupContext> =
  Symbol('ghost-input-group')
