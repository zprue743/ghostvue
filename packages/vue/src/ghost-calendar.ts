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

export type GhostCalendarSelectionMode = 'single' | 'range' | 'multiple'

/**
 * Value emitted by `update:modelValue` for a {@link GhostCalendar}.
 *
 * The emitted shape depends on `selectionMode` alone, whatever shape the bound
 * value had. A calendar never emits an empty value. The conditional
 * distributes, so a mode that is only known at runtime gives the union.
 */
export type GhostCalendarModelValue<
  Mode extends GhostCalendarSelectionMode = 'single',
> = Mode extends 'range'
  ? { start: CalendarDate; end: CalendarDate }
  : Mode extends 'multiple'
    ? CalendarDate[]
    : CalendarDate

/**
 * Selection that the slot of a {@link GhostCalendar} and
 * {@link useGhostCalendar} report. In `multiple` mode it is always an array, in
 * date order and without duplicates; an empty one means no date is chosen.
 */
export type GhostCalendarSelection<
  Mode extends GhostCalendarSelectionMode = 'single' | 'range',
> = Mode extends 'multiple' ? readonly CalendarDate[] : GhostCalendarValue

/** What clears or changes a selection. Only `multiple` mode has no `null`. */
type GhostCalendarSelectionWrite<Mode extends GhostCalendarSelectionMode> =
  Mode extends 'multiple' ? readonly CalendarDate[] : GhostCalendarValue | null

/** What {@link useGhostCalendar} reports. An empty selection is `null` or `[]`. */
type GhostCalendarSelectionReport<Mode extends GhostCalendarSelectionMode> =
  Mode extends 'multiple'
    ? readonly CalendarDate[]
    : NonNullable<GhostCalendarValue> | null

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
   * applies an `update:modelValue` proposal. Slots still report empty as
   * `undefined`, or as `[]` in `multiple` mode.
   */
  modelValue?: GhostCalendarValue | readonly DateValue[] | null
  defaultValue?: GhostCalendarValue | readonly DateValue[]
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

export interface GhostCalendarSlotProps<
  Mode extends GhostCalendarSelectionMode = 'single' | 'range',
> {
  modelValue: GhostCalendarSelection<Mode>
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
 * own `aria-label`, role, and state attributes. Text that the content adds
 * belongs in the name too, through `cellText`.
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
   * Localized full date that the cell's accessible name (`aria-label`) starts
   * with, such as "Sunday, November 29, 2026". The cell applies it itself; use
   * this value only to repeat the date elsewhere, for example in a tooltip. It
   * is not the visible day number, and does not have the text of `cellText`.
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

/** The text that a day shows, for its name. Empty or missing adds nothing. */
export type GhostCalendarCellText = (
  cell: GhostCalendarGridCellSlotProps,
) => string | undefined

export interface GhostCalendarExposed {
  readonly element: HTMLElement | null
}

export interface GhostCalendarPartExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

export interface UseGhostCalendarOptions<
  Mode extends GhostCalendarSelectionMode = 'single' | 'range',
> {
  /**
   * Controlled selection. `undefined` is uncontrolled; `null` is a controlled
   * empty selection. The returned `modelValue` reads empty as `undefined`, and
   * `onValueChange` reports it as `null`. Both give `[]` in `multiple` mode.
   */
  modelValue?: MaybeRefOrGetter<
    GhostCalendarValue | readonly DateValue[] | null
  >
  defaultValue?: MaybeRefOrGetter<GhostCalendarValue | readonly DateValue[]>
  selectionMode?: MaybeRefOrGetter<Mode>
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
  /**
   * Called with the new value. A cleared selection is `null`, or `[]` in
   * `multiple` mode, so a stored report keeps the calendar controlled.
   */
  onValueChange?: (value: GhostCalendarSelectionReport<Mode>) => void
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

export interface UseGhostCalendarReturn<
  Mode extends GhostCalendarSelectionMode = 'single' | 'range',
> {
  /**
   * The selection. Empty reads as `undefined`, or as `[]` in `multiple` mode.
   * Set `null` or `undefined` to clear a single date or a range.
   */
  modelValue: WritableComputedRef<
    GhostCalendarSelection<Mode>,
    GhostCalendarSelectionWrite<Mode>
  >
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

export interface GhostCalendarContext extends UseGhostCalendarReturn<GhostCalendarSelectionMode> {
  minValue: ComputedRef<CalendarDate | undefined>
  maxValue: ComputedRef<CalendarDate | undefined>
  /** The month the calendar opened on, which the year list starts from. */
  firstVisibleMonth: CalendarDate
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
  value: GhostCalendarValue | readonly DateValue[],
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
