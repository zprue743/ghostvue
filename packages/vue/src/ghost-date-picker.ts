import type { CalendarDate } from '@internationalized/date'
import type {
  ComputedRef,
  InjectionKey,
  MaybeRefOrGetter,
  Ref,
  WritableComputedRef,
} from 'vue'

import type {
  GhostPopoverFlipOptions,
  GhostPopoverOffsetOptions,
  GhostPopoverPlacement,
  GhostPopoverShiftOptions,
  GhostPopoverStrategy,
} from './ghost-popover'
import type { GhostFieldErrorBridge } from './control-error-bridge'
import type { GhostPortalTarget } from './ghost-portal'

/** Inclusive date range. Equal endpoints are a valid one-day range. */
export interface GhostDatePickerRange {
  start: CalendarDate
  end: CalendarDate
}

/** Committed picker value: a date (single mode), a range, or empty. */
export type GhostDatePickerValue = CalendarDate | GhostDatePickerRange | null

/** Which value a text input edits. */
export type GhostDatePickerPart = 'single' | 'start' | 'end'

/** Selection mode, fixed for the lifetime of a picker instance. */
export type GhostDatePickerSelectionMode = 'single' | 'range'

/**
 * Value emitted by `update:modelValue` for a {@link GhostDatePicker}. It
 * follows `selectionMode`, and is `null` when the picker is cleared. The
 * conditional distributes, so a mode that is only known at runtime gives
 * {@link GhostDatePickerValue}.
 */
export type GhostDatePickerModelValue<
  Mode extends GhostDatePickerSelectionMode = 'single',
> = (Mode extends 'range' ? GhostDatePickerRange : CalendarDate) | null

/** Day of week (Sunday = `0`). */
export type GhostDatePickerWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** Context passed to `parse` and `format`. */
export interface GhostDatePickerTextContext {
  locale: string
  part: GhostDatePickerPart
}

/**
 * Synchronous text parser. Return `null` for invalid nonempty text; empty text
 * never reaches the parser. Must round-trip text produced by `format`.
 */
export type GhostDatePickerParse = (
  text: string,
  context: GhostDatePickerTextContext,
) => CalendarDate | null

/** Synchronous display formatter. Never affects ISO form serialization. */
export type GhostDatePickerFormat = (
  date: CalendarDate,
  context: GhostDatePickerTextContext,
) => string

/** Whole-range business validation. Return an error message or `null`. */
export type GhostDatePickerValidateRange = (
  range: GhostDatePickerRange,
) => string | null

/** Stable machine-readable error codes. */
export type GhostDatePickerErrorCode =
  | 'parse'
  | 'incomplete'
  | 'min'
  | 'max'
  | 'unavailable'
  | 'range-order'
  | 'range-validation'
  | 'required'
  | 'external-invalid'
  | 'configuration'
  | 'uncommitted'

/** One validation error with its default (or localized) message. */
export interface GhostDatePickerError {
  code: GhostDatePickerErrorCode
  part: GhostDatePickerPart | 'range'
  message: string
}

/** Built-in text of a {@link GhostDatePicker} and its parts. */
export interface GhostDatePickerMessages {
  /**
   * Name of the dialog, and of the trigger while no date is chosen.
   * @default 'Choose date'
   */
  chooseDate: string
  /**
   * The same in range mode.
   * @default 'Choose dates'
   */
  chooseDates: string
  /**
   * Name of the trigger once a date is chosen.
   * @default (date) => `Choose date, selected date is ${date}`
   */
  selectedDate: (date: string) => string
  /**
   * Name of the trigger once a range is chosen.
   * @default (start, end) => `Choose dates, selected range is ${start} to ${end}`
   */
  selectedRange: (start: string, end: string) => string
  /**
   * Announcement after the first date of a range.
   * @default 'Choose an end date'
   */
  chooseEndDate: string
  /**
   * Name of the dialog's close button.
   * @default 'Close date picker'
   */
  close: string
  /**
   * Format description linked to every input.
   * @default 'YYYY-MM-DD'
   */
  formatHint: string
  /**
   * The text is not a date.
   * @default (formatHint) => `Enter a valid date (${formatHint})`
   */
  parse: (formatHint: string) => string
  /**
   * The date is before `minValue`.
   * @default (min) => `Choose a date on or after ${min}`
   */
  min: (min: string) => string
  /**
   * The date is after `maxValue`.
   * @default (max) => `Choose a date on or before ${max}`
   */
  max: (max: string) => string
  /**
   * `isDateDisabled` returned `true`.
   * @default 'This date is unavailable'
   */
  unavailable: string
  /**
   * A range has only one of its dates.
   * @default 'Enter both a start date and an end date'
   */
  incomplete: string
  /**
   * A range ends before it starts.
   * @default 'The end date must be on or after the start date'
   */
  rangeOrder: string
  /**
   * An empty required picker.
   * @default 'Enter a date'
   */
  required: string
  /**
   * An empty required picker in range mode.
   * @default 'Enter a date range'
   */
  requiredRange: string
  /**
   * The `invalid` prop is set.
   * @default 'Enter a valid date'
   */
  externalInvalid: string
  /**
   * The form was submitted before the text was committed.
   * @default 'Confirm this date'
   */
  uncommitted: string
}

/** Props for the renderless {@link GhostDatePicker} root. */
export interface GhostDatePickerProps {
  /**
   * `'single'` or `'range'`. Fixed for an instance; remount with a new `key`
   * to change modes.
   * @default 'single'
   */
  selectionMode?: GhostDatePickerSelectionMode
  /**
   * Controlled committed value. `undefined` is uncontrolled; `null` is a
   * controlled empty value.
   * @default undefined
   */
  modelValue?: GhostDatePickerValue | undefined
  /**
   * Initial uncontrolled value and uncontrolled form-reset target.
   * @default null
   */
  defaultValue?: GhostDatePickerValue
  /**
   * Controlled requested open state.
   * @default undefined
   */
  open?: boolean | undefined
  /**
   * Initial uncontrolled open state.
   * @default false
   */
  defaultOpen?: boolean
  /** Inclusive lower bound. */
  minValue?: CalendarDate | undefined
  /** Inclusive upper bound. */
  maxValue?: CalendarDate | undefined
  /** Unavailable endpoint dates; they stay focusable in the calendar. */
  isDateDisabled?: ((date: CalendarDate) => boolean) | undefined
  /** Optional whole-range business validation. */
  validateRange?: GhostDatePickerValidateRange | undefined
  /**
   * Calendar and formatting locale.
   * When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /** Week start override (Sunday = `0`); defaults to the locale preference. */
  weekStartsOn?: GhostDatePickerWeekday | undefined
  /** Explicit current date for SSR-safe "today" styling and focus fallback. */
  today?: CalendarDate | undefined
  /** Month shown when the picker opens empty. */
  defaultVisibleMonth?: CalendarDate | undefined
  /** Synchronous parser. Defaults to strict ISO `YYYY-MM-DD`. */
  parse?: GhostDatePickerParse | undefined
  /** Synchronous formatter. Defaults to ISO `YYYY-MM-DD`. */
  format?: GhostDatePickerFormat | undefined
  /** @default false */
  disabled?: boolean
  /** @default false */
  readonly?: boolean
  /** @default false */
  required?: boolean
  /** Consumer-supplied invalid state (`external-invalid`). @default false */
  invalid?: boolean
  /** Form name (`name` single; `name[start]` / `name[end]` range). */
  name?: string | undefined
  /** Range start submission name override. */
  startName?: string | undefined
  /** Range end submission name override. */
  endName?: string | undefined
  /** External `<form>` id for submission, validation, and reset. */
  form?: string | undefined
  /**
   * Built-in text of the picker and its parts. Members you leave out come from
   * the nearest `GhostConfigProvider`, then keep their defaults.
   */
  messages?: Partial<GhostDatePickerMessages> | undefined
  /** Format description linked to every input. Wins over `messages.formatHint`. */
  formatHint?: string | undefined
  /**
   * Replaces error messages by code. `error.message` holds the text from
   * `messages`.
   */
  validationMessage?: ((error: GhostDatePickerError) => string) | undefined
}

/** Default slot props of {@link GhostDatePicker}. */
export interface GhostDatePickerSlotProps<
  Mode extends GhostDatePickerSelectionMode = GhostDatePickerSelectionMode,
> {
  /** Committed value. */
  value: GhostDatePickerValue
  /** Effective open state (`requested && !disabled && !readonly`). */
  open: boolean
  /** `true` while text is uncommitted or a calendar range is in progress. */
  pending: boolean
  /** Errors currently shown to the user. */
  errors: GhostDatePickerError[]
  /**
   * Commits a value of your own, such as a preset, by the rules of the
   * calendar, and closes the dialog. Returns `false` and changes nothing when
   * the value breaks a rule, or when the picker is disabled or readonly.
   */
  // A method, so that a function typed for any mode still fits the slot of a
  // picker with a known one.
  commit(value: GhostDatePickerModelValue<Mode>): boolean
  /** Commits `null` when editable. */
  clear: () => void
  /** Requests open. */
  openCalendar: () => void
  /** Requests close. */
  close: () => void
}

/** Props for {@link GhostDatePickerInput}. */
export interface GhostDatePickerInputProps {
  /**
   * Which value this input edits. Range pickers need one `start` and one `end`.
   * @default 'single'
   */
  part?: GhostDatePickerPart
  /** Combines with the root (for example from `GhostFieldControl`). */
  disabled?: boolean
  /** Combines with the root (for example from `GhostFieldControl`). */
  invalid?: boolean
  /** Combines with the root (for example from `GhostFieldControl`). */
  required?: boolean
}

/** Props for {@link GhostDatePickerContent}. */
export interface GhostDatePickerContentProps {
  /** @default 'bottom-start' */
  placement?: GhostPopoverPlacement
  /** Distance or axis offsets passed to the floating layer. */
  offset?: GhostPopoverOffsetOptions | boolean | undefined
  /** @default true */
  flip?: boolean | GhostPopoverFlipOptions
  /** @default true */
  shift?: boolean | GhostPopoverShiftOptions
  /** @default 'absolute' */
  strategy?: GhostPopoverStrategy
  /** @default true */
  portal?: boolean
  /** When not set, the nearest `GhostConfigProvider` decides, then `'body'`. */
  portalTo?: GhostPortalTarget | undefined
  /**
   * Accessible name of the built-in Close control. Wins over the root's
   * `messages.close`.
   */
  closeLabel?: string | undefined
  /**
   * Polite instruction announced after the first range activation. Wins over
   * the root's `messages.chooseEndDate`.
   */
  endDateInstruction?: string | undefined
}

/** Template ref contract shared by DatePicker DOM parts. */
export interface GhostDatePickerPartExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Template ref contract of {@link GhostDatePickerInput}. */
export interface GhostDatePickerInputExposed {
  readonly element: HTMLInputElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/**
 * Reactive source for a callback option. Unlike other options a callback
 * cannot be passed bare, because `toValue` would call it as a getter: pass a
 * ref or a getter that returns the callback (`() => props.parse`).
 */
export type GhostDatePickerCallbackSource<Fn> =
  Readonly<Ref<Fn | undefined>> | (() => Fn | undefined)

/** Options for {@link useGhostDatePicker}. Mirrors the root props. */
export interface UseGhostDatePickerOptions {
  selectionMode?: MaybeRefOrGetter<GhostDatePickerSelectionMode | undefined>
  modelValue?: MaybeRefOrGetter<GhostDatePickerValue | undefined>
  defaultValue?: MaybeRefOrGetter<GhostDatePickerValue | undefined>
  open?: MaybeRefOrGetter<boolean | undefined>
  defaultOpen?: MaybeRefOrGetter<boolean | undefined>
  minValue?: MaybeRefOrGetter<CalendarDate | undefined>
  maxValue?: MaybeRefOrGetter<CalendarDate | undefined>
  isDateDisabled?: GhostDatePickerCallbackSource<
    (date: CalendarDate) => boolean
  >
  validateRange?: GhostDatePickerCallbackSource<GhostDatePickerValidateRange>
  locale?: MaybeRefOrGetter<string | undefined>
  weekStartsOn?: MaybeRefOrGetter<GhostDatePickerWeekday | undefined>
  today?: MaybeRefOrGetter<CalendarDate | undefined>
  defaultVisibleMonth?: MaybeRefOrGetter<CalendarDate | undefined>
  parse?: GhostDatePickerCallbackSource<GhostDatePickerParse>
  format?: GhostDatePickerCallbackSource<GhostDatePickerFormat>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  readonly?: MaybeRefOrGetter<boolean | undefined>
  required?: MaybeRefOrGetter<boolean | undefined>
  invalid?: MaybeRefOrGetter<boolean | undefined>
  /** Built-in text. Members you leave out keep their defaults. */
  messages?: MaybeRefOrGetter<Partial<GhostDatePickerMessages> | undefined>
  formatHint?: MaybeRefOrGetter<string | undefined>
  validationMessage?: GhostDatePickerCallbackSource<
    (error: GhostDatePickerError) => string
  >
  /** Called with each committed value proposal (`update:modelValue`). */
  onValueChange?: (value: GhostDatePickerValue) => void
  /** Called with each open-state proposal (`update:open`). */
  onOpenChange?: (open: boolean) => void
}

/** State and actions returned by {@link useGhostDatePicker}. */
export interface UseGhostDatePickerReturn {
  /** Committed value (controlled prop or internal state). */
  value: WritableComputedRef<GhostDatePickerValue>
  selectionMode: ComputedRef<GhostDatePickerSelectionMode>
  locale: ComputedRef<string>
  /** Requested open state before `disabled` / `readonly` precedence. */
  requestedOpen: WritableComputedRef<boolean>
  /** Effective open state. */
  isOpen: ComputedRef<boolean>
  /** Whether it is disabled. */
  isDisabled: ComputedRef<boolean>
  /** Whether it is read-only. */
  isReadonly: ComputedRef<boolean>
  /** Whether a value is required. */
  isRequired: ComputedRef<boolean>
  /** `true` while text is uncommitted or a calendar range is in progress. */
  pending: ComputedRef<boolean>
  /** Errors shown to the user (after a commit attempt or invalid event). */
  errors: ComputedRef<GhostDatePickerError[]>
  /** Pending calendar range anchor. */
  anchor: Ref<CalendarDate | null>
  /** Value the calendar displays (committed value, or the pending anchor). */
  calendarValue: ComputedRef<CalendarDate | GhostDatePickerRange | null>
  /** Month shown when the calendar opens. */
  initialVisibleMonth: ComputedRef<CalendarDate | undefined>
  /** Date the calendar focuses when it opens. */
  initialFocusDate: ComputedRef<CalendarDate | undefined>
  /** `minValue > maxValue`: date selection is disabled. */
  hasConfigurationError: ComputedRef<boolean>
  /** Rejected second range activation (or unavailable date) in the calendar. */
  calendarError: Ref<GhostDatePickerError | null>
  /** Text currently shown in `part`'s input. */
  displayText: (part: GhostDatePickerPart) => string
  /** `true` when `part`'s text differs from the committed value. */
  isDirty: (part: GhostDatePickerPart) => boolean
  /** Visible errors that belong to `part` (including pair-level errors). */
  errorsFor: (part: GhostDatePickerPart) => GhostDatePickerError[]
  /** Native custom-validity message for `part` (`''` when valid). */
  validityMessage: (part: GhostDatePickerPart) => string
  /** Stores raw text for `part` without committing or reformatting. */
  setDraft: (part: GhostDatePickerPart, text: string) => void
  /** Attempts to commit the current text. Returns `true` on success. */
  commitText: () => boolean
  /** Restores text from the committed value and clears draft errors. */
  revertText: () => void
  /** Handles an accepted calendar activation. */
  selectCalendarDate: (date: CalendarDate) => void
  /**
   * Commits a value by the rules of the calendar and closes the dialog. Returns
   * `false` and changes nothing when the value breaks a rule or does not have
   * the shape of `selectionMode`, or when the picker is disabled or readonly.
   */
  commit: (value: GhostDatePickerValue) => boolean
  /** Marks native validation as attempted so `required` errors show. */
  markValidationAttempted: () => void
  /** Commits `null` when editable. */
  clear: () => void
  openCalendar: () => void
  close: () => void
  /** Discards calendar-only progress (anchor and calendar error). */
  cancelCalendar: () => void
  /** Native form reset reconciliation. */
  applyFormReset: () => void
}

/** What the parts show of an error. Each root has its own codes. */
export type GhostDatePickerShownError = Pick<GhostDatePickerError, 'message'>

/** Internal context shared by DatePicker parts. */
export interface GhostDatePickerContext extends Omit<
  UseGhostDatePickerReturn,
  'errors' | 'errorsFor'
> {
  errorsFor: (part: GhostDatePickerPart) => readonly GhostDatePickerShownError[]
  /** The trigger opens the calendar, after a check of the text. */
  openFromTrigger: () => void
  /** The input or the trigger lost focus. */
  handleFocusOut: (event: FocusEvent) => void
  contentId: ComputedRef<string>
  hintId: ComputedRef<string>
  errorId: (part: GhostDatePickerPart) => string
  summaryId: ComputedRef<string>
  form: ComputedRef<string | undefined>
  minValue: ComputedRef<CalendarDate | undefined>
  maxValue: ComputedRef<CalendarDate | undefined>
  isDateDisabled: ComputedRef<((date: CalendarDate) => boolean) | undefined>
  weekStartsOn: ComputedRef<GhostDatePickerWeekday | undefined>
  today: ComputedRef<CalendarDate | undefined>
  /** Built-in text the consumer or a config provider changed. */
  messages: ComputedRef<Partial<GhostDatePickerMessages> | undefined>
  formatHint: ComputedRef<string>
  /** Errors to show in the open dialog's error summary (empty when hidden). */
  summaryErrors: ComputedRef<readonly GhostDatePickerShownError[]>
  /** Increments after each applied form reset so inputs resync their DOM. */
  resetVersion: Ref<number>
  registerInput: (
    part: GhostDatePickerPart,
    element: HTMLInputElement | null,
  ) => void
  inputElement: (part: GhostDatePickerPart) => HTMLInputElement | null
  setTriggerElement: (element: HTMLElement | null) => void
  triggerElement: Ref<HTMLElement | null>
  setSummaryElement: (element: HTMLElement | null) => void
  /** Called by an input's native `invalid` event. */
  onInputInvalid: (event: Event) => void
  /**
   * Records the `GhostField` that hosts `part`'s input (`null` when none), so
   * the root can route that part's errors into the field (spec FE1).
   */
  setHostField: (
    part: GhostDatePickerPart,
    bridge: GhostFieldErrorBridge | null,
  ) => void
  /**
   * Errors `part`'s own error description still carries: those not shown by
   * the input's host field. The input links the description only when this
   * is non-empty (spec FE2).
   */
  describedErrorsFor: (
    part: GhostDatePickerPart,
  ) => readonly GhostDatePickerShownError[]
  /** Registered by `GhostDatePickerCalendar` while mounted. */
  calendarFocus: Ref<{
    ready: ComputedRef<boolean>
    resolve: () => HTMLElement | null
  } | null>
}

export const ghostDatePickerContextKey: InjectionKey<GhostDatePickerContext> =
  Symbol('ghost-date-picker')
