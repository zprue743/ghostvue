import { CalendarDate } from '@internationalized/date'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  type Component,
  type VNodeChild,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import {
  at,
  cleanUp,
  CHICAGO,
  part,
  parts,
  range,
  settle,
  track,
} from '../test-fixtures/scheduler-columns'
import {
  EVENTS,
  resourceIn,
  RESOURCES,
  shownRows,
  type RowsProps,
} from '../test-fixtures/scheduler-rows'
import { withoutVueComments } from '../test-fixtures/vue-comments'
import type { SchedulerAllDayEvent, SchedulerEvent } from './ghost-scheduler'
import type { UseGhostSchedulerRowsOptions } from './ghost-scheduler-rows'
import GhostScheduler from './GhostScheduler.vue'
import GhostSchedulerAgenda from './GhostSchedulerAgenda.vue'
import GhostSchedulerEditor from './GhostSchedulerEditor.vue'
import GhostSchedulerRoot from './GhostSchedulerRoot.vue'
import GhostSchedulerRows from './GhostSchedulerRows.vue'
import { useGhostSchedulerRows } from './use-ghost-scheduler-rows'

/*
 * The view `rows` as a part, on the server, and beside other views
 * (docs/components/scheduler-spec.md#scheduler-0-12-rows). What the view does is in
 * `GhostSchedulerRows.test.ts`.
 */

const baseProps = (more: RowsProps = {}): RowsProps => ({
  'aria-label': 'Schedule',
  timeZone: CHICAGO,
  range: range('2027-06-08', '2027-06-10'),
  resources: RESOURCES,
  eventResource: resourceIn,
  events: EVENTS,
  requestReschedule: () => ({ status: 'accepted' }),
  ...more,
})

const everything: RowsProps = {
  class: 'mine',
  style: 'color: red',
  id: 'plan',
  resizable: true,
  reassignable: true,
  defaultSelectedEvents: ['a-talk'],
  selectionMode: 'multiple',
  selectedInterval: {
    start: at('2027-06-08T13:00'),
    end: at('2027-06-08T14:00'),
    resourceId: 'b',
  },
  shadedIntervals: [
    {
      label: 'Closed',
      start: at('2027-06-08T18:00'),
      end: at('2027-06-09T08:00'),
    },
  ],
  allDayEvents: [
    {
      id: 'visit',
      title: 'Visit',
      start: new CalendarDate(2027, 6, 8),
      end: new CalendarDate(2027, 6, 9),
    },
  ],
  eventAttrs: ({ id }: SchedulerEvent) => ({ 'data-booking': id }),
  startCreate: () => undefined,
  now: at('2027-06-08T10:00'),
  headingLevel: 4,
}

/** An application that makes the feature, as the ready-made component or in parts. */
const app = (
  ready: boolean,
  more: RowsProps,
  options: UseGhostSchedulerRowsOptions = {},
  slots: Record<string, (props: never) => VNodeChild> = {},
): Component =>
  defineComponent({
    setup() {
      const props = {
        ...baseProps(more),
        features: [useGhostSchedulerRows(options)],
      }
      return () =>
        ready
          ? h(GhostScheduler as Component, { ...props, view: 'rows' }, slots)
          : h(GhostSchedulerRoot as Component, props, () => [
              h(GhostSchedulerRows as Component, null, slots),
              h(GhostSchedulerEditor),
            ])
    },
  })

const markup = (html: string) =>
  withoutVueComments(html)
    // Two roots on one page get their own IDs.
    .replace(/-v-\d+(?:-\d+)*/g, '')
    // Written by another component, so in another place.
    .replace(' data-view="rows"', '')

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(cleanUp)

describe('GhostSchedulerRows in a root', () => {
  const allSlots = {
    event: ({ event: { title } }: { event: SchedulerEvent }) =>
      `Event ${title}`,
    allDayEvent: ({ event: { title } }: { event: SchedulerAllDayEvent }) =>
      `Day ${title}`,
    resource: ({ resource }: { resource: { title: string } }) =>
      `Resource ${resource.title}`,
    empty: () => 'Nothing at all',
  }

  it.each<
    [
      string,
      RowsProps,
      UseGhostSchedulerRowsOptions,
      Record<string, (props: never) => VNodeChild>,
    ]
  >([
    ['what is set by default', {}, {}, {}],
    ['everything', everything, { defaultExpanded: [] }, {}],
    ['every slot', everything, {}, allSlots],
    ['a month', { range: range('2027-06-01', '2027-07-01') }, {}, {}],
    ['no events', { events: [] }, {}, {}],
    ['no resources', { resources: [] }, {}, allSlots],
  ])(
    'has the same markup as GhostScheduler with %s',
    async (_, props, options, slots) => {
      const ready = mount(app(true, props, options, slots), {
        attachTo: document.body,
      })
      await nextTick()
      const expected = markup(document.body.innerHTML)
      expect(expected).toContain('data-view="rows"')
      ready.unmount()
      document.body.innerHTML = ''
      track(
        mount(app(false, props, options, slots), { attachTo: document.body }),
      )
      await nextTick()
      expect(markup(document.body.innerHTML)).toBe(expected)
      expect(part('root').dataset['view']).toBe('rows')
    },
  )

  it.each([true, false])(
    'takes over the HTML of the server without a mismatch, ready-made: %s',
    async (ready) => {
      const component = app(ready, everything)
      const container = document.createElement('div')
      container.innerHTML = await renderToString(createSSRApp(component))
      document.body.append(container)
      const first = container.querySelector('[data-part="resource-row"]')
      expect(first).not.toBeNull()
      const hydrated = createSSRApp(component)
      hydrated.mount(container)
      track(hydrated)
      await settle()
      expect(container.querySelector('[data-part="resource-row"]')).toBe(first)
      expect(shownRows()).toHaveLength(6)
      expect(console.warn).not.toHaveBeenCalled()
      expect(console.error).not.toHaveBeenCalled()
    },
  )

  it('needs a root', () => {
    expect(() => mount(GhostSchedulerRows as Component)).toThrow(
      'GhostSchedulerRows must be used inside GhostSchedulerRoot',
    )
  })

  it('shows nothing of its own without the feature, and says so', async () => {
    track(
      mount(
        () =>
          h(GhostSchedulerRoot as Component, baseProps(), () =>
            h(GhostSchedulerRows),
          ),
        { attachTo: document.body },
      ),
    )
    await settle()
    expect(parts('timeline')).toEqual([])
    expect(part('root').textContent.trim()).toBe(
      'Times in Central Time (America/Chicago).',
    )
    expect(String(vi.mocked(console.warn).mock.calls[0]?.[0])).toContain(
      'GHOST322',
    )
  })

  it('leaves the place to a view that is there first', async () => {
    track(
      mount(
        defineComponent({
          setup() {
            const features = [useGhostSchedulerRows()]
            return () =>
              h(
                GhostSchedulerRoot as Component,
                { ...baseProps(), features },
                () => [h(GhostSchedulerAgenda), h(GhostSchedulerRows)],
              )
          },
        }),
        { attachTo: document.body },
      ),
    )
    await settle()
    expect(parts('agenda')).toHaveLength(1)
    expect(parts('resource-row')).toEqual([])
    expect(part('root').dataset['view']).toBe('agenda')
    expect(String(vi.mocked(console.warn).mock.calls[0]?.[0])).toContain(
      'GHOST320',
    )
  })
})
