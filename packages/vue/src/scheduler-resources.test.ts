import type {
  SchedulerEvent,
  SchedulerInterval,
  SchedulerOutcome,
  SchedulerRequest,
} from '@ghostvue/core/scheduler'
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  at,
  cleanUp,
  COLUMN,
  drag,
  drop,
  event,
  focused,
  GUTTER,
  key,
  mountColumns,
  mountLaidOut as mountPointer,
  move,
  part,
  parts,
  place,
  point,
  proposed,
  range,
  row,
  settle,
  type ColumnProps,
} from '../test-fixtures/scheduler-columns'
import type {
  SchedulerCreateContext,
  SchedulerResource,
} from './ghost-scheduler'

/*
 * The prop `resources` of GhostScheduler
 * (docs/components/scheduler-spec.md#scheduler-additions-0-10-resources).
 */

interface RoomEvent extends SchedulerEvent {
  readonly room?: string | undefined
}

const booking = (
  id: string,
  room: string | undefined,
  start: string,
  end: string,
  more: Partial<SchedulerEvent> = {},
): RoomEvent => ({
  ...event(id, `2027-06-08T${start}`, `2027-06-08T${end}`, more),
  room,
})

const ROOM_A = { id: 'a', title: 'Room A' }
const ROOM_B = { id: 'b', title: 'Room B' }
const ROOM_C = { id: 'c', title: 'Room C' }
const ROOMS: readonly SchedulerResource[] = [ROOM_A, ROOM_B, ROOM_C]

/* Room C has nothing. */
const bookings = () => [
  booking('standup', 'b', '09:30', '09:45'),
  booking('workshop', 'a', '09:00', '10:00'),
  booking('review', 'a', '09:30', '11:00'),
  booking('retro', 'b', '16:00', '17:00'),
]

const day = (options: ColumnProps): ColumnProps => ({
  events: bookings(),
  range: range('2027-06-08', '2027-06-09'),
  resources: ROOMS,
  eventResource: (item: RoomEvent) => item.room,
  ...options,
})
const mountRooms = (options: ColumnProps = {}, slots = {}) =>
  mountColumns(day(options), slots)
const mountLaidOut = (options: ColumnProps = {}) => mountPointer(day(options))

const order = () => parts('row').map(({ dataset }) => dataset['eventId'])
const cell = (id: string, name: string) =>
  row(id).querySelector(`[data-part="${name}"]`)?.textContent.trim()
const describedBy = (element: Element) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent.trim())
const status = () =>
  [...document.querySelectorAll('[data-part="status"]')]
    .map(({ textContent }) => textContent)
    .join('')

/* The records of an application that saves what it accepts. */
function saving(props: ColumnProps, outcome: SchedulerOutcome['status']) {
  const requests: SchedulerRequest[] = []
  props.requestReschedule = (request) => {
    requests.push(request)
    if (outcome === 'accepted') change(props, request.eventId, request)
    return outcome === 'rejected'
      ? { status: 'rejected', message: 'No.' }
      : { status: outcome }
  }
  return requests
}
function change(
  props: ColumnProps,
  id: string,
  {
    proposed: times,
    resource,
  }: Partial<Pick<SchedulerRequest, 'proposed' | 'resource'>>,
): void {
  props.events = (props.events as RoomEvent[]).map((item) =>
    item.id === id
      ? { ...item, ...times, room: resource?.proposed ?? item.room }
      : item,
  )
}
const moveTo = (props: ColumnProps, id: string, room: string) => {
  change(props, id, { resource: { original: '', proposed: room } })
}

afterEach(cleanUp)

describe('GhostScheduler resources', () => {
  describe('timeline', () => {
    it('heads a column for each resource, in their order', () => {
      mountRooms()
      const headings = parts('column-heading')
      expect(headings.map(({ textContent }) => textContent.trim())).toEqual([
        'Room A',
        'Room B',
        'Room C',
      ])
      expect(headings.map(place)).toEqual([
        { column: 0 },
        { column: 1 },
        { column: 2 },
      ])
      for (const heading of headings) {
        expect(heading.getAttribute('aria-hidden')).toBe('true')
      }
      for (const element of [part('head'), part('timeline')]) {
        expect(
          element.style.getPropertyValue('--ghost-scheduler-columns'),
        ).toBe('3')
      }
      // The axis is that of the timeline: elapsed minutes.
      expect(
        part('timeline').style.getPropertyValue(
          '--ghost-scheduler-range-minutes',
        ),
      ).toBe('1440')
      expect(parts('hour')).toHaveLength(24)
      expect(part('root').dataset['view']).toBe('timeline')
    })

    it('orders the rows column by column, and by time in each', () => {
      mountRooms()
      expect(order()).toEqual(['workshop', 'review', 'standup', 'retro'])
      expect(
        parts('row').map((element) => element.getAttribute('aria-rowindex')),
      ).toEqual(['2', '3', '4', '5'])
      expect(row('workshop').tabIndex).toBe(0)
    })

    it('places events in their column, with the lanes of that column', () => {
      mountRooms()
      expect(place(row('workshop'))).toEqual({
        column: 0,
        offset: 540,
        length: 60,
        lane: 0,
        lanes: 2,
      })
      expect(place(row('review'))).toEqual({
        column: 0,
        offset: 570,
        length: 90,
        lane: 1,
        lanes: 2,
      })
      expect(place(row('standup'))).toEqual({
        column: 1,
        offset: 570,
        length: 15,
        lane: 0,
        lanes: 1,
      })
    })

    it('says the resource after the time, in a cell and in the description', () => {
      mountRooms()
      expect(
        [...document.querySelectorAll('[role="columnheader"]')].map(
          ({ textContent }) => textContent,
        ),
      ).toEqual(['Event', 'Time', 'Resource', 'Overlaps'])
      const cells = [
        ...row('workshop').querySelectorAll<HTMLElement>('[role="gridcell"]'),
      ]
      expect(cells.map(({ dataset }) => dataset['part'])).toEqual([
        'time',
        'resource',
        'overlaps',
      ])
      expect(cell('workshop', 'resource')).toBe('Room A')
      expect(describedBy(row('workshop'))).toEqual([
        'Room A',
        'Overlaps Review',
      ])
      // The column shows it, so only assistive technology needs the text.
      expect(cells[1]?.style.position).toBe('absolute')
    })

    it('lets events of different resources never overlap', () => {
      const countsAsOverlap = vi.fn(() => true)
      mountRooms({ countsAsOverlap })
      expect(cell('standup', 'overlaps')).toBe('')
      expect(row('standup').dataset['overlapping']).toBeUndefined()
      // In one resource the application still decides.
      expect(
        countsAsOverlap.mock.calls.map((pair: unknown[]) =>
          (pair as RoomEvent[]).map(({ id }) => id),
        ),
      ).toEqual([['workshop', 'review']])
    })

    it('marks an interval in its column, or in every one', () => {
      const times = {
        start: at('2027-06-08T12:00'),
        end: at('2027-06-08T13:00'),
      }
      mountRooms({
        now: at('2027-06-08T10:30'),
        selectedInterval: { ...times, resourceId: 'c' },
        shadedIntervals: [
          { ...times, label: 'Lunch' },
          { ...times, label: 'Closed', resourceId: 'b' },
        ],
      })
      expect(parts('selected-interval').map(place)).toEqual([
        { column: 2, offset: 720, length: 60 },
      ])
      expect(
        parts('shaded-interval').map((band) => [
          band.textContent,
          place(band)['column'],
        ]),
      ).toEqual([
        ['Lunch', 0],
        ['Lunch', 1],
        ['Lunch', 2],
        ['Closed', 1],
      ])
      // One line over all columns.
      expect(parts('now').map(place)).toEqual([{ offset: 630 }])
      expect(
        [...part('shaded-list').querySelectorAll('li')].map(({ textContent }) =>
          textContent.trim(),
        ),
      ).toEqual([
        'Lunch, 12:00 PM to 1:00 PM',
        'Closed, Room B, 12:00 PM to 1:00 PM',
      ])
      expect(part('time-zone').textContent).toContain(
        'Selected time: Room C, 12:00 PM to 1:00 PM.',
      )
    })

    it('gives the resource to messages, and only text changes with a title', async () => {
      const { props } = mountRooms({
        shadedIntervals: [
          {
            label: 'Closed',
            resourceId: 'b',
            start: at('2027-06-08T12:00'),
            end: at('2027-06-08T13:00'),
          },
        ],
        messages: {
          columnResource: 'Room',
          shadedInterval: (interval, _format, resource) =>
            `${interval.label} ${resource?.title ?? 'everywhere'}`,
        },
      })
      expect(part('shaded-list').textContent.trim()).toBe('Closed Room B')
      expect(part('header').textContent).toContain('Room')
      const before = row('standup')
      props.resources = ROOMS.map(({ id, title }) => ({
        id,
        title: `${title}, first floor`,
      }))
      await settle()
      expect(row('standup')).toBe(before)
      expect(cell('standup', 'resource')).toBe('Room B, first floor')
      expect(parts('column-heading')[1]?.textContent.trim()).toBe(
        'Room B, first floor',
      )
    })

    it('follows the order of `resources`', async () => {
      const { props } = mountRooms()
      row('standup').focus()
      props.resources = [...ROOMS].reverse()
      await settle()
      expect(order()).toEqual(['standup', 'retro', 'workshop', 'review'])
      expect(place(row('workshop'))['column']).toBe(2)
      expect(focused()).toBe('standup')
      expect(status()).toBe('')
    })
  })

  describe('other views', () => {
    it('has the resource as text in `days`, side by side at one time', () => {
      mountRooms({
        view: 'days',
        range: range('2027-06-07', '2027-06-09'),
        shadedIntervals: [
          {
            label: 'Closed',
            resourceId: 'b',
            start: at('2027-06-08T12:00'),
            end: at('2027-06-08T13:00'),
          },
        ],
        selectedInterval: {
          resourceId: 'a',
          start: at('2027-06-08T12:00'),
          end: at('2027-06-08T13:00'),
        },
      })
      expect(parts('column-heading')).toHaveLength(2)
      // By time, as today.
      expect(order()).toEqual(['workshop', 'standup', 'review', 'retro'])
      const resource = row('standup').querySelector<HTMLElement>(
        '[data-part="resource"]',
      )
      expect(resource?.textContent.trim()).toBe('Room B')
      expect(resource?.style.position).toBe('')
      // Three rooms' events at one time do not cover each other.
      expect(
        ['workshop', 'standup', 'review'].map((id) => place(row(id))['lane']),
      ).toEqual([0, 1, 2])
      expect(cell('standup', 'overlaps')).toBe('')
      expect(row('standup').dataset['overlapping']).toBeUndefined()
      // A band would cover every room.
      expect(parts('shaded-interval')).toEqual([])
      expect(parts('selected-interval')).toEqual([])
      expect(part('shaded-list').textContent).toContain('Closed, Room B, ')
      expect(part('time-zone').textContent).toContain('Selected time: Room A, ')
    })

    it('has it after the time in the agenda', () => {
      mountRooms({ view: 'agenda' })
      const items = parts('item')
      expect(items.map(({ dataset }) => dataset['eventId'])).toEqual([
        'workshop',
        'standup',
        'review',
        'retro',
      ])
      const time = items[1]?.querySelector('[data-part="time"]')
      expect(time?.nextElementSibling?.getAttribute('data-part')).toBe(
        'resource',
      )
      expect(time?.nextElementSibling?.textContent.trim()).toBe('Room B')
      expect(items[1]?.querySelector('[data-part="overlaps"]')).toBeNull()
      expect(parts('head')).toEqual([])
    })

    it('is in the event slot in every view', async () => {
      const seen: unknown[] = []
      const { props } = mountRooms(
        { events: [booking('standup', 'b', '09:30', '09:45')] },
        {
          event: ({ view, resource }: Record<string, unknown>) => {
            seen.push([view, resource])
            return 'Title'
          },
        },
      )
      props.view = 'days'
      await settle()
      props.view = 'agenda'
      await settle()
      expect(seen).toEqual([
        ['timeline', ROOM_B],
        ['days', ROOM_B],
        ['agenda', ROOM_B],
      ])
      props.resources = undefined
      await settle()
      expect(seen[seen.length - 1]).toEqual(['agenda', undefined])
    })
  })

  describe('unknown resources', () => {
    it('leaves out an event without a known one in every view, and warns once', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { props } = mountRooms({
        events: [
          ...bookings(),
          booking('lost', 'z', '12:00', '13:00'),
          booking('loose', undefined, '12:00', '13:00'),
        ],
      })
      expect(order()).toEqual(['workshop', 'review', 'standup', 'retro'])
      props.view = 'days'
      await settle()
      expect(order()).toHaveLength(4)
      props.view = 'agenda'
      await settle()
      expect(parts('item')).toHaveLength(4)
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.join(' ')).toContain('"lost"')
    })

    it('leaves out an interval of a resource that is not there', () => {
      const times = {
        start: at('2027-06-08T12:00'),
        end: at('2027-06-08T13:00'),
      }
      mountRooms({
        selectedInterval: { ...times, resourceId: 'z' },
        shadedIntervals: [{ ...times, label: 'Closed', resourceId: 'z' }],
      })
      expect(parts('shaded-list')).toEqual([])
      expect(parts('shaded-interval')).toEqual([])
      expect(parts('selected-interval')).toEqual([])
      expect(part('time-zone').textContent).not.toContain('Selected')
    })

    it('ignores `resources` without `eventResource`, with a warning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mountRooms({ eventResource: undefined, reassignable: true })
      expect(parts('head')).toEqual([])
      expect(parts('resource')).toEqual([])
      expect(order()).toEqual(['workshop', 'standup', 'review', 'retro'])
      expect(cell('workshop', 'overlaps')).toBe('Overlaps Standup and Review')
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.join(' ')).toContain('eventResource')
    })

    it('has no columns with an empty list', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mountRooms({ resources: [], events: [] })
      expect(parts('head')).toEqual([])
      expect(part('timeline').tabIndex).toBe(0)
    })
  })

  describe('keyboard', () => {
    it('moves sideways to the column that has events, at the nearest start', () => {
      mountRooms({
        resources: [ROOM_A, ROOM_C, ROOM_B],
      })
      row('review').focus()
      // Room C is between them and has none.
      expect(key('ArrowRight').defaultPrevented).toBe(true)
      expect(focused()).toBe('standup')
      key('ArrowRight')
      expect(focused()).toBe('standup')
      key('ArrowDown')
      expect(focused()).toBe('retro')
      key('ArrowLeft')
      expect(focused()).toBe('review')
      document.documentElement.dir = 'rtl'
      key('ArrowLeft')
      expect(focused()).toBe('standup')
    })

    it('measures from what the axis shows of an event', () => {
      mountRooms({
        events: [
          booking('late', 'b', '00:30', '01:00'),
          // It started the day before, so it is at the top of its column.
          {
            ...event('night', '2027-06-07T20:00', '2027-06-08T00:15'),
            room: 'a',
          },
          booking('early', 'a', '02:00', '03:00'),
        ],
      })
      row('late').focus()
      key('ArrowLeft')
      expect(focused()).toBe('night')
    })

    it('leaves the sideways keys alone with one resource', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mountRooms({ resources: [ROOM_A] })
      row('workshop').focus()
      expect(key('ArrowRight').defaultPrevented).toBe(false)
    })

    it('pages inside the column', () => {
      mountRooms({
        events: [...bookings(), booking('sync', 'a', '14:00', '15:00')],
      })
      Object.defineProperty(part('timeline'), 'clientHeight', { value: 96 })
      row('workshop').focus()
      key('PageDown')
      expect(focused()).toBe('sync')
      key('PageDown')
      expect(focused()).toBe('sync')
      key('PageUp')
      expect(focused()).toBe('review')
      key('PageUp')
      expect(focused()).toBe('workshop')
    })
  })

  describe('drag', () => {
    /* Workshop in Room A and Standup in Room B, as in trace 3. */
    const two = () => [
      booking('workshop', 'a', '09:00', '10:00'),
      booking('standup', 'b', '09:30', '09:45'),
    ]

    it('moves an event to another resource at the same time (trace 3)', async () => {
      const { props } = mountLaidOut({ events: two(), reassignable: true })
      const requests = saving(props, 'accepted')
      expect(cell('workshop', 'overlaps')).toBe('')
      await drag(row('workshop'), point(0, 9.5), point(1, 9.5))
      expect(row('workshop').dataset['state']).toBe('previewing')
      expect(place(row('workshop'))).toMatchObject({ column: 1, offset: 540 })
      expect(cell('workshop', 'resource')).toBe('Room B')
      expect(cell('workshop', 'overlaps')).toBe('Overlaps Standup')
      await drop(point(1, 9.5))
      expect(requests).toHaveLength(1)
      const [request] = requests
      expect(request?.resource).toEqual({ original: 'a', proposed: 'b' })
      expect(request?.proposed).toEqual(request?.original)
      expect(place(row('workshop'))['column']).toBe(1)
      expect(status()).toBe(
        'Workshop moved to Room B, 9:00 AM to 10:00 AM. Overlaps Standup.',
      )
      expect(focused()).toBe('workshop')
    })

    it('starts after 4 pixels sideways, and takes the nearest column outside', async () => {
      const { requestReschedule } = mountLaidOut({
        events: two(),
        reassignable: true,
      })
      const [x, y] = point(0, 9.5)
      await drag(row('workshop'), [x, y], [x + 3, y])
      expect(row('workshop').dataset['state']).toBeUndefined()
      await move([x + 4, y])
      expect(row('workshop').dataset['state']).toBe('previewing')
      await move([GUTTER + 9 * COLUMN, y])
      expect(place(row('workshop'))['column']).toBe(2)
      await move([0, y])
      expect(place(row('workshop'))['column']).toBe(0)
      await drop([0, y])
      // Back where it was.
      expect(requestReschedule).not.toHaveBeenCalled()
    })

    it('changes the time and the resource in one request', async () => {
      const { requestReschedule } = mountLaidOut({
        events: two(),
        reassignable: (item: SchedulerEvent) => item.id === 'workshop',
      })
      await drag(row('workshop'), point(0, 9.5), point(2, 11))
      await drop(point(2, 11))
      const request = requestReschedule.mock.calls[0]?.[0]
      expect(requestReschedule).toHaveBeenCalledTimes(1)
      expect(proposed(request)).toEqual([
        '2027-06-08T10:30:00-05:00',
        '2027-06-08T11:30:00-05:00',
      ])
      expect(request?.resource).toEqual({ original: 'a', proposed: 'c' })
    })

    it('never changes the resource without `reassignable`', async () => {
      const { requestReschedule } = mountLaidOut({
        reassignable: (item: SchedulerEvent) => item.id === 'workshop',
      })
      const [x, y] = point(1, 9.6)
      // Sideways alone starts nothing, as today.
      await drag(row('standup'), [x, y], [x + 2 * COLUMN, y])
      expect(row('standup').dataset['state']).toBeUndefined()
      await move(point(2, 10.6))
      expect(place(row('standup'))['column']).toBe(1)
      await drop(point(2, 10.6))
      const request = requestReschedule.mock.calls[0]?.[0]
      expect(request?.resource).toEqual({ original: 'b', proposed: 'b' })
      expect(proposed(request)?.[0]).toBe('2027-06-08T10:30:00-05:00')
    })

    it('keeps the resource while the end is dragged', async () => {
      const { requestReschedule } = mountLaidOut({
        events: two(),
        reassignable: true,
        resizable: true,
      })
      const edge = row('workshop').querySelector('[data-part="end-edge"]')
      if (!edge) throw new Error('no edge')
      await drag(edge, point(0, 10), point(1, 10.5))
      expect(place(row('workshop'))).toMatchObject({ column: 0, length: 90 })
      await drop(point(1, 10.5))
      const request = requestReschedule.mock.calls[0]?.[0]
      expect(request?.resource).toEqual({ original: 'a', proposed: 'a' })
    })

    it('has no resource in a request without `resources`', async () => {
      const { requestReschedule } = mountLaidOut({
        resources: undefined,
        eventResource: undefined,
        reassignable: true,
      })
      await drag(row('workshop'), point(0, 9.5), point(1, 10.5))
      await drop(point(1, 10.5))
      expect(requestReschedule.mock.calls[0]?.[0]).not.toHaveProperty(
        'resource',
      )
    })

    it.each<[string, (rooms: SchedulerResource[]) => SchedulerResource[]]>([
      ['added', (rooms) => [...rooms, { id: 'd', title: 'Room D' }]],
      ['removed', (rooms) => rooms.slice(0, 2)],
      ['moved', (rooms) => rooms.reverse()],
    ])('is canceled when a resource is %s', async (_, change) => {
      const { props, requestReschedule } = mountLaidOut({
        events: two(),
        reassignable: true,
      })
      await drag(row('workshop'), point(0, 9.5), point(1, 10.5))
      props.resources = change([...ROOMS])
      await settle()
      expect(row('workshop').dataset['state']).toBeUndefined()
      expect(status()).toBe('Move canceled.')
      await drop(point(1, 10.5))
      expect(requestReschedule).not.toHaveBeenCalled()
    })

    it('goes on when a title changes', async () => {
      const { props, requestReschedule } = mountLaidOut({
        events: two(),
        reassignable: true,
      })
      await drag(row('workshop'), point(0, 9.5), point(1, 9.5))
      props.resources = ROOMS.map(({ id }) => ({ id, title: `New ${id}` }))
      await settle()
      expect(cell('workshop', 'resource')).toBe('New b')
      await drop(point(1, 9.5))
      expect(requestReschedule).toHaveBeenCalledTimes(1)
    })

    it('is canceled when another cause changes the resource', async () => {
      const { props, requestReschedule } = mountLaidOut({
        events: two(),
        reassignable: true,
      })
      await drag(row('workshop'), point(0, 9.5), point(1, 9.5))
      moveTo(props, 'workshop', 'c')
      await settle()
      expect(status()).toBe(
        'Workshop changed to Room C, 9:00 AM to 10:00 AM. Move canceled.',
      )
      await drop(point(1, 9.5))
      expect(requestReschedule).not.toHaveBeenCalled()
    })

    it('goes back to its own column when `reassignable` stops', async () => {
      const { props, requestReschedule } = mountLaidOut({
        events: two(),
        reassignable: true,
      })
      await drag(row('workshop'), point(0, 9.5), point(1, 10.5))
      expect(place(row('workshop'))['column']).toBe(1)
      props.reassignable = false
      await settle()
      expect(place(row('workshop'))['column']).toBe(0)
      await drop(point(1, 10.5))
      expect(requestReschedule.mock.calls[0]?.[0].resource).toEqual({
        original: 'a',
        proposed: 'a',
      })
    })
  })

  describe('drawing', () => {
    it('says the resource of the column', async () => {
      const startCreate =
        vi.fn<
          (interval: SchedulerInterval, context: SchedulerCreateContext) => void
        >()
      mountLaidOut({ startCreate })
      await drag(part('axis'), point(2, 12), point(0, 13))
      expect(parts('draft-interval').map(place)).toEqual([
        { column: 2, offset: 720, length: 60 },
      ])
      await drop(point(0, 13))
      expect(startCreate).toHaveBeenCalledTimes(1)
      expect(startCreate.mock.calls[0]?.[1]).toEqual({ resourceId: 'c' })
    })

    it('says none without a column', async () => {
      const startCreate = vi.fn()
      mountLaidOut({ startCreate, view: 'days' })
      await drag(part('axis'), point(0, 12), point(0, 13))
      await drop(point(0, 13))
      expect(startCreate.mock.calls[0]?.[1]).toEqual({})
    })

    it('is canceled when the columns change', async () => {
      const startCreate = vi.fn()
      const { props } = mountLaidOut({ startCreate })
      await drag(part('axis'), point(2, 12), point(2, 13))
      props.resources = [...ROOMS].reverse()
      await settle()
      expect(parts('draft-interval')).toEqual([])
      await drop(point(2, 13))
      expect(startCreate).not.toHaveBeenCalled()
    })
  })

  describe('outcomes', () => {
    const editRoom = async (room: string) => {
      select(room)
      await save()
    }

    it('says the resource only when it changed', async () => {
      const { props, api } = mountRooms({ reassignable: true })
      saving(props, 'accepted')
      api().openReschedule('retro')
      await settle()
      type('time', '3:00 PM')
      await save()
      expect(status()).toBe('Retro moved to 3:00 PM to 4:00 PM.')
      api().openReschedule('retro')
      await settle()
      await editRoom('c')
      expect(status()).toBe('Retro moved to Room C, 3:00 PM to 4:00 PM.')
      expect(focused()).toBe('retro')
    })

    it('warns when an acceptance leaves everything as it was', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { props, api } = mountRooms({ reassignable: true })
      props.requestReschedule = () => ({ status: 'accepted' })
      api().openReschedule('retro')
      await settle()
      await editRoom('c')
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.join(' ')).toContain('GHOST105')
      expect(status()).not.toContain('Room')

      saving(props, 'accepted')
      api().openReschedule('retro')
      await settle()
      await editRoom('c')
      expect(warn).toHaveBeenCalledTimes(1)
    })

    it('says that it is gone when the resource is not shown', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { props, api } = mountRooms({ reassignable: true })
      props.requestReschedule = (request) => {
        moveTo(props, request.eventId, 'z')
        return { status: 'accepted' }
      }
      api().openReschedule('retro')
      await settle()
      await editRoom('c')
      expect(status()).toContain('Retro moved. It is no longer shown.')
    })
  })

  /* Issue "a row per person or room": a heading takes no events in any view. */
  describe('`acceptsEvents: false`', () => {
    const BUILDING = { id: 'x', title: 'Building', acceptsEvents: false }
    const withHeading = [BUILDING, ROOM_A, ROOM_B, ROOM_C]
    const inBuilding = booking('tour', 'x', '12:00', '13:00')
    const titles = () =>
      parts('column-heading').map(({ textContent }) => textContent.trim())

    it('has a column only while an event of it is in range', async () => {
      const { props } = mountRooms({ resources: withHeading })
      expect(titles()).toEqual(['Room A', 'Room B', 'Room C'])
      expect(place(row('workshop'))['column']).toBe(0)
      expect(place(row('standup'))['column']).toBe(1)

      props.events = [...bookings(), inBuilding]
      await settle()
      expect(titles()).toEqual(['Building', 'Room A', 'Room B', 'Room C'])
      expect(place(row('tour'))['column']).toBe(0)
      expect(place(row('workshop'))['column']).toBe(1)

      props.range = range('2027-06-09', '2027-06-10')
      await settle()
      expect(titles()).toEqual(['Room A', 'Room B', 'Room C'])
    })

    it('leaves the columns alone for `parentId`', () => {
      mountRooms({
        resources: ROOMS.map((room) => ({ ...room, parentId: 'x' })),
      })
      expect(titles()).toEqual(['Room A', 'Room B', 'Room C'])
      expect(order()).toEqual(['workshop', 'review', 'standup', 'retro'])
    })

    it('takes no event that is dragged over its column', async () => {
      const { requestReschedule } = mountLaidOut({
        events: [...bookings(), inBuilding],
        resources: [ROOM_A, BUILDING, ROOM_B],
        reassignable: true,
      })
      await drag(row('workshop'), point(0, 9.5), point(1, 10.5))
      expect(place(row('workshop'))['column']).toBe(0)
      await move(point(2, 10.5))
      expect(place(row('workshop'))['column']).toBe(2)
      await drop(point(1, 10.5))
      expect(requestReschedule.mock.calls[0]?.[0].resource).toEqual({
        original: 'a',
        proposed: 'a',
      })
    })

    it('drags to the resource of the column, with a hidden one before it', async () => {
      const { requestReschedule } = mountLaidOut({
        resources: withHeading,
        reassignable: true,
      })
      await drag(row('workshop'), point(0, 9.5), point(1, 9.5))
      await drop(point(1, 9.5))
      expect(requestReschedule.mock.calls[0]?.[0].resource).toEqual({
        original: 'a',
        proposed: 'b',
      })
    })

    it('lets its own event change the time there', async () => {
      const { requestReschedule } = mountLaidOut({
        events: [inBuilding],
        resources: withHeading,
        reassignable: true,
      })
      await drag(row('tour'), point(0, 12.5), point(0, 13.5))
      await drop(point(0, 13.5))
      expect(requestReschedule.mock.calls[0]?.[0].resource).toEqual({
        original: 'x',
        proposed: 'x',
      })
    })

    it('cancels a drag when its column comes', async () => {
      const { props } = mountLaidOut({
        resources: withHeading,
        reassignable: true,
      })
      await drag(row('workshop'), point(0, 9.5), point(1, 9.5))
      props.events = [...bookings(), inBuilding]
      await settle()
      expect(row('workshop').dataset['state']).toBeUndefined()
      await drop(point(1, 9.5))
    })

    it('has nothing drawn in its column', async () => {
      const startCreate = vi.fn()
      mountLaidOut({
        events: [inBuilding],
        resources: withHeading,
        startCreate,
      })
      await drag(part('axis'), point(0, 14), point(0, 15))
      expect(parts('draft-interval')).toEqual([])
      await drop(point(0, 15))
      expect(startCreate).not.toHaveBeenCalled()
      await drag(part('axis'), point(1, 14), point(1, 15))
      await drop(point(1, 15))
      expect(startCreate.mock.calls[0]?.[1]).toEqual({ resourceId: 'a' })
    })

    it.each(['timeline', 'days', 'agenda'] as const)(
      'is a choice in the editor only for its own event in `%s`',
      async (view) => {
        const { api } = mountRooms({
          events: [...bookings(), inBuilding],
          resources: withHeading,
          reassignable: true,
          view,
        })
        const choices = () =>
          [...control('resource').querySelectorAll('option')].map(
            ({ value }) => value,
          )
        api().openReschedule('workshop')
        await settle()
        expect(choices()).toEqual(['a', 'b', 'c'])
        document
          .querySelector<HTMLElement>('[data-scheduler-part="cancel"]')
          ?.click()
        await settle()
        api().openReschedule('tour')
        await settle()
        expect(choices()).toEqual(['x', 'a', 'b', 'c'])
        expect(control('resource').value).toBe('x')
      },
    )

    it('is refused by `request`', async () => {
      const { api, requestReschedule } = mountRooms({
        resources: withHeading,
        reassignable: true,
      })
      await expect(
        api().request('workshop', { resourceId: 'x' }),
      ).resolves.toEqual({ status: 'canceled' })
      expect(requestReschedule).not.toHaveBeenCalled()
      void api().request('workshop', { resourceId: 'b' })
      expect(requestReschedule).toHaveBeenCalledTimes(1)
    })

    it('goes back when the chosen resource stops taking events', async () => {
      const { props, api } = mountRooms({ reassignable: true })
      api().openReschedule('workshop')
      await settle()
      select('c')
      await settle()
      props.resources = [ROOM_A, ROOM_B, { ...ROOM_C, acceptsEvents: false }]
      await settle()
      expect(control('resource').value).toBe('a')
    })
  })

  // ---- Editor ---------------------------------------------------------------------

  const field = (name: string) =>
    document.querySelector<HTMLElement>(`[data-scheduler-part="${name}-field"]`)
  const control = (name: string) => {
    const found = field(name)?.querySelector<
      HTMLInputElement | HTMLSelectElement
    >('select, input:not([type="hidden"])')
    if (!found) throw new Error(`no field ${name}`)
    return found
  }
  function select(room: string): void {
    const element = control('resource')
    element.value = room
    element.dispatchEvent(new Event('change', { bubbles: true }))
  }
  function type(name: string, value: string): void {
    const element = control(name)
    element.value = value
    element.dispatchEvent(new Event('input', { bubbles: true }))
    element.dispatchEvent(new Event('blur'))
  }
  async function save(): Promise<void> {
    document.querySelector<HTMLElement>('[data-scheduler-part="save"]')?.click()
    await flushPromises()
    await settle()
  }
  const note = (name: string) =>
    document
      .querySelector(`[data-scheduler-part="${name}"]`)
      ?.textContent.trim()

  describe('editor', () => {
    async function open(id: string, options: ColumnProps = {}) {
      const harness = mountRooms({ reassignable: true, ...options })
      expect(harness.api().openReschedule(id)).toBe(true)
      await settle()
      return harness
    }

    it.each(['timeline', 'days', 'agenda'] as const)(
      'has a native select after the length in `%s`',
      async (view) => {
        await open('workshop', { view, resizable: true })
        const element = control('resource')
        expect(element.tagName).toBe('SELECT')
        expect(element.value).toBe('a')
        expect(
          [...element.querySelectorAll('option')].map((option) => [
            option.value,
            option.textContent.trim(),
          ]),
        ).toEqual([
          ['a', 'Room A'],
          ['b', 'Room B'],
          ['c', 'Room C'],
        ])
        expect(field('duration')?.nextElementSibling).toBe(field('resource'))
        const label = field('resource')?.querySelector('label')
        expect(label?.textContent.trim()).toBe('Resource')
        expect(label?.htmlFor).toBe(element.id)
      },
    )

    it('is only for events that `reassignable` allows', async () => {
      const { props } = await open('standup', {
        reassignable: (item: SchedulerEvent) => item.id === 'workshop',
      })
      expect(field('resource')).toBeNull()
      props.reassignable = true
      await settle()
      expect(control('resource').value).toBe('b')
      props.reassignable = false
      await settle()
      expect(field('resource')).toBeNull()
    })

    it('requests the same as the drag (traces 3 and 4)', async () => {
      const dragged = mountLaidOut({ reassignable: true })
      await drag(row('workshop'), point(0, 9.5), point(1, 9.5))
      await drop(point(1, 9.5))
      cleanUp()
      const { requestReschedule } = await open('workshop')
      select('b')
      await save()
      expect(requestReschedule).toHaveBeenCalledTimes(1)
      expect(requestReschedule.mock.calls[0]?.[0]).toEqual(
        dragged.requestReschedule.mock.calls[0]?.[0],
      )
    })

    it('changes the start, the length and the resource in one request', async () => {
      const { requestReschedule } = await open('workshop', { resizable: true })
      type('time', '1:00 PM')
      type('duration', '30')
      select('c')
      await save()
      expect(requestReschedule).toHaveBeenCalledTimes(1)
      const request = requestReschedule.mock.calls[0]?.[0]
      expect(proposed(request)).toEqual([
        '2027-06-08T13:00:00-05:00',
        '2027-06-08T13:30:00-05:00',
      ])
      expect(request?.resource).toEqual({ original: 'a', proposed: 'c' })
    })

    it('requests nothing when the event stays where it is', async () => {
      const { requestReschedule } = await open('workshop')
      select('b')
      select('a')
      await save()
      expect(requestReschedule).not.toHaveBeenCalled()
      expect(field('date')).toBeNull()
    })

    it('says what the event would overlap in the chosen resource', async () => {
      await open('workshop')
      expect(note('draft-overlaps')).toBe('Overlaps Review.')
      select('b')
      await settle()
      expect(note('draft-overlaps')).toBe('Overlaps Standup.')
      select('c')
      await settle()
      expect(note('draft-overlaps')).toBeUndefined()
    })

    it('shows the requested resource while a request is outstanding', async () => {
      const { api } = await open('workshop')
      select('c')
      await save()
      expect(control('resource').disabled).toBe(true)
      expect(control('resource').value).toBe('c')
      document
        .querySelector<HTMLElement>('[data-scheduler-part="cancel"]')
        ?.click()
      await settle()
      api().openReschedule('workshop')
      await settle()
      expect(control('resource').value).toBe('c')
      expect(control('resource').disabled).toBe(true)
    })

    it('keeps the draft after a rejection', async () => {
      const { props } = await open('workshop')
      const requests = saving(props, 'rejected')
      select('c')
      await save()
      expect(control('resource').value).toBe('c')
      expect(control('resource').disabled).toBe(false)
      await save()
      expect(requests).toHaveLength(2)
      expect(requests[1]).toEqual(requests[0])
    })

    it('goes back to the restored resource when only the time was edited', async () => {
      const { props } = await open('workshop')
      props.requestReschedule = async (request) => {
        // An early change of another field than the one asked for.
        moveTo(props, request.eventId, 'c')
        await settle()
        moveTo(props, request.eventId, 'b')
        return { status: 'rejected', message: 'No.' }
      }
      type('time', '1:00 PM')
      await save()
      expect(control('resource').value).toBe('b')
    })

    describe('another cause changes the event', () => {
      const other = {
        start: () => ({
          proposed: {
            start: at('2027-06-08T08:00'),
            end: at('2027-06-08T09:00'),
          },
        }),
        length: () => ({
          proposed: {
            start: at('2027-06-08T09:00'),
            end: at('2027-06-08T10:30'),
          },
        }),
        resource: () => ({ resource: { original: 'a', proposed: 'c' } }),
      }
      const edits = {
        start: () => {
          type('time', '1:00 PM')
        },
        length: () => {
          type('duration', '30')
        },
        resource: () => {
          select('b')
        },
      }
      type Draft = keyof typeof edits
      const values = () => ({
        start: control('time').value,
        length: control('duration').value,
        resource: control('resource').value,
      })
      const own = { start: '9:00 AM', length: '60', resource: 'a' }
      const edited = { start: '1:00 PM', length: '30', resource: 'b' }
      const changed = { start: '8:00 AM', length: '90', resource: 'c' }

      it.each(
        (['start', 'length', 'resource'] as const).flatMap((draft) =>
          (['start', 'length', 'resource'] as const).map(
            (cause): [Draft, Draft] => [draft, cause],
          ),
        ),
      )(
        'keeps an edited %s and follows the others: %s',
        async (draft, cause) => {
          const { props } = await open('workshop', { resizable: true })
          edits[draft]()
          await settle()
          change(props, 'workshop', other[cause]())
          await settle()
          expect(values()).toEqual({
            ...own,
            [cause]: changed[cause],
            [draft]: edited[draft],
          })
          expect(status()).toContain(
            cause === 'resource'
              ? 'Workshop changed to Room C, 9:00 AM to 10:00 AM.'
              : 'Workshop changed to ',
          )
          expect(status()).toContain('Review your changes and save again.')
        },
      )

      it('asks for no review of an unedited draft', async () => {
        const { props } = await open('workshop')
        moveTo(props, 'workshop', 'c')
        await settle()
        expect(control('resource').value).toBe('c')
        expect(status()).toBe(
          'Workshop changed to Room C, 9:00 AM to 10:00 AM.',
        )
      })
    })

    it('goes back when the chosen resource leaves', async () => {
      const { props, requestReschedule } = await open('workshop')
      select('c')
      await settle()
      props.resources = ROOMS.slice(0, 2)
      await settle()
      expect(control('resource').value).toBe('a')
      expect(status()).toBe('Review your changes and save again.')
      await save()
      expect(requestReschedule).not.toHaveBeenCalled()
    })

    it('goes away with its edit when `reassignable` stops', async () => {
      const { props, requestReschedule } = await open('workshop')
      select('c')
      control('resource').focus()
      props.reassignable = false
      await settle()
      expect(field('resource')).toBeNull()
      expect(document.activeElement).toBe(control('time'))
      props.reassignable = true
      await settle()
      expect(control('resource').value).toBe('a')
      await save()
      expect(requestReschedule).not.toHaveBeenCalled()
    })
  })
})
