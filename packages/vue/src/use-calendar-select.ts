import type { CalendarDate } from '@internationalized/date'
import {
  computed,
  inject,
  nextTick,
  onMounted,
  useAttrs,
  watch,
  type ComputedRef,
  type ShallowRef,
} from 'vue'

import {
  clampToSupportedDates,
  compareCalendarDate,
  toCalendarDate,
} from './calendar-date-math'
import {
  ghostCalendarContextKey,
  type GhostCalendarContext,
} from './ghost-calendar'

/** One native option of a month or year select. */
export interface CalendarSelectOption {
  value: number
  label: string
  disabled?: boolean
}

export function injectCalendar(part: string): GhostCalendarContext {
  const context = inject(ghostCalendarContextKey)
  if (!context) {
    throw new Error(`${part} must be used inside GhostCalendar`)
  }
  return context
}

/** The date itself, or the bound of the calendar that it lies beyond. */
export function clampToCalendarBounds(
  date: CalendarDate,
  { minValue, maxValue }: GhostCalendarContext,
): CalendarDate {
  const min = minValue.value
  const max = maxValue.value
  if (min && compareCalendarDate(date, min) < 0) {
    return clampToSupportedDates(toCalendarDate(min))
  }
  if (max && compareCalendarDate(date, max) > 0) {
    return clampToSupportedDates(toCalendarDate(max))
  }
  return date
}

/**
 * The first of the month nearest to `month` that has a date inside the bounds.
 * `month` is the first day of its month, which can lie before `minValue` in a
 * month that `minValue` itself is in, so the month is compared and not the day.
 */
export function nearestAvailableMonth(
  month: CalendarDate,
  context: GhostCalendarContext,
): CalendarDate {
  return clampToCalendarBounds(month, context).set({ day: 1 })
}

export interface CalendarSelectOptions {
  /** `data-part` of the select, which also names its class. */
  part: 'month-select' | 'year-select'
  /** Default accessible name. */
  label: string
  context: GhostCalendarContext
  host: Readonly<ShallowRef<HTMLSelectElement | null>>
  /** The month or year that the calendar shows. */
  current: () => number
  /** Month to show for the chosen value. */
  monthFor: (value: number) => CalendarDate
}

export interface CalendarSelect {
  selectAttrs: ComputedRef<Record<string, unknown>>
  handleChange: () => void
}

/** What the month and the year select share: attributes, change and value. */
export function useCalendarSelect(
  options: CalendarSelectOptions,
): CalendarSelect {
  const { context, host } = options
  const attrs = useAttrs()

  const selectAttrs = computed(() => {
    const rest: Record<string, unknown> = { ...attrs }
    // The calendar owns the value, and one month shows at a time.
    delete rest['value']
    delete rest['multiple']
    return {
      ...rest,
      class: [`ghost-calendar-${options.part}`, attrs.class],
      'data-part': options.part,
      'data-ghost-calendar': '',
      'aria-label':
        attrs['aria-label'] ??
        (attrs['aria-labelledby'] ? undefined : options.label),
      disabled: context.disabled.value ? true : attrs['disabled'],
    }
  })

  /** The browser changes a select by itself, so the shown month is put back. */
  function showCurrent(): void {
    if (host.value) {
      host.value.value = String(options.current())
    }
  }

  function handleChange(): void {
    const chosen = Number(host.value?.value)
    const from = context.visibleMonth.value
    const month = options.monthFor(chosen)
    context.visibleMonth.value = month
    // The select reads its own new value. Only a month that changed along with
    // the year needs words. The text is emptied otherwise, so that the same
    // month is read out again the next time.
    context.announceMonth.value = ''
    // A parent that controls the month can refuse the change.
    void nextTick(() => {
      const shown = context.visibleMonth.value
      if (options.part === 'year-select' && shown.month !== from.month) {
        context.announceMonth.value = context.monthYearLabel.value
      }
      showCurrent()
    })
  }

  onMounted(showCurrent)
  watch(() => context.visibleMonth.value.toString(), showCurrent, {
    flush: 'post',
  })

  return { selectAttrs, handleChange }
}
