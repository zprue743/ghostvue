import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

import {
  at,
  CHICAGO,
  cleanUp,
  event,
  mountColumns,
  part,
  parts,
  range,
  settle,
  track,
  type ColumnProps,
} from '../test-fixtures/scheduler-columns'
import type { SchedulerShadedInterval } from './ghost-scheduler'
import GhostScheduler from './GhostScheduler.vue'

/*
 * Shaded times in the agenda of GhostScheduler
 * (docs/components/scheduler-spec.md#scheduler-agenda-shaded).
 */

const shaded = (
  label: string,
  start: string,
  end: string,
  resourceId?: string,
): SchedulerShadedInterval => ({
  label,
  start: at(start),
  end: at(end),
  ...(resourceId === undefined ? {} : { resourceId }),
})

/* Monday 8 to Friday 12 February 2027, with the three rows of the spec's table. */
const WEEK = range('2027-02-08', '2027-02-13')
const ROWS = {
  lunch: shaded('Lunch', '2027-02-08T12:00', '2027-02-08T13:00'),
  evening: shaded('Closed', '2027-02-08T18:00', '2027-02-09T00:00'),
  night: shaded('Closed', '2027-02-08T18:00', '2027-02-09T08:00'),
}

const agenda = (options: ColumnProps = {}): ColumnProps => ({
  events: [],
  range: WEEK,
  view: 'agenda',
  ...options,
})
const mountAgenda = (options: ColumnProps = {}) => mountColumns(agenda(options))

const lines = (root: ParentNode) =>
  [...root.querySelectorAll('[data-part="shaded-list"] > li')].map((line) =>
    line.textContent.trim(),
  )
/* The lines of each day that has some, by date. */
const byDay = (): Partial<Record<string, string[]>> =>
  Object.fromEntries(
    parts('day').flatMap((day) =>
      lines(day).length > 0 ? [[day.dataset['day'] ?? '', lines(day)]] : [],
    ),
  )

afterEach(cleanUp)

describe('GhostScheduler shaded times in the agenda', () => {
  it.each([
    {
      locale: 'en-GB',
      lunch: 'Lunch, 12:00 to 13:00',
      evening: 'Closed, 18:00 to Tuesday 9 February at 00:00',
      night: 'Closed, 18:00 to Tuesday 9 February at 08:00',
      morning:
        'Closed, Monday 8 February at 18:00 to Tuesday 9 February at 08:00',
    },
    {
      locale: 'en-US',
      lunch: 'Lunch, 12:00 PM to 1:00 PM',
      evening: 'Closed, 6:00 PM to Tuesday, February 9 at 12:00 AM',
      night: 'Closed, 6:00 PM to Tuesday, February 9 at 8:00 AM',
      morning:
        'Closed, Monday, February 8 at 6:00 PM to Tuesday, February 9 at 8:00 AM',
    },
  ])(
    'lists each under its days, without the date of the heading ($locale)',
    async ({ locale, lunch, evening, night, morning }) => {
      const { props } = mountAgenda({
        locale,
        shadedIntervals: [ROWS.lunch],
      })
      expect(byDay()).toEqual({ '2027-02-08': [lunch] })
      props.shadedIntervals = [ROWS.evening]
      await settle()
      expect(byDay()).toEqual({ '2027-02-08': [evening] })
      props.shadedIntervals = [ROWS.night]
      await settle()
      expect(byDay()).toEqual({
        '2027-02-08': [night],
        '2027-02-09': [morning],
      })
    },
  )

  it('puts a named list between the heading and the events of a day, and none above', () => {
    mountAgenda({
      events: [event('call', '2027-02-08T09:00', '2027-02-08T10:00')],
      shadedIntervals: [
        ROWS.night,
        ROWS.lunch,
        shaded('Holiday', '2027-02-10T00:00', '2027-02-11T00:00'),
      ],
    })
    const names = (index: number) =>
      [...(parts('day')[index]?.children ?? [])].map((child) =>
        child.getAttribute('data-part'),
      )
    expect(names(0)).toEqual(['day-heading', 'shaded-list', 'day-events'])
    // A day without events still says so.
    expect(names(2)).toEqual(['day-heading', 'shaded-list', 'empty-day'])
    expect(names(3)).toEqual(['day-heading', 'empty-day'])
    expect(
      document.querySelector('[data-part="root"] > [data-part="shaded-list"]'),
    ).toBeNull()

    const [monday] = parts('shaded-list')
    expect(monday?.getAttribute('role')).toBe('list')
    expect(monday?.getAttribute('aria-label')).toBe('Shaded times')
    expect(monday?.hasAttribute('style')).toBe(false)
    expect(monday?.hasAttribute('tabindex')).toBe(false)
    // In time order, whatever the order of the prop.
    expect(byDay()['2027-02-08']?.map((line) => line.split(',')[0])).toEqual([
      'Lunch',
      'Closed',
    ])
    expect(part('agenda').getAttribute('aria-describedby')).toBe(
      part('time-zone').id,
    )
  })

  it('has every interval that meets the range as text in each view, with its resource', async () => {
    const before = shaded('Before', '2027-02-06T00:00', '2027-02-08T08:00', 'b')
    const over = shaded('Over', '2027-02-01T00:00', '2027-02-20T00:00')
    const after = shaded('After', '2027-02-12T17:00', '2027-02-15T08:00', 'a')
    const { props } = mountAgenda({
      resources: [
        { id: 'a', title: 'Room A' },
        { id: 'b', title: 'Room B' },
      ],
      eventResource: () => 'a',
      shadedIntervals: [
        before,
        over,
        after,
        shaded('Gone', '2027-02-07T00:00', '2027-02-08T00:00'),
        shaded('Not yet', '2027-02-13T00:00', '2027-02-14T00:00'),
      ],
    })
    const always =
      'Over, Monday, February 1 at 12:00 AM to Saturday, February 20 at 12:00 AM'
    expect(byDay()).toEqual({
      '2027-02-08': [
        always,
        'Before, Room B, Saturday, February 6 at 12:00 AM to Monday, February 8 at 8:00 AM',
      ],
      '2027-02-09': [always],
      '2027-02-10': [always],
      '2027-02-11': [always],
      '2027-02-12': [
        always,
        'After, Room A, 5:00 PM to Monday, February 15 at 8:00 AM',
      ],
    })
    for (const view of ['timeline', 'days'] as const) {
      props.view = view
      await settle()
      expect(parts('shaded-list')).toHaveLength(1)
      expect(part('shaded-list').style.position).toBe('absolute')
      expect(lines(document)).toEqual([
        always,
        'Before, Room B, Saturday, February 6 at 12:00 AM to Monday, February 8 at 8:00 AM',
        'After, Room A, Friday, February 12 at 5:00 PM to Monday, February 15 at 8:00 AM',
      ])
    }
  })

  it.each([
    {
      name: 'forward',
      shown: range('2027-03-13', '2027-03-15'),
      night: shaded('Closed', '2027-03-13T18:00', '2027-03-14T08:00'),
      short: shaded('Backup', '2027-03-14T01:30', '2027-03-14T03:30'),
      expected: {
        '2027-03-13': [
          'Closed, 6:00 PM (UTC-6) to Sunday, March 14 at 8:00 AM (UTC-5)',
        ],
        '2027-03-14': [
          'Closed, Saturday, March 13 at 6:00 PM (UTC-6) to Sunday, March 14 at 8:00 AM (UTC-5)',
          'Backup, 1:30 AM (UTC-6) to 3:30 AM (UTC-5)',
        ],
      },
    },
    {
      name: 'back',
      shown: range('2027-11-06', '2027-11-08'),
      night: shaded('Closed', '2027-11-06T18:00', '2027-11-07T08:00'),
      short: shaded('Backup', '2027-11-07T00:30', '2027-11-07T01:30-05:00'),
      expected: {
        '2027-11-06': [
          'Closed, 6:00 PM (UTC-5) to Sunday, November 7 at 8:00 AM (UTC-6)',
        ],
        '2027-11-07': [
          'Closed, Saturday, November 6 at 6:00 PM (UTC-5) to Sunday, November 7 at 8:00 AM (UTC-6)',
          'Backup, 12:30 AM to 1:30 AM (UTC-5, first)',
        ],
      },
    },
  ])(
    'keeps offsets when the clocks go $name',
    ({ shown, night, short, expected }) => {
      mountAgenda({ range: shown, shadedIntervals: [night, short] })
      expect(byDay()).toEqual(expected)
    },
  )

  it('takes the days of the display zone', async () => {
    // 6:00 PM in Chicago is midnight in UTC, so the evening leaves Monday.
    const { props } = mountAgenda({ shadedIntervals: [ROWS.night] })
    props.timeZone = 'UTC'
    await settle()
    expect(byDay()).toEqual({
      '2027-02-09': ['Closed, 12:00 AM to 2:00 PM'],
    })
  })

  it('gives a message override the short text, and the other helpers', () => {
    mountAgenda({
      shadedIntervals: [ROWS.night],
      messages: {
        shadedIntervals: 'Times off',
        shadedInterval: (interval, format) =>
          `${interval.label} ${format.interval(interval)}, ${format.duration(interval)}`,
      },
    })
    expect(part('shaded-list').getAttribute('aria-label')).toBe('Times off')
    expect(byDay()).toEqual({
      '2027-02-08': [
        'Closed 6:00 PM to Tuesday, February 9 at 8:00 AM, 14 hours',
      ],
      '2027-02-09': [
        'Closed Monday, February 8 at 6:00 PM to Tuesday, February 9 at 8:00 AM, 14 hours',
      ],
    })
  })

  it('hydrates what the server rendered', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const root = {
      render: () =>
        h(GhostScheduler, {
          'aria-label': 'Schedule',
          events: [event('call', '2027-02-08T09:00', '2027-02-08T10:00')],
          requestReschedule: () => ({ status: 'accepted' as const }),
          range: WEEK,
          timeZone: CHICAGO,
          view: 'agenda',
          shadedIntervals: Object.values(ROWS),
        }),
    }
    const host = document.createElement('div')
    document.body.append(host)
    host.innerHTML = await renderToString(createSSRApp(root))
    const rendered = byDay()
    expect(rendered['2027-02-08']).toHaveLength(3)
    expect(rendered['2027-02-09']).toHaveLength(1)
    const app = createSSRApp(root)
    app.mount(host)
    track(app)
    await settle()
    expect(byDay()).toEqual(rendered)
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })
})
