import type { InputHTMLAttributes, MaybeRefOrGetter } from 'vue'

/**
 * Options forwarded to `Intl.NumberFormat`.
 *
 * Round-trip formatting and parsing is supported for `notation: 'standard'`
 * (the default) across `style: 'decimal' | 'currency' | 'percent' | 'unit'`,
 * including `currencySign: 'accounting'`, `signDisplay`, `useGrouping`, and
 * locale or `numberingSystem` digits.
 */
export type GhostNumberInputFormatOptions = Intl.NumberFormatOptions

/** Built-in names of a {@link GhostNumberInput}. */
export interface GhostNumberInputMessages {
  /**
   * Accessible name of the button that lowers the value.
   * @default 'Decrease'
   */
  decrement: string
  /**
   * Accessible name of the button that raises the value.
   * @default 'Increase'
   */
  increment: string
}

/** What a commit does with a typed number beyond `min` or `max`. */
export type GhostNumberInputOutOfRange = 'clamp' | 'keep'

/**
 * Unstyled {@link GhostNumberInput} props. Native attributes fall through to the
 * spinbutton. `name` and `form` route to a hidden submit control; id and aria
 * stay on the visible field. `value` is omitted so the model is
 * `modelValue` / `defaultValue`.
 */
export interface GhostNumberInputProps extends /* @vue-ignore */ Omit<
  InputHTMLAttributes,
  'value' | 'type' | 'role'
> {
  /**
   * Controlled value. Omit for uncontrolled mode. `null` is an empty field.
   */
  modelValue?: number | null

  /**
   * Initial uncontrolled value and form-reset seed.
   * @default null
   */
  defaultValue?: number | null

  /** Inclusive minimum. Sets `aria-valuemin` when defined. */
  min?: number

  /** Inclusive maximum. Sets `aria-valuemax` when defined. */
  max?: number

  /**
   * Step for buttons and keyboard.
   * @default 1
   */
  step?: number

  /**
   * What leaving the field or Enter does with a typed number beyond `min` or
   * `max`. `clamp` commits the nearest bound. `keep` commits the number as
   * typed, so that a schema or `invalid` can explain it.
   * @default 'clamp'
   */
  outOfRange?: GhostNumberInputOutOfRange

  /**
   * `Intl.NumberFormat` locale. When not set, the nearest `GhostConfigProvider`
   * decides, then the runtime default.
   */
  locale?: string | undefined

  /** `Intl.NumberFormat` options. @default {} */
  formatOptions?: GhostNumberInputFormatOptions

  /** @default false */
  disabled?: boolean

  /** @default false */
  readonly?: boolean

  /** @default false */
  invalid?: boolean

  /** @default false */
  required?: boolean

  /**
   * Built-in names. Members you leave out come from the nearest
   * `GhostConfigProvider`, then keep their defaults.
   */
  messages?: Partial<GhostNumberInputMessages> | undefined

  /** Accessible name for the decrement button. Wins over `messages.decrement`. */
  decrementLabel?: string | undefined

  /** Accessible name for the increment button. Wins over `messages.increment`. */
  incrementLabel?: string | undefined
}

export interface UseGhostNumberInputOptions {
  modelValue?: MaybeRefOrGetter<number | null | undefined>
  defaultValue?: MaybeRefOrGetter<number | null | undefined>
  min?: MaybeRefOrGetter<number | undefined>
  max?: MaybeRefOrGetter<number | undefined>
  step?: MaybeRefOrGetter<number | undefined>
  outOfRange?: MaybeRefOrGetter<GhostNumberInputOutOfRange | undefined>
  locale?: MaybeRefOrGetter<string | undefined>
  formatOptions?: MaybeRefOrGetter<GhostNumberInputFormatOptions | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  readonly?: MaybeRefOrGetter<boolean | undefined>
  invalid?: MaybeRefOrGetter<boolean | undefined>
  required?: MaybeRefOrGetter<boolean | undefined>
  decrementLabel?: MaybeRefOrGetter<string | undefined>
  incrementLabel?: MaybeRefOrGetter<string | undefined>
  /** Spinbutton input for reset reconciliation and display sync. */
  element?: MaybeRefOrGetter<HTMLInputElement | null | undefined>
  /** Hidden input that carries the machine `name` / submit value. */
  formInput?: MaybeRefOrGetter<HTMLInputElement | null | undefined>
  /** Name the value is submitted under in a form. */
  name?: MaybeRefOrGetter<string | undefined>
  /** Id of a form the control belongs to when it is not inside it. */
  form?: MaybeRefOrGetter<string | undefined>
  /** Called with the new value. */
  onChange?: (value: number | null) => void
}

/** Methods available from a template ref to {@link GhostNumberInput}. */
export interface GhostNumberInputExposed {
  readonly element: HTMLInputElement | null
  focus(options?: FocusOptions): void
  blur(): void
  increment(): void
  decrement(): void
}
