import {
  CalendarDate,
  type DateValue,
  endOfWeek,
  isSameDay,
  isSameMonth,
  startOfWeek,
} from '@internationalized/date'
import { computed, ref, shallowRef, toValue, watch } from 'vue'

import {
  addCalendarDays,
  addCalendarDuration,
  chunkWeekRows,
  clampToSupportedDates,
  compareCalendarDate,
  FALLBACK_VISIBLE_MONTH,
  getMonthGridDates,
  isSupportedCalendarDate,
  normalizeVisibleMonth,
  resolveWeekStartName,
  toCalendarDate,
} from './calendar-date-math'
import {
  formatMonthYearLabel,
  formatWeekdayLabels,
  resolveLocaleWeekStart,
} from './calendar-intl'
import {
  calendarDurationMonths,
  calendarDurationYears,
  type GhostCalendarCellState,
  type GhostCalendarSelection,
  type GhostCalendarSelectionMode,
  type GhostCalendarValue,
  type UseGhostCalendarOptions,
  type UseGhostCalendarReturn,
  isCalendarRangeValue,
} from './ghost-calendar'
import { useControllableState } from './use-controllable-state'

type AnyMode = GhostCalendarSelectionMode
type SuppliedValue = GhostCalendarValue | readonly DateValue[] | null

/** Chosen dates in date order without duplicates. Other shapes are empty. */
function toSortedDates(value: SuppliedValue): readonly CalendarDate[] {
  return Array.isArray(value)
    ? (value as readonly DateValue[])
        .map(toCalendarDate)
        .sort(compareCalendarDate)
        .filter((date, index, dates) => {
          const previous = dates[index - 1]
          return !previous || !isSameDay(date, previous)
        })
    : []
}

/**
 * Selection used to seed the visible month and focus. A controlled `null`
 * means "empty", so it must not fall through to `defaultValue` the way an
 * omitted (`undefined`) model does.
 */
function initialSelection(
  options: UseGhostCalendarOptions<AnyMode>,
): GhostCalendarValue {
  const controlled = toValue(options.modelValue)
  if (controlled === null) {
    return undefined
  }
  const value = controlled ?? toValue(options.defaultValue)
  if (toValue(options.selectionMode) === 'multiple') {
    // A date that cannot take focus would open a month without a Tab stop.
    const min = toValue(options.minValue)
    const max = toValue(options.maxValue)
    return toSortedDates(value).find(
      (date) =>
        isSupportedCalendarDate(date) &&
        !(min && compareCalendarDate(date, min) < 0) &&
        !(max && compareCalendarDate(date, max) > 0),
    )
  }
  return Array.isArray(value) ? undefined : (value as GhostCalendarValue)
}

function initialVisibleMonth(
  options: UseGhostCalendarOptions<AnyMode>,
): CalendarDate {
  const explicit = toValue(options.visibleMonth)
  if (explicit) {
    return normalizeVisibleMonth(explicit)
  }
  const fallback = toValue(options.defaultVisibleMonth)
  if (fallback) {
    return normalizeVisibleMonth(fallback)
  }
  const selection = initialSelection(options)
  if (selection instanceof CalendarDate) {
    return normalizeVisibleMonth(toCalendarDate(selection))
  }
  if (isCalendarRangeValue(selection)) {
    return normalizeVisibleMonth(toCalendarDate(selection.start))
  }
  return FALLBACK_VISIBLE_MONTH
}

function initialFocusedDate(
  options: UseGhostCalendarOptions<AnyMode>,
  visibleMonth: CalendarDate,
): CalendarDate {
  const selection = initialSelection(options)
  if (selection instanceof CalendarDate) {
    return toCalendarDate(selection)
  }
  if (isCalendarRangeValue(selection)) {
    return toCalendarDate(selection.start)
  }
  const explicitToday = toValue(options.today)
  if (explicitToday) {
    return toCalendarDate(explicitToday)
  }
  return toCalendarDate(visibleMonth)
}

function isBetweenInclusive(
  date: CalendarDate,
  start: CalendarDate,
  end: CalendarDate,
): boolean {
  return date.compare(start) >= 0 && date.compare(end) <= 0
}

/** Calendar root state: selection, visible month, and keyboard focus. */
export function useGhostCalendar<
  Mode extends GhostCalendarSelectionMode = 'single' | 'range',
>(options: UseGhostCalendarOptions<Mode>): UseGhostCalendarReturn<Mode>
export function useGhostCalendar(
  options: UseGhostCalendarOptions<AnyMode>,
): UseGhostCalendarReturn<AnyMode> {
  const defaultMonth = initialVisibleMonth(options)
  const selectionMode = computed<GhostCalendarSelectionMode>(
    () => toValue(options.selectionMode) ?? 'single',
  )
  // `null` must reach useControllableState unchanged: it is the only way a
  // parent can hold the calendar controlled while empty (`undefined` means
  // uncontrolled). Readers normalize it back to `undefined`; `onValueChange`
  // reports `null`, so that a parent which stores the report stays in control.
  const selection = useControllableState<SuppliedValue>({
    prop: () => toValue(options.modelValue),
    defaultValue: () => toValue(options.defaultValue),
    onChange: (next) => {
      options.onValueChange?.(readSelection(next) ?? null)
    },
  })

  /** An array in `multiple` mode, and never one in the other modes. */
  function readSelection(
    value: SuppliedValue,
  ): GhostCalendarSelection<AnyMode> {
    if (selectionMode.value === 'multiple') {
      return toSortedDates(value)
    }
    return Array.isArray(value)
      ? undefined
      : ((value ?? undefined) as GhostCalendarValue)
  }

  const modelValue = computed<
    GhostCalendarSelection<AnyMode>,
    SuppliedValue | undefined
  >({
    get: () => readSelection(selection.value),
    set(next) {
      // `null` and `undefined` both clear. An empty selection stays as it is.
      if (next == null) {
        const current = selection.value as
          { length?: number } | null | undefined
        if (!current || current.length === 0) {
          return
        }
        // Stored as the value that gets reported: a parent that applies the
        // report is then not seen as switching modes (GHOST001).
        next = selectionMode.value === 'multiple' ? [] : null
      }
      selection.value = next
    },
  })

  const visibleMonth = useControllableState<CalendarDate>({
    prop: () => {
      const month = toValue(options.visibleMonth)
      return month ? normalizeVisibleMonth(month) : undefined
    },
    defaultValue: () => defaultMonth,
    onChange: (next) => {
      options.onVisibleMonthChange?.(next)
    },
  })

  const locale = computed(() => toValue(options.locale) ?? 'en-US')
  const weekStartsOn = computed(() => toValue(options.weekStartsOn))
  const today = computed(() => toValue(options.today))
  const disabled = computed(() => toValue(options.disabled) ?? false)
  const minValue = computed(() => toValue(options.minValue))
  const maxValue = computed(() => toValue(options.maxValue))
  const isDateDisabled = computed(() => toValue(options.isDateDisabled))

  const focusedDate = shallowRef<CalendarDate>(
    toCalendarDate(initialFocusedDate(options, defaultMonth)),
  )
  /**
   * True while the visible month has not changed since focus moved to
   * `focusedDate`. A controlled parent may refuse the month change an
   * outside-month date proposes; focus then stays on that date, unlike one
   * left behind when the month moved on.
   */
  const focusMovedInThisMonth = shallowRef(false)
  const headingId = shallowRef<string | undefined>(undefined)
  const announceMonth = ref('')

  function isWithinBounds(date: CalendarDate): boolean {
    return (
      isSupportedCalendarDate(date) &&
      !(minValue.value && compareCalendarDate(date, minValue.value) < 0) &&
      !(maxValue.value && compareCalendarDate(date, maxValue.value) > 0)
    )
  }

  watch(
    () => visibleMonth.value.toString(),
    () => {
      focusMovedInThisMonth.value = false
    },
    // Sync, so focusing a date and accepting its month leaves this false.
    { flush: 'sync' },
  )

  /**
   * The date that owns the grid's single tab stop. The navigation buttons, a
   * controlled parent, or the initial month can show a month without the
   * focused date, which would leave the grid unreachable by Tab. The stop then
   * falls back to the same day number in the visible month, or the in-bounds
   * date nearest to it. `focusedDate` is kept, so returning to its month
   * restores it. A month with no in-bounds date has no tab stop.
   */
  const tabStopDate = computed<CalendarDate | undefined>(() => {
    const focused = toCalendarDate(focusedDate.value)
    const month = visibleMonth.value
    const showsFocusedDate =
      isSameMonth(focused, month) ||
      (focusMovedInThisMonth.value &&
        gridDates.value.some((date) => isSameDay(date, focused)))
    if (showsFocusedDate && isWithinBounds(focused)) {
      return focused
    }
    const fallback = clampToFocusBounds(month.set({ day: focused.day }))
    return isSameMonth(fallback, month) && isWithinBounds(fallback)
      ? fallback
      : undefined
  })

  /** Keys move from the date that can hold DOM focus, not a hidden one. */
  function keyboardOrigin(): CalendarDate {
    return tabStopDate.value ?? toCalendarDate(focusedDate.value)
  }

  const effectiveWeekStart = computed(
    () => weekStartsOn.value ?? resolveLocaleWeekStart(locale.value),
  )

  const gridDates = computed(() =>
    getMonthGridDates(
      visibleMonth.value,
      locale.value,
      effectiveWeekStart.value,
    ),
  )

  const weekRows = computed(() => chunkWeekRows(gridDates.value))

  const weekdayLabels = computed(() =>
    formatWeekdayLabels(locale.value, effectiveWeekStart.value),
  )

  const monthYearLabel = computed(() =>
    formatMonthYearLabel(visibleMonth.value, locale.value),
  )

  function isOutsideMonth(date: CalendarDate): boolean {
    return date.month !== visibleMonth.value.month
  }

  /** Hard keyboard focus bounds (min/max, years 0001–9999, root disabled). */
  function isDateFocusDisabled(date: CalendarDate): boolean {
    return disabled.value || !isWithinBounds(date)
  }

  /** Consumer-marked unavailable dates: focusable but not selectable. */
  function isDateUnavailable(date: CalendarDate): boolean {
    return isDateDisabled.value?.(date) ?? false
  }

  function isDateDisabledForInteraction(date: CalendarDate): boolean {
    return isDateFocusDisabled(date) || isDateUnavailable(date)
  }

  function isDateSelectionDisabled(date: CalendarDate): boolean {
    return (
      isDateFocusDisabled(date) ||
      isDateUnavailable(date) ||
      isOutsideMonth(date)
    )
  }

  function getCellState(date: CalendarDate): GhostCalendarCellState {
    const value = modelValue.value
    if (Array.isArray(value)) {
      return (value as readonly CalendarDate[]).some((chosen) =>
        isSameDay(chosen, date),
      )
        ? 'selected'
        : 'none'
    }
    if (selectionMode.value === 'single') {
      if (
        value instanceof CalendarDate &&
        isSameDay(toCalendarDate(value), date)
      ) {
        return 'selected'
      }
      return 'none'
    }
    if (!isCalendarRangeValue(value)) {
      return 'none'
    }
    const { start, end } = value
    if (
      isSameDay(toCalendarDate(start), date) &&
      isSameDay(toCalendarDate(end), date)
    ) {
      return 'selected'
    }
    if (isSameDay(toCalendarDate(start), date)) {
      return 'range-start'
    }
    if (isSameDay(toCalendarDate(end), date)) {
      return 'range-end'
    }
    if (isBetweenInclusive(date, toCalendarDate(start), toCalendarDate(end))) {
      return 'range-middle'
    }
    return 'none'
  }

  function isDateFocused(date: CalendarDate): boolean {
    return (
      tabStopDate.value !== undefined &&
      isSameDay(tabStopDate.value, toCalendarDate(date))
    )
  }

  function setVisibleMonth(month: CalendarDate, announce = true): void {
    const normalized = normalizeVisibleMonth(month)
    if (isSameMonth(normalized, visibleMonth.value)) {
      return
    }
    visibleMonth.value = normalized
    if (announce) {
      announceMonth.value = formatMonthYearLabel(normalized, locale.value)
    }
  }

  /** Selection proposal for an accepted activation of `date`. */
  function nextSelection(date: CalendarDate): GhostCalendarSelection<AnyMode> {
    if (selectionMode.value === 'single') {
      return date
    }

    const current = modelValue.value
    if (Array.isArray(current)) {
      const others = (current as readonly CalendarDate[]).filter(
        (chosen) => !isSameDay(chosen, date),
      )
      return others.length < current.length
        ? others
        : toSortedDates([...others, date])
    }
    if (!isCalendarRangeValue(current)) {
      return { start: date, end: date }
    }

    const { start, end } = current
    const hasSpan = !isSameDay(start, end)
    if (!hasSpan) {
      const startDate = toCalendarDate(start)
      if (compareCalendarDate(date, startDate) < 0) {
        return { start: date, end: startDate }
      }
      return { start: startDate, end: date }
    }

    return { start: date, end: date }
  }

  function selectDate(date: CalendarDate): void {
    if (isDateSelectionDisabled(date)) {
      return
    }
    modelValue.value = nextSelection(date)
    setFocusedDate(date, { announce: false })
    // Fires after the model proposal so listeners see `update:modelValue`
    // first. A pending range start is shaped like a completed one-day range,
    // so wrappers that must tell the two apart count `select` activations
    // instead of reading the proposed value.
    options.onSelect?.(date)
  }

  function setFocusedDate(
    date: CalendarDate,
    opts?: { announce?: boolean },
  ): void {
    const normalizedDate = toCalendarDate(date)
    if (!isSameDay(normalizedDate, toCalendarDate(focusedDate.value))) {
      focusedDate.value = normalizedDate
    }
    focusMovedInThisMonth.value = true
    if (
      !isSameMonth(normalizeVisibleMonth(normalizedDate), visibleMonth.value)
    ) {
      setVisibleMonth(normalizedDate, opts?.announce ?? true)
    }
  }

  function clampToFocusBounds(date: CalendarDate): CalendarDate {
    const normalized = clampToSupportedDates(toCalendarDate(date))
    if (minValue.value && compareCalendarDate(normalized, minValue.value) < 0) {
      return toCalendarDate(minValue.value)
    }
    if (maxValue.value && compareCalendarDate(normalized, maxValue.value) > 0) {
      return toCalendarDate(maxValue.value)
    }
    return normalized
  }

  /**
   * Steps by `days` until the target is inside min/max, or give up at the
   * bound or at the first or last supported date.
   */
  function findInBoundsStep(
    from: CalendarDate,
    days: number,
  ): CalendarDate | undefined {
    let current = toCalendarDate(from)
    for (let attempt = 0; attempt < 366; attempt += 1) {
      const next = addCalendarDays(current, days)
      if (!next) {
        return undefined
      }
      if (!isDateFocusDisabled(next)) {
        return next
      }
      if (
        minValue.value &&
        compareCalendarDate(next, minValue.value) < 0 &&
        compareCalendarDate(current, minValue.value) <= 0
      ) {
        return undefined
      }
      if (
        maxValue.value &&
        compareCalendarDate(next, maxValue.value) > 0 &&
        compareCalendarDate(current, maxValue.value) >= 0
      ) {
        return undefined
      }
      current = next
    }
    return undefined
  }

  function focusNextDay(reverse = false): void {
    const next = findInBoundsStep(keyboardOrigin(), reverse ? -1 : 1)
    if (next) {
      setFocusedDate(next)
    }
  }

  function focusNextWeek(reverse = false): void {
    const next = findInBoundsStep(keyboardOrigin(), reverse ? -7 : 7)
    if (next) {
      setFocusedDate(next)
    }
  }

  function focusWeekBoundary(end = false): void {
    // The same week start as the grid, so Home and End stay in the shown row.
    const weekStart = resolveWeekStartName(effectiveWeekStart.value)
    const boundaryOf = end ? endOfWeek : startOfWeek
    const boundary = boundaryOf(keyboardOrigin(), locale.value, weekStart)
    setFocusedDate(clampToFocusBounds(toCalendarDate(boundary)))
  }

  function focusNextMonth(reverse = false): void {
    const nextFocus = addCalendarDuration(
      keyboardOrigin(),
      calendarDurationMonths(reverse ? -1 : 1),
    )
    setFocusedDate(clampToFocusBounds(nextFocus))
  }

  function focusNextYear(reverse = false): void {
    const nextFocus = addCalendarDuration(
      keyboardOrigin(),
      calendarDurationYears(reverse ? -1 : 1),
    )
    setFocusedDate(clampToFocusBounds(nextFocus))
  }

  function goToPreviousMonth(): void {
    setVisibleMonth(
      addCalendarDuration(visibleMonth.value, calendarDurationMonths(-1)),
    )
  }

  function goToNextMonth(): void {
    setVisibleMonth(
      addCalendarDuration(visibleMonth.value, calendarDurationMonths(1)),
    )
  }

  function registerHeadingId(id: string): void {
    headingId.value = id
  }

  function unregisterHeadingId(): void {
    headingId.value = undefined
  }

  return {
    modelValue,
    visibleMonth,
    selectionMode,
    locale,
    weekStartsOn,
    today,
    disabled,
    focusedDate,
    gridDates,
    weekRows,
    weekdayLabels,
    monthYearLabel,
    selectDate,
    isDateFocusDisabled,
    isDateUnavailable,
    isDateDisabledForInteraction,
    isDateSelectionDisabled,
    getCellState,
    isDateFocused,
    setFocusedDate,
    focusNextDay,
    focusNextWeek,
    focusWeekBoundary,
    focusNextMonth,
    focusNextYear,
    goToPreviousMonth,
    goToNextMonth,
    registerHeadingId,
    unregisterHeadingId,
    headingId,
    announceMonth,
  }
}
