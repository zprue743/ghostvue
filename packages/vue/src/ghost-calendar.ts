import type {
  CalendarDate,
  DateDuration,
  DateValue,
} from '@internationalized/date'
import type {
  Component,
  ComputedRef,
  InjectionKey,
  MaybeRefOrGetter,
  Ref,
  WritableComputedRef,
} from 'vue'

/** Inclusive range selection value. */
export interface GhostCalendarRangeValue {
  start: DateValue
  end: DateValue
}

export type GhostCalendarValue = DateValue | GhostCalendarRangeValue | undefined

export type GhostCalendarSelectionMode = 'single' | 'range'

export type GhostCalendarHeaderElement = string | Component
export type GhostCalendarHeadingElement = string | Component
export type GhostCalendarNavButtonElement = string | Component
export type GhostCalendarGridElement = string | Component
export type GhostCalendarCellElement = string | Component

export type GhostCalendarCellState =
  'selected' | 'range-start' | 'range-end' | 'range-middle' | 'none'

export interface GhostCalendarProps {
  /**
   * Controlled selection. Omit (or pass `undefined`) for uncontrolled state.
   * `null` is an explicitly controlled empty selection: the calendar renders
   * nothing selected, ignores `defaultValue`, and only changes when the parent
   * applies an `update:modelValue` proposal. Slots and emitted payloads still
   * report empty as `undefined`.
   */
  modelValue?: GhostCalendarValue | null
  defaultValue?: GhostCalendarValue
  selectionMode?: GhostCalendarSelectionMode
  minValue?: CalendarDate
  maxValue?: CalendarDate
  isDateDisabled?: (date: CalendarDate) => boolean
  /**
   * Locale for dates. When not set, the nearest `GhostConfigProvider` decides,
   * then `'en-US'`.
   */
  locale?: string | undefined
  weekStartsOn?: number
  visibleMonth?: CalendarDate | undefined
  defaultVisibleMonth?: CalendarDate | undefined
  today?: CalendarDate | undefined
  disabled?: boolean
}

export interface GhostCalendarSlotProps {
  modelValue: GhostCalendarValue
  visibleMonth: CalendarDate
  selectionMode: GhostCalendarSelectionMode
}

export interface GhostCalendarHeadingSlotProps {
  label: string
  visibleMonth: CalendarDate
}

/**
 * Props of the `GhostCalendarGrid` `#cell` slot and the `GhostCalendarCell`
 * default slot. Slot content replaces the visible day only; the cell keeps its
 * own `aria-label`, role, and state attributes.
 */
export interface GhostCalendarGridCellSlotProps {
  /** Day this cell represents. Render `date.day` for the visible day number. */
  date: CalendarDate
  /** The day cannot be selected (out of range, unavailable, or outside the month). */
  disabled: boolean
  /** The day is selected or is a range start or end. */
  selected: boolean
  /** The cell is the grid's roving focus target. */
  focused: boolean
  /** The day matches the calendar's `today`. */
  today: boolean
  /** The day belongs to an adjacent month that fills the first or last week. */
  outsideMonth: boolean
  /** Selection state, also exposed as the cell's `data-state` attribute. */
  state: GhostCalendarCellState
  /**
   * Localized full date the cell already uses as its accessible name
   * (`aria-label`), such as "Sunday, November 29, 2026". The cell applies it
   * itself; use this value only to repeat the name elsewhere, for example in
   * a tooltip. It is not the visible day number.
   */
  accessibleLabel: string
  /**
   * Same value as {@link GhostCalendarGridCellSlotProps.accessibleLabel}.
   *
   * @deprecated Use `accessibleLabel` for the accessible name, or `date.day`
   * for the visible day number. Still passed; removal not before 1.0.
   */
  formattedDate: string
}

export interface GhostCalendarExposed {
  readonly element: HTMLElement | null
}

export interface GhostCalendarPartExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

export interface UseGhostCalendarOptions {
  /**
   * Controlled selection. `undefined` is uncontrolled; `null` is a controlled
   * empty selection. The returned `modelValue` and `onValueChange` payloads
   * normalize empty to `undefined`.
   */
  modelValue?: MaybeRefOrGetter<GhostCalendarValue | null>
  defaultValue?: MaybeRefOrGetter<GhostCalendarValue>
  selectionMode?: MaybeRefOrGetter<GhostCalendarSelectionMode>
  minValue?: MaybeRefOrGetter<CalendarDate | undefined>
  maxValue?: MaybeRefOrGetter<CalendarDate | undefined>
  isDateDisabled?: MaybeRefOrGetter<
    ((date: CalendarDate) => boolean) | undefined
  >
  locale?: MaybeRefOrGetter<string>
  weekStartsOn?: MaybeRefOrGetter<number | undefined>
  visibleMonth?: MaybeRefOrGetter<CalendarDate | undefined>
  defaultVisibleMonth?: MaybeRefOrGetter<CalendarDate | undefined>
  today?: MaybeRefOrGetter<CalendarDate | undefined>
  disabled?: MaybeRefOrGetter<boolean>
  /** Called with the new value. */
  onValueChange?: (value: GhostCalendarValue) => void
  /**
   * Called once for every accepted date activation, after the selection
   * proposal (`onValueChange`) and focus update. It fires even when the
   * activated date is already selected or a controlled parent ignores the
   * proposal, so wrappers such as `GhostDatePicker` can track their own range
   * anchor. Activations of disabled, unavailable, or outside-month dates are
   * rejected and do not call it.
   */
  onSelect?: (date: CalendarDate) => void
  /** Called with the newly shown month. */
  onVisibleMonthChange?: (month: CalendarDate) => void
}

export interface UseGhostCalendarReturn {
  modelValue: WritableComputedRef<GhostCalendarValue>
  visibleMonth: WritableComputedRef<CalendarDate>
  selectionMode: ComputedRef<GhostCalendarSelectionMode>
  locale: ComputedRef<string>
  weekStartsOn: ComputedRef<number | undefined>
  today: ComputedRef<CalendarDate | undefined>
  disabled: ComputedRef<boolean>
  /** The date in the Tab order. */
  focusedDate: Ref<CalendarDate>
  /** Every date in the grid, including those of the months around it. */
  gridDates: ComputedRef<CalendarDate[]>
  /** The dates of the grid, one list for each week. */
  weekRows: ComputedRef<CalendarDate[][]>
  /** Weekday names in the order of the columns. */
  weekdayLabels: ComputedRef<string[]>
  /** Name of the shown month and year. */
  monthYearLabel: ComputedRef<string>
  /** Selects a date, unless it can not be selected. */
  selectDate: (date: CalendarDate) => void
  /** Whether a date can not get focus: the calendar is disabled or the date is out of range. */
  isDateFocusDisabled: (date: CalendarDate) => boolean
  /** Whether `isDateDisabled` marks a date. It can get focus but can not be selected. */
  isDateUnavailable: (date: CalendarDate) => boolean
  /** Whether a date is out of range or unavailable. */
  isDateDisabledForInteraction: (date: CalendarDate) => boolean
  /** Whether a date can not be selected, which includes dates outside the shown month. */
  isDateSelectionDisabled: (date: CalendarDate) => boolean
  /** Selection state of a date. */
  getCellState: (date: CalendarDate) => GhostCalendarCellState
  /** Whether this is the date in the Tab order. */
  isDateFocused: (date: CalendarDate) => boolean
  /** Moves to a date and shows its month. */
  setFocusedDate: (date: CalendarDate, options?: { announce?: boolean }) => void
  /** Moves to the next day, or to the previous one with `reverse`. */
  focusNextDay: (reverse?: boolean) => void
  /** Moves one week ahead, or one week back with `reverse`. */
  focusNextWeek: (reverse?: boolean) => void
  /** Moves to the first day of the week, or to the last one with `end`. */
  focusWeekBoundary: (end?: boolean) => void
  /** Moves one month ahead, or one month back with `reverse`. */
  focusNextMonth: (reverse?: boolean) => void
  /** Moves one year ahead, or one year back with `reverse`. */
  focusNextYear: (reverse?: boolean) => void
  /** Shows the previous month. */
  goToPreviousMonth: () => void
  /** Shows the next month. */
  goToNextMonth: () => void
  /** Sets the id of the heading that names the grid. */
  registerHeadingId: (id: string) => void
  /** Clears the id of the heading. */
  unregisterHeadingId: () => void
  /** Id of the heading that names the grid. */
  headingId: Ref<string | undefined>
  /** Name of the newly shown month, for the live region. */
  announceMonth: Ref<string>
}

export interface GhostCalendarContext extends UseGhostCalendarReturn {
  setGridElement: (element: HTMLElement | null) => void
  syncFocusedTabStops: (gridRoot: HTMLElement) => void
  /**
   * Internal focus-target accessor for wrappers that move focus into the grid
   * (GhostDatePicker's modal initial focus). `ready` turns true once a
   * `GhostCalendarGrid` has mounted; `resolve()` returns the control for the
   * current roving focus date, or `null` when no grid or cell is rendered.
   * Not part of the public barrel: consumers use `GhostCalendarGrid.focus()`.
   */
  focusTarget: {
    ready: ComputedRef<boolean>
    resolve: () => HTMLElement | null
  }
}

export const ghostCalendarContextKey: InjectionKey<GhostCalendarContext> =
  Symbol('ghostCalendarContext')

function componentHostElement(host: { $el: unknown }): HTMLElement | null {
  return host.$el instanceof HTMLElement ? host.$el : null
}

export function resolveCalendarHtmlElement(host: unknown): HTMLElement | null {
  if (host instanceof HTMLElement) {
    return host
  }
  if (
    typeof host === 'object' &&
    host !== null &&
    '$el' in host &&
    typeof host === 'object'
  ) {
    return componentHostElement(host)
  }
  return null
}

export function isCalendarRangeValue(
  value: GhostCalendarValue,
): value is GhostCalendarRangeValue {
  return (
    value !== undefined &&
    typeof value === 'object' &&
    'start' in value &&
    'end' in value
  )
}

export function calendarDurationMonths(count: number): DateDuration {
  return { months: count }
}

export function calendarDurationYears(count: number): DateDuration {
  return { years: count }
}
