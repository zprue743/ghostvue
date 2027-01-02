// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, shallowRef } from 'vue'

import type { SchedulerInterval } from './ghost-scheduler'
import type { SchedulerVisible } from './ghost-scheduler-rows'
import {
  at,
  cleanUp,
  event,
  key,
  part,
  parts,
  settle,
} from '../test-fixtures/scheduler-columns'
import {
  cell,
  EVENTS,
  focusedAt,
  heading,
  mountRows,
  RESOURCES,
  shownRows,
} from '../test-fixtures/scheduler-rows'

afterEach(cleanUp)

/** Presses keys one after the other, and says where the focus is after each. */
async function press(...names: string[]): Promise<(string | undefined)[]> {
  const stops: (string | undefined)[] = []
  for (const name of names) {
    key(name)
    await nextTick()
    stops.push(focusedAt())
  }
  return stops
}

describe('the focus in GhostSchedulerRows', () => {
  it('is one Tab stop: the first heading, and then what last had the focus', async () => {
    mountRows()
    const stops = () =>
      document.querySelectorAll(
        '[data-part="timeline"] [tabindex="0"], [data-part="timeline"][tabindex="0"]',
      )
    expect([...stops()]).toEqual([heading('Rooms')])
    cell('a-talk').focus()
    await nextTick()
    expect([...stops()]).toEqual([cell('a-talk')])
  })

  it('goes along a row with the arrow keys, and back to its heading', async () => {
    mountRows()
    heading('Room A').focus()
    expect(
      await press('ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'),
    ).toEqual(['a-class', 'a-talk', 'a-late', 'a-late'])
    expect(await press('ArrowLeft', 'Home', 'End', 'Home')).toEqual([
      'a-talk',
      'Room A',
      'a-late',
      'Room A',
    ])
  })

  it('opens and closes a group with the arrow keys and Enter', async () => {
    const { rows } = mountRows()
    heading('Rooms').focus()
    const isOpen = () => rows.rows.value[0]?.expanded
    await press('ArrowLeft')
    expect(isOpen()).toBe(false)
    await press('ArrowRight')
    expect(isOpen()).toBe(true)
    await press('Enter')
    expect(isOpen()).toBe(false)
    await press('F2')
    expect(isOpen()).toBe(true)
    // From a row in the group to the heading of the group.
    heading('Room B').focus()
    expect(await press('ArrowLeft')).toEqual(['Rooms'])
    expect(await press('Home')).toEqual(['Rooms'])
  })

  it('goes from heading to heading when it starts on one', async () => {
    mountRows()
    heading('Rooms').focus()
    expect(await press('ArrowUp', 'ArrowDown', 'ArrowDown')).toEqual([
      'Rooms',
      'Room A',
      'Room B',
    ])
  })

  it('remembers the time through rows without events', async () => {
    mountRows({
      resources: [
        { id: 'mei', title: 'Mei' },
        { id: 'x', title: 'X' },
        { id: 'y', title: 'Y' },
        { id: 'tom', title: 'Tom' },
      ],
      events: [
        event('mei-class', '2027-06-08T09:00', '2027-06-08T10:00'),
        event('tom-early', '2027-06-08T08:00', '2027-06-08T08:30'),
        event('tom-late', '2027-06-08T10:30', '2027-06-08T11:00'),
      ],
    })
    cell('mei-class').focus()
    expect(await press('ArrowDown', 'ArrowDown', 'ArrowDown')).toEqual([
      'X',
      'Y',
      'tom-early',
    ])
    expect(await press('ArrowUp', 'ArrowUp', 'ArrowUp')).toEqual([
      'Y',
      'X',
      'mei-class',
    ])
    // Another key ends it, so the last heading leads to headings.
    await press('ArrowDown')
    key('Home')
    expect(await press('ArrowDown', 'ArrowDown')).toEqual(['Y', 'Tom'])
  })

  it('goes to the first and the last row, and by what is in view', async () => {
    mountRows()
    cell('a-talk').focus()
    key('End', { ctrlKey: true })
    expect(focusedAt()).toBe('van-trip')
    key('Home', { ctrlKey: true })
    expect(focusedAt()).toBe('Rooms')
    expect(await press('PageDown')).toEqual(['van-trip'])
    expect(await press('PageUp')).toEqual(['Rooms'])
  })

  it('opens Reschedule, and selects', async () => {
    const onUpdate = vi.fn()
    mountRows({
      selectedEvents: [],
      'onUpdate:selectedEvents': onUpdate,
      events: [
        ...EVENTS,
        event('mei-fixed', '2027-06-08T09:00', '2027-06-08T10:00', {
          editable: false,
        }),
      ],
    })
    cell('mei-fixed').focus()
    key('Enter')
    await settle()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    key(' ')
    expect(onUpdate).toHaveBeenCalledWith(['mei-fixed'])
    cell('a-class').focus()
    key('Enter')
    await settle()
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain(
      'Reschedule A-class',
    )
  })

  it('starts a new event after an event, and in the middle of the view', () => {
    const startCreate = vi.fn()
    mountRows({ startCreate }, { createMinutes: 30 })
    const created = () => {
      const [{ start, end }, context] = startCreate.mock.lastCall as [
        SchedulerInterval,
        object,
      ]
      return [
        start.toString().slice(0, 16),
        end.toString().slice(0, 16),
        context,
      ]
    }
    cell('a-class').focus()
    key('Insert')
    expect(created()).toEqual([
      '2027-06-08T10:30',
      '2027-06-08T11:00',
      { resourceId: 'a' },
    ])
    heading('Mei').focus()
    key('Enter', { ctrlKey: true })
    // The middle of two days.
    expect(created()).toEqual([
      '2027-06-09T00:00',
      '2027-06-09T00:30',
      { resourceId: 'mei' },
    ])
    startCreate.mockClear()
    heading('Rooms').focus()
    key('Insert')
    expect(startCreate).not.toHaveBeenCalled()
  })

  it('leaves the keys of the buttons in an event alone', async () => {
    mountRows()
    const button = cell('a-class').querySelector('button')
    button?.focus()
    const pressed = key('ArrowRight')
    await nextTick()
    expect(pressed.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(button)
  })

  it('turns around from right to left', async () => {
    document.documentElement.setAttribute('dir', 'rtl')
    mountRows()
    heading('Room A').focus()
    expect(await press('ArrowLeft', 'ArrowLeft', 'ArrowRight')).toEqual([
      'a-class',
      'a-talk',
      'a-class',
    ])
  })
})

describe('zoom with the keyboard', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('zooms with Alt, by the character or the place of the key', () => {
    const { rows } = mountRows()
    const { zoom } = rows.timeline
    heading('Rooms').focus()
    key('+', { altKey: true })
    expect(zoom.value).toBe(1440)
    key('-', { altKey: true })
    expect(zoom.value).toBe(960)
    key('≠', { altKey: true, code: 'Equal' })
    expect(zoom.value).toBe(1440)
  })

  it('turns back with the first key at the largest zoom', () => {
    const { rows } = mountRows()
    const { zoom } = rows.timeline
    heading('Rooms').focus()
    for (let pressed = 0; pressed < 6; pressed += 1) key('+', { altKey: true })
    expect(zoom.value).toBe(2880)
    key('-', { altKey: true })
    expect(zoom.value).toBe(1920)
  })

  it('says what is in view once the zoom has come to rest', async () => {
    mountRows()
    heading('Rooms').focus()
    key('+', { altKey: true })
    key('+', { altKey: true })
    await vi.advanceTimersByTimeAsync(1000)
    expect(part('status').textContent).toBe(
      'Showing Tuesday, June 8 at 12:00 AM to Thursday, June 10 at 12:00 AM.',
    )
  })

  it('leaves the keys alone without zoom', () => {
    const { rows } = mountRows({}, { zoomable: false })
    heading('Rooms').focus()
    expect(key('+', { altKey: true }).defaultPrevented).toBe(false)
    expect(rows.timeline.zoom.value).toBe(960)
    rows.timeline.zoomTo(1200)
    expect(rows.timeline.zoom.value).toBe(1200)
  })
})

describe('what had the focus goes away', () => {
  const without = (...ids: string[]) =>
    EVENTS.filter(({ id }) => !ids.includes(id))

  it('goes to the next event of the row, the previous one, and the heading', async () => {
    const { props } = mountRows()
    cell('a-talk').focus()
    props.events = without('a-talk')
    await settle()
    expect(focusedAt()).toBe('a-late')
    props.events = without('a-talk', 'a-late')
    await settle()
    expect(focusedAt()).toBe('a-class')
    props.events = without('a-talk', 'a-late', 'a-class')
    await settle()
    expect(focusedAt()).toBe('Room A')
    expect(part('status').textContent).toBe('A-class is no longer shown.')
  })

  it('goes to the heading of the group when it closes', async () => {
    const expanded = shallowRef<readonly string[]>(['rooms', 'people'])
    mountRows({}, { expanded })
    cell('b-tour').focus()
    expanded.value = ['people']
    await settle()
    expect(focusedAt()).toBe('Rooms')
    heading('Mei').focus()
    expanded.value = []
    await settle()
    expect(focusedAt()).toBe('People')
  })

  it('goes to the heading of the group when the row is gone', async () => {
    const { props } = mountRows()
    cell('b-tour').focus()
    props.resources = RESOURCES.filter(({ id }) => id !== 'b')
    await settle()
    expect(focusedAt()).toBe('Rooms')
    // And without a group by time.
    cell('van-trip').focus()
    props.resources = RESOURCES.filter(({ id }) => id !== 'b' && id !== 'van')
    await settle()
    expect(focusedAt()).toBe('a-late')
  })

  it('stays on an event that moves to another row', async () => {
    const { props } = mountRows({
      eventResource: ({ id, title }) =>
        title === 'Moved' ? 'mei' : id.split('-')[0],
    })
    cell('a-talk').focus()
    props.events = EVENTS.map((record) =>
      record.id === 'a-talk' ? { ...record, title: 'Moved' } : record,
    )
    await settle()
    expect(focusedAt()).toBe('a-talk')
    expect(shownRows()[4]).toEqual(['Mei', 'a-talk'])
  })

  it('stays on the event in another view, and goes from a heading to its first event', async () => {
    const { props } = mountRows()
    const focusedRow = () =>
      document.activeElement?.closest<HTMLElement>('[data-event-id]')?.dataset[
        'eventId'
      ]
    cell('a-talk').focus()
    props.view = 'timeline'
    await settle()
    expect(focusedRow()).toBe('a-talk')
    props.view = 'rows'
    await settle()
    expect(focusedAt()).toBe('a-talk')
    heading('Room B').focus()
    props.view = 'agenda'
    await settle()
    expect(focusedRow()).toBe('b-tour')
    props.view = 'rows'
    await settle()
    heading('Mei').focus()
    props.view = 'agenda'
    await settle()
    expect(document.activeElement).toBe(part('agenda'))
  })
})

describe('methods', () => {
  it('opens the groups around an event to focus it', async () => {
    const { api, rows } = mountRows({}, { defaultExpanded: [] })
    expect(shownRows()).toHaveLength(3)
    expect(api().focusEvent('b-tour')).toBe(true)
    await settle()
    expect(focusedAt()).toBe('b-tour')
    expect(api().focusEvent('nobody')).toBe(false)
    expect(rows.focusResource('mei')).toBe(false)
    expect(rows.focusResource('van')).toBe(true)
    expect(focusedAt()).toBe('Van')
  })

  it('says what is in view once, and again after a change', async () => {
    vi.useFakeTimers()
    const onVisibleChange = vi.fn()
    const { props } = mountRows({}, { onVisibleChange })
    await vi.advanceTimersByTimeAsync(0)
    expect(onVisibleChange).toHaveBeenCalledTimes(1)
    const [visible] = onVisibleChange.mock.lastCall as [SchedulerVisible]
    expect(visible.resourceIds).toEqual([
      'rooms',
      'a',
      'b',
      'people',
      'mei',
      'van',
    ])
    expect(visible.interval.start).toEqual(at('2027-06-08T00:00'))
    props.events = []
    await vi.advanceTimersByTimeAsync(1000)
    expect(onVisibleChange).toHaveBeenCalledTimes(1)
    props.resources = RESOURCES.slice(0, 1)
    await vi.advanceTimersByTimeAsync(1000)
    expect(onVisibleChange).toHaveBeenCalledTimes(2)
    vi.useRealTimers()
  })
})

describe('the details of an event', () => {
  const openDetails = () =>
    parts('event-details')
      .filter(({ dataset }) => dataset['state'] === 'open')
      .map(
        (element) =>
          element.closest<HTMLElement>('[data-part="event-cell"]')?.dataset[
            'eventId'
          ],
      )
  const pointer = (type: string, target: Element) =>
    target.dispatchEvent(
      new PointerEvent(type, { bubbles: true, pointerType: 'mouse' }),
    )

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('open with the focus, and Escape hides them until the next one', async () => {
    mountRows()
    cell('a-class').focus()
    await nextTick()
    expect(openDetails()).toEqual(['a-class'])
    key('Escape')
    await nextTick()
    expect(openDetails()).toEqual([])
    expect(focusedAt()).toBe('a-class')
    key('ArrowRight')
    await nextTick()
    expect(openDetails()).toEqual(['a-talk'])
  })

  it('open when a mouse rests on an event, and not when it passes', async () => {
    mountRows()
    pointer('pointerover', cell('a-class'))
    await vi.advanceTimersByTimeAsync(100)
    pointer('pointerover', cell('b-tour'))
    await vi.advanceTimersByTimeAsync(200)
    expect(openDetails()).toEqual([])
    await vi.advanceTimersByTimeAsync(200)
    expect(openDetails()).toEqual(['b-tour'])
    // Into the panel, which is a part of the event.
    const button = cell('b-tour').querySelector('button')
    if (button) pointer('pointerover', button)
    await vi.advanceTimersByTimeAsync(1000)
    expect(openDetails()).toEqual(['b-tour'])
    pointer('pointerover', heading('Mei'))
    await vi.advanceTimersByTimeAsync(1000)
    expect(openDetails()).toEqual([])
  })
})
