import type {
  CalendarDate,
  CalendarDateTime,
  Time,
  ZonedDateTime,
} from '@internationalized/date'
import type {
  ComputedRef,
  InjectionKey,
  MaybeRefOrGetter,
  Ref,
  WritableComputedRef,
} from 'vue'

import type {
  GhostDatePickerCallbackSource,
  GhostDatePickerFormat,
  GhostDatePickerParse,
  GhostDatePickerWeekday,
  UseGhostDatePickerReturn,
} from './ghost-date-picker'
import type {
  GhostTimePickerErrorCode,
  GhostTimePickerHourCycle,
  GhostTimePickerMessages,
  UseGhostTimePickerReturn,
} from './ghost-time-picker'

/**
 * A date and time. With a `timeZone` it is one moment (`ZonedDateTime`),
 * without one it is what a wall clock shows (`CalendarDateTime`).
 */
export type GhostDateTimePickerDateTime<
  Zone extends string | undefined = string | undefined,
> = Zone extends string ? ZonedDateTime : CalendarDateTime

/** Committed value, or `null` when empty. */
export type GhostDateTimePickerValue<
  Zone extends string | undefined = string | undefined,
> = GhostDateTimePickerDateTime<Zone> | null

/** Which half an error belongs to. */
export type GhostDateTimePickerPart = 'date' | 'time' | 'both'

/** Stable machine-readable error codes. */
export type GhostDateTimePickerErrorCode =
  GhostTimePickerErrorCode | 'incomplete' | 'skipped-time' | 'occurrence'

/** One validation error with its text. */
export interface GhostDateTimePickerError {
  code: GhostDateTimePickerErrorCode
  part: GhostDateTimePickerPart
  message: string
}

/** A time that a clock change leaves out, written in the picker's locale. */
export interface GhostDateTimePickerSkippedTime {
  /** "2:30 AM" */
  time: string
  /** "Sunday, March 14" */
  date: string
  /** "Central Time" */
  zone: string
  /** Where the clock jumps, "2:00 AM". It has a date if that is another one. */
  from: string
  /** Where it goes on, "3:00 AM". It has a date if that is another one. */
  to: string
}

/** One of the two moments that share a repeated time. */
export interface GhostDateTimePickerOccurrenceText {
  which: 'first' | 'second'
  /** "1:30 AM" */
  time: string
  /** "UTC-5" */
  offset: string
}

/**
 * Built-in text. The members of `GhostTimePickerMessages` describe the time
 * half, except `required` and `externalInvalid`, which are about the whole
 * value.
 */
export interface GhostDateTimePickerMessages extends GhostTimePickerMessages {
  /**
   * Format of the date, linked to its input.
   * @default 'YYYY-MM-DD'
   */
  dateFormatHint: string
  /**
   * The text is not a date.
   * @default (formatHint) => `Enter a valid date (${formatHint}).`
   */
  dateParse: (formatHint: string) => string
  /**
   * No time on this date is allowed. A bound that is not set is `undefined`.
   * @default (min, max) => `Choose a date from ${min} to ${max}.`
   */
  dateOutOfRange: (min: string | undefined, max: string | undefined) => string
  /**
   * `isDateDisabled` returned `true`, or the zone skipped the date.
   * @default 'This date is not available.'
   */
  dateUnavailable: string
  /**
   * The form was submitted before the date was committed.
   * @default 'Confirm this date.'
   */
  dateUncommitted: string
  /**
   * There is a time and no date.
   * @default 'Enter a date.'
   */
  dateMissing: string
  /**
   * There is a date and no time.
   * @default 'Enter a time.'
   */
  timeMissing: string
  /**
   * The clock never shows this time on this date.
   * @default (skipped) => `${skipped.time} does not occur on ${skipped.date} in ${skipped.zone}. Clocks go forward from ${skipped.from} to ${skipped.to}. Choose a time before ${skipped.from} or from ${skipped.to}.`
   */
  skippedTime: (skipped: GhostDateTimePickerSkippedTime) => string
  /**
   * Legend of the choice between two occurrences.
   * @default (time) => `Which ${time}?`
   */
  occurrence: (time: string) => string
  /**
   * One occurrence, such as "First 1:30 AM (UTC-5)".
   */
  occurrenceOption: (occurrence: GhostDateTimePickerOccurrenceText) => string
  /**
   * The time occurs twice and neither one is chosen.
   * @default (time) => `Choose which ${time}.`
   */
  occurrenceMissing: (time: string) => string
}

/** Props for the renderless {@link GhostDateTimePicker} root. */
export interface GhostDateTimePickerProps<
  Zone extends string | undefined = string | undefined,
> {
  /**
   * IANA zone, such as `America/Chicago`. Set, the value is a `ZonedDateTime`.
   * Omitted, it is a `CalendarDateTime`. The zone can change, but not whether
   * there is one: remount with a new `key` for that.
   */
  timeZone?: Zone
  /** Controlled value. `undefined` is uncontrolled, `null` is empty. */
  modelValue?: GhostDateTimePickerValue<Zone> | undefined
  /**
   * Initial uncontrolled value and form-reset target.
   * @default null
   */
  defaultValue?: GhostDateTimePickerValue<Zone>
  /** Earliest value, inclusive. Zoned bounds compare as instants. */
  minValue?: GhostDateTimePickerDateTime<Zone> | undefined
  /** Latest value, inclusive. Zoned bounds compare as instants. */
  maxValue?: GhostDateTimePickerDateTime<Zone> | undefined
  /** Marks single dates unavailable. Synchronous and pure. */
  isDateDisabled?: ((date: CalendarDate) => boolean) | undefined
  /**
   * Marks single times of the chosen date unavailable. Synchronous and pure.
   * Not called before there is a date.
   */
  isTimeDisabled?: ((time: Time, date: CalendarDate) => boolean) | undefined
  /**
   * Allowed minutes between times, counted from midnight. A whole number from
   * 1 to 720.
   * @default 1
   */
  step?: number
  /**
   * Minutes between times in the list. Rounded up to a multiple of `step`, and
   * at least 5.
   * @default 30
   */
  listStep?: number
  /** 12-hour or 24-hour text. Omitted, the locale decides. */
  hourCycle?: GhostTimePickerHourCycle | undefined
  /** Week start override (Sunday = `0`). Omitted, the locale decides. */
  weekStartsOn?: GhostDatePickerWeekday | undefined
  /** Explicit current date for SSR-safe "today" styling and focus fallback. */
  today?: CalendarDate | undefined
  /** Month shown when the calendar opens empty. */
  defaultVisibleMonth?: CalendarDate | undefined
  /** Synchronous parser of the date text. Defaults to ISO `YYYY-MM-DD`. */
  parseDate?: GhostDatePickerParse | undefined
  /** Synchronous formatter of the date text. Defaults to ISO `YYYY-MM-DD`. */
  formatDate?: GhostDatePickerFormat | undefined
  /**
   * Language of the calendar, the time text and the dates in messages. When not
   * set, the nearest `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /** @default false */
  disabled?: boolean
  /** @default false */
  readonly?: boolean
  /** @default false */
  required?: boolean
  /** @default false */
  invalid?: boolean
  /** Name of the hidden input that submits the value. */
  name?: string | undefined
  /** ID of the owner form when it is not an ancestor. */
  form?: string | undefined
  /** Reactive overrides. Omitted entries use the English defaults. */
  messages?: Partial<GhostDateTimePickerMessages> | undefined
}

/** Default slot props of {@link GhostDateTimePicker}. */
export interface GhostDateTimePickerSlotProps<
  Zone extends string | undefined = string | undefined,
> {
  /** Committed value. */
  value: GhostDateTimePickerValue<Zone>
  /** `true` while the inputs differ from the committed value. */
  pending: boolean
  /** Errors currently shown to the user. */
  errors: GhostDateTimePickerError[]
  /** The two moments of a repeated time in order, or empty. */
  occurrences: ZonedDateTime[]
  /** Commits one of `occurrences`. */
  chooseOccurrence: (occurrence: ZonedDateTime) => void
  /** Commits `null` when editable. */
  clear: () => void
  /** Requests the calendar. */
  openCalendar: () => void
  /** Requests the list of times. */
  openList: () => void
  /** Closes the calendar and the list. */
  close: () => void
}

/** Template ref contract of {@link GhostDateTimePickerOccurrence}. */
export interface GhostDateTimePickerOccurrenceExposed {
  /** The fieldset, or `null` while there is nothing to choose. */
  readonly element: HTMLElement | null
  /** Focuses the chosen occurrence, or the first one. */
  focus(options?: FocusOptions): void
}

/** Options for {@link useGhostDateTimePicker}. Mirrors the root props. */
export interface UseGhostDateTimePickerOptions<
  Zone extends string | undefined = string | undefined,
> {
  timeZone?: MaybeRefOrGetter<Zone>
  modelValue?: MaybeRefOrGetter<GhostDateTimePickerValue<Zone> | undefined>
  defaultValue?: MaybeRefOrGetter<GhostDateTimePickerValue<Zone> | undefined>
  minValue?: MaybeRefOrGetter<GhostDateTimePickerDateTime<Zone> | undefined>
  maxValue?: MaybeRefOrGetter<GhostDateTimePickerDateTime<Zone> | undefined>
  /** A ref or a getter that returns the callback, not the callback itself. */
  isDateDisabled?: GhostDatePickerCallbackSource<
    (date: CalendarDate) => boolean
  >
  /** A ref or a getter that returns the callback, not the callback itself. */
  isTimeDisabled?: GhostDatePickerCallbackSource<
    (time: Time, date: CalendarDate) => boolean
  >
  step?: MaybeRefOrGetter<number | undefined>
  listStep?: MaybeRefOrGetter<number | undefined>
  hourCycle?: MaybeRefOrGetter<GhostTimePickerHourCycle | undefined>
  weekStartsOn?: MaybeRefOrGetter<GhostDatePickerWeekday | undefined>
  today?: MaybeRefOrGetter<CalendarDate | undefined>
  defaultVisibleMonth?: MaybeRefOrGetter<CalendarDate | undefined>
  /** A ref or a getter that returns the callback, not the callback itself. */
  parseDate?: GhostDatePickerCallbackSource<GhostDatePickerParse>
  /** A ref or a getter that returns the callback, not the callback itself. */
  formatDate?: GhostDatePickerCallbackSource<GhostDatePickerFormat>
  locale?: MaybeRefOrGetter<string | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  readonly?: MaybeRefOrGetter<boolean | undefined>
  required?: MaybeRefOrGetter<boolean | undefined>
  invalid?: MaybeRefOrGetter<boolean | undefined>
  messages?: MaybeRefOrGetter<Partial<GhostDateTimePickerMessages> | undefined>
  /** Synchronous write. Emit `update:modelValue` here. */
  onValueChange?: (value: GhostDateTimePickerValue<Zone>) => void
}

/** State and actions returned by {@link useGhostDateTimePicker}. */
export interface UseGhostDateTimePickerReturn<
  Zone extends string | undefined = string | undefined,
> {
  /** Committed value (controlled prop or internal state). */
  value: WritableComputedRef<GhostDateTimePickerValue<Zone>>
  messages: ComputedRef<GhostDateTimePickerMessages>
  /** The `disabled` option. */
  isDisabled: ComputedRef<boolean>
  /** The `readonly` option. */
  isReadonly: ComputedRef<boolean>
  /** `true` while the inputs differ from the committed value. */
  pending: ComputedRef<boolean>
  /** Errors shown to the user. */
  errors: ComputedRef<GhostDateTimePickerError[]>
  /** The two moments of a repeated time in order, or empty. */
  occurrences: ComputedRef<ZonedDateTime[]>
  /** The chosen one of `occurrences`. */
  chosenOccurrence: ComputedRef<ZonedDateTime | undefined>
  /** Commits one of `occurrences`. */
  chooseOccurrence: (occurrence: ZonedDateTime) => void
  /**
   * State of the date half. Its `value` is the date in the input, and its
   * actions follow the rules of the pair. Its errors are in `errors`.
   */
  date: Omit<UseGhostDatePickerReturn, 'errors' | 'errorsFor'>
  /**
   * State of the time half. Its `value` is the time in the input, and its
   * actions follow the rules of the pair. Its errors are in `errors`.
   */
  time: Omit<UseGhostTimePickerReturn, 'errors'>
  /** Checks one half without committing, as when it loses focus. */
  checkHalf: (half: 'date' | 'time') => void
  /**
   * Commits both halves, as on **Enter** and when focus leaves the picker.
   * Returns `false`, and shows what is missing, when it cannot.
   */
  commit: () => boolean
  /** Marks a submit attempt, so that every remaining error shows. */
  markValidationAttempted: () => void
  /** Undoes `markValidationAttempted`. */
  clearValidationAttempted: () => void
  /** Commits `null` when editable. */
  clear: () => void
  openCalendar: () => void
  openList: () => void
  /** Closes the calendar and the list. */
  close: () => void
  /** Restores the initial value after a native form reset. */
  applyFormReset: () => void
}

/** Internal context of the Occurrence part. */
export interface GhostDateTimePickerContext extends Pick<
  UseGhostDateTimePickerReturn,
  | 'chooseOccurrence'
  | 'chosenOccurrence'
  | 'isDisabled'
  | 'isReadonly'
  | 'messages'
  | 'occurrences'
> {
  /** The repeated time, "1:30 AM". */
  occurrenceTime: ComputedRef<string>
  /** Text of the `occurrence` error while it is shown. */
  occurrenceError: ComputedRef<string | undefined>
  occurrenceElement: Ref<HTMLElement | null>
  /** Adds an Occurrence part; the returned function removes it. */
  registerOccurrence: () => () => void
  /** Moves focus to the time input when the part goes away. */
  focusTime: () => void
  /** Checks and commits once focus has left a half or the picker. */
  handleFocusOut: (event: FocusEvent) => void
}

export const ghostDateTimePickerContextKey: InjectionKey<GhostDateTimePickerContext> =
  Symbol('ghost-date-time-picker')

/**
 * English defaults beside those of the time picker. Merged on use: a spread at
 * the top level counts as a side effect, which keeps the text in every bundle.
 */
export const dateTimePickerMessageDefaults: Omit<
  GhostDateTimePickerMessages,
  Exclude<keyof GhostTimePickerMessages, 'externalInvalid' | 'required'>
> = {
  required: 'Enter a date and time.',
  externalInvalid: 'Check this date and time.',
  dateFormatHint: 'YYYY-MM-DD',
  dateParse: (formatHint) => `Enter a valid date (${formatHint}).`,
  dateOutOfRange: (min, max) => {
    if (min === undefined) return `Choose a date on or before ${max ?? ''}.`
    if (max === undefined) return `Choose a date on or after ${min}.`
    return `Choose a date from ${min} to ${max}.`
  },
  dateUnavailable: 'This date is not available.',
  dateUncommitted: 'Confirm this date.',
  dateMissing: 'Enter a date.',
  timeMissing: 'Enter a time.',
  skippedTime: ({ time, date, zone, from, to }) =>
    `${time} does not occur on ${date} in ${zone}. Clocks go forward from ${from} to ${to}. Choose a time before ${from} or from ${to}.`,
  occurrence: (time) => `Which ${time}?`,
  occurrenceOption: ({ which, time, offset }) =>
    `${which === 'first' ? 'First' : 'Second'} ${time} (${offset})`,
  occurrenceMissing: (time) => `Choose which ${time}.`,
}
