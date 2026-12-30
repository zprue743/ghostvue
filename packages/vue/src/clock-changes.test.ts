import {
  fromAbsolute,
  toCalendarDateTime,
  toZoned,
  type ZonedDateTime,
} from '@internationalized/date'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { repeatedOccurrence } from './clock-changes'

const MINUTE = 60_000

/** The definition: the earlier and later instants of a reading differ. */
function byReading(value: ZonedDateTime): 'first' | 'second' | undefined {
  const wall = toCalendarDateTime(value)
  const earlier = toZoned(wall, value.timeZone, 'earlier')
  const later = toZoned(wall, value.timeZone, 'later')
  if (earlier.compare(later) === 0) return undefined
  return value.compare(earlier) === 0 ? 'first' : 'second'
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('repeatedOccurrence', () => {
  it.each([
    ['clocks go back an hour', 'America/Chicago', '2027-11-07T07:00Z', 60],
    [
      'clocks go back half an hour',
      'Australia/Lord_Howe',
      '2027-04-03T15:00Z',
      30,
    ],
    ['clocks go back at midnight', 'America/Havana', '2027-11-07T05:00Z', 60],
    [
      'clocks go back a whole day',
      'Pacific/Kwajalein',
      '1969-09-30T13:00Z',
      1380,
    ],
    ['clocks go forward', 'America/Chicago', '2027-03-14T08:00Z', 0],
    ['a date is skipped', 'Pacific/Apia', '2011-12-30T10:00Z', 0],
    ['clocks never change', 'UTC', '2027-11-07T07:00Z', 0],
  ])('names both readings where %s', (_case, timeZone, change, minutes) => {
    const at = Date.parse(change)
    const found = { first: 0, second: 0 }
    // Two days around the change and past it, in steps of ten minutes.
    for (let step = -300; step <= 300; step += 1) {
      const value = fromAbsolute(at + step * 10 * MINUTE, timeZone)
      const which = repeatedOccurrence(value)
      expect(which, value.toString()).toBe(byReading(value))
      if (which) found[which] += 1
    }
    expect(found).toEqual({ first: minutes / 10, second: minutes / 10 })
  })

  it('reads the zone twice for a time on any other day', () => {
    const value = fromAbsolute(
      Date.parse('2027-06-08T14:00Z'),
      'America/Chicago',
    )
    const reads = vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts')
    expect(repeatedOccurrence(value)).toBeUndefined()
    // The Scheduler asks this for each time it writes, up to four per event.
    expect(reads.mock.calls.length).toBeLessThanOrEqual(2)
  })
})
