import type { FieldsetHTMLAttributes } from 'vue'

/**
 * Unstyled {@link GhostFieldset} props. Native fieldset attributes fall
 * through. `name` is not rendered: it is the group's path in a `GhostForm`.
 */
export interface GhostFieldsetProps extends /* @vue-ignore */ Omit<
  FieldsetHTMLAttributes,
  'id' | 'name'
> {
  /** ID of the fieldset and base for its message IDs. Generated when omitted. */
  id?: string | undefined
  /** Dot path of the group in an ancestor `GhostForm`, such as `billing`. */
  name?: string | undefined
  /**
   * Disables every native control in the group.
   * @default false
   */
  disabled?: boolean
  /**
   * `true` marks the group invalid and `false` hides its form errors. Omit it
   * to follow the form.
   */
  invalid?: boolean | undefined
}

/** Default slot props of {@link GhostFieldset}. */
export interface GhostFieldsetSlotProps {
  invalid: boolean
  /** First form error of the group. */
  error: string | undefined
  /** All form errors of the group. */
  errors: readonly string[]
}

/** Slot props of `error` on {@link GhostFieldset}. */
export interface GhostFieldsetErrorSlotProps {
  /** First form error of the group. */
  message: string | undefined
  /** All form errors of the group. */
  errors: readonly string[]
}

/** Template ref contract of {@link GhostFieldset}. */
export interface GhostFieldsetExposed {
  /** Fieldset after mount; null before mount. */
  readonly element: HTMLFieldSetElement | null
}
