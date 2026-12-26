import type { InputHTMLAttributes, MaybeRefOrGetter } from 'vue'

import type { UseGhostInputOptions } from './ghost-input'

/** Which characters a code can hold: `0-9`, or also `A-Z` and `a-z`. */
export type GhostPinInputCharacters = 'numeric' | 'alphanumeric'

/**
 * Unstyled {@link GhostPinInput} props. Native input attributes other than
 * `class` and `style` fall through to the `<input>`. `type`, `pattern`,
 * `minlength` and `maxlength` are omitted because the component owns them.
 */
export interface GhostPinInputProps extends /* @vue-ignore */ Omit<
  InputHTMLAttributes,
  'type' | 'value' | 'pattern' | 'minlength' | 'maxlength'
> {
  /** Controlled value. `''` is empty. Omit for uncontrolled mode. */
  modelValue?: string
  /**
   * Initial uncontrolled value and form-reset seed.
   * @default ''
   */
  defaultValue?: string
  /**
   * Number of characters, an integer from 1 to 12.
   * @default 6
   */
  length?: number
  /**
   * Allowed characters. Case is kept.
   * @default 'numeric'
   */
  characters?: GhostPinInputCharacters
  /**
   * Hides the characters. For a PIN the person knows, not for a code sent to
   * them.
   * @default false
   */
  mask?: boolean
  /**
   * Prevents editing and focus, and omits the field from submit.
   * @default false
   */
  disabled?: boolean
  /**
   * Prevents editing while remaining focusable and submitted.
   * @default false
   */
  readonly?: boolean
  /**
   * Consumer-owned validity. Sets `aria-invalid` on the input.
   * @default false
   */
  invalid?: boolean
  /**
   * Native required constraint.
   * @default false
   */
  required?: boolean
}

/** Options for {@link useGhostPinInput}. */
export interface UseGhostPinInputOptions extends Omit<
  UseGhostInputOptions,
  'type'
> {
  length?: MaybeRefOrGetter<number | undefined>
  characters?: MaybeRefOrGetter<GhostPinInputCharacters | undefined>
  mask?: MaybeRefOrGetter<boolean | undefined>
  /** The person's edit made the code full. Runs right after `onChange`. */
  onComplete?: (value: string) => void
}

/** What one cell draws. Slot props of `cell` on {@link GhostPinInput}. */
export interface GhostPinInputCell {
  index: number
  /** The character, `•` with `mask`, or `''` in an empty cell. */
  character: string
  filled: boolean
  /** The next character goes here. Never true while the input has no focus. */
  active: boolean
}

/** Methods and state available from a template ref to {@link GhostPinInput}. */
export interface GhostPinInputExposed {
  /** The native input after mount, or `null` before mount. */
  readonly element: HTMLInputElement | null
  /** Focuses the input, with the first empty cell active. */
  focus(options?: FocusOptions): void
  /** Removes focus from the native input when it is mounted. */
  blur(): void
  /** Empties the value, emits, and focuses the input. */
  clear(): void
}
