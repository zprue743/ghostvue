/** @vitest-environment node */

import {
  CalendarDate,
  Time,
  parseDate,
  parseZonedDateTime,
  toTimeZone,
  type ZonedDateTime,
} from '@internationalized/date'
import { describe, expect, it, vi } from 'vitest'

import {
  buildSchedulerRequest,
  classifyTypedTime,
  findClockChanges,
  findScheduleOverlaps,
  layoutSchedule,
  startOfLocalDay,
  type SchedulerEvent,
} from './scheduler-model.js'

/** The value, or a thrown error naming what is missing. */
function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('missing value')
  return value
}

const CHICAGO = 'America/Chicago'
const zoned = (value: string) => parseZonedDateTime(value)
const chicago = (local: string, offset: string) =>
  zoned(`${local}${offset}[${CHICAGO}]`)

// Day fixture (spec "Worked fixtures"): Tuesday, June 8, 2027 in Chicago.
const june8 = (time: string) => chicago(`2027-06-08T${time}`, '-05:00')
const dayRange = {
  start: june8('00:00'),
  end: chicago('2027-06-09T00:00', '-05:00'),
}
const dayEvents: SchedulerEvent[] = [
  {
    id: 'workshop',
    title: 'Workshop',
    start: june8('09:00'),
    end: june8('10:00'),
    editable: true,
  },
  {
    id: 'standup',
    title: 'Standup',
    start: june8('09:30'),
    end: june8('09:45'),
    editable: true,
  },
  {
    id: 'review',
    title: 'Design review',
    start: june8('11:00'),
    end: june8('11:30'),
    editable: true,
  },
  { id: 'lunch', title: 'Lunch', start: june8('12:00'), end: june8('13:00') },
  {
    id: 'call',
    title: 'Planning call',
    start: zoned('2027-06-08T19:00+00:00[UTC]'),
    end: zoned('2027-06-08T19:45+00:00[UTC]'),
    editable: true,
  },
]

// Spring and fall fixtures.
const springRange = {
  start: chicago('2027-03-14T00:00', '-06:00'),
  end: chicago('2027-03-15T00:00', '-05:00'),
}
const fallRange = {
  start: chicago('2027-11-07T00:00', '-05:00'),
  end: chicago('2027-11-08T00:00', '-06:00'),
}

const ms = (value: ZonedDateTime) => value.toDate().getTime()
const MIN = 60_000

describe('scheduler model', () => {
  describe('elapsed layout', () => {
    it('positions the day fixture by elapsed minutes, lanes and overlaps', () => {
      const layout = layoutSchedule(dayEvents, dayRange, CHICAGO)
      expect(layout.rangeMinutes).toBe(24 * 60)
      expect(layout.entries.map((entry) => entry.id)).toEqual([
        'workshop',
        'standup',
        'review',
        'lunch',
        'call',
      ])
      const byId = Object.fromEntries(
        layout.entries.map((entry) => [entry.id, entry]),
      )
      expect(byId['workshop']).toMatchObject({
        offset: 540,
        length: 60,
        lane: 0,
        lanes: 2,
        overlaps: ['Standup'],
      })
      expect(byId['standup']).toMatchObject({
        offset: 570,
        length: 15,
        lane: 1,
        lanes: 2,
        overlaps: ['Workshop'],
      })
      expect(byId['review']).toMatchObject({ lane: 0, lanes: 1, overlaps: [] })
      // Supplied in UTC, shown at 2:00 PM Chicago time.
      expect(byId['call']).toMatchObject({ offset: 14 * 60, length: 45 })
    })

    it('gives the spring day 23 elapsed hours and the fall day 25', () => {
      expect(layoutSchedule([], springRange, CHICAGO).rangeMinutes).toBe(
        23 * 60,
      )
      expect(layoutSchedule([], fallRange, CHICAGO).rangeMinutes).toBe(25 * 60)
      const deploy: SchedulerEvent = {
        id: 'deploy',
        title: 'Night deploy',
        start: springRange.start,
        end: chicago('2027-03-14T01:30', '-06:00'),
      }
      expect(
        layoutSchedule([deploy], springRange, CHICAGO).entries[0],
      ).toMatchObject({ offset: 0, length: 90 })
      const backup: SchedulerEvent = {
        id: 'backup',
        title: 'Backup',
        start: chicago('2027-11-07T00:30', '-05:00'),
        end: chicago('2027-11-07T01:30', '-05:00'),
      }
      expect(
        layoutSchedule([backup], fallRange, CHICAGO).entries[0],
      ).toMatchObject({ offset: 30, length: 60 })
    })

    it('clips events at the range and drops events outside it', () => {
      const events: SchedulerEvent[] = [
        {
          id: 'early',
          title: 'Early',
          start: chicago('2027-06-07T23:00', '-05:00'),
          end: june8('01:00'),
        },
        {
          id: 'late',
          title: 'Late',
          start: june8('23:00'),
          end: chicago('2027-06-09T02:00', '-05:00'),
        },
        {
          id: 'out',
          title: 'Out',
          start: chicago('2027-06-09T00:00', '-05:00'),
          end: chicago('2027-06-09T01:00', '-05:00'),
        },
      ]
      const layout = layoutSchedule(events, dayRange, CHICAGO)
      expect(layout.entries.map((entry) => entry.id)).toEqual(['early', 'late'])
      expect(layout.entries[0]).toMatchObject({
        offset: 0,
        length: 60,
        clippedStart: true,
        clippedEnd: false,
      })
      expect(layout.entries[1]).toMatchObject({
        offset: 23 * 60,
        length: 60,
        clippedStart: false,
        clippedEnd: true,
      })
      // Listed under the range start's date, not its own start date.
      expect(layout.entries[0]?.day.toString()).toBe('2027-06-08')
    })

    it('reports duplicate IDs and inverted events and keeps the first occurrence', () => {
      const layout = layoutSchedule(
        [
          ...dayEvents.slice(0, 1),
          {
            id: 'workshop',
            title: 'Copy',
            start: june8('15:00'),
            end: june8('16:00'),
          },
          {
            id: 'bad',
            title: 'Bad',
            start: june8('15:00'),
            end: june8('15:00'),
          },
        ],
        dayRange,
        CHICAGO,
      )
      expect(layout.entries.map((entry) => entry.event.title)).toEqual([
        'Workshop',
      ])
      expect(layout.problems).toEqual({
        duplicateIds: ['workshop'],
        invertedIds: ['bad'],
      })
    })

    it('orders by start, then end, then array order, and back-to-back events do not overlap', () => {
      const events: SchedulerEvent[] = [
        { id: 'b', title: 'B', start: june8('09:00'), end: june8('10:00') },
        { id: 'a', title: 'A', start: june8('09:00'), end: june8('09:30') },
        { id: 'c', title: 'C', start: june8('09:00'), end: june8('10:00') },
        { id: 'd', title: 'D', start: june8('10:00'), end: june8('11:00') },
      ]
      const layout = layoutSchedule(events, dayRange, CHICAGO)
      expect(layout.entries.map((entry) => entry.id)).toEqual([
        'a',
        'b',
        'c',
        'd',
      ])
      expect(layout.entries.map((entry) => entry.lane)).toEqual([0, 1, 2, 0])
      expect(layout.entries[3]).toMatchObject({ lanes: 1, overlaps: [] })
      expect(layout.entries[0]?.overlaps).toEqual(['B', 'C'])
    })

    it('renders nothing for an inverted range', () => {
      const layout = layoutSchedule(
        dayEvents,
        { start: dayRange.end, end: dayRange.start },
        CHICAGO,
      )
      expect(layout.validRange).toBe(false)
      expect(layout.entries).toEqual([])
      expect(layout.days).toEqual([])
    })

    it('keeps elapsed offsets on a display-zone change and regroups agenda days', () => {
      const late: SchedulerEvent = {
        id: 'late',
        title: 'Late',
        start: june8('20:00'),
        end: june8('21:00'),
      }
      const range = {
        start: dayRange.start,
        end: chicago('2027-06-10T00:00', '-05:00'),
      }
      const inChicago = layoutSchedule([late], range, CHICAGO)
      const inBerlin = layoutSchedule([late], range, 'Europe/Berlin')
      expect(inBerlin.entries[0]?.offset).toBe(inChicago.entries[0]?.offset)
      expect(inChicago.entries[0]?.day.toString()).toBe('2027-06-08')
      expect(inBerlin.entries[0]?.day.toString()).toBe('2027-06-09')
      expect(inChicago.days.map((day) => day.key)).toEqual([
        '2027-06-08',
        '2027-06-09',
      ])
      expect(inBerlin.days.map((day) => day.key)).toEqual([
        '2027-06-08',
        '2027-06-09',
        '2027-06-10',
      ])
    })

    it.each([
      ['one day', '9999-12-31T08:00', ['9999-12-31']],
      [
        'several days',
        '9999-12-29T08:00',
        ['9999-12-29', '9999-12-30', '9999-12-31'],
      ],
    ])(
      'lists each agenda day once when %s ends on 9999-12-31',
      (_name, start, days) => {
        // Adding a day to the last date `CalendarDate` can hold returns the
        // same date. A test timeout cannot interrupt a synchronous loop that
        // waits for a later one, so fail once the calls exceed any real need.
        // The original runs with the spied instance through `Reflect.apply`.
        // eslint-disable-next-line @typescript-eslint/unbound-method
        const add = CalendarDate.prototype.add
        let calls = 0
        const spy = vi
          .spyOn(CalendarDate.prototype, 'add')
          .mockImplementation(function (this: CalendarDate, duration) {
            calls += 1
            if (calls > 45) throw new Error('Agenda day loop stalled')
            return Reflect.apply(add, this, [duration])
          })
        try {
          const layout = layoutSchedule(
            [],
            {
              start: zoned(`${start}+00:00[UTC]`),
              end: zoned('9999-12-31T18:00+00:00[UTC]'),
            },
            'UTC',
          )
          expect(layout.days.map((day) => day.key)).toEqual(days)
        } finally {
          spy.mockRestore()
        }
      },
    )

    it('skips a local date that never occurs in the display zone', () => {
      const apia = 'Pacific/Apia'
      const range = {
        start: zoned('2011-12-29T12:00-10:00[Pacific/Apia]'),
        end: zoned('2011-12-31T12:00+14:00[Pacific/Apia]'),
      }
      const layout = layoutSchedule([], range, apia)
      expect(layout.days.map((day) => day.key)).toEqual([
        '2011-12-29',
        '2011-12-31',
      ])
    })
  })

  describe('overlaps of a proposed interval', () => {
    const review = must(dayEvents.find((event) => event.id === 'review'))
    const at = (start: string, end: string) => ({
      start: june8(start),
      end: june8(end),
    })
    const layout = layoutSchedule(dayEvents, dayRange, CHICAGO)

    it('returns the other events in display order, with an exclusive end', () => {
      expect(
        findScheduleOverlaps(layout, review, at('09:30', '10:00')).map(
          (event) => event.id,
        ),
      ).toEqual(['workshop', 'standup'])
      expect(
        findScheduleOverlaps(layout, review, at('10:00', '12:00')),
      ).toEqual([])
    })

    it('asks about the moved record first, as supplied', () => {
      const asked: string[] = []
      const overlaps = findScheduleOverlaps(
        layout,
        review,
        at('09:30', '10:00'),
        (moved, other) => {
          asked.push(`${moved.id} ${other.id}`)
          expect(moved).toBe(review)
          return other.id === 'standup'
        },
      )
      expect(asked).toEqual(['review workshop', 'review standup'])
      expect(overlaps).toEqual([dayEvents[1]])
    })

    it('sees the instant, not the clock, in the repeated hour', () => {
      const backup: SchedulerEvent = {
        id: 'backup',
        title: 'Backup',
        start: chicago('2027-11-07T01:00', '-05:00'),
        end: chicago('2027-11-07T01:30', '-05:00'),
      }
      const deploy = { ...backup, id: 'deploy', title: 'Night deploy' }
      const fall = layoutSchedule([backup, deploy], fallRange, CHICAGO)
      const first = buildSchedulerRequest(deploy, backup.start, CHICAGO)
      const second = buildSchedulerRequest(
        deploy,
        chicago('2027-11-07T01:00', '-06:00'),
        CHICAGO,
      )
      expect(findScheduleOverlaps(fall, deploy, first.proposed)).toEqual([
        backup,
      ])
      expect(findScheduleOverlaps(fall, deploy, second.proposed)).toEqual([])
    })
  })

  describe('clock changes', () => {
    it('finds the Chicago forward and back changes with their readings', () => {
      const [spring] = findClockChanges(
        ms(springRange.start),
        ms(springRange.end),
        CHICAGO,
      )
      expect(spring).toMatchObject({
        direction: 'forward',
        offsetBefore: -6 * 3_600_000,
        offsetAfter: -5 * 3_600_000,
      })
      expect(spring?.at.toString()).toBe(
        '2027-03-14T03:00:00-05:00[America/Chicago]',
      )
      expect(spring?.localBefore.toString()).toBe('02:00:00')
      expect(spring?.localAfter.toString()).toBe('03:00:00')
      expect(spring?.date.toString()).toBe('2027-03-14')
      expect((ms(must(spring).at) - ms(springRange.start)) / MIN).toBe(120)

      const [fall] = findClockChanges(
        ms(fallRange.start),
        ms(fallRange.end),
        CHICAGO,
      )
      expect(fall?.localBefore.toString()).toBe('02:00:00')
      expect(fall?.localAfter.toString()).toBe('01:00:00')
    })

    it('handles a 30-minute change, a +5:45 zone and a range without changes', () => {
      const lordHowe = 'Australia/Lord_Howe'
      const start = Date.UTC(2027, 9, 2, 13) // 2027-10-03 00:00 +11:00 is after; start the day before
      const changes = findClockChanges(start, start + 2 * 86_400_000, lordHowe)
      expect(changes).toHaveLength(1)
      expect(changes[0]).toMatchObject({
        direction: 'forward',
        offsetAfter: 11 * 3_600_000,
      })
      expect(changes[0]?.localBefore.toString()).toBe('02:00:00')
      expect(changes[0]?.localAfter.toString()).toBe('02:30:00')
      expect(
        findClockChanges(
          Date.UTC(2027, 5, 1),
          Date.UTC(2027, 5, 30),
          'Asia/Kathmandu',
        ),
      ).toEqual([])
      expect(
        findClockChanges(ms(dayRange.start), ms(dayRange.end), CHICAGO),
      ).toEqual([])
    })

    it('names the reading date of a change at midnight', () => {
      const santiago = 'America/Santiago'
      const changes = findClockChanges(
        Date.UTC(2027, 3, 3),
        Date.UTC(2027, 3, 5),
        santiago,
      )
      expect(changes).toHaveLength(1)
      const change = must(changes[0])
      expect(change.direction).toBe('back')
      expect(change.dateBefore.toString()).toBe('2027-04-04')
      expect(change.date.toString()).toBe('2027-04-03')
      expect(change.localBefore.toString()).toBe('00:00:00')
      expect(change.localAfter.toString()).toBe('23:00:00')
    })
  })

  describe('typed times', () => {
    it('classifies unique, repeated and skipped readings', () => {
      expect(
        classifyTypedTime(
          new CalendarDate(2027, 6, 8),
          new Time(9, 30),
          CHICAGO,
        ),
      ).toMatchObject({ kind: 'unique' })
      const repeated = classifyTypedTime(
        new CalendarDate(2027, 11, 7),
        new Time(1, 30),
        CHICAGO,
      )
      expect(repeated.kind).toBe('repeated')
      if (repeated.kind === 'repeated') {
        expect(repeated.first.toString()).toBe(
          '2027-11-07T01:30:00-05:00[America/Chicago]',
        )
        expect(repeated.second.toString()).toBe(
          '2027-11-07T01:30:00-06:00[America/Chicago]',
        )
      }
    })

    it('takes the gap from the clock change, never the shifted conversions', () => {
      const chicagoGap = classifyTypedTime(
        new CalendarDate(2027, 3, 14),
        new Time(2, 30),
        CHICAGO,
      )
      expect(chicagoGap.kind).toBe('skipped')
      if (chicagoGap.kind === 'skipped') {
        expect(chicagoGap.gap.gapStart.toString()).toBe('2027-03-14T02:00:00')
        expect(chicagoGap.gap.gapEnd.toString()).toBe('2027-03-14T03:00:00')
      }
      const lordHowe = classifyTypedTime(
        new CalendarDate(2027, 10, 3),
        new Time(2, 15),
        'Australia/Lord_Howe',
      )
      expect(
        lordHowe.kind === 'skipped' && [
          lordHowe.gap.gapStart.toString(),
          lordHowe.gap.gapEnd.toString(),
        ],
      ).toEqual(['2027-10-03T02:00:00', '2027-10-03T02:30:00'])
      const apia = classifyTypedTime(
        new CalendarDate(2011, 12, 30),
        new Time(10, 0),
        'Pacific/Apia',
      )
      expect(
        apia.kind === 'skipped' && [
          apia.gap.gapStart.toString(),
          apia.gap.gapEnd.toString(),
        ],
      ).toEqual(['2011-12-30T00:00:00', '2011-12-31T00:00:00'])
    })
  })

  describe('start of a local day', () => {
    it.each([
      ['a plain day', CHICAGO, '2027-06-08', '2027-06-08T05:00:00.000Z'],
      [
        'a skipped midnight',
        'America/Asuncion',
        '2023-10-01',
        '2023-10-01T04:00:00.000Z',
      ],
      [
        'a repeated midnight',
        'America/Havana',
        '2027-11-07',
        '2027-11-07T04:00:00.000Z',
      ],
    ])('finds the first instant of %s', (_name, zone, date, instant) => {
      const start = startOfLocalDay(parseDate(date), zone)
      expect(new Date(start).toISOString()).toBe(instant)
    })
  })

  describe('requests', () => {
    it('builds the spring trace payload in the display zone with the elapsed duration', () => {
      const deploy: SchedulerEvent = {
        id: 'deploy',
        title: 'Night deploy',
        start: toTimeZone(springRange.start, 'UTC'),
        end: toTimeZone(chicago('2027-03-14T01:30', '-06:00'), 'UTC'),
      }
      const request = buildSchedulerRequest(
        deploy,
        chicago('2027-03-14T01:30', '-06:00'),
        CHICAGO,
      )
      expect(request.original.start.toString()).toBe(
        '2027-03-14T00:00:00-06:00[America/Chicago]',
      )
      expect(request.proposed.start.toString()).toBe(
        '2027-03-14T01:30:00-06:00[America/Chicago]',
      )
      expect(request.proposed.end.toString()).toBe(
        '2027-03-14T04:00:00-05:00[America/Chicago]',
      )
    })
  })
})
