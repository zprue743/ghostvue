import {
  CalendarDate,
  Time,
  fromAbsolute,
  parseZonedDateTime,
  toTimeZone,
  type ZonedDateTime,
} from '@internationalized/date'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { setHostTimeZone } from '../test-fixtures/host-time-zone'
import {
  performanceEvents,
  performanceRange,
  sameResource,
  twoResourceEvents,
  twoResourceRange,
  type ResourceEvent,
} from '../test-fixtures/scheduler'
import type {
  SchedulerEvent,
  SchedulerInterval,
  SchedulerMessages,
  SchedulerOverlapPredicate,
} from './ghost-scheduler'
import {
  buildRequest,
  classifyTypedTime,
  createSchedulerFormat,
  createSchedulerFormatters,
  dayStartMarks,
  defaultFormatTime,
  defaultParseTime,
  defaultSchedulerMessages,
  dragBounds,
  endInRange,
  findClockChanges,
  formatOffset,
  hourMarks,
  instantMs,
  isSchedulerOutcome,
  layoutSchedule,
  nextSelection,
  overlapRelation,
  overlapsWith,
  recoveryTarget,
  rememberPosition,
  resolveSchedulerMessages,
  resolveTimeZone,
  drawnSpan,
  snapDragStart,
  snapResizeEnd,
  startsOutsideRange,
  usesTwentyFourHourClock,
  wallClockInstants,
} from './scheduler-model'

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

function format(
  range = dayRange,
  timeZone = CHICAGO,
  messages: SchedulerMessages = defaultSchedulerMessages,
) {
  return createSchedulerFormat({ locale: 'en-US', timeZone, messages, range })
}

const ms = (value: ZonedDateTime) => instantMs(value)
const MIN = 60_000

describe('scheduler model', () => {
  const originalTz: unknown = Reflect.get(process.env, 'TZ')
  afterEach(() => {
    setHostTimeZone(originalTz)
  })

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
  })

  describe('overlap relation', () => {
    /** Event ID, lane, lane count and overlap titles, in display order. */
    const rows = <TEvent extends SchedulerEvent>(
      events: readonly TEvent[],
      range: SchedulerInterval,
      counts?: SchedulerOverlapPredicate<TEvent>,
    ) =>
      layoutSchedule(events, range, CHICAGO, counts).entries.map((entry) => [
        entry.id,
        entry.lane,
        entry.lanes,
        entry.overlaps,
      ])

    const block = (id: string, start: string, end: string): SchedulerEvent => ({
      id,
      title: id.toUpperCase(),
      start: june8(start),
      end: june8(end),
    })

    /** Most events that share one instant. */
    const mostAtOnce = (events: readonly SchedulerEvent[]) =>
      Math.max(
        ...events.map(
          (event) =>
            events.filter(
              (other) =>
                ms(other.start) <= ms(event.start) &&
                ms(other.end) > ms(event.start),
            ).length,
        ),
      )

    const deploy: SchedulerEvent = {
      id: 'deploy',
      title: 'Night deploy',
      start: chicago('2027-03-14T01:00', '-06:00'),
      end: chicago('2027-03-14T03:30', '-05:00'),
    }
    const backup: SchedulerEvent = {
      id: 'backup',
      title: 'Backup',
      start: chicago('2027-11-07T00:30', '-05:00'),
      end: chicago('2027-11-07T01:30', '-06:00'),
    }

    it.each<[string, SchedulerEvent[], SchedulerInterval]>([
      ['day', dayEvents, dayRange],
      ['spring', [deploy, { ...deploy, id: 'second' }], springRange],
      ['fall', [backup, { ...backup, id: 'second' }], fallRange],
      ['performance', performanceEvents(), performanceRange],
    ])(
      'lays out the %s fixture the same with no predicate and one that always counts',
      (_name, events, range) => {
        const plain = rows(events, range)
        expect(plain).toHaveLength(events.length)
        expect(rows(events, range, overlapRelation(undefined))).toEqual(plain)
        expect(
          rows(
            events,
            range,
            overlapRelation(() => true),
          ),
        ).toEqual(plain)
      },
    )

    it('keeps six lanes in every cluster of the performance fixture', () => {
      const layout = layoutSchedule(
        performanceEvents(),
        performanceRange,
        CHICAGO,
      )
      expect(layout.entries.map((entry) => entry.lane)).toEqual(
        layout.entries.map((_, index) => index % 6),
      )
      expect(new Set(layout.entries.map((entry) => entry.lanes))).toEqual(
        new Set([6]),
      )
    })

    it('lays out two resources together without a predicate and apart with one', () => {
      expect(rows(twoResourceEvents(), twoResourceRange)).toEqual([
        ['n1', 0, 2, ['South comet watch', 'North calibration']],
        ['s1', 1, 2, ['North deep field']],
        ['n2', 1, 2, ['North deep field', 'South survey']],
        ['s2', 0, 2, ['North calibration']],
      ])
      expect(rows(twoResourceEvents(), twoResourceRange, sameResource)).toEqual(
        [
          ['n1', 0, 2, ['North calibration']],
          ['s1', 0, 1, []],
          ['n2', 1, 2, ['North deep field']],
          ['s2', 0, 1, []],
        ],
      )
    })

    it('asks once per intersecting pair, the earlier event in display order first', () => {
      const asked: string[] = []
      rows([...twoResourceEvents()].reverse(), twoResourceRange, (a, b) => {
        asked.push(`${a.id} ${b.id}`)
        return sameResource(a, b)
      })
      expect(asked).toEqual(['n1 s1', 'n1 n2', 'n2 s2'])
    })

    it('uses one answer for both events of an asymmetric predicate', () => {
      expect(
        rows(twoResourceEvents(), twoResourceRange, (a) => a.id === 'n1'),
      ).toEqual([
        ['n1', 0, 2, ['South comet watch', 'North calibration']],
        ['s1', 1, 2, ['North deep field']],
        ['n2', 1, 2, ['North deep field']],
        ['s2', 0, 1, []],
      ])
    })

    it('joins both resources through an event that overlaps each', () => {
      const maintenance: ResourceEvent = {
        id: 'maintenance',
        title: 'Maintenance',
        resource: 'both',
        start: june8('10:00'),
        end: june8('10:15'),
      }
      const events = [...twoResourceEvents(), maintenance]
      const expected = [
        ['n1', 0, 2, ['Maintenance', 'North calibration']],
        ['s1', 0, 2, ['Maintenance']],
        ['maintenance', 1, 2, ['North deep field', 'South comet watch']],
        ['n2', 1, 2, ['North deep field']],
        ['s2', 0, 1, []],
      ]
      expect(rows(events, twoResourceRange, sameResource)).toEqual(expected)
      expect(
        rows([...events].reverse(), twoResourceRange, sameResource),
      ).toEqual(expected)
    })

    it('can need more lanes than events that all overlap one another', () => {
      const events = [
        block('a', '09:00', '11:00'),
        block('b', '09:00', '11:00'),
        block('c', '09:00', '12:00'),
        block('d', '10:00', '13:00'),
      ]
      const pairs = new Set(['a d', 'b c', 'c d'])
      const counts = (a: SchedulerEvent, b: SchedulerEvent) =>
        pairs.has(`${a.id} ${b.id}`)
      expect(rows(events, dayRange, counts)).toEqual([
        ['a', 0, 3, ['D']],
        ['b', 0, 3, ['C']],
        ['c', 1, 3, ['B', 'D']],
        ['d', 2, 3, ['A', 'C']],
      ])
      expect(rows(events, dayRange, counts)).toEqual(
        rows(events, dayRange, counts),
      )
    })

    it('keeps overlapping events in different lanes, within the events that share an instant', () => {
      // A small seeded generator, so a failure repeats.
      let seed = 7
      const next = (limit: number) => {
        seed = (seed * 48_271) % 2_147_483_647
        return seed % limit
      }
      for (let run = 0; run < 200; run += 1) {
        const events = Array.from({ length: 12 }, (_, index) => {
          const start = dayRange.start.add({ minutes: next(36) * 15 })
          return {
            id: String(index),
            title: String(index),
            start,
            end: start.add({ minutes: (1 + next(12)) * 15 }),
          }
        })
        const answers = Array.from({ length: 144 }, () => next(2) === 0)
        const counts = (a: SchedulerEvent, b: SchedulerEvent) =>
          answers[Number(a.id) * 12 + Number(b.id)] === true

        const plain = layoutSchedule(events, dayRange, CHICAGO).entries
        const narrowed = layoutSchedule(
          events,
          dayRange,
          CHICAGO,
          counts,
        ).entries
        for (const entries of [plain, narrowed]) {
          // Groups by walking the overlap titles, which are the IDs here.
          const groupOf = (id: string) => {
            const group = new Set([id])
            for (const member of group) {
              const entry = must(entries.find((other) => other.id === member))
              for (const title of entry.overlaps) group.add(title)
            }
            return entries.filter((entry) => group.has(entry.id))
          }
          for (const entry of entries) {
            const group = groupOf(entry.id)
            const lanes = 1 + Math.max(...group.map((other) => other.lane))
            const most = mostAtOnce(group.map((other) => other.event))
            expect(entry.lanes).toBe(lanes)
            if (entries === plain) expect(entry.lanes).toBe(most)
            else expect(entry.lanes).toBeLessThanOrEqual(most)
            for (const title of entry.overlaps) {
              const other = must(group.find((member) => member.id === title))
              expect(other.lane).not.toBe(entry.lane)
              expect(other.overlaps).toContain(entry.id)
            }
          }
        }
      }
    })

    it('counts a pair for any answer but false, and reports what it cannot use', () => {
      const report = vi.fn()
      const answer = (value: unknown) =>
        rows(
          twoResourceEvents(),
          twoResourceRange,
          overlapRelation(() => value as boolean, report),
        )
      const plain = rows(twoResourceEvents(), twoResourceRange)
      expect(answer(undefined)).toEqual(plain)
      expect(answer(0)).toEqual(plain)
      expect(answer(true)).toEqual(plain)
      expect(report.mock.calls.map(([problem]) => problem as unknown)).toEqual([
        ...Array.from({ length: 3 }, () => ({ answer: undefined })),
        ...Array.from({ length: 3 }, () => ({ answer: 0 })),
      ])
      report.mockClear()
      expect(answer(false).map((row) => row[3])).toEqual([[], [], [], []])
      expect(report).not.toHaveBeenCalled()
    })

    it('counts a pair the predicate throws for, and reports the first error of a layout', () => {
      const report = vi.fn()
      const error = new Error('No resource')
      const layOut = () =>
        rows(
          twoResourceEvents(),
          twoResourceRange,
          overlapRelation(() => {
            throw error
          }, report),
        )
      expect(layOut()).toEqual(rows(twoResourceEvents(), twoResourceRange))
      expect(report.mock.calls).toEqual([[{ error }]])
      layOut()
      expect(report).toHaveBeenCalledTimes(2)
    })

    it('asks about a proposed interval with the moved record first, as supplied', () => {
      const events = twoResourceEvents()
      const layout = layoutSchedule(
        events,
        twoResourceRange,
        CHICAGO,
        sameResource,
      )
      const moved = must(events[3])
      const counts = vi.fn(sameResource)
      const start = ms(june8('10:00'))
      const end = ms(june8('11:00'))
      expect(overlapsWith(layout, moved, start, end, counts)).toEqual([
        'South comet watch',
      ])
      expect(counts.mock.calls).toEqual([
        [moved, events[0]],
        [moved, events[1]],
        [moved, events[2]],
      ])
      expect(overlapsWith(layout, moved, start, end)).toEqual([
        'North deep field',
        'South comet watch',
        'North calibration',
      ])
    })

    it('gives the same lanes and text in every runtime time zone', () => {
      const inZone = (zone: string) => {
        setHostTimeZone(zone)
        return [
          rows(twoResourceEvents(), twoResourceRange, sameResource),
          rows(performanceEvents(), performanceRange, sameResource),
        ]
      }
      const losAngeles = inZone('America/Los_Angeles')
      expect(inZone('Pacific/Kiritimati')).toEqual(losAngeles)
      expect(inZone('Pacific/Pago_Pago')).toEqual(losAngeles)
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
      expect(
        defaultSchedulerMessages.clockChange(must(spring), format(springRange)),
      ).toBe(
        'Clocks go forward 1 hour at 2:00 AM on Sunday, March 14 (UTC-6 to UTC-5).',
      )

      const [fall] = findClockChanges(
        ms(fallRange.start),
        ms(fallRange.end),
        CHICAGO,
      )
      expect(fall?.localBefore.toString()).toBe('02:00:00')
      expect(fall?.localAfter.toString()).toBe('01:00:00')
      expect(
        defaultSchedulerMessages.clockChange(must(fall), format(fallRange)),
      ).toBe(
        'Clocks go back 1 hour at 2:00 AM on Sunday, November 7 (UTC-5 to UTC-6).',
      )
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
      const santiagoFormat = createSchedulerFormat({
        locale: 'en-US',
        timeZone: santiago,
        messages: defaultSchedulerMessages,
        range: undefined,
      })
      expect(defaultSchedulerMessages.clockChange(change, santiagoFormat)).toBe(
        'Clocks go back 1 hour at 12:00 AM on Sunday, April 4 (UTC-3 to UTC-4).',
      )
    })
  })

  describe('hour labels and wall-clock instants', () => {
    it('labels the spring and fall days, including both repeated 1:00 AMs', () => {
      const spring = layoutSchedule([], springRange, CHICAGO)
      const springLabels = hourMarks(spring, CHICAGO).map((mark) =>
        format(springRange).time(mark.instant),
      )
      expect(springLabels.slice(0, 3)).toEqual([
        '12:00 AM',
        '1:00 AM',
        '3:00 AM',
      ])
      expect(springLabels).toHaveLength(23)
      expect(hourMarks(spring, CHICAGO)[2]?.offset).toBe(120)

      const fall = layoutSchedule([], fallRange, CHICAGO)
      const fallMarks = hourMarks(fall, CHICAGO)
      expect(
        fallMarks
          .slice(0, 4)
          .map((mark) => format(fallRange).time(mark.instant)),
      ).toEqual([
        '12:00 AM',
        '1:00 AM (UTC-5, first)',
        '1:00 AM (UTC-6, second)',
        '2:00 AM',
      ])
      expect(fallMarks.slice(0, 4).map((mark) => mark.offset)).toEqual([
        0, 60, 120, 180,
      ])
      expect(fallMarks).toHaveLength(25)
    })

    it('puts the next whole hour 30 minutes after a 30-minute change, and starts at the next hour at +5:45', () => {
      const lordHowe = 'Australia/Lord_Howe'
      const start = Date.UTC(2027, 9, 2, 13, 30) // 2027-10-03 00:00 +10:30
      const changes = findClockChanges(start, start + 6 * 3_600_000, lordHowe)
      const marks = wallClockInstants(
        start,
        start + 6 * 3_600_000,
        60,
        changes,
        lordHowe,
      )
      // 12:00 AM, 1:00 AM, the change at elapsed 120 (2:00 reads 2:30), then 3:00 AM 30 minutes later.
      expect(marks.slice(0, 4).map((value) => (value - start) / MIN)).toEqual([
        0, 60, 150, 210,
      ])

      const kathmandu = 'Asia/Kathmandu'
      const midnightUtc = Date.UTC(2027, 5, 8)
      const first = wallClockInstants(
        midnightUtc,
        midnightUtc + 3 * 3_600_000,
        60,
        [],
        kathmandu,
      )
      // 00:00Z is 5:45 AM in Kathmandu; the first label is 6:00 AM.
      expect((must(first[0]) - midnightUtc) / MIN).toBe(15)
      // 15-minute targets at +5:45 still land on :00, :15, :30 and :45.
      const quarters = wallClockInstants(
        midnightUtc,
        midnightUtc + 3_600_000,
        15,
        [],
        kathmandu,
      )
      expect(quarters.map((value) => (value - midnightUtc) / MIN)).toEqual([
        0, 15, 30, 45,
      ])
    })

    it('has 15-minute targets in both repeated hours and none in the skipped hour', () => {
      const fall = layoutSchedule([], fallRange, CHICAGO)
      const fallTargets = wallClockInstants(
        fall.startMs,
        fall.startMs + 4 * 3_600_000,
        15,
        fall.clockChanges,
        CHICAGO,
      )
      expect(fallTargets).toHaveLength(16)
      const spring = layoutSchedule([], springRange, CHICAGO)
      const springTargets = wallClockInstants(
        spring.startMs,
        spring.startMs + 3 * 3_600_000,
        15,
        spring.clockChanges,
        CHICAGO,
      )
      const readings = springTargets.map((value) =>
        format(springRange).clock(fromAbsolute(value, CHICAGO)),
      )
      expect(readings).not.toContain('2:00 AM')
      expect(readings).not.toContain('2:30 AM')
      expect(readings).toContain('1:45 AM')
      expect(readings).toContain('3:00 AM')
    })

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
      const marks = dayStartMarks(layout, apia)
      expect(marks.map((mark) => mark.key)).toEqual(['2011-12-31'])
      // 2011-12-29T12:00-10:00 to 2011-12-31T00:00+14:00 is 12 elapsed hours.
      expect(marks[0]?.offset).toBe(12 * 60)
    })

    it('marks each local day start after the range start', () => {
      const range = {
        start: june8('00:00'),
        end: chicago('2027-06-10T00:00', '-05:00'),
      }
      const layout = layoutSchedule([], range, CHICAGO)
      expect(
        dayStartMarks(layout, CHICAGO).map((mark) => [mark.key, mark.offset]),
      ).toEqual([['2027-06-09', 1440]])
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
        expect(
          defaultSchedulerMessages.skippedTime(
            chicagoGap.gap,
            format(springRange),
          ),
        ).toBe(
          '2:30 AM does not occur on Sunday, March 14 in Central Time. Clocks go forward from 2:00 AM to 3:00 AM. Choose a time before 2:00 AM or from 3:00 AM.',
        )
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
      if (apia.kind === 'skipped') {
        const apiaFormat = createSchedulerFormat({
          locale: 'en-US',
          timeZone: 'Pacific/Apia',
          messages: defaultSchedulerMessages,
          range: undefined,
        })
        expect(
          defaultSchedulerMessages.skippedTime(apia.gap, apiaFormat),
        ).toMatch(
          /^Friday, December 30 does not occur in .+\. Clocks go forward from 12:00 AM on Friday, December 30 to 12:00 AM on Saturday, December 31\./,
        )
      }
    })
  })

  describe('default time text', () => {
    it.each([
      ['9:30', [9, 30]],
      ['09:30', [9, 30]],
      ['21:30', [21, 30]],
      ['0:00', [0, 0]],
      ['9:30 AM', [9, 30]],
      ['9:30am', [9, 30]],
      ['12:15 pm', [12, 15]],
      ['12 AM', [0, 0]],
      [' 7 PM ', [19, 0]],
    ] as const)('parses %j', (text, [hour, minute]) => {
      expect(defaultParseTime(text)?.toString()).toBe(
        new Time(hour, minute).toString(),
      )
    })

    it.each([
      '',
      '9',
      '24:00',
      '9:60',
      '13 PM',
      '0 AM',
      '9:30:15',
      '9.30',
      'noon',
      '9:3',
    ])('rejects %j', (text) => {
      expect(defaultParseTime(text)).toBeUndefined()
    })

    it('round-trips every whole minute of a day', () => {
      for (let minute = 0; minute < 24 * 60; minute += 1) {
        const time = new Time(Math.floor(minute / 60), minute % 60)
        expect(defaultParseTime(defaultFormatTime(time))?.compare(time)).toBe(0)
      }
      expect(defaultFormatTime(new Time(0, 5))).toBe('12:05 AM')
      expect(defaultFormatTime(new Time(13, 0))).toBe('1:00 PM')
    })

    it('writes zero-padded 24-hour text that still round-trips', () => {
      for (let minute = 0; minute < 24 * 60; minute += 1) {
        const time = new Time(Math.floor(minute / 60), minute % 60)
        expect(
          defaultParseTime(defaultFormatTime(time, true))?.compare(time),
        ).toBe(0)
      }
      expect(defaultFormatTime(new Time(0, 5), true)).toBe('00:05')
      expect(defaultFormatTime(new Time(9, 30), true)).toBe('09:30')
      expect(defaultFormatTime(new Time(21, 30), true)).toBe('21:30')
    })

    it("follows the locale's hour cycle, including a -u-hc- extension", () => {
      expect(usesTwentyFourHourClock('en-US')).toBe(false)
      expect(usesTwentyFourHourClock('en-GB')).toBe(true)
      expect(usesTwentyFourHourClock('fi-FI')).toBe(true)
      expect(usesTwentyFourHourClock('en-GB-u-hc-h12')).toBe(false)
      expect(usesTwentyFourHourClock('en-US-u-hc-h23')).toBe(true)
      expect(usesTwentyFourHourClock('not a locale')).toBe(false)
    })

    it('picks the time hints for the hour cycle and keeps overrides', () => {
      const us = resolveSchedulerMessages(undefined, 'en-US')
      expect(us.timeHint).toBe('For example, 9:30 AM or 21:30.')
      expect(us.timeUnreadable).toBe('Enter a time like 9:30 AM or 21:30.')
      const gb = resolveSchedulerMessages(undefined, 'en-GB')
      expect(gb.timeHint).toBe('For example, 09:30 or 21:30.')
      expect(gb.timeUnreadable).toBe('Enter a time like 09:30 or 21:30.')
      expect(gb.save).toBe('Save')
      expect(
        resolveSchedulerMessages({ timeHint: 'Par exemple, 9 h 30.' }, 'en-GB')
          .timeHint,
      ).toBe('Par exemple, 9 h 30.')
    })
  })

  describe('text', () => {
    it('writes interval text with offsets on both ends when they differ', () => {
      const f = format(springRange)
      expect(
        f.interval({
          start: chicago('2027-03-14T00:30', '-06:00'),
          end: chicago('2027-03-14T03:00', '-05:00'),
        }) +
          ', ' +
          f.duration({
            start: chicago('2027-03-14T00:30', '-06:00'),
            end: chicago('2027-03-14T03:00', '-05:00'),
          }),
      ).toBe('12:30 AM (UTC-6) to 3:00 AM (UTC-5), 1 hour 30 minutes')
      expect(
        f.interval({
          start: chicago('2027-03-14T01:30', '-06:00'),
          end: chicago('2027-03-14T04:00', '-05:00'),
        }),
      ).toBe('1:30 AM (UTC-6) to 4:00 AM (UTC-5)')
      expect(
        format().interval({ start: june8('09:00'), end: june8('10:00') }),
      ).toBe('9:00 AM to 10:00 AM')
      const fall = format(fallRange)
      expect(
        fall.interval({
          start: chicago('2027-11-07T00:30', '-05:00'),
          end: chicago('2027-11-07T01:30', '-05:00'),
        }),
      ).toBe('12:30 AM to 1:30 AM (UTC-5, first)')
    })

    it('adds dates in a multi-day range and to an end on another date', () => {
      const range = {
        start: june8('00:00'),
        end: chicago('2027-06-10T00:00', '-05:00'),
      }
      expect(
        format(range).interval({ start: june8('09:00'), end: june8('10:00') }),
      ).toMatch(/^Tuesday, June 8.*9:00 AM to Tuesday, June 8.*10:00 AM$/)
      expect(
        format().interval({
          start: june8('23:00'),
          end: chicago('2027-06-09T01:00', '-05:00'),
        }),
      ).toMatch(/^11:00 PM to Wednesday, June 9.*1:00 AM$/)
    })

    it('pads the hour in a 24-hour locale and not in a 12-hour one', () => {
      const gb = createSchedulerFormat({
        locale: 'en-GB',
        timeZone: CHICAGO,
        messages: defaultSchedulerMessages,
        range: dayRange,
      })
      expect(gb.clock(june8('00:00'))).toBe('00:00')
      expect(gb.time(june8('09:05'))).toBe('09:05')
      expect(gb.wallTime(new Time(1, 0))).toBe('01:00')
      expect(gb.interval({ start: june8('09:00'), end: june8('10:15') })).toBe(
        '09:00 to 10:15',
      )
      const range = {
        start: june8('00:00'),
        end: chicago('2027-06-10T00:00', '-05:00'),
      }
      expect(
        createSchedulerFormat({
          locale: 'en-GB',
          timeZone: CHICAGO,
          messages: defaultSchedulerMessages,
          range,
        }).interval({ start: june8('01:00'), end: june8('02:00') }),
      ).toMatch(/^Tuesday 8 June.* 01:00 to Tuesday 8 June.* 02:00$/)
      expect(format().clock(june8('09:05'))).toBe('9:05 AM')
    })

    it('leaves the heading date out of agenda interval text', () => {
      const range = {
        start: june8('00:00'),
        end: chicago('2027-06-10T00:00', '-05:00'),
      }
      const { dayInterval } = createSchedulerFormatters({
        locale: 'en-GB',
        timeZone: CHICAGO,
        messages: defaultSchedulerMessages,
        range,
      })
      const june8Date = new CalendarDate(2027, 6, 8)
      expect(
        dayInterval({ start: june8('00:00'), end: june8('01:15') }, june8Date),
      ).toBe('00:00 to 01:15')
      // An end on the next date keeps its date.
      expect(
        dayInterval(
          { start: june8('23:00'), end: chicago('2027-06-09T01:00', '-05:00') },
          june8Date,
        ),
      ).toMatch(/^23:00 to Wednesday 9 June.* 01:00$/)
      // A start before the heading date (listed under range.start) keeps both.
      expect(
        dayInterval(
          { start: chicago('2027-06-07T23:00', '-05:00'), end: june8('01:00') },
          june8Date,
        ),
      ).toMatch(/^Monday 7 June.* 23:00 to Tuesday 8 June.* 01:00$/)
    })

    it('formats offsets, durations and the zone name', () => {
      expect([
        formatOffset(0),
        formatOffset(-5 * 3_600_000),
        formatOffset(5.5 * 3_600_000),
        formatOffset(-9.5 * 3_600_000),
      ]).toEqual(['UTC', 'UTC-5', 'UTC+5:30', 'UTC-9:30'])
      const f = format()
      expect(f.duration({ start: june8('09:00'), end: june8('10:30') })).toBe(
        '1 hour 30 minutes',
      )
      expect(f.duration({ start: june8('09:00'), end: june8('09:45') })).toBe(
        '45 minutes',
      )
      expect(f.duration({ start: june8('09:00'), end: june8('11:00') })).toBe(
        '2 hours',
      )
      expect(f.zoneName()).toBe('Central Time')
      expect(defaultSchedulerMessages.timeZoneLabel(f, CHICAGO)).toBe(
        'Times in Central Time (America/Chicago).',
      )
      expect(resolveTimeZone('Not/AZone')).toBe('UTC')
    })

    it('follows overridden joiner, repeated, offset and duration members', () => {
      const messages = resolveSchedulerMessages({
        timeRange: (start, end) => `${start} – ${end}`,
        repeatedTime: (clock, offset, which) =>
          `${clock} [${offset} ${which === 'first' ? '1er' : '2e'}]`,
        offsetTime: (clock, offset) => `${clock} <${offset}>`,
        duration: (hours, minutes) =>
          `${String(hours)} h ${String(minutes)} min`,
      })
      const spring = format(springRange, CHICAGO, messages)
      expect(
        spring.interval({
          start: chicago('2027-03-14T01:30', '-06:00'),
          end: chicago('2027-03-14T04:00', '-05:00'),
        }),
      ).toBe('1:30 AM <UTC-6> – 4:00 AM <UTC-5>')
      expect(
        spring.duration({
          start: springRange.start,
          end: chicago('2027-03-14T01:30', '-06:00'),
        }),
      ).toBe('1 h 30 min')
      expect(
        format(fallRange, CHICAGO, messages).time(
          chicago('2027-11-07T01:30', '-06:00'),
        ),
      ).toBe('1:30 AM [UTC-6 2e]')
    })

    it('writes the default editor and announcement sentences', () => {
      const f = format()
      const workshop = must(dayEvents[0])
      expect(defaultSchedulerMessages.editorCurrent(workshop, f)).toBe(
        'Currently Tuesday, June 8, 9:00 AM to 10:00 AM. 1 hour.',
      )
      expect(
        defaultSchedulerMessages.endsAt(
          { start: june8('11:00'), end: june8('12:00') },
          f,
        ),
      ).toBe('Ends 12:00 PM. 1 hour.')
      expect(
        defaultSchedulerMessages.endsAt(
          {
            start: chicago('2027-03-14T01:30', '-06:00'),
            end: chicago('2027-03-14T04:00', '-05:00'),
          },
          format(springRange),
        ),
      ).toBe('Starts 1:30 AM (UTC-6), ends 4:00 AM (UTC-5). 1 hour 30 minutes.')
      expect(
        defaultSchedulerMessages.overlaps(['Standup', 'Design review']),
      ).toBe('Overlaps Standup and Design review')
      expect(defaultSchedulerMessages.overlaps([])).toBe('')
      expect(
        defaultSchedulerMessages.moved(
          { ...workshop, start: june8('11:00'), end: june8('12:00') },
          ['Design review'],
          f,
        ),
      ).toBe('Workshop moved to 11:00 AM to 12:00 PM. Overlaps Design review.')
      expect(
        defaultSchedulerMessages.occurrence(
          chicago('2027-11-07T01:30', '-05:00'),
          'first',
          format(fallRange),
        ),
      ).toBe('First 1:30 AM (UTC-5)')
      expect(defaultSchedulerMessages.fieldOccurrence(new Time(1, 30), f)).toBe(
        'Which 1:30 AM?',
      )
    })

    it('names the start of a draft outside the range, with its date', () => {
      const note = (start: ZonedDateTime, f: ReturnType<typeof format>) =>
        defaultSchedulerMessages.draftOutsideRange(
          { start, end: start.add({ hours: 1 }) },
          f,
        )
      const overnight = {
        start: june8('18:00'),
        end: chicago('2027-06-09T06:00', '-05:00'),
      }
      const late = chicago('2027-06-09T22:15', '-05:00')
      expect(note(late, format(overnight))).toBe(
        'Starts Wednesday, June 9 at 10:15 PM, outside the times shown.',
      )
      expect(note(chicago('2027-11-07T01:30', '-06:00'), format())).toBe(
        'Starts Sunday, November 7 at 1:30 AM (UTC-6, second), outside the times shown.',
      )
      const british = createSchedulerFormat({
        locale: 'en-GB',
        timeZone: CHICAGO,
        messages: resolveSchedulerMessages(undefined, 'en-GB'),
        range: overnight,
      })
      expect(note(late, british)).toMatch(
        /^Starts Wednesday,? 9 June at 22:15, outside the times shown\.$/,
      )
    })

    it.each(['America/Los_Angeles', 'Pacific/Kiritimati', 'Pacific/Pago_Pago'])(
      'computes identical layout and text with TZ=%s',
      (tz) => {
        setHostTimeZone(tz)
        const layout = layoutSchedule(dayEvents, dayRange, CHICAGO)
        const f = format()
        expect(
          layout.entries.map((entry) => [
            entry.id,
            entry.offset,
            entry.lane,
            entry.day.toString(),
          ]),
        ).toEqual([
          ['workshop', 540, 0, '2027-06-08'],
          ['standup', 570, 1, '2027-06-08'],
          ['review', 660, 0, '2027-06-08'],
          ['lunch', 720, 0, '2027-06-08'],
          ['call', 840, 0, '2027-06-08'],
        ])
        expect(f.interval(must(dayEvents[4]))).toBe('2:00 PM to 2:45 PM')
        const fall = layoutSchedule([], fallRange, CHICAGO)
        expect(
          hourMarks(fall, CHICAGO)
            .map((mark) => format(fallRange).time(mark.instant))
            .slice(1, 3),
        ).toEqual(['1:00 AM (UTC-5, first)', '1:00 AM (UTC-6, second)'])
        expect(
          classifyTypedTime(
            new CalendarDate(2027, 3, 14),
            new Time(2, 30),
            CHICAGO,
          ).kind,
        ).toBe('skipped')
      },
    )
  })

  describe('drag snapping and clamping', () => {
    const event = (
      id: string,
      start: ZonedDateTime,
      end: ZonedDateTime,
    ): SchedulerEvent => ({ id, title: id, start, end, editable: true })

    /** The preview start of `item` dragged by `minutes` of elapsed time. */
    function snap(
      range: { start: ZonedDateTime; end: ZonedDateTime },
      item: SchedulerEvent,
      minutes: number,
      snapMinutes = 15,
      timeZone = CHICAGO,
    ): number | undefined {
      const layout = layoutSchedule([item], range, timeZone)
      return snapDragStart(
        layout,
        ms(item.start),
        ms(item.end),
        minutes * MIN,
        snapMinutes,
        timeZone,
      )
    }

    it('proposes drops A and B one hour apart in the fall fixture', () => {
      const backup = event(
        'backup',
        chicago('2027-11-07T00:30', '-05:00'),
        chicago('2027-11-07T01:30', '-05:00'),
      )
      const dropA = must(snap(fallRange, backup, 60))
      const dropB = must(snap(fallRange, backup, 120))
      expect(dropA).toBe(ms(chicago('2027-11-07T01:30', '-05:00')))
      expect(dropB).toBe(ms(chicago('2027-11-07T01:30', '-06:00')))
      expect(dropB - dropA).toBe(60 * MIN)
      // The repeated hour has both readings as targets: one per 15 elapsed minutes.
      for (let minutes = 0; minutes <= 180; minutes += 15) {
        expect(snap(fallRange, backup, minutes)).toBe(
          ms(backup.start) + minutes * MIN,
        )
      }
    })

    it('never proposes a skipped reading in the spring fixture, and keeps the elapsed duration', () => {
      const deploy = event(
        'deploy',
        chicago('2027-03-14T00:00', '-06:00'),
        chicago('2027-03-14T01:30', '-06:00'),
      )
      // The trace: 90 elapsed minutes later is 1:30 AM (UTC-6).
      expect(snap(springRange, deploy, 90)).toBe(
        ms(chicago('2027-03-14T01:30', '-06:00')),
      )
      // 1:45 AM (UTC-6) and 3:00 AM (UTC-5) are 15 elapsed minutes apart.
      expect(snap(springRange, deploy, 112)).toBe(
        ms(chicago('2027-03-14T01:45', '-06:00')),
      )
      expect(snap(springRange, deploy, 113)).toBe(
        ms(chicago('2027-03-14T03:00', '-05:00')),
      )
      for (let minutes = 0; minutes <= 300; minutes += 1) {
        const start = fromAbsolute(
          must(snap(springRange, deploy, minutes)),
          CHICAGO,
        )
        expect(start.hour === 2 && start.day === 14).toBe(false)
        expect(start.minute % 15).toBe(0)
        expect(start.second).toBe(0)
      }
      const request = buildRequest(
        deploy,
        fromAbsolute(must(snap(springRange, deploy, 90)), CHICAGO),
        CHICAGO,
      )
      expect(request.proposed.end.toString()).toBe(
        '2027-03-14T04:00:00-05:00[America/Chicago]',
      )
    })

    it('snaps to wall-clock quarters at +5:45 and follows snapMinutes', () => {
      const kathmandu = 'Asia/Kathmandu'
      const range = {
        start: zoned('2027-06-08T00:00+00:00[UTC]'),
        end: zoned('2027-06-09T00:00+00:00[UTC]'),
      }
      // 5:45 AM local; dragged 20 minutes lands on 6:00 AM, not 6:05.
      const item = event(
        'item',
        zoned('2027-06-08T03:00+00:00[UTC]'),
        zoned('2027-06-08T04:00+00:00[UTC]'),
      )
      const quarter = fromAbsolute(
        must(snap(range, item, 20, 15, kathmandu)),
        kathmandu,
      )
      expect([quarter.hour, quarter.minute]).toEqual([9, 0])
      const hourly = fromAbsolute(
        must(snap(range, item, 40, 60, kathmandu)),
        kathmandu,
      )
      expect([hourly.hour, hourly.minute]).toEqual([9, 0])
      const fine = fromAbsolute(
        must(snap(range, item, 7, 5, kathmandu)),
        kathmandu,
      )
      expect([fine.hour, fine.minute]).toEqual([8, 50])
    })

    it('keeps an off-grid start as a candidate and breaks ties towards the earlier one', () => {
      const offGrid = event('item', june8('09:07'), june8('10:07'))
      expect(snap(dayRange, offGrid, 0)).toBe(ms(june8('09:07')))
      expect(snap(dayRange, offGrid, 3)).toBe(ms(june8('09:07')))
      expect(snap(dayRange, offGrid, 8)).toBe(ms(june8('09:15')))
      expect(snap(dayRange, offGrid, 30)).toBe(ms(june8('09:30')))
      expect(snap(dayRange, offGrid, 31)).toBe(ms(june8('09:45')))
      // Dragged back near where it started, it is unchanged.
      expect(snap(dayRange, offGrid, -2)).toBe(ms(june8('09:07')))

      const onGrid = event('item', june8('09:00'), june8('10:00'))
      expect(snap(dayRange, onGrid, 7.5)).toBe(ms(june8('09:00')))
      expect(snap(dayRange, onGrid, 7.6)).toBe(ms(june8('09:15')))
    })

    it('clamps before snapping and never changes the duration to fit the range', () => {
      // A 50-minute event dragged far past a range ending at midnight.
      const late = event('late', june8('20:00'), june8('20:50'))
      expect(snap(dayRange, late, 24 * 60)).toBe(ms(june8('23:00')))
      expect(snap(dayRange, late, -24 * 60)).toBe(ms(june8('00:00')))
      expect(
        dragBounds(
          layoutSchedule([late], dayRange, CHICAGO),
          ms(late.start),
          ms(late.end),
        ),
      ).toEqual({
        min: -20 * 60 * MIN,
        max: (3 * 60 + 10) * MIN,
      })
    })

    it('lets a clipped event move back towards the range but not further out', () => {
      const clipped = event(
        'clipped',
        chicago('2027-06-07T23:00', '-05:00'),
        june8('01:00'),
      )
      const layout = layoutSchedule([clipped], dayRange, CHICAGO)
      expect(dragBounds(layout, ms(clipped.start), ms(clipped.end))).toEqual({
        min: 0,
        max: 23 * 60 * MIN,
      })
      expect(snap(dayRange, clipped, -60)).toBe(ms(clipped.start))
      expect(snap(dayRange, clipped, 6)).toBe(ms(clipped.start))
      expect(snap(dayRange, clipped, 60)).toBe(ms(june8('00:00')))
      expect(snap(dayRange, clipped, 120)).toBe(ms(june8('01:00')))
    })

    it('offers no drag target for an event longer than the range or clipped at both ends', () => {
      const long = event(
        'long',
        chicago('2027-06-07T22:00', '-05:00'),
        chicago('2027-06-09T02:00', '-05:00'),
      )
      const layout = layoutSchedule([long], dayRange, CHICAGO)
      expect(dragBounds(layout, ms(long.start), ms(long.end))).toBeUndefined()
      expect(snap(dayRange, long, 60)).toBeUndefined()
      const invalid = layoutSchedule(
        [],
        { start: dayRange.end, end: dayRange.start },
        CHICAGO,
      )
      expect(
        dragBounds(invalid, ms(june8('09:00')), ms(june8('10:00'))),
      ).toBeUndefined()
    })

    it.each(['America/Los_Angeles', 'Pacific/Kiritimati', 'Pacific/Pago_Pago'])(
      'snaps identically under TZ=%s',
      (tz) => {
        setHostTimeZone(tz)
        const backup = event(
          'backup',
          chicago('2027-11-07T00:30', '-05:00'),
          chicago('2027-11-07T01:30', '-05:00'),
        )
        expect(snap(fallRange, backup, 118)).toBe(
          ms(chicago('2027-11-07T01:30', '-06:00')),
        )
        const deploy = event(
          'deploy',
          chicago('2027-03-14T00:00', '-06:00'),
          chicago('2027-03-14T01:30', '-06:00'),
        )
        expect(snap(springRange, deploy, 113)).toBe(
          ms(chicago('2027-03-14T03:00', '-05:00')),
        )
      },
    )
  })

  describe('drawn spans', () => {
    /** The span drawn between two instants, as instants. */
    function draw(
      range: SchedulerInterval,
      from: ZonedDateTime,
      to: ZonedDateTime,
      snapMinutes = 15,
    ): [string, string] | undefined {
      const span = drawnSpan(
        layoutSchedule([], range, CHICAGO),
        ms(from),
        ms(to),
        snapMinutes,
        CHICAGO,
      )
      if (!span) return undefined
      const text = (value: number) =>
        toTimeZone(fromAbsolute(value, 'UTC'), CHICAGO).toString().slice(0, 22)
      return [text(span.startMs), text(span.endMs)]
    }

    it('covers both points, outward to the snap targets, in either direction (trace 5)', () => {
      const span = ['2027-06-08T15:00:00-05', '2027-06-08T16:00:00-05']
      expect(draw(dayRange, june8('15:05'), june8('15:50'))).toEqual(span)
      expect(draw(dayRange, june8('15:50'), june8('15:05'))).toEqual(span)
      expect(draw(dayRange, june8('15:05'), june8('15:50'), 60)).toEqual(span)
    })

    it('is one step long when both points are the same target, or in one step', () => {
      const step = ['2027-06-08T15:00:00-05', '2027-06-08T15:15:00-05']
      expect(draw(dayRange, june8('15:00'), june8('15:00'))).toEqual(step)
      expect(draw(dayRange, june8('15:04'), june8('15:06'))).toEqual(step)
      // At the end of the range there is no later target.
      expect(draw(dayRange, dayRange.end, dayRange.end)).toEqual([
        '2027-06-08T23:45:00-05',
        '2027-06-09T00:00:00-05',
      ])
    })

    it('stays inside the range, whose ends are targets too', () => {
      const between = { start: june8('09:02'), end: june8('09:10') }
      const whole = ['2027-06-08T09:02:00-05', '2027-06-08T09:10:00-05']
      expect(draw(between, june8('09:04'), june8('09:06'))).toEqual(whole)
      expect(draw(between, between.end, between.end)).toEqual(whole)
      expect(draw(between, june8('08:00'), june8('08:30'))).toEqual(whole)
      expect(draw(between, june8('10:00'), june8('11:00'))).toEqual(whole)

      const offStep = { start: june8('09:02'), end: june8('10:20') }
      expect(draw(offStep, june8('09:03'), june8('09:10'))).toEqual([
        '2027-06-08T09:02:00-05',
        '2027-06-08T09:15:00-05',
      ])
      expect(draw(offStep, june8('10:16'), june8('10:19'))).toEqual([
        '2027-06-08T10:15:00-05',
        '2027-06-08T10:20:00-05',
      ])
      expect(draw(offStep, offStep.end, offStep.end)).toEqual([
        '2027-06-08T10:15:00-05',
        '2027-06-08T10:20:00-05',
      ])
    })

    it('is elapsed time across a clock change', () => {
      // 2:00 AM to 3:00 AM does not exist in the spring.
      expect(
        draw(
          springRange,
          chicago('2027-03-14T01:50', '-06:00'),
          chicago('2027-03-14T03:05', '-05:00'),
        ),
      ).toEqual(['2027-03-14T01:45:00-06', '2027-03-14T03:15:00-05'])
      expect(
        draw(
          springRange,
          chicago('2027-03-14T01:50', '-06:00'),
          chicago('2027-03-14T01:55', '-06:00'),
        ),
      ).toEqual(['2027-03-14T01:45:00-06', '2027-03-14T03:00:00-05'])
      // From the first 1:50 AM to the second 1:05 AM in the fall.
      expect(
        draw(
          fallRange,
          chicago('2027-11-07T01:50', '-05:00'),
          chicago('2027-11-07T01:05', '-06:00'),
        ),
      ).toEqual(['2027-11-07T01:45:00-05', '2027-11-07T01:15:00-06'])
    })

    it('draws nothing in an invalid range', () => {
      expect(
        draw(
          { start: dayRange.end, end: dayRange.start },
          june8('09:00'),
          june8('10:00'),
        ),
      ).toBeUndefined()
    })
  })

  describe('end edge snapping', () => {
    const item = (
      start: ZonedDateTime,
      end: ZonedDateTime,
    ): SchedulerEvent => ({
      id: 'item',
      title: 'Item',
      start,
      end,
      editable: true,
    })

    /** The preview end of `event` with its end dragged by `minutes`. */
    function snapEnd(
      range: SchedulerInterval,
      event: SchedulerEvent,
      minutes: number,
      snapMinutes = 15,
    ): number | undefined {
      const layout = layoutSchedule([event], range, CHICAGO)
      return snapResizeEnd(
        layout,
        ms(event.start),
        ms(event.end),
        minutes * MIN,
        snapMinutes,
        CHICAGO,
      )
    }

    it('lengthens across the spring change by elapsed time (trace 1)', () => {
      const deploy = item(
        chicago('2027-03-14T00:00', '-06:00'),
        chicago('2027-03-14T01:30', '-06:00'),
      )
      expect(snapEnd(springRange, deploy, 60)).toBe(
        ms(chicago('2027-03-14T03:30', '-05:00')),
      )
      // Every target is a real reading: none falls in the skipped hour.
      for (let minutes = 0; minutes <= 120; minutes += 5) {
        const end = must(snapEnd(springRange, deploy, minutes))
        const local = toTimeZone(fromAbsolute(end, 'UTC'), CHICAGO)
        expect(local.minute % 15).toBe(0)
        expect(local.hour === 2).toBe(false)
      }
    })

    it('reaches the second reading of a repeated time in the fall (trace 3)', () => {
      const backup = item(
        chicago('2027-11-07T00:30', '-05:00'),
        chicago('2027-11-07T01:30', '-05:00'),
      )
      expect(snapEnd(fallRange, backup, 60)).toBe(
        ms(chicago('2027-11-07T01:30', '-06:00')),
      )
    })

    it('never ends at or before the start, nor after range.end, and keeps an end off the grid', () => {
      const workshop = item(june8('09:00'), june8('10:00'))
      expect(snapEnd(dayRange, workshop, -60)).toBe(ms(june8('09:15')))
      expect(snapEnd(dayRange, workshop, -600)).toBe(ms(june8('09:15')))
      expect(snapEnd(dayRange, workshop, 100_000)).toBe(ms(dayRange.end))
      const odd = item(june8('15:00'), june8('16:07'))
      expect(snapEnd(dayRange, odd, 2)).toBe(ms(june8('16:07')))
      expect(snapEnd(dayRange, odd, 8)).toBe(ms(june8('16:15')))
      // A tie goes to the earlier candidate: 16:07 + 4 is 4 from 16:07 and
      // 4 from 16:15.
      expect(snapEnd(dayRange, odd, 4)).toBe(ms(june8('16:07')))
      // An event shorter than one step keeps its end when nothing lies between.
      const short = item(june8('09:01'), june8('09:05'))
      expect(snapEnd(dayRange, short, -30)).toBe(ms(june8('09:05')))
      // A clipped start: targets start at range.start.
      const early = item(chicago('2027-06-07T23:00', '-05:00'), june8('01:00'))
      expect(snapEnd(dayRange, early, -120)).toBe(ms(june8('00:00')) + 15 * MIN)
    })

    it('offers no edge for an end outside the range or an invalid range', () => {
      const late = item(june8('23:00'), chicago('2027-06-09T01:00', '-05:00'))
      expect(snapEnd(dayRange, late, 30)).toBeUndefined()
      const layout = layoutSchedule([], dayRange, CHICAGO)
      expect(endInRange(layout, ms(dayRange.end))).toBe(true)
      expect(endInRange(layout, ms(dayRange.start))).toBe(false)
      const inverted = layoutSchedule(
        [],
        { start: dayRange.end, end: dayRange.start },
        CHICAGO,
      )
      expect(endInRange(inverted, ms(june8('12:00')))).toBe(false)
    })

    it('builds a request with a new length, or the authoritative one', () => {
      const workshop = item(june8('09:00'), june8('10:00'))
      const longer = buildRequest(workshop, workshop.start, CHICAGO, 90 * MIN)
      expect(longer.proposed.end.toString()).toBe(
        '2027-06-08T10:30:00-05:00[America/Chicago]',
      )
      const moved = buildRequest(workshop, june8('11:00'), CHICAGO)
      expect(moved.proposed.end.toString()).toBe(
        '2027-06-08T12:00:00-05:00[America/Chicago]',
      )
    })
  })

  describe('starts outside the range', () => {
    const overnight = {
      start: june8('18:00'),
      end: chicago('2027-06-09T06:00', '-05:00'),
    }

    it('is outside before the start and from the exclusive end', () => {
      const layout = layoutSchedule([], overnight, CHICAGO)
      const outside = (value: ZonedDateTime) =>
        startsOutsideRange(layout, ms(value))
      expect(outside(june8('17:59'))).toBe(true)
      expect(outside(june8('18:00'))).toBe(false)
      expect(outside(chicago('2027-06-09T05:59', '-05:00'))).toBe(false)
      expect(outside(chicago('2027-06-09T06:00', '-05:00'))).toBe(true)
      // The same instants written in UTC give the same answers.
      expect(outside(zoned('2027-06-08T23:00+00:00[UTC]'))).toBe(false)
      expect(outside(zoned('2027-06-09T11:00+00:00[UTC]'))).toBe(true)
    })

    it('is never outside an invalid range', () => {
      const inverted = { start: overnight.end, end: overnight.start }
      const layout = layoutSchedule([], inverted, CHICAGO)
      expect(startsOutsideRange(layout, ms(june8('12:00')))).toBe(false)
    })
  })

  describe('requests, outcomes, recovery and selection', () => {
    it('builds the spring trace payload in the display zone with the elapsed duration', () => {
      const deploy: SchedulerEvent = {
        id: 'deploy',
        title: 'Night deploy',
        start: toTimeZone(springRange.start, 'UTC'),
        end: toTimeZone(chicago('2027-03-14T01:30', '-06:00'), 'UTC'),
      }
      const request = buildRequest(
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

    it('accepts only valid outcomes', () => {
      expect(isSchedulerOutcome({ status: 'accepted' })).toBe(true)
      expect(isSchedulerOutcome({ status: 'rejected', message: 'No.' })).toBe(
        true,
      )
      expect(isSchedulerOutcome({ status: 'rejected' })).toBe(false)
      expect(isSchedulerOutcome('accepted')).toBe(false)
      expect(isSchedulerOutcome(undefined)).toBe(false)
    })

    it('recovers to the next shown row, then the previous, then the surface', () => {
      const before = layoutSchedule(dayEvents, dayRange, CHICAGO)
      const position = must(rememberPosition(before, 'standup'))
      const without = (...ids: string[]) =>
        layoutSchedule(
          dayEvents.filter((event) => !ids.includes(event.id)),
          dayRange,
          CHICAGO,
        )
      expect(recoveryTarget(position, without('standup'), 'timeline')).toEqual({
        kind: 'event',
        id: 'review',
      })
      expect(
        recoveryTarget(
          position,
          without('standup', 'review', 'lunch', 'call'),
          'timeline',
        ),
      ).toEqual({ kind: 'event', id: 'workshop' })
      expect(
        recoveryTarget(
          position,
          layoutSchedule([], dayRange, CHICAGO),
          'timeline',
        ),
      ).toEqual({ kind: 'surface' })
      expect(recoveryTarget(position, without('standup'), 'agenda')).toEqual({
        kind: 'event',
        id: 'review',
      })
      expect(
        recoveryTarget(
          position,
          layoutSchedule([], dayRange, CHICAGO),
          'agenda',
        ),
      ).toEqual({ kind: 'day', key: '2027-06-08' })
    })

    it('applies the selection rule in both modes and keeps absent IDs', () => {
      expect(nextSelection(['workshop', 'call'], 'review', 'multiple')).toEqual(
        ['workshop', 'call', 'review'],
      )
      expect(
        nextSelection(['workshop', 'call'], 'workshop', 'multiple'),
      ).toEqual(['call'])
      expect(nextSelection(['workshop'], 'review', 'single')).toEqual([
        'review',
      ])
      expect(nextSelection(['review'], 'review', 'single')).toEqual([])
    })
  })
})
