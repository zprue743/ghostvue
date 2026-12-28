import { layoutSchedule } from '@ghostvue/core/scheduler'
import { parseZonedDateTime, toTime } from '@internationalized/date'
import { describe, expect, it } from 'vitest'

import { instantMs, zonedAt } from './clock-changes'
import {
  dayPieces,
  instantOnAxis,
  layoutDayAxis,
  placeInDays,
  snapInDays,
  type SchedulerDayAxis,
} from './scheduler-days'

/*
 * The shared clock axis of the scheduler's day columns
 * (docs/components/scheduler-spec.md#scheduler-additions-0-10-days).
 */

const HOUR = 3_600_000
const MINUTE = 60_000

const at = (text: string, zone: string) =>
  instantMs(parseZonedDateTime(`${text}[${zone}]`))

function daysOf(from: string, to: string, zone: string) {
  const layout = layoutSchedule(
    [],
    {
      start: parseZonedDateTime(`${from}[${zone}]`),
      end: parseZonedDateTime(`${to}[${zone}]`),
    },
    zone,
  )
  return { layout, axis: layoutDayAxis(layout, zone) }
}

const keys = (axis: SchedulerDayAxis) => axis.columns.map(({ key }) => key)
const missing = (axis: SchedulerDayAxis, key: string) =>
  axis.columns.find((column) => column.key === key)?.missing
const hourText = (axis: SchedulerDayAxis) =>
  axis.hours.map(({ offset, instant }) => [
    offset,
    toTime(instant).toString().slice(0, 5),
  ])

const CHICAGO = 'America/Chicago'
const LORD_HOWE = 'Australia/Lord_Howe'
const SANTIAGO = 'America/Santiago'

/* One day and one week around both clock changes of three zones in 2027. */
const CHANGES = [
  {
    name: 'Chicago, an hour is skipped',
    zone: CHICAGO,
    day: '2027-03-14',
    week: ['2027-03-08', '2027-03-15'],
    minutes: [23 * 60, 24 * 60],
    gaps: { own: [{ offset: 120, length: 60 }], others: [] },
  },
  {
    name: 'Chicago, an hour is repeated',
    zone: CHICAGO,
    day: '2027-11-07',
    week: ['2027-11-01', '2027-11-08'],
    minutes: [25 * 60, 25 * 60],
    gaps: { own: [], others: [{ offset: 120, length: 60 }] },
  },
  {
    name: 'Lord Howe, half an hour is skipped',
    zone: LORD_HOWE,
    day: '2027-10-03',
    week: ['2027-09-28', '2027-10-05'],
    minutes: [23.5 * 60, 24 * 60],
    gaps: { own: [{ offset: 120, length: 30 }], others: [] },
  },
  {
    name: 'Lord Howe, half an hour is repeated',
    zone: LORD_HOWE,
    day: '2027-04-04',
    week: ['2027-04-01', '2027-04-08'],
    minutes: [24.5 * 60, 24.5 * 60],
    gaps: { own: [], others: [{ offset: 120, length: 30 }] },
  },
  {
    name: 'Santiago, the hour after midnight is skipped',
    zone: SANTIAGO,
    day: '2027-09-05',
    week: ['2027-09-01', '2027-09-08'],
    minutes: [23 * 60, 24 * 60],
    gaps: { own: [{ offset: 0, length: 60 }], others: [] },
  },
  {
    name: 'Santiago, the hour before midnight is repeated',
    zone: SANTIAGO,
    day: '2027-04-03',
    week: ['2027-04-01', '2027-04-08'],
    minutes: [25 * 60, 25 * 60],
    gaps: { own: [], others: [{ offset: 24 * 60, length: 60 }] },
  },
] as const

/* The dates after `date`, for a range that ends at a midnight. */
const next = (date: string) =>
  new Date(Date.parse(date) + 24 * HOUR).toISOString().slice(0, 10)

describe('layoutDayAxis', () => {
  it('has a column for each local date the range touches', () => {
    const { axis } = daysOf('2027-06-07T08:00', '2027-06-09T18:00', CHICAGO)
    expect(keys(axis)).toEqual(['2027-06-07', '2027-06-08', '2027-06-09'])
    expect(axis.columns.map(({ date }) => date.toString())).toEqual(keys(axis))
    // An end at midnight touches no further date.
    expect(
      keys(daysOf('2027-06-07T00:00', '2027-06-08T00:00', CHICAGO).axis),
    ).toEqual(['2027-06-07'])
  })

  it('holds each clock time that at least one shown day has', () => {
    const { axis } = daysOf('2027-06-07T08:00', '2027-06-07T18:00', CHICAGO)
    expect(axis.minutes).toBe(600)
    expect(hourText(axis).slice(0, 2)).toEqual([
      [0, '08:00'],
      [60, '09:00'],
    ])
    expect(missing(axis, '2027-06-07')).toEqual([])
  })

  it('hatches what a day of a shorter range leaves out', () => {
    const { axis } = daysOf('2027-06-07T08:00', '2027-06-09T18:00', CHICAGO)
    expect(axis.minutes).toBe(24 * 60)
    expect(missing(axis, '2027-06-07')).toEqual([{ offset: 0, length: 480 }])
    expect(missing(axis, '2027-06-08')).toEqual([])
    expect(missing(axis, '2027-06-09')).toEqual([{ offset: 1080, length: 360 }])
  })

  it('leaves out the clock times that no shown day has', () => {
    const { axis } = daysOf('2027-06-07T20:00', '2027-06-08T02:00', CHICAGO)
    expect(axis.minutes).toBe(360)
    expect(hourText(axis)).toEqual([
      [0, '00:00'],
      [60, '01:00'],
      [120, '20:00'],
      [180, '21:00'],
      [240, '22:00'],
      [300, '23:00'],
    ])
  })

  it('shows a date that a clock change skipped in no column', () => {
    const { axis } = daysOf(
      '2011-12-29T00:00',
      '2012-01-01T00:00',
      'Pacific/Apia',
    )
    expect(keys(axis)).toEqual(['2011-12-29', '2011-12-31'])
    expect(axis.minutes).toBe(24 * 60)
  })

  it('has no columns in an invalid range', () => {
    const { axis } = daysOf('2027-06-08T00:00', '2027-06-07T00:00', CHICAGO)
    expect(axis).toEqual({ minutes: 0, columns: [], hours: [] })
  })

  describe.each(CHANGES)('$name', ({ zone, day, week, minutes, gaps }) => {
    const oneDay = daysOf(`${day}T00:00`, `${next(day)}T00:00`, zone)
    const wholeWeek = daysOf(`${week[0]}T00:00`, `${week[1]}T00:00`, zone)

    it('measures the axis and hatches what a day does not have', () => {
      expect(oneDay.axis.minutes).toBe(minutes[0])
      expect(oneDay.axis.columns).toHaveLength(1)
      expect(missing(oneDay.axis, day)).toEqual([])
      expect(wholeWeek.axis.minutes).toBe(minutes[1])
      expect(wholeWeek.axis.columns).toHaveLength(7)
      for (const { key, missing: hatched } of wholeWeek.axis.columns) {
        expect(hatched).toEqual(key === day ? gaps.own : gaps.others)
      }
    })

    it.each([
      ['one day', oneDay],
      ['a week', wholeWeek],
    ])(
      'gives a clock time one height, and times that go down, in %s',
      (_, { layout, axis }) => {
        const heights = new Map<string, number>()
        const last = new Map<number, number>()
        const passes = new Map<string, number>()
        for (let ms = layout.startMs; ms < layout.endMs; ms += 5 * MINUTE) {
          const place = placeInDays(axis, ms)
          const local = zonedAt(ms, zone)
          const clock = toTime(local).toString()
          const date = local.toString().slice(0, 10)
          expect(axis.columns[place?.column ?? -1]?.key).toBe(date)
          const offset = place?.offset ?? Number.NaN
          // Down in its column, and inside the axis.
          expect(offset).toBeGreaterThan(last.get(place?.column ?? -1) ?? -1)
          expect(offset).toBeLessThan(axis.minutes)
          last.set(place?.column ?? -1, offset)
          // The second pass through a repeated time has a height of its own.
          const pass = (passes.get(`${date} ${clock}`) ?? 0) + 1
          passes.set(`${date} ${clock}`, pass)
          const known = heights.get(`${clock} ${String(pass)}`)
          if (known !== undefined) expect(offset).toBe(known)
          heights.set(`${clock} ${String(pass)}`, offset)
        }
      },
    )
  })

  it('puts a second pass that the range cuts off after the whole first pass', () => {
    const { layout, axis } = daysOf(
      '2027-11-06T00:00',
      '2027-11-07T01:30-06:00',
      CHICAGO,
    )
    expect(axis.minutes).toBe(24 * 60 + 30)
    const heights = ['00:30-05:00', '01:30-05:00', '01:00-06:00'].map(
      (time) => placeInDays(axis, at(`2027-11-07T${time}`, CHICAGO))?.offset,
    )
    expect(heights).toEqual([30, 90, 120])
    expect(placeInDays(axis, layout.endMs, true)?.offset).toBe(150)
    expect(missing(axis, '2027-11-06')).toEqual([{ offset: 120, length: 30 }])
    expect(missing(axis, '2027-11-07')).toEqual([
      { offset: 150, length: 22 * 60 },
    ])
  })

  /* Each first instant after a clock change, for ranges that start and end
     around it. */
  it.each([
    [CHICAGO, '2027-03-14T03:00'],
    [CHICAGO, '2027-11-07T01:00-06:00'],
    [LORD_HOWE, '2027-10-03T02:30'],
    [LORD_HOWE, '2027-04-04T01:30+10:30'],
    [SANTIAGO, '2027-09-05T01:00'],
    [SANTIAGO, '2027-04-03T23:00-04:00'],
    ['Asia/Beirut', '2027-10-30T23:00+02:00'],
  ])(
    'gives each instant one place in any range around a change: %s, %s',
    (zone, change) => {
      const half = 30 * MINUTE
      const changeMs = at(change, zone)
      for (const before of [-118, -48, -3, -1, 0, 1]) {
        for (let after = before + 1; after <= 8; after++) {
          const layout = layoutSchedule(
            [],
            {
              start: zonedAt(changeMs + before * half, zone),
              end: zonedAt(changeMs + after * half, zone),
            },
            zone,
          )
          const axis = layoutDayAxis(layout, zone)
          const range = `${String(before)} to ${String(after)} half hours`
          for (const { parts, missing: hatched } of axis.columns) {
            // Parts and hatches cover the axis, and time goes down.
            const spans = parts.map(({ startMs, endMs, offset }) => ({
              offset,
              length: (endMs - startMs) / MINUTE,
            }))
            let height = 0
            for (const { offset, length } of [...spans, ...hatched].sort(
              (one, other) => one.offset - other.offset,
            )) {
              expect(offset, range).toBe(height)
              height += length
            }
            expect(height, range).toBe(axis.minutes)
            const offsets = parts.map(({ offset }) => offset)
            expect(
              [...offsets].sort((one, other) => one - other),
              range,
            ).toEqual(offsets)
          }
          for (let ms = layout.startMs; ms < layout.endMs; ms += half) {
            const place = placeInDays(axis, ms)
            expect(
              instantOnAxis(axis, place?.column ?? -1, place?.offset ?? -1),
              range,
            ).toBe(ms)
          }
        }
      }
    },
  )

  it('names an hour after a day that has it once', () => {
    const { axis } = daysOf('2027-11-07T00:00', '2027-11-09T00:00', CHICAGO)
    expect(
      axis.hours
        .slice(0, 4)
        .map(({ offset, instant }) => [offset, instant.toString()]),
    ).toEqual([
      [0, '2027-11-07T00:00:00-05:00[America/Chicago]'],
      // Monday's, because Sunday has 1:00 AM twice.
      [60, '2027-11-08T01:00:00-06:00[America/Chicago]'],
      [120, '2027-11-07T01:00:00-06:00[America/Chicago]'],
      [180, '2027-11-07T02:00:00-06:00[America/Chicago]'],
    ])
  })
})

describe('dayPieces', () => {
  const spring = daysOf('2027-03-08T00:00', '2027-03-15T00:00', CHICAGO).axis
  const fall = daysOf('2027-11-01T00:00', '2027-11-08T00:00', CHICAGO).axis

  const pieces = (axis: SchedulerDayAxis, from: string, to: string) =>
    dayPieces(axis, at(from, CHICAGO), at(to, CHICAGO))

  it('places an event in its column', () => {
    expect(pieces(spring, '2027-03-10T09:00', '2027-03-10T10:30')).toEqual([
      { column: 2, offset: 540, length: 90 },
    ])
  })

  it('draws an event over an hour that its day skips', () => {
    // Three hours long, and four hours high.
    expect(pieces(spring, '2027-03-14T01:00', '2027-03-14T05:00')).toEqual([
      { column: 6, offset: 60, length: 240 },
    ])
  })

  it('draws an event over an hour that only another day repeats', () => {
    expect(pieces(fall, '2027-11-01T01:00', '2027-11-01T03:00')).toEqual([
      { column: 0, offset: 60, length: 180 },
    ])
    // It ends before the second hour, so it does not reach into it.
    expect(pieces(fall, '2027-11-01T01:00', '2027-11-01T02:00')).toEqual([
      { column: 0, offset: 60, length: 60 },
    ])
  })

  it('gives an event over midnight one piece in each day', () => {
    expect(pieces(spring, '2027-03-09T22:00', '2027-03-11T02:00')).toEqual([
      { column: 1, offset: 1320, length: 120 },
      { column: 2, offset: 0, length: 1440 },
      { column: 3, offset: 0, length: 120 },
    ])
    // An end at midnight does not reach the next day.
    expect(pieces(spring, '2027-03-09T22:00', '2027-03-10T00:00')).toEqual([
      { column: 1, offset: 1320, length: 120 },
    ])
  })

  it('clips to the range', () => {
    expect(pieces(spring, '2027-03-07T22:00', '2027-03-08T01:00')).toEqual([
      { column: 0, offset: 0, length: 60 },
    ])
    expect(pieces(spring, '2027-03-01T09:00', '2027-03-01T10:00')).toEqual([])
  })
})

describe('instantOnAxis', () => {
  const { axis } = daysOf('2027-03-08T00:00', '2027-03-15T00:00', CHICAGO)

  it('reads the instant at a height in a column', () => {
    expect(instantOnAxis(axis, 2, 545)).toBe(at('2027-03-10T09:05', CHICAGO))
    expect(instantOnAxis(axis, 6, 540)).toBe(at('2027-03-14T09:00', CHICAGO))
  })

  it('takes the closest instant that the day has', () => {
    const change = at('2027-03-14T03:00', CHICAGO)
    expect(instantOnAxis(axis, 6, 130)).toBe(change)
    expect(instantOnAxis(axis, 6, 170)).toBe(change)
    expect(instantOnAxis(axis, 0, -20)).toBe(at('2027-03-08T00:00', CHICAGO))
    expect(instantOnAxis(axis, 0, 2000)).toBe(at('2027-03-09T00:00', CHICAGO))
  })
})

describe('snapInDays', () => {
  const spring = daysOf('2027-03-08T00:00', '2027-03-15T00:00', CHICAGO)
  const fall = daysOf('2027-11-01T00:00', '2027-11-08T00:00', CHICAGO)

  const move = (
    { layout, axis }: ReturnType<typeof daysOf>,
    [from, to]: readonly [string, string],
    by: { columns?: number; minutes?: number },
    { resize = false, snap = 15 } = {},
  ) => {
    const ms = snapInDays(
      axis,
      layout,
      { startMs: at(from, CHICAGO), endMs: at(to, CHICAGO), resize },
      { columns: 0, minutes: 0, ...by },
      snap,
      CHICAGO,
    )
    return ms === undefined
      ? undefined
      : zonedAt(ms, CHICAGO).toString().replace(/\[.*/, '')
  }

  it('keeps the clock time in another day, also across a clock change', () => {
    const release = ['2027-03-13T01:00', '2027-03-13T04:00'] as const
    expect(move(spring, release, { columns: 1 })).toBe(
      '2027-03-14T01:00:00-06:00',
    )
    expect(
      move(spring, ['2027-03-12T09:00', '2027-03-12T10:00'], { columns: 2 }),
    ).toBe('2027-03-14T09:00:00-05:00')
    expect(
      move(fall, ['2027-11-07T09:00', '2027-11-07T10:00'], { columns: -6 }),
    ).toBe('2027-11-01T09:00:00-05:00')
  })

  it('takes the nearest height, and the earlier one in a tie', () => {
    const event = ['2027-03-10T09:00', '2027-03-10T10:00'] as const
    expect(move(spring, event, { minutes: 8 })).toBe(
      '2027-03-10T09:15:00-06:00',
    )
    expect(move(spring, event, { minutes: 7.5 })).toBe(
      '2027-03-10T09:00:00-06:00',
    )
    expect(move(spring, event, { minutes: -7.5 })).toBe(
      '2027-03-10T08:45:00-06:00',
    )
  })

  it('takes the closest time that exists on a hatched hour', () => {
    const event = ['2027-03-13T02:15', '2027-03-13T02:45'] as const
    expect(move(spring, event, { columns: 1 })).toBe(
      '2027-03-14T01:45:00-06:00',
    )
    expect(move(spring, event, { columns: 1, minutes: 25 })).toBe(
      '2027-03-14T03:00:00-05:00',
    )
    // The second 1:00 AM hour is hatched on Monday.
    const second = ['2027-11-07T01:30-06:00', '2027-11-07T02:00'] as const
    expect(move(fall, second, { columns: -6 })).toBe(
      '2027-11-01T02:00:00-05:00',
    )
  })

  it('offers the own start of an event off the grid in its own day only', () => {
    const event = ['2027-03-10T09:07', '2027-03-10T10:07'] as const
    expect(move(spring, event, { minutes: 2 })).toBe(
      '2027-03-10T09:07:00-06:00',
    )
    expect(move(spring, event, { minutes: 5 })).toBe(
      '2027-03-10T09:15:00-06:00',
    )
    expect(move(spring, event, { columns: 1 })).toBe(
      '2027-03-11T09:00:00-06:00',
    )
  })

  it('stays in its day at midnight', () => {
    const event = ['2027-03-10T22:00', '2027-03-10T23:00'] as const
    expect(move(spring, event, { minutes: 300 })).toBe(
      '2027-03-10T23:45:00-06:00',
    )
    expect(move(spring, event, { minutes: -3000 })).toBe(
      '2027-03-10T00:00:00-06:00',
    )
  })

  it('keeps the whole event inside the range', () => {
    const long = ['2027-03-08T09:00', '2027-03-09T15:00'] as const
    // Thirty hours from Saturday 6:00 PM reach the end of the range, with the
    // hour that Sunday skips from 5:00 PM.
    expect(move(spring, long, { columns: 5, minutes: 600 })).toBe(
      '2027-03-13T17:00:00-06:00',
    )
    // Sunday holds no start for it, so the closest day that does takes it.
    expect(move(spring, long, { columns: 6 })).toBe('2027-03-13T09:00:00-06:00')
    expect(move(spring, long, { columns: -3 })).toBe(
      '2027-03-08T09:00:00-06:00',
    )
  })

  it('moves an event that began before the range back into it', () => {
    const clipped = ['2027-03-07T23:00', '2027-03-08T03:00'] as const
    expect(move(spring, clipped, { minutes: 60 })).toBe(
      '2027-03-07T23:00:00-06:00',
    )
    expect(move(spring, clipped, { columns: 1 })).toBe(
      '2027-03-08T23:00:00-06:00',
    )
    const early = ['2027-03-05T23:00', '2027-03-08T03:00'] as const
    expect(move(spring, early, { columns: 1 })).toBe(
      '2027-03-05T23:00:00-06:00',
    )
    expect(move(spring, early, { columns: 2 })).toBe(
      '2027-03-08T23:00:00-06:00',
    )
  })

  it.each([
    ['one day', '2027-06-07T08:30', '2027-06-07T18:00'],
    ['two days', '2027-06-07T08:30', '2027-06-08T18:00'],
    ['less than an hour', '2027-06-07T08:10', '2027-06-07T08:50'],
  ])(
    'moves an event that began earlier on the first day, in a range of %s',
    (_, from, to) => {
      const days = daysOf(from, to, CHICAGO)
      const event = ['2027-06-07T08:00', '2027-06-07T08:20'] as const
      // Only sideways inside its column, or up: it stays where it is.
      expect(move(days, event, {})).toBe('2027-06-07T08:00:00-05:00')
      expect(move(days, event, { minutes: -60 })).toBe(
        '2027-06-07T08:00:00-05:00',
      )
      // Down: by the height that it was moved.
      expect(move(days, event, { minutes: 30 })).toBe(
        '2027-06-07T08:30:00-05:00',
      )
    },
  )

  it('has no target for an event that fills the range', () => {
    expect(
      move(spring, ['2027-03-07T00:00', '2027-03-16T00:00'], { columns: 1 }),
    ).toBeUndefined()
  })

  it('resizes to another day by column and height', () => {
    const event = ['2027-03-10T22:00', '2027-03-10T23:00'] as const
    const resize = { resize: true }
    expect(move(spring, event, { minutes: 30 }, resize)).toBe(
      '2027-03-10T23:30:00-06:00',
    )
    // The end of the day is the end of its column.
    expect(move(spring, event, { minutes: 90 }, resize)).toBe(
      '2027-03-11T00:00:00-06:00',
    )
    expect(move(spring, event, { columns: 1, minutes: -21 * 60 }, resize)).toBe(
      '2027-03-11T02:00:00-06:00',
    )
    // Not at the top of the next column, where nothing of it would show.
    expect(move(spring, event, { columns: 1, minutes: -23 * 60 }, resize)).toBe(
      '2027-03-11T00:15:00-06:00',
    )
  })

  it('never ends an event at or before its start', () => {
    const event = ['2027-03-10T09:00', '2027-03-10T10:00'] as const
    const resize = { resize: true }
    expect(move(spring, event, { minutes: -400 }, resize)).toBe(
      '2027-03-10T09:15:00-06:00',
    )
    expect(move(spring, event, { columns: -2 }, resize)).toBe(
      '2027-03-10T10:00:00-06:00',
    )
  })

  it('starts from the end of the column for an end at midnight', () => {
    const event = ['2027-03-10T22:00', '2027-03-11T00:00'] as const
    const resize = { resize: true }
    expect(move(spring, event, { minutes: -30 }, resize)).toBe(
      '2027-03-10T23:30:00-06:00',
    )
    expect(move(spring, event, { columns: 1, minutes: -60 }, resize)).toBe(
      '2027-03-11T23:00:00-06:00',
    )
  })

  it('leaves an end outside the range alone', () => {
    expect(
      move(
        spring,
        ['2027-03-14T22:00', '2027-03-15T03:00'],
        { minutes: 30 },
        { resize: true },
      ),
    ).toBeUndefined()
  })
})
