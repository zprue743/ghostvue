// @vitest-environment jsdom
import { CalendarDate } from '@internationalized/date'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref, shallowRef } from 'vue'

import type {
  SchedulerEventSlotProps,
  SchedulerResourceSlotProps,
} from './ghost-scheduler'
import {
  at,
  cleanUp,
  drag,
  drop,
  event,
  part,
  parts,
  place,
  range,
  settle,
} from '../test-fixtures/scheduler-columns'
import {
  cell,
  EVENTS,
  heading,
  mountLaidOutRows,
  mountRows,
  RESOURCES,
  shownRows,
} from '../test-fixtures/scheduler-rows'

afterEach(cleanUp)

/** What `aria-labelledby` or `aria-describedby` points to, as it is read. */
function textOf(element: Element, attribute: string): string {
  return (element.getAttribute(attribute) ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
}

const variable = (element: HTMLElement, name: string) =>
  Number(element.style.getPropertyValue(`--ghost-scheduler-${name}`))

describe('GhostSchedulerRows', () => {
  it('has a row for each resource, with children below their parent', () => {
    mountRows()
    expect(shownRows()).toEqual([
      ['Rooms'],
      ['Room A', 'a-class', 'a-talk', 'a-late'],
      ['Room B', 'b-tour'],
      ['People'],
      ['Mei'],
      ['Van', 'van-trip'],
    ])
  })

  it('is a treegrid with its levels and groups, and a grid without groups', async () => {
    const { props } = mountRows()
    const surface = part('timeline')
    expect(surface.getAttribute('role')).toBe('treegrid')
    expect(surface.dataset['view']).toBe('rows')
    expect(surface.getAttribute('aria-rowcount')).toBe('6')
    expect(
      parts('resource-row').map((row) =>
        ['rowindex', 'level', 'expanded', 'posinset', 'setsize'].map((name) =>
          row.getAttribute(`aria-${name}`),
        ),
      ),
    ).toEqual([
      ['1', '1', 'true', '1', '3'],
      ['2', '2', null, '1', '2'],
      ['3', '2', null, '2', '2'],
      ['4', '1', 'true', '2', '3'],
      ['5', '2', null, '1', '1'],
      ['6', '1', null, '3', '3'],
    ])

    props.resources = [{ id: 'a', title: 'Room A' }]
    await nextTick()
    expect(surface.getAttribute('role')).toBe('grid')
    expect(part('resource-row').hasAttribute('aria-level')).toBe(false)
  })

  it('gives each event a lane and a place in elapsed minutes', () => {
    mountRows()
    const place = (id: string) =>
      ['offset', 'length', 'lane'].map((name) => variable(cell(id), name))
    expect(place('a-class')).toEqual([540, 90, 0])
    expect(place('a-talk')).toEqual([600, 60, 1])
    expect(place('a-late')).toEqual([2400, 60, 0])
    expect(variable(part('timeline'), 'range-minutes')).toBe(2880)
    expect(parts('resource-row').map((row) => variable(row, 'lanes'))).toEqual([
      1, 2, 1, 1, 1, 1,
    ])
  })

  it('counts the cells of a row in the order of time', () => {
    mountRows()
    expect(heading('Room A').getAttribute('aria-colindex')).toBe('1')
    expect(cell('a-class').getAttribute('aria-colindex')).toBe('2')
    expect(cell('a-late').getAttribute('aria-colindex')).toBe('4')
  })

  it('names an event by title, times and overlaps, and describes it by resource', () => {
    mountRows()
    // It begins with the title and the start, which the bar shows.
    expect(textOf(cell('a-class'), 'aria-labelledby')).toBe(
      'A-class 9:00 AM to 10:30 AM, 1 hour 30 minutes Tuesday, June 8 Overlaps A-talk',
    )
    expect(textOf(cell('a-class'), 'aria-describedby')).toBe('Room A')
    expect(cell('a-class').getAttribute('role')).toBe('gridcell')
  })

  it('says after a heading that its row has no events', () => {
    mountRows()
    expect(textOf(heading('Mei'), 'aria-labelledby')).toBe('Mei No events')
    expect(textOf(heading('Room A'), 'aria-labelledby')).toBe('Room A')
  })

  it('closes a group with its button, and says what it hides', async () => {
    const { rows } = mountRows()
    const button = heading('Rooms').querySelector('button')
    expect(button?.getAttribute('aria-label')).toBe('Close Rooms')
    button?.click()
    await settle()
    expect(shownRows().map(([title]) => title)).toEqual([
      'Rooms',
      'People',
      'Mei',
      'Van',
    ])
    expect(textOf(heading('Rooms'), 'aria-labelledby')).toBe(
      'Rooms 4 events in 2 rows',
    )
    expect(rows.rows.value[0]).toMatchObject({ level: 1, expanded: false })
    // Class and Talk overlap, so there are three bands for four events.
    const bands = heading('Rooms').parentElement?.querySelectorAll(
      ':scope > [data-part="group-summary"] > *',
    )
    expect(
      [...(bands ?? [])].map((band) => [
        variable(band as HTMLElement, 'offset'),
        variable(band as HTMLElement, 'length'),
      ]),
    ).toEqual([
      [540, 120],
      [780, 60],
      [2400, 60],
    ])
    expect(button?.getAttribute('aria-label')).toBe('Open Rooms')
  })

  it('keeps the open groups in the list of the application', async () => {
    const expanded = shallowRef<readonly string[]>(['people'])
    mountRows({}, { expanded })
    expect(shownRows().map(([title]) => title)).toEqual([
      'Rooms',
      'People',
      'Mei',
      'Van',
    ])
    heading('Rooms').querySelector('button')?.click()
    expect(expanded.value).toEqual(['people', 'rooms'])
    heading('People').querySelector('button')?.click()
    expect(expanded.value).toEqual(['rooms'])
    await nextTick()
    expect(shownRows().map(([title]) => title)).toEqual([
      'Rooms',
      'Room A',
      'Room B',
      'People',
      'Van',
    ])
  })

  it('opens a group that comes later, and only the named ones with a list', async () => {
    const all = mountRows({ resources: [] })
    all.props.resources = RESOURCES
    await nextTick()
    expect(shownRows()).toHaveLength(6)
    cleanUp()
    mountRows({}, { defaultExpanded: ['rooms'] })
    expect(shownRows().map(([title]) => title)).toEqual([
      'Rooms',
      'Room A',
      'Room B',
      'People',
      'Van',
    ])
  })

  it('draws events over whole days under 160 pixels for a day', async () => {
    const { rows } = mountRows({}, { defaultZoom: 120 })
    // Class and Talk are on the same day, so they can't share a lane.
    expect(variable(cell('a-class'), 'offset')).toBe(0)
    expect(variable(cell('a-class'), 'length')).toBe(1440)
    expect(variable(cell('a-talk'), 'lane')).toBe(1)
    expect(part('timeline').style.cssText).toContain('1.75rem')
    rows.timeline.zoomTo(160)
    await nextTick()
    expect(variable(cell('a-class'), 'offset')).toBe(540)
    expect(part('timeline').style.cssText).toContain('2.5rem')
  })

  it('keeps zoom within its limits, and in the ref of the application', () => {
    const zoom = shallowRef(960)
    const { rows } = mountRows({}, { zoom, minZoom: 48, maxZoom: 1000 })
    rows.timeline.zoomTo(5000)
    expect(zoom.value).toBe(1000)
    rows.timeline.zoomTo(1)
    expect(zoom.value).toBe(48)
  })

  it('marks events that go on beyond the range', () => {
    mountRows({
      events: [event('van-long', '2027-06-07T20:00', '2027-06-11T08:00')],
    })
    expect(cell('van-long').dataset).toMatchObject({
      clippedStart: '',
      clippedEnd: '',
    })
    expect(variable(cell('van-long'), 'length')).toBe(2880)
  })

  it('gives the cell the attributes of the application and of the state', () => {
    mountRows({
      eventAttrs: ({ id }) => ({ 'data-kind': id.slice(2) }),
      selectedEvents: ['a-class'],
    })
    expect(cell('a-class').dataset).toMatchObject({
      kind: 'class',
      selected: '',
      editable: '',
      overlapping: '',
    })
    expect(cell('a-class').getAttribute('aria-selected')).toBe('true')
    expect(
      cell('a-class').querySelector(':scope > [data-part="event"]'),
    ).not.toBeNull()
  })

  it('draws the times of a resource in its row, and the others behind all rows', () => {
    mountRows({
      shadedIntervals: [
        {
          label: 'Closed',
          start: at('2027-06-08T18:00'),
          end: at('2027-06-09T00:00'),
          resourceId: 'a',
        },
        {
          label: 'Night',
          start: at('2027-06-08T00:00'),
          end: at('2027-06-08T06:00'),
        },
      ],
      now: at('2027-06-08T12:00'),
    })
    const [night, closed] = parts('shaded-interval')
    expect(night?.closest('[data-part="resource-row"]')).toBeNull()
    expect(
      closed
        ?.closest('[data-part="resource-row"]')
        ?.contains(heading('Room A')),
    ).toBe(true)
    expect(closed && variable(closed, 'offset')).toBe(1080)
    expect(part('shaded-list').textContent).toContain('Closed, Room A')
    expect(variable(part('now'), 'offset')).toBe(720)
  })

  it('has the header of its zoom level', () => {
    mountRows()
    const labels = [...part('time-header').querySelectorAll('span')].map(
      ({ textContent }) => textContent,
    )
    expect(labels).toContain('Tue, Jun 8')
    expect(labels).toContain('10 AM')
    expect(part('time-header').getAttribute('aria-hidden')).toBe('true')
  })

  it('names every hour where that fits, and otherwise regular ones', async () => {
    const zoom = ref(960)
    mountRows({ range: range('2027-03-14', '2027-03-15') }, { zoom })
    const cells = () => {
      // After the corner and the days.
      const [, , hours] = part('time-header').children
      return [...(hours?.children ?? [])]
        .slice(0, 4)
        .map((element) => [
          element.textContent,
          place(element as HTMLElement)['offset'],
          place(element as HTMLElement)['length'],
        ])
    }
    // The clocks skip 2 AM, so the cell before 4 AM is an hour shorter.
    expect(cells()).toEqual([
      ['12 AM', 0, 180],
      ['4 AM', 180, 120],
      ['6 AM', 300, 120],
      ['8 AM', 420, 120],
    ])
    expect(parts('hour')).toHaveLength(23)
    zoom.value = 1920
    await settle()
    expect(cells()).toEqual([
      ['12 AM', 0, 60],
      ['1 AM', 60, 60],
      ['3 AM', 120, 60],
      ['4 AM', 180, 60],
    ])
  })

  it('shows all-day events above the rows, and lists them for screen readers', () => {
    mountRows({
      allDayEvents: [
        {
          id: 'holiday',
          title: 'Holiday',
          start: new CalendarDate(2027, 6, 9),
          end: new CalendarDate(2027, 6, 9),
        },
      ],
    })
    expect(part('all-day-list').textContent).toContain('Holiday')
  })

  it('puts all-day events on the first free line, with the room after them', () => {
    const day = (id: string, first: number, last = first) => ({
      id,
      title: id,
      start: new CalendarDate(2027, 6, first),
      end: new CalendarDate(2027, 6, last),
    })
    mountRows({
      range: range('2027-06-08', '2027-06-12'),
      allDayEvents: [day('fair', 7, 8), day('visit', 8), day('feast', 10)],
    })
    expect(
      parts('all-day-event').map((element) => [
        element.textContent,
        place(element)['lane'],
        place(element)['offset'],
        place(element)['length'],
        variable(element, 'room'),
        element.hasAttribute('data-clipped-start'),
      ]),
    ).toEqual([
      ['fair', 0, 0, 1440, 1440, true],
      ['visit', 1, 0, 1440, 4320, false],
      ['feast', 0, 2880, 1440, 1440, false],
    ])
    expect(variable(part('timeline'), 'lanes')).toBe(2)
  })

  it('fills the slots of an event and of a heading', () => {
    mountRows(
      {},
      {},
      {
        event: ({ event, view }: SchedulerEventSlotProps) =>
          `${event.title} ${view}`,
        resource: ({ resource, level, expanded }: SchedulerResourceSlotProps) =>
          `${resource.title} ${String(level)} ${String(expanded)}`,
      },
    )
    expect(cell('a-class').textContent).toContain('A-class rows')
    expect(shownRows().map(([title]) => title)).toContain('Room A 2 undefined')
    expect(shownRows().map(([title]) => title)).toContain('Rooms 1 true')
  })

  it('takes its texts from the application', () => {
    mountRows(
      {},
      {
        messages: {
          closeGroup: ({ title }) => `Hide ${title}`,
          emptyRow: 'Free',
        },
      },
    )
    expect(
      heading('Rooms').querySelector('button')?.getAttribute('aria-label'),
    ).toBe('Hide Rooms')
    expect(textOf(heading('Mei'), 'aria-labelledby')).toBe('Mei Free')
  })

  it.each([
    ['there are no resources', { resources: [] }],
    [
      'the range ends where it starts',
      { range: range('2027-06-08', '2027-06-08') },
    ],
  ])('has one named, empty row when %s', (_, props) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = mountRows(props, {}, { empty: () => 'Nothing planned' })
    const surface = wrapper.get('[data-part="timeline"]')

    expect(wrapper.findAll('[role="row"]')).toHaveLength(1)
    expect(wrapper.get('[data-part="empty"]').text()).toBe('Nothing planned')
    expect(surface.attributes()).toMatchObject({
      'aria-rowcount': '1',
      tabindex: '0',
    })
    expect(surface.attributes('aria-describedby')).toContain(
      wrapper.get('[data-part="empty"]').attributes('id'),
    )
  })

  it('shows the agenda without the feature or without resources', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountRows({ features: [] })
    expect(parts('agenda')).toHaveLength(1)
    expect(part('root').dataset['view']).toBe('agenda')
    expect(warn.mock.calls.flat().join()).toContain('GHOST322')
    cleanUp()
    mountRows({ resources: undefined })
    expect(parts('agenda')).toHaveLength(1)
    expect(EVENTS).toHaveLength(5)
  })

  it('keeps the moment of a dragged event when the zone changes, until the pointer moves', async () => {
    const { props, requestReschedule } = await mountLaidOutRows({
      snapMinutes: 60,
    })
    // An hour is 40 pixels. Kathmandu is 45 minutes away from a full hour.
    await drag(cell('van-trip'), [420, 200], [460, 200])
    const text = () => part('drop-place').textContent
    expect(text()).toBe('11:00 AM to 12:45 PM')
    props.timeZone = 'Asia/Kathmandu'
    await settle()
    expect(text()).toBe('9:45 PM to 11:30 PM')
    await drop([460, 200])
    const [request] = requestReschedule.mock.calls[0] ?? []
    expect(request?.proposed.start.compare(at('2027-06-08T11:00'))).toBe(0)
  })
})
