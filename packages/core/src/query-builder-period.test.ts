/** @vitest-environment node */

import { afterEach, describe, expect, it, vi } from 'vitest'

import type { GhostQueryPeriod } from './query-builder.js'
import { resolveQueryPeriod } from './query-builder-period.js'

/*
 * The period table of docs/components/query-builder-spec.md §Relative dates.
 * Once released, these dates are part of the reference semantics: a saved
 * filter means something else if one of them changes.
 */

const TABLE: Record<GhostQueryPeriod, readonly [start: string, end: string]> = {
  today: ['2026-12-25', '2026-12-25'],
  yesterday: ['2026-12-24', '2026-12-24'],
  tomorrow: ['2026-12-26', '2026-12-26'],
  last7Days: ['2026-12-19', '2026-12-25'],
  last30Days: ['2026-11-26', '2026-12-25'],
  next7Days: ['2026-12-25', '2026-12-31'],
  next30Days: ['2026-12-25', '2027-01-23'],
  lastWeek: ['2026-12-14', '2026-12-20'],
  thisWeek: ['2026-12-21', '2026-12-27'],
  nextWeek: ['2026-12-28', '2027-01-03'],
  lastMonth: ['2026-11-01', '2026-11-30'],
  thisMonth: ['2026-12-01', '2026-12-31'],
  nextMonth: ['2027-01-01', '2027-01-31'],
  lastQuarter: ['2026-07-01', '2026-09-30'],
  thisQuarter: ['2026-10-01', '2026-12-31'],
  lastYear: ['2025-01-01', '2025-12-31'],
  thisYear: ['2026-01-01', '2026-12-31'],
}

afterEach(() => {
  vi.unstubAllEnvs()
})

function resolveAll(today: string) {
  return Object.fromEntries(
    Object.keys(TABLE).map((period) => {
      const { start, end } = resolveQueryPeriod(period as GhostQueryPeriod, {
        today,
      })
      return [period, [start, end]]
    }),
  )
}

describe('resolveQueryPeriod', () => {
  it.each([
    ['America/Chicago', 360],
    ['UTC', 0],
    ['Pacific/Kiritimati', -840],
  ])('resolves every period as in the spec on a host in %s', (zone, offset) => {
    vi.stubEnv('TZ', zone)
    // Proves that the zone took effect, or the test would show nothing.
    expect(new Date(2026, 11, 25).getTimezoneOffset()).toBe(offset)
    expect(resolveAll('2026-12-25')).toEqual(TABLE)
  })

  it('keeps whole days when the clocks change', () => {
    vi.stubEnv('TZ', 'America/Chicago')
    // The clocks go forward on 2026-03-08 and back on 2026-11-01.
    expect(resolveQueryPeriod('last7Days', { today: '2026-03-09' })).toEqual({
      start: '2026-03-03',
      end: '2026-03-09',
    })
    expect(resolveQueryPeriod('thisWeek', { today: '2026-11-01' })).toEqual({
      start: '2026-10-26',
      end: '2026-11-01',
    })
  })

  it.each<[GhostQueryPeriod, string, string, string]>([
    // A 31st has no counterpart in a shorter month.
    ['lastMonth', '2026-03-31', '2026-02-01', '2026-02-28'],
    ['nextMonth', '2026-01-31', '2026-02-01', '2026-02-28'],
    // Leap years, and 2100, which is not one.
    ['lastMonth', '2028-03-31', '2028-02-01', '2028-02-29'],
    ['tomorrow', '2028-02-28', '2028-02-29', '2028-02-29'],
    ['tomorrow', '2100-02-28', '2100-03-01', '2100-03-01'],
    // The turn of the year.
    ['yesterday', '2027-01-01', '2026-12-31', '2026-12-31'],
    ['lastMonth', '2027-01-15', '2026-12-01', '2026-12-31'],
    ['lastQuarter', '2027-02-01', '2026-10-01', '2026-12-31'],
    ['lastYear', '2027-01-01', '2026-01-01', '2026-12-31'],
    // First and last day of a quarter.
    ['thisQuarter', '2026-04-01', '2026-04-01', '2026-06-30'],
    ['thisQuarter', '2026-06-30', '2026-04-01', '2026-06-30'],
    // `Date.UTC` would read years 0 to 99 as 1900 to 1999.
    ['thisYear', '0050-06-01', '0050-01-01', '0050-12-31'],
  ])('resolves %s on %s to %s..%s', (period, today, start, end) => {
    expect(resolveQueryPeriod(period, { today })).toEqual({ start, end })
  })

  it.each<[0 | 1 | 6, string, string, string]>([
    [1, '2026-12-27', '2026-12-21', '2026-12-27'],
    [0, '2026-12-27', '2026-12-27', '2027-01-02'],
    [0, '2026-12-26', '2026-12-20', '2026-12-26'],
    [6, '2026-12-25', '2026-12-19', '2026-12-25'],
  ])(
    'starts the week on day %i: %s is in %s..%s',
    (weekStartsOn, today, start, end) => {
      expect(resolveQueryPeriod('thisWeek', { today, weekStartsOn })).toEqual({
        start,
        end,
      })
    },
  )

  it.each<[string, { today: string; weekStartsOn?: number }]>([
    // Names that follow the pattern of the others but are no period.
    ['nextQuarter', { today: '2026-12-25' }],
    ['this7Days', { today: '2026-12-25' }],
    ['toString', { today: '2026-12-25' }],
    ['today', { today: '2026-02-30' }],
    ['today', { today: '2026-12-25T10:00:00Z' }],
    ['today', { today: '' }],
    ['today', { today: '2026-12-25', weekStartsOn: 7 }],
    ['thisWeek', { today: '2026-12-25', weekStartsOn: -1 }],
    ['thisWeek', { today: '2026-12-25', weekStartsOn: 0.5 }],
  ])('throws a RangeError for %s with %o', (period, options) => {
    expect(() =>
      // Input from an untyped caller.
      resolveQueryPeriod(
        period as GhostQueryPeriod,
        options as Parameters<typeof resolveQueryPeriod>[1],
      ),
    ).toThrow(RangeError)
  })
})
