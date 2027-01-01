/** @vitest-environment node */

import {
  CalendarDate,
  JapaneseCalendar,
  parseDate,
  parseZonedDateTime,
  toCalendar,
  toZoned,
} from '@internationalized/date'
import { describe, expect, it, vi } from 'vitest'

import {
  createDateTimeline,
  createZonedTimeline,
  type TimelineTick,
  type TimelineUnit,
} from './timeline.js'

const HOUR = 1 / 24

/** 2027 is no leap year and 2028 is one. */
const fourYears = createDateTimeline({
  start: parseDate('2027-01-01'),
  finish: parseDate('2030-12-31'),
})

const startsOf = <TDate>(ticks: readonly TimelineTick<TDate>[]) =>
  ticks.map(({ start }) => String(start))

/** `length` days of a zone, starting at midnight. */
const zonedDays = (date: string, days: number, timeZone: string) => {
  const start = parseDate(date)
  return createZonedTimeline({
    start: toZoned(start, timeZone),
    end: toZoned(start.add({ days }), timeZone),
    timeZone,
  })
}

/** Clock hours and lengths in hours of the cells of a whole range. */
const hourCells = (
  timeline: ReturnType<typeof createZonedTimeline>,
  hours?: 1 | 3 | 6,
) =>
  timeline
    .ticks('hour', 0, timeline.length, hours)
    .map(({ start, from, to }) => [start.hour, Math.round((to - from) * 24)])

/** Cells follow each other from the start of the range to its end. */
function expectWholeRange(
  length: number,
  ticks: readonly TimelineTick<unknown>[],
): void {
  expect(ticks[0]?.from).toBe(0)
  expect(ticks.at(-1)?.to).toBe(length)
  for (const [index, tick] of ticks.entries()) {
    expect(tick.to).toBeGreaterThan(tick.from)
    if (index > 0) expect(tick.from).toBe(ticks[index - 1]?.to)
  }
}

describe('createDateTimeline', () => {
  it('turns each day of four years into a position and back', () => {
    expect(fourYears.length).toBe(1461)
    for (let day = 0; day < fourYears.length; day += 1) {
      const date = fourYears.dateAt(day)
      expect(fourYears.positionOf(date)).toBe(day)
    }
    expect(fourYears.dateAt(1460).toString()).toBe('2030-12-31')
  })

  it('has February 29 only in a leap year', () => {
    const after = (date: string) =>
      fourYears.dateAt(fourYears.positionOf(parseDate(date)) + 1).toString()
    expect(after('2027-02-28')).toBe('2027-03-01')
    expect(after('2028-02-28')).toBe('2028-02-29')
    const [february] = fourYears.ticks('month', 400, 401)
    expect(february).toMatchObject({ from: 396, to: 425 })
  })

  it('gives the day that holds a position, also outside the range', () => {
    expect(fourYears.dateAt(0.99).toString()).toBe('2027-01-01')
    expect(fourYears.dateAt(-0.5).toString()).toBe('2026-12-31')
    expect(fourYears.dateAt(1461).toString()).toBe('2031-01-01')
    expect(fourYears.positionOf(parseDate('2026-12-30'))).toBe(-2)
  })

  it('keeps a position on a grid line in the day that starts there', () => {
    // 2 days at 0.7px, then back: 1.9999999999999998.
    expect(fourYears.dateAt(2 - 2 ** -52).toString()).toBe('2027-01-03')
  })

  it.each([
    ['Sunday', 0, '2027-06-06'],
    ['Monday', 1, '2027-06-07'],
    ['Saturday', 6, '2027-06-05'],
  ] as const)('starts weeks on %s', (_name, firstDayOfWeek, second) => {
    const timeline = createDateTimeline({
      // A Tuesday, so the first week is cut.
      start: parseDate('2027-06-01'),
      finish: parseDate('2027-06-30'),
      firstDayOfWeek,
    })
    const ticks = timeline.ticks('week', 0, 30)
    expectWholeRange(timeline.length, ticks)
    expect(startsOf(ticks).slice(0, 2)).toEqual(['2027-06-01', second])
    for (const tick of ticks.slice(1, -1)) expect(tick.to - tick.from).toBe(7)
  })

  it('takes the first day of the week from the locale', () => {
    const second = (locale?: string) =>
      createDateTimeline({
        start: parseDate('2027-06-01'),
        finish: parseDate('2027-06-30'),
        ...(locale ? { locale } : {}),
      })
        .ticks('week', 0, 30)[1]
        ?.start.toString()
    expect(second()).toBe('2027-06-06')
    expect(second('en-GB')).toBe('2027-06-07')
    expect(second('ar-EG')).toBe('2027-06-05')
  })

  it.each([
    ['day', 1461],
    ['week', 210],
    ['month', 48],
    ['quarter', 16],
    ['year', 4],
  ] as const)('covers the range with each %s once', (unit, count) => {
    const ticks = fourYears.ticks(unit, 0, fourYears.length)
    expect(ticks).toHaveLength(count)
    expectWholeRange(fourYears.length, ticks)
    for (const { start, from } of ticks) {
      expect(fourYears.positionOf(start)).toBe(from)
    }
  })

  it('cuts the first and the last unit to the range', () => {
    const timeline = createDateTimeline({
      start: parseDate('2027-02-15'),
      finish: parseDate('2027-08-03'),
    })
    expect(timeline.ticks('quarter', 0, timeline.length)).toMatchObject([
      { from: 0, to: 45 },
      { from: 45, to: 136 },
      { from: 136, to: 170 },
    ])
    expect(startsOf(timeline.ticks('year', 0, 170))).toEqual(['2027-02-15'])
  })

  it('gives only the ticks that touch a part of the range', () => {
    expect(startsOf(fourYears.ticks('month', 31, 59))).toEqual(['2027-02-01'])
    expect(startsOf(fourYears.ticks('month', 30.5, 59.5))).toEqual([
      '2027-01-01',
      '2027-02-01',
      '2027-03-01',
    ])
    expect(startsOf(fourYears.ticks('day', -3, 1.5))).toEqual([
      '2027-01-01',
      '2027-01-02',
    ])
    expect(fourYears.ticks('day', -3, 0)).toEqual([])
    expect(fourYears.ticks('day', 1461, 1470)).toEqual([])
    expect(fourYears.ticks('day', 1460.5, 1470)).toHaveLength(1)
  })

  it('has no hours', () => {
    expect(fourYears.ticks('hour', 0, 10)).toEqual([])
  })

  it('is empty for a range that ends before it starts', () => {
    const timeline = createDateTimeline({
      start: parseDate('2027-06-02'),
      finish: parseDate('2027-05-01'),
    })
    expect(timeline.length).toBe(0)
    expect(timeline.ticks('day', 0, 10)).toEqual([])
  })

  it('works in a calendar with a short first year', () => {
    const japanese = new JapaneseCalendar()
    const timeline = createDateTimeline({
      // Reiwa began on May 1, 2019.
      start: toCalendar(new CalendarDate(2019, 3, 1), japanese),
      finish: toCalendar(new CalendarDate(2021, 2, 1), japanese),
    })
    const ticks = timeline.ticks('year', 0, timeline.length)
    expect(ticks.slice(-2).map(({ from }) => from)).toEqual([306, 672])
    expectWholeRange(timeline.length, ticks)
  })

  it('costs as much as the ticks it returns', () => {
    const start = parseDate('2000-01-01')
    const add = vi.spyOn(CalendarDate.prototype, 'add')
    const century = createDateTimeline({
      start,
      finish: parseDate('2099-12-31'),
    })
    expect(century.ticks('day', 36_000, 36_010)).toHaveLength(10)
    // One step for each tick, and none for the 36,000 days before them.
    expect(add.mock.calls.length).toBeLessThan(15)
    add.mockRestore()
  })
})

describe('createZonedTimeline', () => {
  it.each(['America/Chicago', 'Europe/Berlin', 'Australia/Lord_Howe'])(
    'turns each hour of four years in %s into a position and back',
    (timeZone) => {
      const timeline = zonedDays('2027-01-01', 1461, timeZone)
      expect(timeline.length).toBe(1461)
      // 35,064 hours, in steps that meet every hour of the day.
      for (let hour = 0; hour < 1461 * 24; hour += 7) {
        const position = hour * HOUR
        const date = timeline.dateAt(position)
        expect(timeline.positionOf(date)).toBeCloseTo(position, 9)
        expect(date.timeZone).toBe(timeZone)
      }
      const ticks = timeline.ticks('day', 0, timeline.length)
      expect(ticks).toHaveLength(1461)
      expectWholeRange(timeline.length, ticks)
      // Two clock changes a year, which make up for each other.
      const odd = ticks.filter(({ from, to }) => Math.abs(to - from - 1) > 1e-9)
      expect(odd).toHaveLength(8)
      for (const { start } of ticks) {
        expect([start.hour, start.minute]).toEqual([0, 0])
      }
    },
  )

  it('leaves out the hour that the clocks skip', () => {
    const march14 = zonedDays('2027-03-14', 1, 'America/Chicago')
    expect(march14.length).toBeCloseTo(23 * HOUR, 9)
    const hours = hourCells(march14)
    expect(hours).toHaveLength(23)
    expect(hours.slice(0, 4)).toEqual([
      [0, 1],
      [1, 1],
      [3, 1],
      [4, 1],
    ])
    expect(hourCells(march14, 3).slice(0, 2)).toEqual([
      [0, 2],
      [3, 3],
    ])
    expect(hourCells(march14, 6).map(([, length]) => length)).toEqual([
      5, 6, 6, 6,
    ])
  })

  it('has two cells for the hour that the clocks repeat', () => {
    const november7 = zonedDays('2027-11-07', 1, 'America/Chicago')
    const ticks = november7.ticks('hour', 0, november7.length)
    expect(ticks).toHaveLength(25)
    expect(startsOf(ticks).slice(1, 3)).toEqual([
      '2027-11-07T01:00:00-05:00[America/Chicago]',
      '2027-11-07T01:00:00-06:00[America/Chicago]',
    ])
    expectWholeRange(november7.length, ticks)
    expect(hourCells(november7, 3)[0]).toEqual([0, 4])
  })

  it('does not repeat a longer cell whose first hour repeats', () => {
    // At 4 AM the clocks go back to 3 AM.
    const october31 = zonedDays('2027-10-31', 1, 'Europe/Athens')
    expect(hourCells(october31, 3).slice(0, 3)).toEqual([
      [0, 3],
      [3, 4],
      [6, 3],
    ])
  })

  it('goes on at whole hours after a clock change of half an hour', () => {
    const april4 = zonedDays('2027-04-04', 1, 'Australia/Lord_Howe')
    const ticks = april4.ticks('hour', 0, april4.length)
    expect(april4.length).toBeCloseTo(24.5 * HOUR, 9)
    expect(ticks).toHaveLength(24)
    for (const { start } of ticks) expect(start.minute).toBe(0)
    expectWholeRange(april4.length, ticks)
  })

  it('starts a day at its first time where the clocks skip midnight', () => {
    const cairo = zonedDays('2027-04-30', 1, 'Africa/Cairo')
    expect(hourCells(cairo, 3).slice(0, 2)).toEqual([
      [1, 2],
      [3, 3],
    ])
    expect(cairo.ticks('day', 0, 1)[0]?.start.hour).toBe(1)
  })

  it('has no cell for a date that the zone skipped', () => {
    const samoa = zonedDays('2011-12-28', 5, 'Pacific/Apia')
    expect(
      samoa.ticks('day', 0, samoa.length).map(({ start }) => start.day),
    ).toEqual([28, 29, 31, 1])
  })

  it('cuts the first and the last hours to the range', () => {
    const timeline = createZonedTimeline({
      start: parseZonedDateTime('2027-06-01T08:30[America/Chicago]'),
      end: parseZonedDateTime('2027-06-01T13:00[America/Chicago]'),
      timeZone: 'America/Chicago',
    })
    const ticks = timeline.ticks('hour', 0, timeline.length, 3)
    expect(
      ticks.map(({ start, from, to }) => [
        `${String(start.hour)}:${String(start.minute)}`,
        Math.round((to - from) * 48) / 2,
      ]),
    ).toEqual([
      ['8:30', 0.5],
      ['9:0', 3],
      ['12:0', 1],
    ])
  })

  it('shows days of its own zone for times of another one', () => {
    const timeline = createZonedTimeline({
      start: parseZonedDateTime('2027-06-01T05:00[UTC]'),
      end: parseZonedDateTime('2027-06-03T05:00[UTC]'),
      timeZone: 'America/Chicago',
    })
    expect(startsOf(timeline.ticks('day', 0, 2))).toEqual([
      '2027-06-01T00:00:00-05:00[America/Chicago]',
      '2027-06-02T00:00:00-05:00[America/Chicago]',
    ])
  })

  it.each(['day', 'week', 'month', 'quarter', 'year'] as TimelineUnit[])(
    'starts each %s at the first time of its first day',
    (unit) => {
      const timeline = zonedDays('2027-01-01', 1461, 'Europe/Berlin')
      const ticks = timeline.ticks(unit, 0, timeline.length)
      const dates = createDateTimeline({
        start: parseDate('2027-01-01'),
        finish: parseDate('2030-12-31'),
      }).ticks(unit, 0, 1461)
      expect(startsOf(ticks).map((text) => text.slice(0, 10))).toEqual(
        startsOf(dates),
      )
      for (const { start, from } of ticks) {
        expect(timeline.positionOf(start)).toBe(from)
      }
    },
  )

  it('is empty for a range that ends before it starts', () => {
    const start = parseZonedDateTime('2027-06-02T00:00[UTC]')
    const timeline = createZonedTimeline({
      start,
      end: start.subtract({ hours: 1 }),
      timeZone: 'UTC',
    })
    expect(timeline.length).toBe(0)
    expect(timeline.ticks('hour', 0, 1)).toEqual([])
  })
})
