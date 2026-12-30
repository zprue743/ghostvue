import type { SchedulerInterval } from '@ghostvue/core/scheduler'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

import {
  at,
  CHICAGO,
  cleanUp,
  COLUMN,
  drag,
  drop,
  event,
  fire,
  focused,
  frame,
  GUTTER,
  HOUR,
  key,
  later,
  mountColumns,
  mountLaidOut as mountPointer,
  move,
  part,
  parts,
  place,
  point,
  press,
  proposed,
  range,
  row,
  settle,
  track,
  type ColumnProps,
} from '../test-fixtures/scheduler-columns'
import GhostScheduler from './GhostScheduler.vue'

/*
 * The view `days` of GhostScheduler
 * (docs/components/scheduler-spec.md#scheduler-additions-0-10-days).
 * The axis itself is tested in scheduler-days.test.ts.
 */

const WEEK = range('2027-06-07', '2027-06-14')
const SPRING = range('2027-03-08', '2027-03-15')
const FALL = range('2027-11-01', '2027-11-08')

/* Monday, Wednesday and Friday have rows. The night shift goes on on Thursday. */
const events = () => [
  event('workshop', '2027-06-07T09:00', '2027-06-07T10:00'),
  event('standup', '2027-06-07T09:30', '2027-06-07T09:45'),
  event('review', '2027-06-09T09:15', '2027-06-09T10:15'),
  event('shift', '2027-06-09T22:00', '2027-06-10T02:00'),
  event('retro', '2027-06-11T16:00', '2027-06-11T17:00'),
]

const week = (options: ColumnProps): ColumnProps => ({
  events: events(),
  range: WEEK,
  view: 'days',
  ...options,
})
const mountDays = (options: ColumnProps = {}) => mountColumns(week(options))
const mountLaidOut = (options: ColumnProps = {}) => mountPointer(week(options))

afterEach(cleanUp)

describe('GhostScheduler day columns', () => {
  describe('rendering', () => {
    it('heads a column for each date, hidden from assistive technology', () => {
      mountDays({ now: at('2027-06-09T10:00') })
      const headings = parts('column-heading')
      expect(headings.map(({ textContent }) => textContent)).toEqual([
        'Mon, Jun 7',
        'Tue, Jun 8',
        'Wed, Jun 9',
        'Thu, Jun 10',
        'Fri, Jun 11',
        'Sat, Jun 12',
        'Sun, Jun 13',
      ])
      expect(headings.map((heading) => place(heading)['column'])).toEqual([
        0, 1, 2, 3, 4, 5, 6,
      ])
      for (const heading of headings) {
        expect(heading.getAttribute('aria-hidden')).toBe('true')
      }
      expect(
        headings.flatMap(({ dataset }) =>
          'today' in dataset ? [dataset['day']] : [],
        ),
      ).toEqual(['2027-06-09'])

      // Above the grid, not in it, and as wide as it.
      const head = part('head')
      const grid = part('timeline')
      expect(head.nextElementSibling).toBe(grid)
      expect(head.contains(headings[0] ?? null)).toBe(true)
      for (const element of [head, grid]) {
        expect(
          element.style.getPropertyValue('--ghost-scheduler-columns'),
        ).toBe('7')
      }
      expect(
        grid.style.getPropertyValue('--ghost-scheduler-range-minutes'),
      ).toBe('1440')
      expect(part('root').dataset['view']).toBe('days')
      expect(parts('day-start')).toEqual([])
    })

    it('writes headings in the locale, or as `dayHeading` says', async () => {
      const { props } = mountDays({ locale: 'en-GB' })
      // The comma depends on the version of the locale data.
      expect(part('column-heading').textContent).toMatch(/^Mon,? 7 Jun$/)
      props.messages = {
        dayHeading: (date, format) => `${format.calendarDate(date)}!`,
      }
      await settle()
      expect(part('column-heading').textContent).toBe('Monday 7 June!')
    })

    it('keeps one row for each event, in display order, with its grid semantics', () => {
      mountDays()
      const grid = part('timeline')
      expect(grid.getAttribute('role')).toBe('grid')
      expect(grid.getAttribute('aria-rowcount')).toBe('6')
      expect(parts('row').map(({ dataset }) => dataset['eventId'])).toEqual([
        'workshop',
        'standup',
        'review',
        'shift',
        'retro',
      ])
      expect(parts('row').filter(({ tabIndex }) => tabIndex === 0)).toEqual([
        row('workshop'),
      ])
      // The date is in the text, because the headings are hidden.
      expect(part('time').textContent).toContain(
        'Monday, June 7 at 9:00 AM to Monday, June 7 at 10:00 AM, 1 hour',
      )
    })

    it('places rows by column, clock time and the lanes of that column', () => {
      mountDays()
      expect(place(row('workshop'))).toEqual({
        column: 0,
        offset: 540,
        length: 60,
        lane: 0,
        lanes: 2,
      })
      expect(place(row('standup'))).toEqual({
        column: 0,
        offset: 570,
        length: 15,
        lane: 1,
        lanes: 2,
      })
      expect(place(row('review'))).toEqual({
        column: 2,
        offset: 555,
        length: 60,
        lane: 0,
        lanes: 1,
      })
    })

    it('goes on in the next column with an event over midnight', () => {
      mountDays({
        events: [
          ...events(),
          event('backup', '2027-06-09T23:00', '2027-06-09T23:30'),
        ],
        eventAttrs: () => ({ class: 'night', 'data-kind': 'shift' }),
        selectedEvents: ['shift'],
      })
      expect(place(row('shift'))).toEqual({
        column: 2,
        offset: 1320,
        length: 120,
        lane: 0,
        lanes: 2,
      })
      const [piece, ...others] = later('shift')
      expect(others).toEqual([])
      if (!piece) throw new Error('no continuation')
      // Alone on Thursday, so it has the width of the column there.
      expect(place(piece)).toEqual({
        column: 3,
        offset: 0,
        length: 120,
        lane: 0,
        lanes: 1,
      })
      expect(piece.getAttribute('aria-hidden')).toBe('true')
      expect(piece.textContent).toBe('Shift')
      expect(piece.parentElement).toBe(part('timeline'))
      // It looks like its row.
      expect(piece.classList.contains('night')).toBe(true)
      expect(piece.dataset['kind']).toBe('shift')
      expect(piece.hasAttribute('data-selected')).toBe(true)
      expect(piece.hasAttribute('data-editable')).toBe(true)
      expect(piece.querySelector('button, [id], [role]')).toBeNull()
    })

    it('hatches what a day does not have, with the clock-change marker on it', () => {
      mountDays({ range: SPRING, events: [] })
      expect(parts('missing-time').map(place)).toEqual([
        { column: 6, offset: 120, length: 60 },
      ])
      expect(part('missing-time').closest('[aria-hidden="true"]')).toBe(
        part('axis'),
      )
      expect(parts('clock-change').map(place)).toEqual([
        { column: 6, offset: 120 },
      ])
      expect(parts('hour')).toHaveLength(24)
    })

    it('has a second hour for the day that repeats one', () => {
      mountDays({ range: FALL, events: [] })
      expect(parts('missing-time').map(place)).toEqual(
        [0, 1, 2, 3, 4, 5].map((column) => ({
          column,
          offset: 120,
          length: 60,
        })),
      )
      expect(parts('clock-change').map(place)).toEqual([
        { column: 6, offset: 120 },
      ])
      const hours = parts('hour')
      expect(hours).toHaveLength(25)
      expect(
        hours
          .slice(0, 4)
          .map((hour) => [hour.textContent, place(hour)['offset']]),
      ).toEqual([
        ['12:00 AM', 0],
        ['1:00 AM', 60],
        ['1:00 AM (UTC-6, second)', 120],
        ['2:00 AM', 180],
      ])
      expect(hours.map(({ dataset }) => 'repeated' in dataset)).toEqual(
        hours.map((_, index) => index === 2),
      )
      expect(
        hours.map(place).find(({ offset }) => offset === 600),
      ).toBeDefined()
    })

    it('marks now, the selected and the shaded times in their columns', () => {
      mountDays({
        now: at('2027-06-09T10:30'),
        selectedInterval: {
          start: at('2027-06-08T22:00'),
          end: at('2027-06-09T01:00'),
        },
        shadedIntervals: [
          {
            label: 'Closed',
            start: at('2027-06-07T18:00'),
            end: at('2027-06-08T08:00'),
          },
        ],
      })
      expect(parts('now').map(place)).toEqual([{ column: 2, offset: 630 }])
      expect(parts('selected-interval').map(place)).toEqual([
        { column: 1, offset: 1320, length: 120 },
        { column: 2, offset: 0, length: 60 },
      ])
      expect(parts('shaded-interval').map(place)).toEqual([
        { column: 0, offset: 1080, length: 360 },
        { column: 1, offset: 0, length: 480 },
      ])
      // In text, each is there once.
      expect(part('shaded-list').querySelectorAll('li')).toHaveLength(1)
      expect(part('shaded-list').style.position).toBe('absolute')
      expect(part('time-zone').textContent).toContain('Selected time:')
    })

    it('shows the empty slot over the axis, and in an invalid range alone', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { props } = mountDays({ events: [] })
      expect(part('timeline').tabIndex).toBe(0)
      expect(part('empty').closest('[role="grid"]')).toBe(part('timeline'))
      expect(part('timeline').getAttribute('aria-describedby')).toContain(
        part('empty').id,
      )
      props.range = { start: WEEK.end, end: WEEK.start }
      await settle()
      expect(parts('column-heading')).toEqual([])
      expect(parts('empty')).toHaveLength(1)
    })

    it('passes the view to the event slot', () => {
      const views: unknown[] = []
      const wrapper = mount(GhostScheduler, {
        props: {
          events: [event('workshop', '2027-06-07T09:00', '2027-06-07T10:00')],
          range: WEEK,
          timeZone: CHICAGO,
          view: 'days',
        },
        attrs: { 'aria-label': 'Schedule' },
        slots: {
          event: (slot: { view: unknown }) => {
            views.push(slot.view)
            return 'Title'
          },
        },
      })
      track(wrapper)
      expect(views).toEqual(['days'])
    })
  })

  describe('times under a heading', () => {
    /* What the Time cell shows, and the time in the name of its row. */
    const texts = (id: string) => {
      const target = row(id)
      const box = target.querySelector('[data-part="time"] > span')
      const [, timeId = ''] = (
        target.getAttribute('aria-labelledby') ?? ''
      ).split(' ')
      const read = document.getElementById(timeId)
      const seen = box?.querySelector('[aria-hidden="true"]')
      return {
        seen: (seen ?? box)?.textContent.trim(),
        read: read?.textContent.trim(),
        // Two texts: one of them is for the eye, the other one is not seen.
        both: Boolean(seen),
        hidden: read?.style.position === 'absolute',
      }
    }
    const two = (seen: string, read: string) => ({
      seen,
      read,
      both: true,
      hidden: true,
    })
    const one = (text: string) => ({
      seen: text,
      read: text,
      both: false,
      hidden: false,
    })

    const FEBRUARY = {
      locale: 'en-GB',
      range: range('2027-02-08', '2027-02-13'),
      events: [
        event('day', '2027-02-08T08:00', '2027-02-08T17:00'),
        event('night', '2027-02-08T22:00', '2027-02-09T06:00'),
        event('evening', '2027-02-08T22:00', '2027-02-09T00:00'),
        event('before', '2027-02-07T22:00', '2027-02-08T06:00'),
      ],
    }
    const DAY =
      'Monday 8 February at 08:00 to Monday 8 February at 17:00, 9 hours'
    const NIGHT =
      'Monday 8 February at 22:00 to Tuesday 9 February at 06:00, 8 hours'
    const EVENING =
      'Monday 8 February at 22:00 to Tuesday 9 February at 00:00, 2 hours'
    const BEFORE =
      'Sunday 7 February at 22:00 to Monday 8 February at 06:00, 8 hours'

    it('leaves out the date of the column, and keeps every date in the name', () => {
      mountDays(FEBRUARY)
      expect(texts('day')).toEqual(two('08:00 to 17:00, 9 hours', DAY))
      expect(texts('night')).toEqual(
        two('22:00 to Tuesday 9 February at 06:00, 8 hours', NIGHT),
      )
      expect(texts('evening')).toEqual(
        two('22:00 to Tuesday 9 February at 00:00, 2 hours', EVENING),
      )
      // Its column is Monday's, and it starts on Sunday.
      expect(texts('before')).toEqual(one(BEFORE))
    })

    it('has one text in the timeline and for a range of one date', async () => {
      const { props } = mountDays({ ...FEBRUARY, view: 'timeline' })
      expect(texts('day')).toEqual(one(DAY))
      expect(texts('night')).toEqual(one(NIGHT))
      props.view = 'days'
      props.range = range('2027-02-08', '2027-02-09')
      await settle()
      expect(texts('day')).toEqual(one('08:00 to 17:00, 9 hours'))
      expect(texts('night')).toEqual(
        one('22:00 to Tuesday 9 February at 06:00, 8 hours'),
      )
    })

    it('keeps the offsets and the marks of repeated times', () => {
      mountDays({
        range: SPRING,
        events: [event('release', '2027-03-14T01:00', '2027-03-14T05:00')],
      })
      expect(texts('release')).toEqual(
        two(
          '1:00 AM (UTC-6) to 5:00 AM (UTC-5), 3 hours',
          'Sunday, March 14 at 1:00 AM (UTC-6) to Sunday, March 14 at 5:00 AM (UTC-5), 3 hours',
        ),
      )
      cleanUp()
      mountDays({
        range: FALL,
        events: [
          event('backup', '2027-11-07T01:30-05:00', '2027-11-07T01:30-06:00'),
        ],
      })
      expect(texts('backup')).toEqual(
        two(
          '1:30 AM (UTC-5, first) to 1:30 AM (UTC-6, second), 1 hour',
          'Sunday, November 7 at 1:30 AM (UTC-5, first) to Sunday, November 7 at 1:30 AM (UTC-6, second), 1 hour',
        ),
      )
    })

    it('passes both texts through `messages.eventTime`', () => {
      mountDays({
        ...FEBRUARY,
        messages: { eventTime: (interval) => `(${interval})` },
      })
      expect(texts('day')).toEqual(
        two(
          '(08:00 to 17:00)',
          '(Monday 8 February at 08:00 to Monday 8 February at 17:00)',
        ),
      )
    })

    it('renders both texts on the server, and hydrates them', async () => {
      const Page = defineComponent({
        setup: () => () =>
          h(GhostScheduler, {
            'aria-label': 'Schedule',
            timeZone: CHICAGO,
            view: 'days',
            requestReschedule: () => ({ status: 'accepted' as const }),
            ...FEBRUARY,
          }),
      })
      const host = document.createElement('div')
      document.body.append(host)
      host.innerHTML = await renderToString(createSSRApp(Page))
      const serverHtml = host.innerHTML
      expect(texts('day')).toEqual(two('08:00 to 17:00, 9 hours', DAY))
      expect(texts('before')).toEqual(one(BEFORE))
      const client = createSSRApp(Page)
      const warned = vi.fn<(message: string) => void>()
      client.config.warnHandler = warned
      const warn = vi.spyOn(console, 'warn').mockReturnValue()
      const error = vi.spyOn(console, 'error').mockReturnValue()
      client.mount(host)
      track(client)
      await settle()
      expect(warned).not.toHaveBeenCalled()
      expect(warn).not.toHaveBeenCalled()
      expect(error).not.toHaveBeenCalled()
      expect(host.innerHTML).toBe(serverHtml)
    })

    it('follows a drag into another column', async () => {
      mountLaidOut()
      await drag(row('workshop'), point(0, 9.5), point(3, 10.5))
      expect(texts('workshop')).toEqual(
        two(
          '10:00 AM to 11:00 AM, 1 hour',
          'Thursday, June 10 at 10:00 AM to Thursday, June 10 at 11:00 AM, 1 hour',
        ),
      )
      await drop(point(3, 10.5))
    })

    it('formats the times of the dragged event only', async () => {
      const eventTime = vi.fn(
        (interval: string, duration: string) => `${interval}, ${duration}`,
      )
      mountLaidOut({ messages: { eventTime } })
      press(row('workshop'), point(0, 9.5))
      eventTime.mockClear()
      await move(point(3, 10.5))
      expect(eventTime.mock.calls.map(([interval]) => interval)).toEqual([
        'Thursday, June 10 at 10:00 AM to Thursday, June 10 at 11:00 AM',
        '10:00 AM to 11:00 AM',
      ])
      await drop(point(3, 10.5))
    })

    it('follows an end that is dragged over midnight', async () => {
      mountLaidOut({
        resizable: true,
        events: [event('call', '2027-06-08T22:00', '2027-06-08T23:00')],
      })
      expect(texts('call').seen).toBe('10:00 PM to 11:00 PM, 1 hour')
      await drag(part('end-edge'), point(1, 23), point(2, 1))
      expect(texts('call')).toEqual(
        two(
          '10:00 PM to Wednesday, June 9 at 1:00 AM, 3 hours',
          'Tuesday, June 8 at 10:00 PM to Wednesday, June 9 at 1:00 AM, 3 hours',
        ),
      )
      await drop(point(2, 1))
    })
  })

  describe('keyboard', () => {
    it('goes through all rows in display order', () => {
      mountDays()
      row('workshop').focus()
      const seen = [focused()]
      for (let press = 0; press < 4; press += 1) {
        key('ArrowDown')
        seen.push(focused())
      }
      expect(seen).toEqual(['workshop', 'standup', 'review', 'shift', 'retro'])
      key('Home')
      expect(focused()).toBe('workshop')
    })

    it('moves sideways to the column that has events, at the nearest start', () => {
      mountDays()
      row('standup').focus()
      // Tuesday has none. 9:15 AM is the nearest on Wednesday.
      expect(key('ArrowRight').defaultPrevented).toBe(true)
      expect(focused()).toBe('review')
      // Thursday shows only the end of the night shift, which is Wednesday's.
      key('ArrowRight')
      expect(focused()).toBe('retro')
      // No wrap, and the grid does not scroll away.
      expect(key('ArrowRight').defaultPrevented).toBe(true)
      expect(focused()).toBe('retro')
      key('ArrowLeft')
      expect(focused()).toBe('shift')
      key('ArrowLeft')
      expect(focused()).toBe('standup')
      key('ArrowLeft')
      expect(focused()).toBe('standup')
    })

    it('takes the earlier event in a tie', () => {
      mountDays({
        events: [
          event('early', '2027-06-07T09:00', '2027-06-07T09:15'),
          event('late', '2027-06-07T11:00', '2027-06-07T11:15'),
          event('middle', '2027-06-08T10:00', '2027-06-08T10:15'),
        ],
      })
      row('middle').focus()
      key('ArrowLeft')
      expect(focused()).toBe('early')
    })

    it('swaps the sideways keys in a page that runs right to left', () => {
      document.documentElement.setAttribute('dir', 'rtl')
      document.documentElement.style.direction = 'rtl'
      mountDays()
      row('review').focus()
      key('ArrowRight')
      expect(focused()).toBe('workshop')
      key('ArrowLeft')
      expect(focused()).toBe('review')
      document.documentElement.style.direction = ''
    })

    it('leaves the sideways keys alone with one column and with a modifier', async () => {
      const { props } = mountDays()
      row('workshop').focus()
      expect(key('ArrowRight', { ctrlKey: true }).defaultPrevented).toBe(false)
      expect(focused()).toBe('workshop')
      props.range = range('2027-06-07', '2027-06-08')
      await settle()
      expect(key('ArrowRight').defaultPrevented).toBe(false)
      expect(focused()).toBe('workshop')
      props.range = WEEK
      props.view = 'timeline'
      await settle()
      expect(key('ArrowRight').defaultPrevented).toBe(false)
    })

    it('pages by height inside the column', () => {
      mountDays({
        events: [
          event('a', '2027-06-07T08:00', '2027-06-07T08:30'),
          event('b', '2027-06-07T09:00', '2027-06-07T09:30'),
          event('c', '2027-06-07T14:00', '2027-06-07T14:30'),
          event('d', '2027-06-07T15:00', '2027-06-07T15:30'),
          event('e', '2027-06-08T14:00', '2027-06-08T14:30'),
        ],
      })
      // Four hours of 48 pixels are visible.
      Object.defineProperty(part('timeline'), 'clientHeight', { value: 192 })
      row('a').focus()
      key('PageDown')
      expect(focused()).toBe('c')
      // Nothing is four hours further down on Monday, so its last one.
      key('PageDown')
      expect(focused()).toBe('d')
      key('PageDown')
      expect(focused()).toBe('d')
      key('PageUp')
      expect(focused()).toBe('b')
      key('PageUp')
      expect(focused()).toBe('a')
    })
  })

  describe('changing the view', () => {
    it('keeps the remembered row, the selection and focus', async () => {
      const { props } = mountDays({ defaultSelectedEvents: ['review'] })
      row('review').focus()
      props.view = 'timeline'
      await settle()
      expect(document.activeElement).toBe(row('review'))
      expect(row('review').getAttribute('aria-selected')).toBe('true')
      expect(parts('head')).toEqual([])
      expect(place(row('review'))).toEqual({
        offset: 2 * 1440 + 555,
        length: 60,
        lane: 0,
        lanes: 1,
      })
      props.view = 'agenda'
      await settle()
      props.view = 'days'
      await settle()
      expect(row('review').tabIndex).toBe(0)
      expect(row('review').getAttribute('aria-selected')).toBe('true')
    })

    it('keeps an open editor and its draft', async () => {
      const { props, api } = mountDays()
      api().openReschedule('review')
      await settle()
      const time = document.querySelector<HTMLInputElement>(
        '[data-scheduler-part="time-field"] input',
      )
      if (!time) throw new Error('no time field')
      time.value = '11:30 AM'
      time.dispatchEvent(new Event('input', { bubbles: true }))
      props.view = 'timeline'
      await settle()
      expect(
        document.querySelector<HTMLInputElement>(
          '[data-scheduler-part="time-field"] input',
        )?.value,
      ).toBe('11:30 AM')
    })
  })

  describe('pointer', () => {
    it('moves an event to another day at the same clock time (trace 1)', async () => {
      const { requestReschedule } = mountLaidOut({
        range: SPRING,
        events: [event('release', '2027-03-13T01:00', '2027-03-13T04:00')],
      })
      await drag(row('release'), point(5, 1.5), point(6, 1.5))
      const release = row('release')
      expect(release.dataset['state']).toBe('previewing')
      expect(place(release)).toEqual({
        column: 6,
        offset: 60,
        length: 240,
        lane: 0,
        lanes: 1,
      })
      expect(release.textContent).toContain('1:00 AM (UTC-6)')
      expect(release.textContent).toContain('5:00 AM (UTC-5), 3 hours')
      await drop(point(6, 1.5))
      expect(requestReschedule).toHaveBeenCalledTimes(1)
      expect(proposed(requestReschedule.mock.calls[0]?.[0])).toEqual([
        '2027-03-14T01:00:00-06:00',
        '2027-03-14T05:00:00-05:00',
      ])
    })

    it('counts the columns between press and pointer, not from the row', async () => {
      const { requestReschedule } = mountLaidOut()
      const piece = later('shift')[0]
      if (!piece) throw new Error('no continuation')
      // The press is on Thursday, the event starts on Wednesday.
      await drag(piece, point(3, 1.9), point(4, 0.9))
      expect(place(row('shift'))).toMatchObject({ column: 3, offset: 1260 })
      expect(later('shift').map(place)).toMatchObject([
        { column: 4, offset: 0, length: 60 },
      ])
      expect(row('shift').dataset['state']).toBe('previewing')
      expect(later('shift')[0]?.dataset['state']).toBe('previewing')
      await drop(point(4, 0.9))
      expect(proposed(requestReschedule.mock.calls[0]?.[0])).toEqual([
        '2027-06-10T21:00:00-05:00',
        '2027-06-11T01:00:00-05:00',
      ])
      expect(document.activeElement).toBe(row('shift'))
    })

    it('focuses the row on a click on a later piece', async () => {
      const { requestReschedule } = mountLaidOut()
      const [piece] = later('shift')
      if (!piece) throw new Error('no continuation')
      press(piece, point(3, 1))
      fire('pointerup', window, point(3, 1))
      piece.click()
      await settle()
      expect(document.activeElement).toBe(row('shift'))
      expect(requestReschedule).not.toHaveBeenCalled()
      // Without a drag target, the click alone does it.
      row('workshop').focus()
      piece.click()
      expect(document.activeElement).toBe(row('shift'))
    })

    it('has the end edge on the last piece, and resizes over midnight', async () => {
      const { requestReschedule } = mountLaidOut({ resizable: true })
      const edges = parts('end-edge')
      expect(edges.map(({ parentElement }) => parentElement)).toEqual([
        row('workshop'),
        row('standup'),
        row('review'),
        later('shift')[0],
        row('retro'),
      ])
      const edge = edges[3]
      if (!edge) throw new Error('no edge')
      await drag(edge, point(3, 2), point(3, 3.5))
      expect(row('shift').dataset['gesture']).toBe('resize')
      expect(later('shift').map(place)).toMatchObject([{ length: 210 }])
      await drop(point(3, 3.5))
      expect(proposed(requestReschedule.mock.calls[0]?.[0])).toEqual([
        '2027-06-09T22:00:00-05:00',
        '2027-06-10T03:30:00-05:00',
      ])
    })

    it('resizes into the next day from the first', async () => {
      const { requestReschedule } = mountLaidOut({
        resizable: true,
        events: [event('call', '2027-06-08T22:00', '2027-06-08T23:00')],
      })
      await drag(part('end-edge'), point(1, 23), point(2, 1))
      expect(later('call').map(place)).toEqual([
        { column: 2, offset: 0, length: 60, lane: 0, lanes: 1 },
      ])
      await drop(point(2, 1))
      expect(proposed(requestReschedule.mock.calls[0]?.[0])).toEqual([
        '2027-06-08T22:00:00-05:00',
        '2027-06-09T01:00:00-05:00',
      ])
    })

    it('cancels a drag when the view changes', async () => {
      const { props, requestReschedule } = mountLaidOut()
      await drag(row('review'), point(2, 9.5), point(4, 9.5))
      expect(row('review').dataset['state']).toBe('previewing')
      props.view = 'timeline'
      await settle()
      expect(row('review').dataset['state']).toBeUndefined()
      await drop(point(4, 9.5))
      expect(requestReschedule).not.toHaveBeenCalled()
    })

    it('ignores the column in the timeline', async () => {
      const { requestReschedule } = mountLaidOut({ view: 'timeline' })
      await drag(row('workshop'), point(0, 9.5), point(3, 10.5))
      await drop(point(3, 10.5))
      expect(proposed(requestReschedule.mock.calls[0]?.[0])).toEqual([
        '2027-06-07T10:00:00-05:00',
        '2027-06-07T11:00:00-05:00',
      ])
    })

    it('draws a span in the column of the press, until its day ends', async () => {
      const startCreate = vi.fn<(interval: SchedulerInterval) => void>()
      mountLaidOut({ startCreate })
      await drag(part('axis'), point(1, 22.1), point(4, 23.2))
      expect(parts('draft-interval').map(place)).toEqual([
        { column: 1, offset: 1320, length: 75 },
      ])
      expect(part('draft-interval').textContent).toBe('10:00 PM to 11:15 PM')
      fire('pointermove', window, point(4, 30))
      await frame()
      expect(parts('draft-interval').map(place)).toEqual([
        { column: 1, offset: 1320, length: 120 },
      ])
      expect(part('draft-interval').textContent).toBe(
        '10:00 PM to Wednesday, June 9 at 12:00 AM',
      )
      await drop(point(4, 30))
      const [drawn] = startCreate.mock.calls[0] ?? []
      expect([drawn?.start.toString(), drawn?.end.toString()]).toEqual([
        '2027-06-08T22:00:00-05:00[America/Chicago]',
        '2027-06-09T00:00:00-05:00[America/Chicago]',
      ])
    })

    it('draws nothing from the hour labels', async () => {
      const startCreate = vi.fn<(interval: SchedulerInterval) => void>()
      mountLaidOut({ startCreate })
      await drag(part('axis'), [GUTTER - 20, 100], [GUTTER - 20, 200])
      await drop([GUTTER - 20, 200])
      expect(startCreate).not.toHaveBeenCalled()
    })

    it('scrolls to the height and the column of a time', () => {
      const { api } = mountLaidOut()
      expect(api().scrollToTime(at('2027-06-10T08:00'))).toBe(true)
      expect(part('timeline').scrollTop).toBe(8 * HOUR)
      expect(part('timeline').scrollLeft).toBe(3 * COLUMN)
      expect(api().scrollToTime(at('2027-06-14T00:00'))).toBe(false)
    })

    it('scrolls the head and the grid sideways together', () => {
      mountLaidOut()
      const head = part('head')
      const grid = part('timeline')
      grid.scrollLeft = 120
      grid.dispatchEvent(new Event('scroll'))
      expect(head.scrollLeft).toBe(120)
      // The scroll that this caused does not go back.
      grid.scrollLeft = 150
      head.dispatchEvent(new Event('scroll'))
      expect(grid.scrollLeft).toBe(150)
      // Something in the head was scrolled into view.
      head.scrollLeft = 40
      head.dispatchEvent(new Event('scroll'))
      expect(grid.scrollLeft).toBe(40)
    })

    it('does not undo a scroll of the head that comes before the report of the last one', () => {
      mountLaidOut()
      const head = part('head')
      const grid = part('timeline')
      head.scrollLeft = 300
      head.dispatchEvent(new Event('scroll'))
      expect(grid.scrollLeft).toBe(300)
      // Focus moves on before the grid reports that it followed.
      head.scrollLeft = 40
      grid.dispatchEvent(new Event('scroll'))
      expect(head.scrollLeft).toBe(40)
      head.dispatchEvent(new Event('scroll'))
      expect(grid.scrollLeft).toBe(40)
    })
  })
})
