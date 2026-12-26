import type { InputHTMLAttributes, MaybeRefOrGetter } from 'vue'

import type { UseGhostInputOptions } from './ghost-input'

/** Localized text of the button that shows and hides the password. */
export interface GhostPasswordInputMessages {
  /**
   * Accessible name of the button, the same in both states. Give each field
   * its own on a page with more than one, such as "Show new password".
   * @default 'Show password'
   */
  toggle: string
  /**
   * Visible text of the headless button. It must be part of `toggle`.
   * @default 'Show'
   */
  toggleText: string
}

/**
 * Unstyled {@link GhostPasswordInput} props. Native input attributes other
 * than `class` and `style` fall through to the `<input>`. `type` is omitted
 * because the component owns it.
 */
export interface GhostPasswordInputProps extends /* @vue-ignore */ Omit<
  InputHTMLAttributes,
  'type' | 'value'
> {
  /** Controlled value. Omit for uncontrolled mode. */
  modelValue?: string
  /**
   * Initial uncontrolled value and form-reset seed.
   * @default ''
   */
  defaultValue?: string
  /** Controlled visibility of the text. Omit for uncontrolled mode. */
  revealed?: boolean
  /**
   * Initial uncontrolled visibility.
   * @default false
   */
  defaultRevealed?: boolean
  /**
   * Disables the input and the button.
   * @default false
   */
  disabled?: boolean
  /**
   * Prevents editing. The button still works.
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
  /** Reactive overrides. Omitted entries use the English defaults. */
  messages?: Partial<GhostPasswordInputMessages> | undefined
}

/** Options for {@link useGhostPasswordInput}. */
export interface UseGhostPasswordInputOptions extends Omit<
  UseGhostInputOptions,
  'type'
> {
  /** ID of the input, which the button refers to. Generated when omitted. */
  id?: MaybeRefOrGetter<string | undefined>
  revealed?: MaybeRefOrGetter<boolean | undefined>
  defaultRevealed?: MaybeRefOrGetter<boolean | undefined>
  /** Synchronous write. Emit `update:revealed` here. */
  onRevealedChange?: (revealed: boolean) => void
  messages?: MaybeRefOrGetter<Partial<GhostPasswordInputMessages> | undefined>
}

/** Methods and state available from a template ref to {@link GhostPasswordInput}. */
export interface GhostPasswordInputExposed {
  /** The native input after mount, or `null` before mount. */
  readonly element: HTMLInputElement | null
  /** Moves focus to the native input when it is mounted and not disabled. */
  focus(options?: FocusOptions): void
  /** Removes focus from the native input when it is mounted. */
  blur(): void
}

/** English defaults. Internal to the package. */
export const defaultPasswordInputMessages: GhostPasswordInputMessages = {
  toggle: 'Show password',
  toggleText: 'Show',
}
