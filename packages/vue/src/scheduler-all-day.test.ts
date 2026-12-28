import { CalendarDate, toTimeZone } from '@internationalized/date'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'

import {
  at,
  cleanUp,
  event,
  mountColumns,
  part,
  parts,
  range,
  settle,
  type ColumnProps,
} from '../test-fixtures/scheduler-columns'
import type { SchedulerAllDayEvent, SchedulerView } from './ghost-scheduler'

/*
 * The prop `allDayEvents` of GhostScheduler
 * (docs/components/scheduler-spec.md#scheduler-additions-0-10-all-day).
 */

const june = (day: number) => new CalendarDate(2027, 6, day)
const allDay = (title: string, from: number, to = from) => ({
  id: title.toLowerCase(),
  title,
  start: june(from),
  end: june(to),
})
const CONFERENCE = allDay('Conference', 8, 10)
const HOLIDAY = allDay('Holiday', 9)

/* Monday, June 7 to Friday, June 11. */
const week = (options: ColumnProps): ColumnProps => ({
  events: [event('standup', '2027-06-08T09:30', '2027-06-08T09:45')],
  range: range('2027-06-07', '2027-06-12'),
  allDayEvents: [HOLIDAY, CONFERENCE],
  ...options,
})
const mountWeek = (options: ColumnProps = {}, slots = {}) =>
  mountColumns(week(options), slots)

/** The text as a person reads it, with one space between words. */
const read = (element: Element) =>
  element.textContent.replace(/\s+/g, ' ').trim()
const items = () => parts('all-day-event').map(read)
const isHidden = (element: HTMLElement) =>
  element.style.position === 'absolute' && element.style.width === '1px'
const banner = (element: HTMLElement) => ({
  text: read(element),
  column: element.style.getPropertyValue('--ghost-scheduler-column'),
  span: element.style.getPropertyValue('--ghost-scheduler-column-span'),
  clipped: ['clippedStart', 'clippedEnd'].filter(
    (name) => name in element.dataset,
  ),
})

afterEach(cleanUp)

describe('all-day events', () => {
  it.each(['timeline', 'days', 'agenda'] as const)(
    'leaves the %s as it was when none touches the range',
    (view) => {
      mountWeek({ view, allDayEvents: [] })
      const before = document.body.innerHTML
      cleanUp()
      mountWeek({
        view,
        allDayEvents: [allDay('Before', 1, 6), allDay('After', 12)],
      })
      expect(document.body.innerHTML).toBe(before)
      expect(parts('all-day-list')).toEqual([])
    },
  )

  describe('in the timeline', () => {
    it('lists them before the grid with their dates, by start and then in array order', () => {
      mountWeek({
        allDayEvents: [HOLIDAY, allDay('Fair', 9, 11), CONFERENCE],
      })
      const list = part('all-day-list')
      expect(list.tagName).toBe('UL')
      expect(list.getAttribute('role')).toBe('list')
      expect(list.getAttribute('aria-label')).toBe('All-day events')
      expect(list.nextElementSibling).toBe(part('timeline'))
      expect(items()).toEqual([
        'Conference Tuesday, June 8 to Thursday, June 10',
        'Holiday Wednesday, June 9',
        'Fair Wednesday, June 9 to Friday, June 11',
      ])
      expect(parts('all-day-event').map(banner)[0]).toMatchObject({
        column: '',
        span: '',
      })
      expect(parts('time').some(isHidden)).toBe(false)
    })

    it('stays above the headings of resource columns', () => {
      mountWeek({
        resources: [{ id: 'a', title: 'Room A' }],
        eventResource: () => 'a',
      })
      expect(part('all-day-list').nextElementSibling).toBe(part('head'))
      expect(part('head').nextElementSibling).toBe(part('timeline'))
    })
  })

  describe('in day columns', () => {
    it('puts a banner over the columns of its dates, with the dates for a screen reader', () => {
      mountWeek({ view: 'days' })
      const list = part('all-day-list')
      expect(list.parentElement).toBe(part('head'))
      expect(list.getAttribute('aria-label')).toBe('All-day events')
      expect(parts('all-day-event').map(banner)).toEqual([
        {
          text: 'Conference Tuesday, June 8 to Thursday, June 10',
          column: '1',
          span: '3',
          clipped: [],
        },
        {
          text: 'Holiday Wednesday, June 9',
          column: '2',
          span: '1',
          clipped: [],
        },
      ])
      const dates = list.querySelectorAll<HTMLElement>('[data-part="time"]')
      expect([...dates].map(isHidden)).toEqual([true, true])
      // Only the headings are for the eye alone.
      expect(list.closest('[aria-hidden]')).toBeNull()
    })

    it('says when a banner goes on outside the range', () => {
      mountWeek({
        view: 'days',
        allDayEvents: [
          allDay('Trip', 1, 7),
          allDay('Sale', 11, 20),
          allDay('Summer', 1, 30),
        ],
      })
      expect(parts('all-day-event').map(banner)).toEqual([
        expect.objectContaining({
          column: '0',
          span: '1',
          clipped: ['clippedStart'],
        }),
        expect.objectContaining({
          column: '0',
          span: '5',
          clipped: ['clippedStart', 'clippedEnd'],
        }),
        expect.objectContaining({
          column: '4',
          span: '1',
          clipped: ['clippedEnd'],
        }),
      ])
    })
  })

  describe('in the agenda', () => {
    const day = (key: string) => {
      const found = parts('day').find(({ dataset }) => dataset['day'] === key)
      if (!found) throw new Error(`no day ${key}`)
      return found
    }
    const list = (key: string) =>
      [...day(key).querySelectorAll('[data-part="day-events"] > li')].map(
        (item) => item.getAttribute('data-part'),
      )

    it('puts one first on each date that it touches', () => {
      mountWeek({ view: 'agenda' })
      expect(parts('all-day-list')).toEqual([])
      expect(list('2027-06-08')).toEqual(['all-day-event', 'item'])
      expect(list('2027-06-09')).toEqual(['all-day-event', 'all-day-event'])
      expect(items()).toEqual([
        'Conference Tuesday, June 8 to Thursday, June 10',
        'Conference Tuesday, June 8 to Thursday, June 10',
        'Holiday Wednesday, June 9',
        'Conference Tuesday, June 8 to Thursday, June 10',
      ])
    })

    it('does not call a date with only an all-day event empty', () => {
      mountWeek({ view: 'agenda' })
      expect(
        parts('day')
          .filter((item) => item.querySelector('[data-part="empty-day"]'))
          .map(({ dataset }) => dataset['day']),
      ).toEqual(['2027-06-07', '2027-06-11'])
    })
  })

  it.each(['Pacific/Honolulu', 'America/Chicago', 'Pacific/Auckland'])(
    'keeps its dates in %s',
    (timeZone) => {
      const start = toTimeZone(at('2027-06-07T00:00'), timeZone).set({
        month: 6,
        day: 7,
        hour: 0,
      })
      mountWeek({
        view: 'days',
        timeZone,
        range: { start, end: start.add({ days: 5 }) },
      })
      expect(
        parts('column-heading').map(({ dataset }) => dataset['day']),
      ).toEqual([
        '2027-06-07',
        '2027-06-08',
        '2027-06-09',
        '2027-06-10',
        '2027-06-11',
      ])
      expect(parts('all-day-event').map(banner)).toMatchObject([
        {
          text: 'Conference Tuesday, June 8 to Thursday, June 10',
          column: '1',
          span: '3',
        },
        { text: 'Holiday Wednesday, June 9', column: '2', span: '1' },
      ])
    },
  )

  it('follows the dates that the range touches in the display zone', () => {
    // Midnight in Chicago is 7:00 PM on the day before in Honolulu.
    mountWeek({ view: 'days', timeZone: 'Pacific/Honolulu' })
    expect(part('column-heading').dataset['day']).toBe('2027-06-06')
    expect(parts('all-day-event').map(banner)).toMatchObject([
      { column: '2', span: '3' },
      { column: '3', span: '1' },
    ])
  })

  it.each(['timeline', 'days', 'agenda'] as const)(
    'gives the slot `allDayEvent` its record in the %s, for a button of the application',
    async (view: SchedulerView) => {
      const opened = vi.fn()
      mountWeek(
        { view, allDayEvents: [HOLIDAY] },
        {
          allDayEvent: ({ event: item }: { event: SchedulerAllDayEvent }) =>
            h(
              'button',
              {
                onClick: () => {
                  opened(item)
                },
              },
              `Open ${item.title}`,
            ),
        },
      )
      expect(items()).toEqual(['Open Holiday Wednesday, June 9'])
      part('all-day-event').querySelector('button')?.click()
      await settle()
      expect(opened).toHaveBeenCalledExactlyOnceWith(HOLIDAY)
    },
  )

  it('takes both texts from `messages`', () => {
    mountWeek({
      messages: {
        allDayEvents: 'Whole days',
        allDayDates: ({ start, end }: SchedulerAllDayEvent) =>
          `${start.toString()}/${end.toString()}`,
      },
    })
    expect(part('all-day-list').getAttribute('aria-label')).toBe('Whole days')
    expect(items()[0]).toBe('Conference 2027-06-08/2027-06-10')
  })

  it('writes the dates in `locale`', () => {
    mountWeek({ locale: 'en-GB', allDayEvents: [HOLIDAY] })
    expect(items()).toEqual(['Holiday Wednesday 9 June'])
  })

  it('leaves out one whose end is before its start, with one warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const inverted = allDay('Inverted', 9, 8)
    const { props } = mountWeek({ allDayEvents: [inverted, HOLIDAY] })
    expect(items()).toEqual(['Holiday Wednesday, June 9'])
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.join(' ')).toContain('GHOST287')
    expect(warn.mock.calls[0]?.join(' ')).toContain('"inverted"')
    props.allDayEvents = [inverted]
    await settle()
    expect(parts('all-day-list')).toEqual([])
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('is no event of the grid', () => {
    mountWeek({ events: [] }, { empty: () => 'Nothing planned' })
    expect(part('timeline').getAttribute('aria-rowcount')).toBe('2')
    expect(read(part('empty'))).toBe('Nothing planned')
    expect(parts('row')).toHaveLength(1)
    expect(part('timeline').contains(part('all-day-list'))).toBe(false)
  })

  it('shows nothing for a range that is not valid', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountWeek({ range: range('2027-06-12', '2027-06-07') })
    expect(parts('all-day-event')).toEqual([])
  })
})
