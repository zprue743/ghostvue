import { createZonedTimeline } from '@ghostvue/core/timeline'
import {
  layoutSchedule,
  type SchedulerEntry,
  type SchedulerEvent,
} from '@ghostvue/core/scheduler'
import { fromAbsolute, parseZonedDateTime } from '@internationalized/date'
import { describe, expect, it } from 'vitest'

import type { SchedulerResource } from './ghost-scheduler'
import {
  arrangeResources,
  dayBounds,
  makeRoom,
  mergeBands,
  nearestInTime,
  openNodes,
  placeEvents,
  rowBlocks,
  snapInRow,
  spanOfDays,
  stepAt,
} from './scheduler-rows'

/*
 * The rows of GhostSchedulerRows as plain data (docs/components/
 * scheduler-spec.md#scheduler-0-12-rows): groups, lanes and whole days.
 */

const zoned = (text: string, zone = 'America/Chicago') =>
  parseZonedDateTime(`${text}[${zone}]`)

const resource = (
  id: string,
  parentId?: string | null,
  more: Partial<SchedulerResource> = {},
): SchedulerResource => ({
  id,
  title: id,
  ...(parentId === undefined ? {} : { parentId }),
  ...more,
})

const event = (
  id: string,
  start: string,
  end: string,
  zone?: string,
): SchedulerEvent => ({
  id,
  title: id,
  start: zoned(start, zone),
  end: zoned(end, zone),
})

/** The placed events of one row, and the days of its range. */
function place(
  events: SchedulerEvent[],
  from: string,
  to: string,
  wholeDays = false,
  zone = 'America/Chicago',
) {
  const range = { start: zoned(from, zone), end: zoned(to, zone) }
  const layout = layoutSchedule(events, range, zone)
  const bounds = wholeDays
    ? dayBounds(createZonedTimeline({ ...range, timeZone: zone }))
    : undefined
  return placeEvents(layout.entries, layout.rangeMinutes, bounds)
}

describe('arrangeResources', () => {
  it('puts children below their parent, in the order of the resources', () => {
    const { nodes } = arrangeResources([
      resource('tom', 'staff'),
      resource('rooms'),
      resource('studio', 'rooms'),
      resource('staff', null),
      resource('hall', 'rooms'),
      resource('mei', 'staff'),
      resource('balcony', 'hall'),
    ])
    expect(nodes.map((node) => [node.resource.id, node.level])).toEqual([
      ['rooms', 1],
      ['studio', 2],
      ['hall', 2],
      ['balcony', 3],
      ['staff', 1],
      ['tom', 2],
      ['mei', 2],
    ])
  })

  it('counts a missing parent, and every parent in a circle, as none', () => {
    const { nodes, strays } = arrangeResources([
      resource('a', 'c'),
      resource('b', 'a'),
      resource('c', 'b'),
      resource('below', 'c'),
      resource('self', 'self'),
      resource('lost', 'nowhere'),
    ])
    expect(nodes.map((node) => [node.resource.id, node.level])).toEqual([
      ['a', 1],
      ['b', 1],
      ['c', 1],
      ['below', 2],
      ['self', 1],
      ['lost', 1],
    ])
    expect(strays).toEqual(['a', 'b', 'c', 'self', 'lost'])
  })

  it('keeps the first of two resources with one ID', () => {
    const { nodes } = arrangeResources([
      resource('a'),
      resource('a', null, { title: 'again' }),
    ])
    expect(nodes.map((node) => node.resource.title)).toEqual(['a'])
  })
})

describe('openNodes', () => {
  const tree = arrangeResources([
    resource('rooms'),
    resource('floor', 'rooms'),
    resource('hall', 'floor'),
    resource('staff'),
  ])

  it('leaves out everything in a closed group', () => {
    const ids = (open: string[]) =>
      openNodes(tree, (id) => open.includes(id)).map((node) => node.resource.id)
    expect(ids(['rooms', 'floor'])).toEqual(['rooms', 'floor', 'hall', 'staff'])
    expect(ids(['rooms'])).toEqual(['rooms', 'floor', 'staff'])
    expect(ids(['floor'])).toEqual(['rooms', 'staff'])
  })
})

describe('placeEvents', () => {
  it('stacks what shares time and reuses a lane that is free again', () => {
    const { lanes, events } = place(
      [
        event('a', '2027-06-08T09:00', '2027-06-08T12:00'),
        event('b', '2027-06-08T10:00', '2027-06-08T11:00'),
        event('c', '2027-06-08T11:00', '2027-06-08T13:00'),
        event('d', '2027-06-08T12:00', '2027-06-08T14:00'),
      ],
      '2027-06-08T00:00',
      '2027-06-09T00:00',
    )
    expect(lanes).toBe(2)
    expect(events.map(({ entry, lane }) => [entry.id, lane])).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 1],
      ['d', 0],
    ])
  })

  it('has one lane without events', () => {
    expect(place([], '2027-06-08T00:00', '2027-06-09T00:00')).toEqual({
      lanes: 1,
      events: [],
    })
  })

  it('knows the free time after an event, to the next one in its lane', () => {
    const { events } = place(
      [
        event('a', '2027-06-08T09:00', '2027-06-08T10:00'),
        event('b', '2027-06-08T09:30', '2027-06-08T09:45'),
        event('c', '2027-06-08T12:00', '2027-06-08T13:00'),
      ],
      '2027-06-08T00:00',
      '2027-06-09T00:00',
    )
    expect(events.map(({ room }) => room)).toEqual([
      120,
      (24 - 9.75) * 60,
      11 * 60,
    ])
  })

  it('stacks what shares time also when `countsAsOverlap` says no', () => {
    const range = {
      start: zoned('2027-06-08T00:00'),
      end: zoned('2027-06-09T00:00'),
    }
    const { entries, rangeMinutes } = layoutSchedule(
      [
        event('a', '2027-06-08T09:00', '2027-06-08T12:00'),
        event('b', '2027-06-08T10:00', '2027-06-08T11:00'),
      ],
      range,
      'America/Chicago',
      () => false,
    )
    expect(entries.map(({ lane, overlaps }) => [lane, overlaps])).toEqual([
      [0, []],
      [0, []],
    ])
    expect(
      placeEvents(entries, rangeMinutes).events.map(({ lane }) => lane),
    ).toEqual([0, 1])
  })

  // Seeded, so that a failure can be run again. Entries are made by hand,
  // because 30,000 zoned times alone take many seconds.
  it('draws no event over another in 5,000 random rows', () => {
    let seed = 20270101
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed / 2147483648
    }
    const rangeMinutes = 14 * 1440
    // A day of 23 and one of 25 hours among them.
    const bounds = Array.from({ length: 15 }, (_, day) =>
      day === 0 || day === 14
        ? day * 1440
        : day * 1440 - (day > 3 && day < 9 ? 60 : 0),
    )
    const wrong: unknown[] = []
    for (let row = 0; row < 5000; row += 1) {
      const entries = Array.from({ length: Math.floor(random() * 12) }, () => {
        const offset = Math.floor(random() * (rangeMinutes - 1))
        const length = 1 + Math.floor(random() ** 3 * 4000)
        return {
          offset,
          length: Math.min(length, rangeMinutes - offset),
          startMs: offset * 60_000,
        } as SchedulerEntry<SchedulerEvent>
      }).sort((a, b) => a.offset - b.offset)
      for (const days of [undefined, bounds]) {
        const { lanes, events } = placeEvents(entries, rangeMinutes, days)
        const at = (minutes: number) =>
          events.filter((other) => other.from <= minutes && minutes < other.to)
        const busiest = Math.max(
          1,
          ...events.map(({ from }) => at(from).length),
        )
        const isCovered = events.some((a) =>
          events.some(
            (b) =>
              a !== b && a.lane === b.lane && a.from < b.to && b.from < a.to,
          ),
        )
        const isShown = events.every(
          ({ entry, from, to }) =>
            from <= entry.offset && to >= entry.offset + entry.length,
        )
        // Lanes at the busiest moment, and not one more.
        if (isCovered || !isShown || lanes !== busiest)
          wrong.push({ row, isCovered, isShown, lanes, busiest })
      }
    }
    expect(wrong).toEqual([])
  })

  it('cuts an event at the range', () => {
    const { events } = place(
      [event('a', '2027-06-07T20:00', '2027-06-09T04:00')],
      '2027-06-08T00:00',
      '2027-06-09T00:00',
    )
    expect(events[0]).toMatchObject({ from: 0, to: 1440, room: 0 })
  })

  describe('with whole days', () => {
    it('draws an event over each day that it touches', () => {
      const { lanes, events } = place(
        [
          event('class', '2027-06-08T09:00', '2027-06-08T10:30'),
          event('late', '2027-06-08T22:00', '2027-06-09T00:00'),
          event('night', '2027-06-09T22:00', '2027-06-10T00:30'),
        ],
        '2027-06-07T00:00',
        '2027-06-14T00:00',
        true,
      )
      expect(
        events.map(({ from, to, lane }) => [from / 1440, to / 1440, lane]),
      ).toEqual([
        [1, 2, 0],
        [1, 2, 1],
        [2, 4, 0],
      ])
      expect(lanes).toBe(2)
    })

    it('follows days of 23 and 25 hours', () => {
      // Each event is 15 minutes at noon of the day of the change.
      for (const [zone, day, hours] of [
        ['America/Chicago', '2027-03-14', 23],
        ['America/Chicago', '2027-11-07', 25],
        ['Australia/Lord_Howe', '2027-04-04', 24.5],
        ['Australia/Lord_Howe', '2027-10-03', 23.5],
        // Santiago skips midnight itself.
        ['America/Santiago', '2027-09-05', 23],
        ['America/Santiago', '2027-04-03', 25],
      ] as const) {
        const start = zoned(`${day}T12:00`, zone)
        const from = start.subtract({ days: 2 }).set({ hour: 0 })
        const range = { start: from, end: start.add({ days: 3 }) }
        const layout = layoutSchedule(
          [{ id: 'a', title: 'a', start, end: start.add({ minutes: 15 }) }],
          range,
          zone,
        )
        const { events } = placeEvents(
          layout.entries,
          layout.rangeMinutes,
          dayBounds(createZonedTimeline({ ...range, timeZone: zone })),
        )
        const [placed] = events
        expect(
          [zone, day, ((placed?.to ?? 0) - (placed?.from ?? 0)) / 60],
          'hours of the day',
        ).toEqual([zone, day, hours])
      }
    })
  })
})

describe('an axis of elapsed time', () => {
  // Guardrail "Each hour has the same width, and no time is lost or doubled".
  it.each([
    ['America/Chicago', '2027-03-14T01:00', '2027-03-14T03:00', 60],
    ['America/Chicago', '2027-11-07T00:00', '2027-11-07T02:00', 180],
    ['Australia/Lord_Howe', '2027-10-03T01:00', '2027-10-03T03:00', 90],
    ['Australia/Lord_Howe', '2027-04-04T01:00', '2027-04-04T03:00', 150],
    ['America/Santiago', '2027-09-04T23:00', '2027-09-05T02:00', 120],
    ['America/Santiago', '2027-04-03T22:00', '2027-04-04T01:00', 240],
  ])('has the right length in %s from %s', (zone, start, end, minutes) => {
    const [placed] = place(
      [event('a', start, end, zone)],
      `${start.slice(0, 8)}01T00:00`,
      `${start.slice(0, 8)}28T00:00`,
      false,
      zone,
    ).events
    expect((placed?.to ?? 0) - (placed?.from ?? 0)).toBe(minutes)
  })
})

describe('mergeBands', () => {
  it('joins what touches and keeps what does not', () => {
    const band = (from: number, to: number) => ({ from, to })
    expect(
      mergeBands([band(50, 60), band(0, 10), band(5, 20), band(20, 30)]),
    ).toEqual([band(0, 30), band(50, 60)])
  })
})

describe('nearestInTime', () => {
  it('finds the event that starts nearest, and the earlier one of two', () => {
    const { events } = place(
      [
        event('eight', '2027-06-08T08:00', '2027-06-08T08:30'),
        event('ten', '2027-06-08T10:00', '2027-06-08T10:30'),
        event('noon', '2027-06-08T12:00', '2027-06-08T12:30'),
      ],
      '2027-06-08T00:00',
      '2027-06-09T00:00',
    )
    const near = (time: string) =>
      nearestInTime(events, zoned(time).toDate().getTime())?.entry.id
    expect(near('2027-06-08T09:10')).toBe('ten')
    expect(near('2027-06-08T09:00')).toBe('eight')
    expect(near('2027-06-08T23:00')).toBe('noon')
    expect(nearestInTime([], 0)).toBeUndefined()
  })
})

describe('rowBlocks', () => {
  /** In order, each with its level. A group has a deeper one after it. */
  const rowsOf = (...rows: [id: string, level: number][]) =>
    rows.map(([id, level], at) => ({
      id,
      lanes: (at % 3) + 1,
      node: { level },
      expanded: (rows[at + 1]?.[1] ?? 1) > level ? true : undefined,
    }))
  const many = (length: number, level = 1, name = 'r') =>
    Array.from({ length }, (_, at): [string, number] => [
      `${name}${String(at)}`,
      level,
    ])

  it('has every row once, in order, with few in a block', () => {
    const rows = rowsOf(...many(40))
    const blocks = rowBlocks(rows)
    expect(blocks.flatMap((block) => block.rows)).toEqual(rows)
    expect(blocks.map((block) => block.rows.length)).toEqual([16, 16, 8])
    expect(new Set(blocks.map(({ key }) => key)).size).toBe(3)
    expect(rowBlocks([])).toEqual([])
  })

  it('splits a large group too', () => {
    const blocks = rowBlocks(rowsOf(['a', 1], ...many(20, 2, 'a'), ['b', 1]))
    expect(blocks.map((block) => block.rows.length)).toEqual([16, 5, 1])
  })

  it('keeps the rows after a group in their blocks when it closes', () => {
    const open = rowsOf(
      ['a', 1],
      ['a1', 2],
      ['a2', 2],
      ['b', 1],
      ['b1', 2],
      ['c', 1],
      ['d', 1],
    )
    const closed = open
      .filter(({ id }) => !['a1', 'a2'].includes(id))
      .map((row) => (row.id === 'a' ? { ...row, expanded: false } : row))
    const blockOf = (rows: readonly (typeof closed)[number][], id: string) =>
      rowBlocks(rows).find((block) => block.rows.some((row) => row.id === id))
        ?.key
    for (const id of ['a', 'b', 'b1', 'c', 'd'])
      expect(blockOf(closed, id)).toBe(blockOf(open, id))
    expect(blockOf(open, 'c')).toBe(blockOf(open, 'd'))
    expect(blockOf(open, 'c')).not.toBe(blockOf(open, 'b'))
  })
})

describe('steps', () => {
  const ZOOMS = [24, 32, 80, 159, 160, 200, 240, 480, 960, 3840]

  it('are at least 4 pixels wide and on the grid of `snapMinutes`', () => {
    for (const snap of [1, 5, 10, 15, 30, 60])
      for (const zoom of ZOOMS) {
        const step = stepAt(zoom, snap)
        expect(step % snap, `${String(snap)} at ${String(zoom)}`).toBe(0)
        // Whole days are for what is narrower.
        if (zoom >= 160) expect((step * zoom) / 1440).toBeGreaterThanOrEqual(4)
      }
  })

  it('are no wider than they have to be', () => {
    expect(ZOOMS.map((zoom) => stepAt(zoom, 15)).slice(4)).toEqual([
      60, 30, 30, 15, 15, 15,
    ])
    expect(stepAt(960, 5)).toBe(10)
    expect(stepAt(960, 1)).toBe(10)
    expect(stepAt(3840, 1)).toBe(10)
    expect(stepAt(5760, 1)).toBe(1)
  })
})

describe('snapInRow', () => {
  const zone = 'America/Chicago'
  const SPRING = ['2027-03-13T00:00', '2027-03-16T00:00'] as const
  /** Where a drag by `minutes` ends, in clock time. */
  function snapped(
    [start, end]: readonly [string, string],
    minutes: number,
    {
      dates = SPRING,
      step = 15,
      gesture = 'move',
    }: {
      dates?: readonly [string, string]
      step?: number
      gesture?: 'move' | 'start' | 'end'
    } = {},
  ) {
    const range = { start: zoned(dates[0]), end: zoned(dates[1]) }
    const layout = layoutSchedule([event('x', start, end)], range, zone)
    const [entry] = layout.entries
    if (!entry) throw new Error('not shown')
    const ms = snapInRow(
      layout,
      { gesture, startMs: entry.startMs, endMs: entry.endMs },
      minutes,
      step,
      zone,
      step === 0
        ? dayBounds(createZonedTimeline({ ...range, timeZone: zone }))
        : undefined,
    )
    return (
      ms !== undefined &&
      fromAbsolute(ms, zone)
        .toString()
        .replace(/:00(\.000)?-.*\[.*/, '')
    )
  }
  const CLASS = ['2027-03-13T09:00', '2027-03-13T10:30'] as const

  it('moves by elapsed hours, or by days that keep the clock time (traces 1 and 2)', () => {
    expect(snapped(CLASS, 1440)).toBe('2027-03-14T10:00')
    expect(snapped(CLASS, 1440, { step: 0 })).toBe('2027-03-14T09:00')
    // To the nearest day: half of one is the next.
    expect(snapped(CLASS, 700, { step: 0 })).toBe('2027-03-13T09:00')
    expect(snapped(CLASS, 760, { step: 0 })).toBe('2027-03-14T09:00')
  })

  it('takes the time after a skipped one, and the first of two (trace 3)', () => {
    const night = ['2027-03-13T02:30', '2027-03-13T03:00'] as const
    expect(snapped(night, 1440, { step: 0 })).toBe('2027-03-14T03:00')
    const range = {
      start: zoned('2027-11-06T00:00'),
      end: zoned('2027-11-09T00:00'),
    }
    const shift = event('s', '2027-11-06T01:30', '2027-11-06T03:00')
    const layout = layoutSchedule([shift], range, zone)
    const ms = snapInRow(
      layout,
      {
        gesture: 'move',
        startMs: layout.entries[0]?.startMs ?? 0,
        endMs: layout.entries[0]?.endMs ?? 0,
      },
      1440,
      0,
      zone,
      dayBounds(createZonedTimeline({ ...range, timeZone: zone })),
    )
    expect(fromAbsolute(ms ?? 0, zone).toString()).toBe(
      '2027-11-07T01:30:00-05:00[America/Chicago]',
    )
  })

  it('stays in the range, and an edge on its side of the other one', () => {
    expect(snapped(CLASS, -5000)).toBe('2027-03-13T00:00')
    expect(snapped(CLASS, 99_999)).toBe('2027-03-15T22:30')
    expect(snapped(CLASS, 99_999, { step: 0 })).toBe('2027-03-15T09:00')
    expect(snapped(CLASS, 600, { gesture: 'start' })).toBe('2027-03-13T10:15')
    expect(snapped(CLASS, -600, { gesture: 'end' })).toBe('2027-03-13T09:15')
    expect(snapped(CLASS, 30, { gesture: 'start' })).toBe('2027-03-13T09:30')
    expect(snapped(CLASS, 1440, { gesture: 'end', step: 0 })).toBe(
      '2027-03-14T10:30',
    )
  })

  it('has no edge where the event goes on beyond the range', () => {
    const long = ['2027-03-12T09:00', '2027-03-13T10:30'] as const
    expect(snapped(long, 60, { gesture: 'start' })).toBe(false)
    expect(snapped(long, 60, { gesture: 'end' })).toBe('2027-03-13T11:30')
  })
})

describe('spanOfDays', () => {
  it('has every day that was touched, in either direction, and ends with the range', () => {
    const range = {
      start: zoned('2027-03-13T00:00'),
      end: zoned('2027-03-15T12:00'),
    }
    const layout = layoutSchedule([], range, 'America/Chicago')
    const bounds = dayBounds(
      createZonedTimeline({ ...range, timeZone: 'America/Chicago' }),
    )
    const ms = (text: string) => zoned(text).toDate().getTime()
    const span = (from: string, to: string) => {
      const { startMs, endMs } = spanOfDays(layout, ms(from), ms(to), bounds)
      return [startMs, endMs]
    }
    const sunday = [ms('2027-03-14T00:00'), ms('2027-03-15T00:00')]
    expect(span('2027-03-14T05:00', '2027-03-14T05:00')).toEqual(sunday)
    expect(span('2027-03-14T23:00', '2027-03-13T05:00')).toEqual([
      ms('2027-03-13T00:00'),
      sunday[1],
    ])
    expect(span('2027-03-14T05:00', '2027-03-15T05:00')).toEqual([
      sunday[0],
      ms('2027-03-15T12:00'),
    ])
  })
})

describe('makeRoom', () => {
  const day = (...events: [id: string, start: string, end: string][]) =>
    place(
      events.map(([id, start, end]) =>
        event(id, `2027-06-08T${start}`, `2027-06-08T${end}`),
      ),
      '2027-06-08T00:00',
      '2027-06-09T00:00',
    )
  const placeAt = (start: string, end: string) => {
    const [band] = day(['x', start, end]).events
    if (!band) throw new Error('not placed')
    const { from, to, entry } = band
    return { from, to, startMs: entry.startMs, endMs: entry.endMs }
  }
  const lanesOf = (row: ReturnType<typeof makeRoom>) => ({
    lanes: row.lanes,
    place: row.place.lane,
    ...Object.fromEntries(
      row.events.map(({ entry, lane }) => [entry.id, lane]),
    ),
  })

  it('gives the others the lanes that they have after the drop', () => {
    const row = day(['tour', '13:00', '14:00'], ['lunch', '12:00', '13:00'])
    expect(
      lanesOf(makeRoom(row, 'new', placeAt('12:30', '13:30'), 1440)),
    ).toEqual({ lanes: 2, place: 1, lunch: 0, tour: 0 })
    expect(
      lanesOf(makeRoom(row, 'new', placeAt('11:30', '13:30'), 1440)),
    ).toEqual({ lanes: 2, place: 0, lunch: 1, tour: 1 })
  })

  it('leaves the dragged event of the row in its lane', () => {
    const row = day(['class', '09:00', '10:30'], ['talk', '10:00', '11:00'])
    expect(
      lanesOf(makeRoom(row, 'talk', placeAt('12:00', '13:00'), 1440)),
    ).toEqual({ lanes: 1, place: 0, class: 0, talk: 1 })
  })
})
