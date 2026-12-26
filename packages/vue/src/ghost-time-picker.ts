import type { Time } from '@internationalized/date'
import type {
  ComputedRef,
  InjectionKey,
  MaybeRefOrGetter,
  Ref,
  WritableComputedRef,
} from 'vue'

import type { GhostFieldErrorBridge } from './control-error-bridge'
import type {
  GhostComboboxFlipOptions,
  GhostComboboxOffsetOptions,
  GhostComboboxPlacement,
  GhostComboboxShiftOptions,
  GhostComboboxStrategy,
} from './ghost-combobox'
import type { GhostPortalTarget } from './ghost-portal'

/** Committed value: a time of day, or `null` when empty. */
export type GhostTimePickerValue = Time | null

/** 12-hour or 24-hour text. */
export type GhostTimePickerHourCycle = 'h12' | 'h23'

/** Stable machine-readable error codes. */
export type GhostTimePickerErrorCode =
  | 'parse'
  | 'day-period'
  | 'out-of-range'
  | 'step'
  | 'unavailable'
  | 'uncommitted'
  | 'required'
  | 'external-invalid'
  | 'configuration'

/** One validation error with its text. */
export interface GhostTimePickerError {
  code: GhostTimePickerErrorCode
  message: string
}

/** Built-in text. Times in arguments are written in the picker's locale. */
export interface GhostTimePickerMessages {
  /**
   * Accessible name of the trigger.
   * @default 'Choose a time'
   */
  trigger: string
  /**
   * Accessible name of the list.
   * @default 'Times'
   */
  list: string
  /**
   * The text is not a time.
   * @default (example) => `Enter a time like ${example}.`
   */
  parse: (example: string) => string
  /**
   * A 12-hour time that could be in the morning or in the afternoon.
   * @default 'Add AM or PM.'
   */
  dayPeriod: string
  /**
   * The time is before `minValue` or after `maxValue`. A bound that is not
   * set is `undefined`.
   * @default (min, max) => `Choose a time from ${min} to ${max}.`
   */
  outOfRange: (min: string | undefined, max: string | undefined) => string
  /**
   * The time is between two steps.
   * @default (minutes, example) => `Choose a time in steps of ${minutes} minutes, like ${example}.`
   */
  step: (minutes: number, example: string) => string
  /**
   * `isTimeDisabled` returned `true`.
   * @default 'This time is not available.'
   */
  unavailable: string
  /**
   * An empty required picker.
   * @default 'Enter a time.'
   */
  required: string
  /**
   * The `invalid` prop is set.
   * @default 'Check this time.'
   */
  externalInvalid: string
  /**
   * The form was submitted before the text was committed.
   * @default 'Confirm this time.'
   */
  uncommitted: string
}

/** Props for the renderless {@link GhostTimePicker} root. */
export interface GhostTimePickerProps {
  /** Controlled value. `undefined` is uncontrolled, `null` is empty. */
  modelValue?: GhostTimePickerValue | undefined
  /**
   * Initial uncontrolled value and form-reset target.
   * @default null
   */
  defaultValue?: GhostTimePickerValue
  /** Controlled list visibility. */
  open?: boolean | undefined
  /**
   * Initial uncontrolled list visibility.
   * @default false
   */
  defaultOpen?: boolean
  /** Earliest time, inclusive. */
  minValue?: Time | undefined
  /**
   * Latest time, inclusive. Earlier than `minValue` means the range runs
   * through midnight.
   */
  maxValue?: Time | undefined
  /**
   * Allowed minutes between values, counted from `minValue`, or from midnight.
   * A whole number from 1 to 720.
   * @default 1
   */
  step?: number
  /**
   * Minutes between times in the list. Rounded up to a multiple of `step`, and
   * at least 5.
   * @default 30
   */
  listStep?: number
  /** Marks single times unavailable. Synchronous and pure. */
  isTimeDisabled?: ((time: Time) => boolean) | undefined
  /**
   * Text format and accepted AM/PM words. When not set, the nearest
   * `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /** 12-hour or 24-hour text. Omitted, the locale decides. */
  hourCycle?: GhostTimePickerHourCycle | undefined
  /** @default false */
  disabled?: boolean
  /** @default false */
  readonly?: boolean
  /** @default false */
  required?: boolean
  /** @default false */
  invalid?: boolean
  /** Name of the hidden input that submits `HH:mm`. */
  name?: string | undefined
  /** ID of the owner form when it is not an ancestor. */
  form?: string | undefined
  /** Reactive overrides. Omitted entries use the English defaults. */
  messages?: Partial<GhostTimePickerMessages> | undefined
}

/** Default slot props of {@link GhostTimePicker}. */
export interface GhostTimePickerSlotProps {
  /** Committed value. */
  value: GhostTimePickerValue
  /** Whether the list is visible. */
  open: boolean
  /** `true` while text is not committed. */
  pending: boolean
  /** Errors currently shown to the user. */
  errors: GhostTimePickerError[]
  /** Commits `null` when editable. */
  clear: () => void
  /** Requests open. */
  openList: () => void
  /** Requests close. */
  close: () => void
}

/** Props for {@link GhostTimePickerInput}. */
export interface GhostTimePickerInputProps {
  /** Combines with the root (for example from `GhostFieldControl`). */
  disabled?: boolean
  /** Combines with the root (for example from `GhostFieldControl`). */
  invalid?: boolean
  /** Combines with the root (for example from `GhostFieldControl`). */
  required?: boolean
}

/** Props for {@link GhostTimePickerContent}. */
export interface GhostTimePickerContentProps {
  /** @default 'bottom-start' */
  placement?: GhostComboboxPlacement
  /** Distance or axis offsets passed to the floating layer. */
  offset?: GhostComboboxOffsetOptions | boolean | undefined
  /** @default true */
  flip?: boolean | GhostComboboxFlipOptions
  /** @default true */
  shift?: boolean | GhostComboboxShiftOptions
  /** @default 'absolute' */
  strategy?: GhostComboboxStrategy
  /** @default true */
  portal?: boolean
  /** @default 'body' */
  portalTo?: GhostPortalTarget
}

/** One time of the list, and the props of the `option` slot. */
export interface GhostTimePickerOption {
  time: Time
  /** The time in the picker's locale. */
  text: string
  /** Whether it is the committed time. */
  selected: boolean
  /** Whether `isTimeDisabled` excludes it. */
  disabled: boolean
}

/** Template ref contract of the trigger and the content. */
export interface GhostTimePickerPartExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Template ref contract of {@link GhostTimePickerInput}. */
export interface GhostTimePickerInputExposed {
  readonly element: HTMLInputElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Options for {@link useGhostTimePicker}. Mirrors the root props. */
export interface UseGhostTimePickerOptions {
  modelValue?: MaybeRefOrGetter<GhostTimePickerValue | undefined>
  defaultValue?: MaybeRefOrGetter<GhostTimePickerValue | undefined>
  open?: MaybeRefOrGetter<boolean | undefined>
  defaultOpen?: MaybeRefOrGetter<boolean | undefined>
  minValue?: MaybeRefOrGetter<Time | undefined>
  maxValue?: MaybeRefOrGetter<Time | undefined>
  step?: MaybeRefOrGetter<number | undefined>
  listStep?: MaybeRefOrGetter<number | undefined>
  /** A ref or a getter that returns the callback, not the callback itself. */
  isTimeDisabled?:
    | Readonly<Ref<((time: Time) => boolean) | undefined>>
    | (() => ((time: Time) => boolean) | undefined)
  locale?: MaybeRefOrGetter<string | undefined>
  hourCycle?: MaybeRefOrGetter<GhostTimePickerHourCycle | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  readonly?: MaybeRefOrGetter<boolean | undefined>
  required?: MaybeRefOrGetter<boolean | undefined>
  invalid?: MaybeRefOrGetter<boolean | undefined>
  messages?: MaybeRefOrGetter<Partial<GhostTimePickerMessages> | undefined>
  /** Synchronous write. Emit `update:modelValue` here. */
  onValueChange?: (value: GhostTimePickerValue) => void
  /** Synchronous write. Emit `update:open` here. */
  onOpenChange?: (open: boolean) => void
}

/** State and actions returned by {@link useGhostTimePicker}. */
export interface UseGhostTimePickerReturn {
  /** Committed value (controlled prop or internal state). */
  value: WritableComputedRef<GhostTimePickerValue>
  /** Text of the input: the draft, or the committed time. */
  text: ComputedRef<string>
  /** The cycle in use, after the locale has decided. */
  hourCycle: ComputedRef<GhostTimePickerHourCycle>
  messages: ComputedRef<GhostTimePickerMessages>
  /** Requested open state before `disabled` and `readonly` apply. */
  requestedOpen: WritableComputedRef<boolean>
  /** Whether the list is visible. */
  isOpen: ComputedRef<boolean>
  /** The `disabled` option. */
  isDisabled: ComputedRef<boolean>
  /** The `readonly` option. */
  isReadonly: ComputedRef<boolean>
  /** The `required` option. */
  isRequired: ComputedRef<boolean>
  /** `false` while disabled, read-only or misconfigured. */
  canOpen: ComputedRef<boolean>
  /** `true` while text is not committed. */
  pending: ComputedRef<boolean>
  /** Errors shown to the user (after a commit or submit attempt). */
  errors: ComputedRef<GhostTimePickerError[]>
  /** Native custom-validity message (`''` when valid). */
  validityMessage: ComputedRef<string>
  /** Times of the open list. Empty while it is closed. */
  options: ComputedRef<GhostTimePickerOption[]>
  /** The option that **Enter** commits, or `undefined`. */
  highlightedOption: ComputedRef<GhostTimePickerOption | undefined>
  /** The option closest to the text, to scroll to when the list opens. */
  nearestOption: ComputedRef<GhostTimePickerOption | undefined>
  /** Highlights the next (`1`) or previous (`-1`) enabled time. */
  moveHighlight: (direction: 1 | -1) => void
  /** Commits a time of the list and closes it. */
  selectOption: (option: GhostTimePickerOption) => void
  /** Stores raw text without committing it. */
  setDraft: (text: string) => void
  /** Tries to commit the text. Returns `false` when it is rejected. */
  commitText: () => boolean
  /** Restores the committed text and clears the draft's error. */
  revertText: () => void
  /** Marks a submit attempt, so that `required` and `uncommitted` show. */
  markValidationAttempted: () => void
  /** Undoes `markValidationAttempted`. */
  clearValidationAttempted: () => void
  /** Commits `null` when editable. */
  clear: () => void
  openList: () => void
  close: () => void
  /** Restores the initial value after a native form reset. */
  applyFormReset: () => void
}

/** Internal context shared by the parts. */
export interface GhostTimePickerContext extends Omit<
  UseGhostTimePickerReturn,
  'errors'
> {
  errors: ComputedRef<readonly Pick<GhostTimePickerError, 'message'>[]>
  /** Whether **Escape** has text to restore. */
  canRevert: ComputedRef<boolean>
  contentId: ComputedRef<string>
  errorId: ComputedRef<string>
  form: ComputedRef<string | undefined>
  /** Whether a Content part is mounted. */
  hasContent: ComputedRef<boolean>
  /** Adds a Content part; the returned function removes it. */
  registerContent: () => () => void
  inputElement: Ref<HTMLInputElement | null>
  triggerElement: Ref<HTMLElement | null>
  contentElement: Ref<HTMLElement | null>
  /** Increments after each form reset, so the input resyncs its DOM value. */
  resetVersion: Ref<number>
  /** Commits and closes once focus has left every part. */
  handleFocusOut: (event: FocusEvent) => void
  /** Records the `GhostField` around the input, which receives the errors. */
  setHostField: (bridge: GhostFieldErrorBridge | null) => void
  /** Whether the picker's own error description has text to link. */
  describesErrors: ComputedRef<boolean>
}

export const ghostTimePickerContextKey: InjectionKey<GhostTimePickerContext> =
  Symbol('ghost-time-picker')

/** English defaults. Internal to the package. */
export const defaultTimePickerMessages: GhostTimePickerMessages = {
  trigger: 'Choose a time',
  list: 'Times',
  parse: (example) => `Enter a time like ${example}.`,
  dayPeriod: 'Add AM or PM.',
  outOfRange: (min, max) => {
    if (min === undefined) return `Choose a time no later than ${max ?? ''}.`
    if (max === undefined) return `Choose a time no earlier than ${min}.`
    return `Choose a time from ${min} to ${max}.`
  },
  step: (minutes, example) =>
    `Choose a time in steps of ${String(minutes)} minutes, like ${example}.`,
  unavailable: 'This time is not available.',
  required: 'Enter a time.',
  externalInvalid: 'Check this time.',
  uncommitted: 'Confirm this time.',
}
