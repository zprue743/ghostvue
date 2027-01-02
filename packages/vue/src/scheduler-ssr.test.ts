/** @vitest-environment node */

import type {
  SchedulerEvent,
  SchedulerInterval,
} from '@ghostvue/core/scheduler'
import { CalendarDate, parseZonedDateTime } from '@internationalized/date'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it } from 'vitest'

import { setHostTimeZone } from '../test-fixtures/host-time-zone'
import {
  sameResource,
  twoResourceEvents,
  twoResourceRange,
  type ResourceEvent,
} from '../test-fixtures/scheduler'
import { withoutVueComments } from '../test-fixtures/vue-comments'
import GhostScheduler from './GhostScheduler.vue'
import GhostSchedulerAgenda from './GhostSchedulerAgenda.vue'
import GhostSchedulerDays from './GhostSchedulerDays.vue'
import GhostSchedulerEditor from './GhostSchedulerEditor.vue'
import GhostSchedulerRoot from './GhostSchedulerRoot.vue'
import GhostSchedulerTimeline from './GhostSchedulerTimeline.vue'
import GhostSchedulerRows from './GhostSchedulerRows.vue'
import type { SchedulerAllDayEvent, SchedulerView } from './ghost-scheduler'
import { useGhostSchedulerRows } from './use-ghost-scheduler-rows'

/** Without the elements that keep an offset such as "UTC-6" in one piece. */
const withWholeOffsets = (html: string) =>
  withoutVueComments(html).replace(
    /<span style="white-space:nowrap;">([^<]*)<\/span>/gu,
    '$1',
  )

const chicago = (local: string, offset: string) =>
  parseZonedDateTime(`${local}${offset}[America/Chicago]`)
const june8 = (time: string) => chicago(`2027-06-08T${time}`, '-05:00')

const fixtures: Record<
  string,
  { range: SchedulerInterval; events: SchedulerEvent[] }
> = {
  day: {
    range: {
      start: june8('00:00'),
      end: chicago('2027-06-09T00:00', '-05:00'),
    },
    events: [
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
      {
        id: 'lunch',
        title: 'Lunch',
        start: june8('12:00'),
        end: june8('13:00'),
      },
      {
        id: 'call',
        title: 'Planning call',
        start: parseZonedDateTime('2027-06-08T19:00+00:00[UTC]'),
        end: parseZonedDateTime('2027-06-08T19:45+00:00[UTC]'),
        editable: true,
      },
    ],
  },
  spring: {
    range: {
      start: chicago('2027-03-14T00:00', '-06:00'),
      end: chicago('2027-03-15T00:00', '-05:00'),
    },
    events: [
      {
        id: 'deploy',
        title: 'Night deploy',
        start: chicago('2027-03-14T00:00', '-06:00'),
        end: chicago('2027-03-14T01:30', '-06:00'),
        editable: true,
      },
    ],
  },
  fall: {
    range: {
      start: chicago('2027-11-07T00:00', '-05:00'),
      end: chicago('2027-11-08T00:00', '-06:00'),
    },
    events: [
      {
        id: 'backup',
        title: 'Backup',
        start: chicago('2027-11-07T00:30', '-05:00'),
        end: chicago('2027-11-07T01:30', '-05:00'),
        editable: true,
      },
    ],
  },
  /* From another zone, over midnight and over the day the clocks go forward. */
  week: {
    range: {
      start: chicago('2027-03-08T00:00', '-06:00'),
      end: chicago('2027-03-15T00:00', '-05:00'),
    },
    events: [
      {
        id: 'on-call',
        title: 'On call',
        start: parseZonedDateTime('2027-03-13T22:00+00:00[UTC]'),
        end: parseZonedDateTime('2027-03-14T14:00+00:00[UTC]'),
        editable: true,
      },
    ],
  },
}

function propsOf(name: string, allDayEvents: SchedulerAllDayEvent[] = []) {
  const fixture = fixtures[name]
  if (!fixture) throw new Error(name)
  return {
    'aria-label': 'Schedule',
    events: fixture.events,
    allDayEvents,
    range: fixture.range,
    timeZone: 'America/Chicago',
    selectedEvents: ['workshop'],
    selectedInterval: { start: june8('09:00'), end: june8('10:00') },
    // The first evening and night, so the agenda has it on two dates.
    shadedIntervals: [
      {
        label: 'Closed',
        start: fixture.range.start.add({ hours: 18 }),
        end: fixture.range.start.add({ hours: 32 }),
      },
    ],
    now: fixture.range.start.add({ hours: 10 }),
    requestReschedule: () => ({ status: 'accepted' as const }),
  }
}

function render(
  name: string,
  view: SchedulerView = 'timeline',
  allDayEvents: SchedulerAllDayEvent[] = [],
) {
  return renderToString(
    createSSRApp(
      defineComponent({
        setup: () => () =>
          h(GhostScheduler, { ...propsOf(name, allDayEvents), view }),
      }),
    ),
  )
}

const tabindexes = (html: string) =>
  [...html.matchAll(/role="row"[^>]*tabindex="(-?\d)"/g)].map(
    (match) => match[1],
  )

const tabStops = (html: string) => html.match(/tabindex="0"/g)?.length

describe('GhostScheduler SSR', () => {
  const originalTz: unknown = Reflect.get(process.env, 'TZ')
  afterEach(() => {
    setHostTimeZone(originalTz)
  })

  it('renders the first row as the only Tab stop, with no editor, preview or announcement', async () => {
    const html = await render('day')
    expect(html).toBe(await render('day'))
    expect(html).toContain('role="grid"')
    expect(tabindexes(html)).toEqual(['0', '-1', '-1', '-1', '-1'])
    expect(html).not.toContain('role="dialog"')
    expect(html).not.toContain('<input')
    expect(html).not.toContain('data-state="previewing"')
    expect(html).not.toContain('data-reschedule-error')
    expect(html).toMatch(/data-part="status"[^>]*>(?:<!--[^>]*-->|\s)*<\/span>/)
    expect(html).toContain('2:00 PM to 2:45 PM, 45 minutes')
    expect(html).toContain('Times in Central Time (America/Chicago).')
  })

  it.each(['day', 'spring', 'fall', 'week'])(
    'renders identical %s markup in every runtime time zone, in each view',
    async (name) => {
      for (const view of ['timeline', 'days', 'agenda'] as const) {
        setHostTimeZone('America/Los_Angeles')
        const losAngeles = await render(name, view)
        setHostTimeZone('Pacific/Kiritimati')
        const kiritimati = await render(name, view)
        setHostTimeZone('Pacific/Pago_Pago')
        const pagoPago = await render(name, view)
        expect(kiritimati).toBe(losAngeles)
        expect(pagoPago).toBe(losAngeles)
      }
    },
  )

  it('renders identical markup with an overlap predicate and event attributes in every runtime time zone', async () => {
    const renderResources = (view: SchedulerView) =>
      renderToString(
        createSSRApp(
          defineComponent({
            setup: () => () =>
              h(GhostScheduler<ResourceEvent>, {
                'aria-label': 'Telescopes',
                events: twoResourceEvents(),
                range: twoResourceRange,
                timeZone: 'America/Chicago',
                view,
                countsAsOverlap: sameResource,
                eventAttrs: (event: ResourceEvent) => ({
                  class: `telescope-${event.resource}`,
                  'data-resource': event.resource,
                }),
              }),
          }),
        ),
      )
    for (const view of ['timeline', 'agenda'] as const) {
      setHostTimeZone('America/Los_Angeles')
      const losAngeles = await renderResources(view)
      expect(losAngeles.match(/data-resource="south"/g)).toHaveLength(2)
      expect(losAngeles).toContain('class="telescope-north"')
      expect(losAngeles).not.toContain('Overlaps South')
      setHostTimeZone('Pacific/Kiritimati')
      expect(await renderResources(view)).toBe(losAngeles)
      setHostTimeZone('Pacific/Pago_Pago')
      expect(await renderResources(view)).toBe(losAngeles)
    }
  })

  it('renders the day columns on the server', async () => {
    const html = withWholeOffsets(await render('week', 'days'))
    expect(html.match(/data-part="column-heading"/g)).toHaveLength(7)
    expect(html).toMatch(/data-today[^>]*>\s*Mon, Mar 8\s*</)
    expect(html.match(/data-part="continuation"/g)).toHaveLength(1)
    expect(html.match(/data-part="missing-time"/g)).toHaveLength(1)
    expect(tabindexes(html)).toEqual(['0'])
    // Without the date of its column for the eye, and with it for the name.
    expect(html).toContain(
      '<span aria-hidden="true">4:00 PM (UTC-6) to Sunday, March 14 at 9:00 AM (UTC-5), 16 hours</span>',
    )
    expect(html).toMatch(
      /-time[^>]*position:absolute[^>]*>Saturday, March 13 at 4:00 PM \(UTC-6\) to Sunday/,
    )
  })

  it('renders resources on the server, identical in every runtime time zone', async () => {
    const renderRooms = (view: SchedulerView) =>
      renderToString(
        createSSRApp(
          defineComponent({
            setup: () => () =>
              h(GhostScheduler<ResourceEvent>, {
                'aria-label': 'Telescopes',
                events: twoResourceEvents().filter(
                  ({ resource }) => resource !== 'both',
                ),
                range: twoResourceRange,
                timeZone: 'America/Chicago',
                view,
                resources: [
                  { id: 'north', title: 'North telescope' },
                  { id: 'south', title: 'South telescope' },
                ],
                eventResource: ({ resource }: ResourceEvent) => resource,
                reassignable: true,
                selectedInterval: { ...twoResourceRange, resourceId: 'south' },
                requestReschedule: () => ({ status: 'accepted' as const }),
              }),
          }),
        ),
      )
    for (const view of ['timeline', 'days', 'agenda'] as const) {
      setHostTimeZone('America/Los_Angeles')
      const losAngeles = await renderRooms(view)
      expect(losAngeles).toMatch(/data-part="resource"[^>]*>South telescope</)
      expect(
        losAngeles.match(/data-part="column-heading"/g) ?? [],
      ).toHaveLength({ timeline: 2, days: 1, agenda: 0 }[view])
      expect(losAngeles).not.toContain('<select')
      setHostTimeZone('Pacific/Kiritimati')
      expect(await renderRooms(view)).toBe(losAngeles)
      setHostTimeZone('Pacific/Pago_Pago')
      expect(await renderRooms(view)).toBe(losAngeles)
    }
  })

  it('renders all-day events on the server, on the same dates in every runtime time zone', async () => {
    const renderAllDay = (view: SchedulerView) =>
      render('week', view, [
        {
          id: 'conference',
          title: 'Conference',
          start: new CalendarDate(2027, 3, 9),
          end: new CalendarDate(2027, 3, 11),
        },
      ])
    for (const view of ['timeline', 'days', 'agenda'] as const) {
      setHostTimeZone('America/Los_Angeles')
      const losAngeles = await renderAllDay(view)
      // The agenda has one on each of the three dates.
      expect(losAngeles.match(/data-part="all-day-event"/g)).toHaveLength(
        view === 'agenda' ? 3 : 1,
      )
      expect(losAngeles).toContain('Tuesday, March 9 to Thursday, March 11')
      setHostTimeZone('Pacific/Kiritimati')
      expect(await renderAllDay(view)).toBe(losAngeles)
      setHostTimeZone('Pacific/Pago_Pago')
      expect(await renderAllDay(view)).toBe(losAngeles)
    }
  })

  it('renders the clock changes and repeated hours on the server', async () => {
    const spring = withWholeOffsets(await render('spring'))
    expect(spring).toContain(
      'Clocks go forward 1 hour at 2:00 AM on Sunday, March 14 (UTC-6 to UTC-5).',
    )
    const fall = withWholeOffsets(await render('fall'))
    expect(fall).toContain('1:00 AM (UTC-5, first)')
    expect(fall).toContain('1:00 AM (UTC-6, second)')
  })

  /* docs/components/scheduler-spec.md#scheduler-0-12-parts */
  it.each([
    ['timeline', GhostSchedulerTimeline],
    ['days', GhostSchedulerDays],
    ['agenda', GhostSchedulerAgenda],
  ] as const)(
    'renders %s alone on the server as GhostScheduler does',
    async (view, part) => {
      const html = await renderToString(
        createSSRApp({
          render: () => h(GhostSchedulerRoot, propsOf('week'), () => h(part)),
        }),
      )
      const bare = (text: string) =>
        withoutVueComments(text).replace(/ style=""/, '')
      // The root is written before the view inside it is known.
      expect(html).not.toContain('data-view')
      expect(bare(html)).toBe(
        bare(await render('week', view)).replace(` data-view="${view}"`, ''),
      )
    },
  )

  it('renders a row for each resource, identical in every runtime time zone', async () => {
    const renderRows = (ready: boolean) => {
      const props = {
        ...propsOf('spring'),
        'aria-label': 'Telescopes',
        resources: [
          { id: 'hill', title: 'Hill', acceptsEvents: false },
          { id: 'north', title: 'North telescope', parentId: 'hill' },
          { id: 'south', title: 'South telescope' },
          // More than the server writes.
          ...Array.from({ length: 30 }, (_, index) => ({
            id: `more-${String(index)}`,
            title: `Telescope ${String(index)}`,
          })),
        ],
        eventResource: () => 'north',
      }
      return renderToString(
        createSSRApp(
          defineComponent({
            setup() {
              const features = [useGhostSchedulerRows()]
              return () =>
                ready
                  ? h(GhostScheduler, { ...props, features, view: 'rows' })
                  : h(GhostSchedulerRoot, { ...props, features }, () =>
                      h(GhostSchedulerRows),
                    )
            },
          }),
        ),
      )
    }
    for (const ready of [true, false]) {
      setHostTimeZone('America/Los_Angeles')
      const losAngeles = await renderRows(ready)
      expect(losAngeles).toContain('role="treegrid"')
      expect(losAngeles).toContain('aria-rowcount="33"')
      expect(losAngeles.match(/data-part="resource-row"/g)).toHaveLength(20)
      expect(losAngeles).toMatch(/--ghost-scheduler-range-minutes:\s*1380/)
      expect(tabStops(losAngeles)).toBe(1)
      setHostTimeZone('Pacific/Kiritimati')
      expect(await renderRows(ready)).toBe(losAngeles)
      setHostTimeZone('Pacific/Pago_Pago')
      expect(await renderRows(ready)).toBe(losAngeles)
    }
  })

  it('renders nothing for an editor alone, and no error', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(GhostSchedulerRoot, propsOf('day'), () => h(GhostSchedulerEditor)),
      }),
    )
    expect(html).toContain('Times in Central Time (America/Chicago).')
    expect(html).not.toContain('role="dialog"')
  })
})
