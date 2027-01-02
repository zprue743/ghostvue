import type { TimelineTick } from '@ghostvue/core/timeline'
import { toCalendarDate, type ZonedDateTime } from '@internationalized/date'

import { normalizeSpaces } from './clock-changes'
import type { SchedulerFormat, SchedulerMessages } from './ghost-scheduler'

/*
 * The texts over the rows of GhostSchedulerRows. They are for the eye only: each
 * event says its own date.
 */

/** From this width on, a day has room for its weekday and month. */
const NAMED_DAY_WIDTH = 96

/** A label such as "10 AM" needs this much. */
const HOUR_LABEL_WIDTH = 48

/**
 * The header cells at a zoom. Hours that are too narrow for their labels are joined,
 * so every second or third one has a label instead of only the short ones.
 */
export function joinHours(
  ticks: readonly TimelineTick<ZonedDateTime>[],
  zoom: number,
): readonly TimelineTick<ZonedDateTime>[] {
  if (ticks[0]?.unit !== 'hour') return ticks
  const step =
    [1, 2, 3, 6, 12].find((hours) => (hours * zoom) / 24 >= HOUR_LABEL_WIDTH) ??
    24
  const end = ticks.at(-1)?.to ?? 0
  return ticks
    .filter(({ start }) => start.hour % step === 0)
    .map((tick, at, kept) => ({ ...tick, to: kept[at + 1]?.from ?? end }))
}

/** Makes the label of a header cell. Dates come from `Intl`, in one zone. */
export function createTickLabels(
  locale: string,
  timeZone: string,
  messages: SchedulerMessages,
  format: SchedulerFormat,
): (tick: TimelineTick<ZonedDateTime>, isTop: boolean, zoom: number) => string {
  const formats = new Map<string, Intl.DateTimeFormat>()
  const read = (
    { start }: TimelineTick<ZonedDateTime>,
    options: Intl.DateTimeFormatOptions,
  ) => {
    const key = JSON.stringify(options)
    let formatter = formats.get(key)
    if (!formatter) {
      formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone })
      formats.set(key, formatter)
    }
    return normalizeSpaces(formatter.format(start.toDate()))
  }
  return (tick, isTop, zoom) => {
    switch (tick.unit) {
      case 'hour':
        return read(tick, { hour: 'numeric' })
      case 'day':
        return isTop || zoom >= NAMED_DAY_WIDTH
          ? messages.dayHeading(toCalendarDate(tick.start), format)
          : read(tick, { day: 'numeric' })
      case 'week':
        return read(tick, { month: 'short', day: 'numeric' })
      case 'month':
        return isTop
          ? read(tick, { month: 'long', year: 'numeric' })
          : read(tick, { month: 'short' })
      default:
        return read(tick, { year: 'numeric' })
    }
  }
}
