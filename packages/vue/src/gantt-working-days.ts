import type { CalendarDate } from '@internationalized/date'

/* Lengths in working days, for what a person asks for before anything is planned. */

/** As in `GanttProject`. Without one, every day is worked. */
type IsNonWorkingDay = ((date: CalendarDate) => boolean) | undefined

/** Where the search for working days ends, as in `planGantt`. */
const SEARCH_DAYS = 3660

/** The last day of a task that starts on `start` and takes `days` working days. */
export function finishAfter(
  start: CalendarDate,
  days: number,
  isNonWorkingDay: IsNonWorkingDay,
): CalendarDate {
  if (isNonWorkingDay) {
    let left = days
    for (let offset = 0; offset < SEARCH_DAYS; offset += 1) {
      const date = start.add({ days: offset })
      if (!isNonWorkingDay(date)) left -= 1
      if (left <= 0) return date
    }
  }
  return start.add({ days: days - 1 })
}

/** Working days from `start` to `finish`, both included. */
export function countWorkdays(
  start: CalendarDate,
  finish: CalendarDate,
  isNonWorkingDay: IsNonWorkingDay,
): number {
  const days = Math.max(0, finish.compare(start) + 1)
  if (!isNonWorkingDay) return days
  let count = 0
  for (let offset = 0; offset < days; offset += 1) {
    if (!isNonWorkingDay(start.add({ days: offset }))) count += 1
  }
  return count
}
