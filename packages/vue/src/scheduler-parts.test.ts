import { CalendarDate } from '@internationalized/date'
import { mount, type VueWrapper } from '@vue/test-utils'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  mergeProps,
  nextTick,
  ref,
  shallowReactive,
  type Component,
  type VNodeChild,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import {
  at,
  cleanUp,
  CHICAGO,
  event,
  key,
  part,
  parts,
  range,
  row,
  settle,
  track,
} from '../test-fixtures/scheduler-columns'
import { withoutVueComments } from '../test-fixtures/vue-comments'
import type {
  GhostSchedulerRootProps,
  SchedulerChange,
  SchedulerEvent,
  SchedulerExposed,
  SchedulerFeature,
  SchedulerOutcome,
  SchedulerRequest,
  SchedulerView,
  UseGhostSchedulerReturn,
} from './ghost-scheduler'
import GhostScheduler from './GhostScheduler.vue'
import GhostSchedulerAgenda from './GhostSchedulerAgenda.vue'
import GhostSchedulerDays from './GhostSchedulerDays.vue'
import GhostSchedulerEditor from './GhostSchedulerEditor.vue'
import GhostSchedulerRoot from './GhostSchedulerRoot.vue'
import GhostSchedulerTimeline from './GhostSchedulerTimeline.vue'
import { schedulerFeatures } from './scheduler-context'
import { useGhostScheduler } from './use-ghost-scheduler'

/*
 * The parts of GhostScheduler, `useGhostScheduler` and `features`
 * (docs/components/scheduler-spec.md#scheduler-0-12-parts). What a view or the
 * editor does is in the tests of GhostScheduler, which is made of these parts.
 */

interface Booking extends SchedulerEvent {
  readonly room?: string
}

type RootProps = Partial<GhostSchedulerRootProps<Booking>> &
  Record<string, unknown>
type Slots = Record<string, (props: never) => VNodeChild>

const ROOMS = [
  { id: 'north', title: 'North room' },
  { id: 'south', title: 'South room' },
]
const VIEWS = {
  timeline: GhostSchedulerTimeline,
  days: GhostSchedulerDays,
  agenda: GhostSchedulerAgenda,
} satisfies Partial<Record<SchedulerView, unknown>>
type ViewName = keyof typeof VIEWS
const viewNames = Object.keys(VIEWS) as ViewName[]

const booking = (
  id: string,
  start: string,
  end: string,
  more: Partial<Booking> = {},
): Booking => ({
  ...event(id, `2027-06-08T${start}`, `2027-06-08T${end}`),
  room: 'north',
  ...more,
})

const bookings = () => [
  booking('review', '11:00', '12:00', { room: 'south' }),
  booking('workshop', '09:00', '10:00'),
  booking('standup', '09:30', '09:45', { editable: false }),
]

const accept = () =>
  vi.fn<(request: SchedulerRequest) => SchedulerOutcome>(() => ({
    status: 'accepted',
  }))

const baseProps = (more: RootProps = {}): RootProps => ({
  'aria-label': 'Schedule',
  timeZone: CHICAGO,
  range: range('2027-06-08', '2027-06-10'),
  events: bookings(),
  requestReschedule: accept(),
  ...more,
})

/** What `GhostSchedulerRoot` with `content` shows; the props stay reactive. */
function mountRoot(content: () => VNodeChild, more: RootProps = {}) {
  const props = shallowReactive(baseProps(more))
  let exposed: SchedulerExposed | null = null
  const wrapper: VueWrapper = mount(
    {
      render: () =>
        h(
          GhostSchedulerRoot as Component,
          mergeProps(props, {
            ref: (value: unknown) => {
              exposed = value as SchedulerExposed | null
            },
          }),
          { default: content },
        ),
    },
    { attachTo: document.body },
  )
  track(wrapper)
  return {
    props,
    wrapper,
    api: () => {
      if (!exposed) throw new Error('not mounted')
      return exposed
    },
  }
}

/** A child that hands out what `useGhostScheduler` returns. */
function probe(render: () => VNodeChild = () => null) {
  let found: UseGhostSchedulerReturn<Booking> | undefined
  const component = defineComponent({
    setup() {
      found = useGhostScheduler<Booking>()
      return render
    },
  })
  return {
    component,
    scheduler: () => {
      if (!found) throw new Error('not mounted')
      return found
    },
  }
}

const markup = () =>
  withoutVueComments(document.body.innerHTML)
    // Two roots on one page get their own IDs.
    .replace(/-v-\d+(?:-\d+)*/g, '')
/** The event with the focus: the agenda focuses a button in its item. */
const focused = () =>
  document.activeElement?.closest<HTMLElement>('[data-event-id]')?.dataset[
    'eventId'
  ]
const status = () => part('status').textContent.trim()
let warn: MockInstance<typeof console.warn>
const codes = () =>
  warn.mock.calls.flatMap(
    ([first]: unknown[]) => String(first).match(/GHOST\d+/g) ?? [],
  )

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(cleanUp)

describe('GhostScheduler and the same parts', () => {
  const slots: Record<string, Slots> = {
    default: {},
    'with every slot': {
      event: ({ event: { title } }: { event: Booking }) => `Event ${title}`,
      allDayEvent: ({ event: { title } }: { event: Booking }) => `Day ${title}`,
      resource: ({ resource }: { resource: { title: string } }) =>
        `Resource ${resource.title}`,
      emptyDay: () => 'Nothing that day',
      empty: () => 'Nothing at all',
    },
  }
  const data: Record<string, RootProps> = {
    'what is set by default': {},
    everything: {
      class: 'mine',
      style: 'color: red',
      id: 'plan',
      resources: ROOMS,
      eventResource: ({ room }: Booking) => room,
      resizable: true,
      reassignable: true,
      defaultSelectedEvents: ['review'],
      selectionMode: 'multiple',
      selectedInterval: {
        start: at('2027-06-08T13:00'),
        end: at('2027-06-08T14:00'),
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
      eventAttrs: ({ id }: Booking) => ({ 'data-booking': id }),
      startCreate: () => undefined,
      now: at('2027-06-08T10:00'),
      headingLevel: 4,
    },
    'no events': { events: [] },
  }

  describe.each(viewNames)('%s', (view) => {
    describe.each(Object.keys(data))('with %s', (name) => {
      it.each(Object.keys(slots))('has the same markup, slots: %s', (kind) => {
        const own = Object.fromEntries(
          Object.entries(slots[kind] ?? {}).filter(
            // Only the timeline has headings for resources, for example.
            ([slot]) =>
              !(
                (slot === 'resource' && view !== 'timeline') ||
                (slot === 'emptyDay' && view !== 'agenda')
              ),
          ),
        )
        const ready = mount(GhostScheduler as Component, {
          props: { ...baseProps(data[name]), view },
          slots: slots[kind] ?? {},
          attachTo: document.body,
        })
        const expected = markup()
        ready.unmount()
        document.body.innerHTML = ''

        mountRoot(
          () => [
            h(VIEWS[view] as Component, null, own),
            h(GhostSchedulerEditor),
          ],
          data[name],
        )
        return nextTick().then(() => {
          expect(expected).toContain(`data-view="${view}"`)
          // Written by another component, so in another place.
          const withoutView = (html: string) =>
            html.replace(` data-view="${view}"`, '')
          expect(withoutView(markup())).toBe(withoutView(expected))
          expect(part('root').dataset['view']).toBe(view)
        })
      })
    })

    it('has the same editor', async () => {
      const more: RootProps = { resizable: true, resources: ROOMS }
      more.eventResource = ({ room }: Booking) => room
      more.reassignable = true
      const ready = mount(GhostScheduler as Component, {
        props: { ...baseProps(more), view },
        attachTo: document.body,
      })
      ;(ready.vm as unknown as SchedulerExposed).openReschedule('workshop')
      await settle()
      const expected = markup()
      expect(expected).toContain('role="dialog"')
      ready.unmount()
      document.body.innerHTML = ''

      const { api } = mountRoot(
        () => [h(VIEWS[view] as Component), h(GhostSchedulerEditor)],
        more,
      )
      api().openReschedule('workshop')
      await settle()
      const withoutView = (html: string) =>
        html.replace(` data-view="${view}"`, '')
      expect(withoutView(markup())).toBe(withoutView(expected))
    })
  })

  it('has the defaults of the root', () => {
    type Declared = Record<string, { default?: unknown }>
    const defaultsOf = (component: unknown, without: readonly string[] = []) =>
      Object.fromEntries(
        Object.entries((component as { props: Declared }).props)
          .filter(([name]) => !without.includes(name))
          .map(([name, { default: value }]) => [
            name,
            typeof value === 'function' ? (value as () => unknown)() : value,
          ]),
      )
    expect(defaultsOf(GhostScheduler, ['view'])).toEqual(
      defaultsOf(GhostSchedulerRoot),
    )
  })

  it('takes content of the application anywhere in the root', async () => {
    const { component, scheduler } = probe(() => h('p', 'Two rooms'))
    mountRoot(() => [
      h('header', [h(component)]),
      h('main', [h('div', { class: 'scroller' }, [h(GhostSchedulerAgenda)])]),
      h('footer', [h(GhostSchedulerEditor)]),
    ])
    await nextTick()
    expect(part('root').textContent).toContain('Two rooms')
    expect(parts('item')).toHaveLength(3)
    scheduler().openReschedule('workshop')
    await settle()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
  })

  it.each([
    ['GhostSchedulerTimeline', GhostSchedulerTimeline],
    ['GhostSchedulerDays', GhostSchedulerDays],
    ['GhostSchedulerAgenda', GhostSchedulerAgenda],
    ['GhostSchedulerEditor', GhostSchedulerEditor],
    ['useGhostScheduler()', probe().component],
  ])('says that %s needs a root', (name, component) => {
    expect(() => mount(component as Component)).toThrow(
      `${name} must be used inside GhostSchedulerRoot`,
    )
  })

  it('puts the attributes of a view on its surface, over those of the root', () => {
    mountRoot(
      () =>
        h(GhostSchedulerAgenda as Component, {
          'aria-label': 'Bookings',
          class: 'list',
        }),
      { 'data-test': 'plan' },
    )
    const agenda = part('agenda')
    expect(agenda.getAttribute('aria-label')).toBe('Bookings')
    expect(agenda.className).toBe('list')
    expect(agenda.dataset['test']).toBe('plan')
    expect(codes()).toEqual([])
  })
})

describe('hydration', () => {
  it.each(viewNames)('takes over %s alone without a mismatch', async (view) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const app = {
      render: () =>
        h(GhostSchedulerRoot as Component, baseProps(), () => [
          h(VIEWS[view] as Component),
          h(GhostSchedulerEditor),
        ]),
    }
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createSSRApp(app))
    document.body.append(container)
    const first = container.querySelector('[data-part="root"]')
    const hydrated = createSSRApp(app)
    hydrated.mount(container)
    track(hydrated)
    await settle()
    expect(container.querySelector('[data-part="root"]')).toBe(first)
    expect(part('root').dataset['view']).toBe(view)
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })
})

describe('views in one root', () => {
  it('shows only the first of two and warns', async () => {
    mountRoot(() => [
      h(GhostSchedulerAgenda),
      h(GhostSchedulerTimeline),
      h(GhostSchedulerEditor),
    ])
    await settle()
    expect(parts('agenda')).toHaveLength(1)
    expect(parts('timeline')).toHaveLength(0)
    expect(codes()).toEqual(['GHOST320'])
    expect(part('root').dataset['view']).toBe('agenda')
  })

  it('shows the second when the first goes away', async () => {
    const first = ref(true)
    mountRoot(() => [
      first.value ? h(GhostSchedulerAgenda) : null,
      h(GhostSchedulerTimeline),
    ])
    first.value = false
    await settle()
    expect(parts('agenda')).toHaveLength(0)
    expect(parts('row')).toHaveLength(3)
    expect(part('root').dataset['view']).toBe('timeline')
  })

  it('does not warn when one replaces the other, and keeps the focus on the event', async () => {
    const view = ref<ViewName>('timeline')
    mountRoot(() => h(VIEWS[view.value] as Component, { key: view.value }))
    row('workshop').focus()
    for (const next of ['days', 'agenda', 'timeline'] as const) {
      view.value = next
      await settle()
      expect(focused()).toBe('workshop')
      expect(part('root').dataset['view']).toBe(next)
    }
    expect(codes()).toEqual([])
  })

  it('keeps the focus for a view that comes later', async () => {
    const view = ref<ViewName | null>('timeline')
    mountRoot(() => (view.value ? h(VIEWS[view.value] as Component) : null))
    row('workshop').focus()
    view.value = null
    await settle()
    expect(document.activeElement).toBe(document.body)
    expect(part('root').dataset['view']).toBeUndefined()
    view.value = 'agenda'
    await settle()
    expect(focused()).toBe('workshop')
  })

  it('leaves the focus where somebody put it while there was no view', async () => {
    const view = ref<ViewName | null>('timeline')
    mountRoot(() => [
      h('button', { id: 'other' }, 'Other'),
      view.value ? h(VIEWS[view.value] as Component) : null,
    ])
    row('workshop').focus()
    view.value = null
    await settle()
    document.getElementById('other')?.focus()
    view.value = 'agenda'
    await settle()
    expect(document.activeElement?.id).toBe('other')
  })

  it('keeps the scroll position from the timeline to the days', async () => {
    const view = ref<ViewName>('timeline')
    mountRoot(() => h(VIEWS[view.value] as Component))
    part('timeline').scrollTop = 120
    view.value = 'days'
    await settle()
    expect(part('timeline').scrollTop).toBe(120)
  })
})

describe('an own editor', () => {
  it('has its event in `editing`, and gives the focus back', async () => {
    const { component, scheduler } = probe()
    const { props } = mountRoot(() => [h(GhostSchedulerTimeline), h(component)])
    const { editing, closeEditor, request } = scheduler()
    expect(editing.value).toBeNull()
    row('workshop').focus()
    key('Enter')
    await settle()
    expect(editing.value).toBe('workshop')
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    ;(document.activeElement as HTMLElement).blur()
    const outcome = await request('workshop', {
      start: at('2027-06-08T14:00'),
    })
    expect(outcome).toEqual({ status: 'accepted' })
    // The application decides when its editor is done.
    expect(editing.value).toBe('workshop')
    expect(props.requestReschedule).toHaveBeenCalledOnce()
    closeEditor()
    await settle()
    expect(editing.value).toBeNull()
    expect(focused()).toBe('workshop')
    expect(codes()).not.toContain('GHOST321')
  })

  it.each(['the event goes away', 'the event becomes read-only'])(
    'ends when %s, and says so',
    async (why) => {
      const { component, scheduler } = probe()
      const { props } = mountRoot(() => [
        h(GhostSchedulerTimeline),
        h(component),
      ])
      const { editing, openReschedule } = scheduler()
      expect(openReschedule('standup')).toBe(false)
      expect(openReschedule('workshop')).toBe(true)
      await settle()
      const gone = why === 'the event goes away'
      props.events = bookings().flatMap((entry) =>
        entry.id !== 'workshop'
          ? [entry]
          : gone
            ? []
            : [{ ...entry, editable: false }],
      )
      await settle()
      expect(editing.value).toBeNull()
      expect(status()).toContain('Workshop')
      expect(focused()).toBe(gone ? 'standup' : 'workshop')
    },
  )

  it('warns when nothing can edit', async () => {
    const { api } = mountRoot(() => h(GhostSchedulerTimeline))
    await settle()
    expect(codes()).toEqual([])
    expect(api().openReschedule('workshop')).toBe(true)
    await settle()
    expect(codes()).toEqual(['GHOST321'])
  })

  it('does not warn with the built-in editor', async () => {
    const { api } = mountRoot(() => [
      h(GhostSchedulerTimeline),
      h(GhostSchedulerEditor),
    ])
    api().openReschedule('workshop')
    await settle()
    expect(codes()).toEqual([])
  })

  it('opens the built-in editor that comes later, and closes with it', async () => {
    const shown = ref(false)
    const { component, scheduler } = probe()
    mountRoot(() => [
      h(GhostSchedulerTimeline),
      h(component),
      shown.value ? h(GhostSchedulerEditor) : null,
    ])
    const { editing, openReschedule } = scheduler()
    openReschedule('workshop')
    await settle()
    shown.value = true
    await settle()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    shown.value = false
    await settle()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(editing.value).toBeNull()
    expect(focused()).toBe('workshop')
  })
})

describe('request', () => {
  const answers: [
    string,
    SchedulerChange,
    RootProps,
    Partial<Record<'start' | 'end' | 'resource', unknown>> | null,
  ][] = [
    [
      'a start keeps the length',
      { start: at('2027-06-08T14:00') },
      {},
      { start: '14:00', end: '15:00' },
    ],
    [
      'start and end of the same length',
      { start: at('2027-06-08T14:00'), end: at('2027-06-08T15:00') },
      {},
      { start: '14:00', end: '15:00' },
    ],
    ['an end is not allowed', { end: at('2027-06-08T11:00') }, {}, null],
    [
      'an end with `resizable`',
      { end: at('2027-06-08T11:00') },
      { resizable: true },
      { start: '09:00', end: '11:00' },
    ],
    [
      'an end that `resizable` refuses for this event',
      { end: at('2027-06-08T11:00') },
      { resizable: ({ id }: Booking) => id !== 'workshop' },
      null,
    ],
    [
      'an end before the start',
      { end: at('2027-06-08T08:00') },
      { resizable: true },
      null,
    ],
    ['nothing', {}, {}, null],
    ['the times that it has', { start: at('2027-06-08T09:00') }, {}, null],
    [
      'another resource is not allowed',
      { resourceId: 'south' },
      { resources: ROOMS, eventResource: ({ room }: Booking) => room },
      null,
    ],
    [
      'another resource',
      { resourceId: 'south' },
      {
        resources: ROOMS,
        eventResource: ({ room }: Booking) => room,
        reassignable: true,
      },
      {
        start: '09:00',
        end: '10:00',
        resource: { original: 'north', proposed: 'south' },
      },
    ],
    [
      'an unknown resource',
      { resourceId: 'west' },
      {
        resources: ROOMS,
        eventResource: ({ room }: Booking) => room,
        reassignable: true,
      },
      null,
    ],
    [
      'a resource without resources',
      { resourceId: 'south' },
      { reassignable: true },
      null,
    ],
    [
      'an event without `requestReschedule`',
      { start: at('2027-06-08T14:00') },
      { requestReschedule: undefined },
      null,
    ],
  ]

  it.each(answers)('%s', async (_, change, more, expected) => {
    const { api, props } = mountRoot(() => h(GhostSchedulerTimeline), more)
    const outcome = await api().request('workshop', change)
    const callback = props.requestReschedule as
      ReturnType<typeof accept> | undefined
    if (!expected) {
      expect(outcome).toEqual({ status: 'canceled' })
      expect(callback?.mock.calls ?? []).toHaveLength(0)
      return
    }
    expect(outcome).toEqual({ status: 'accepted' })
    const [request] = callback?.mock.calls[0] ?? []
    expect({
      start: request?.proposed.start.toString().slice(11, 16),
      end: request?.proposed.end.toString().slice(11, 16),
      ...(request?.resource && { resource: request.resource }),
    }).toEqual(expected)
  })

  it.each(['gone', 'standup'])(
    'calls nothing for an event that is gone or read-only: %s',
    async (id) => {
      const { api, props } = mountRoot(() => h(GhostSchedulerTimeline))
      await expect(
        api().request(id, { start: at('2027-06-08T14:00') }),
      ).resolves.toEqual({ status: 'canceled' })
      expect(props.requestReschedule).not.toHaveBeenCalled()
    },
  )

  it('calls nothing while the event is pending, and shows that it is', async () => {
    let answer: (outcome: SchedulerOutcome) => void = () => undefined
    const requestReschedule = vi.fn(
      () =>
        new Promise<SchedulerOutcome>((resolve) => {
          answer = resolve
        }),
    )
    const { component, scheduler } = probe()
    mountRoot(() => [h(GhostSchedulerTimeline), h(component)], {
      requestReschedule,
    })
    const { isPending, request } = scheduler()
    const change = { start: at('2027-06-08T14:00') }
    const first = request('workshop', change)
    await settle()
    expect(isPending('workshop')).toBe(true)
    expect(row('workshop').hasAttribute('data-pending')).toBe(true)
    await expect(request('workshop', change)).resolves.toEqual({
      status: 'canceled',
    })
    expect(requestReschedule).toHaveBeenCalledOnce()
    answer({ status: 'rejected', message: 'The room is taken.' })
    await expect(first).resolves.toEqual({
      status: 'rejected',
      message: 'The room is taken.',
    })
    await settle()
    expect(isPending('workshop')).toBe(false)
    expect(status()).toBe('The room is taken.')
    expect(row('workshop').textContent).toContain('The room is taken.')
  })

  it('announces the move with the times of the record', async () => {
    const { api, props } = mountRoot(() => h(GhostSchedulerTimeline))
    props.requestReschedule = ({ proposed }: SchedulerRequest) => {
      props.events = bookings().map((entry) =>
        entry.id === 'workshop' ? { ...entry, ...proposed } : entry,
      )
      return { status: 'accepted' }
    }
    await settle()
    await api().request('workshop', { start: at('2027-06-08T14:00') })
    await settle()
    expect(status()).toContain('Workshop')
    expect(status()).toContain('2:00 PM')
  })

  it('gives a rejection for a callback that throws', async () => {
    const { api } = mountRoot(() => h(GhostSchedulerTimeline), {
      requestReschedule: () => {
        throw new Error('offline')
      },
    })
    const outcome = await api().request('workshop', {
      start: at('2027-06-08T14:00'),
    })
    expect(outcome.status).toBe('rejected')
    expect(codes()).toContain('GHOST106')
  })

  it('is the same request as the one of the built-in editor', async () => {
    const requestReschedule = accept()
    const ready = mount(GhostScheduler as Component, {
      props: baseProps({ requestReschedule }),
      attachTo: document.body,
    })
    track(ready)
    const api = ready.vm as unknown as SchedulerExposed
    api.openReschedule('workshop')
    await settle()
    const field = document.querySelector<HTMLInputElement>(
      '[data-scheduler-part="time-field"] input',
    )
    if (!field) throw new Error('no field for the start')
    field.value = '2:00 PM'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    field.dispatchEvent(new Event('change', { bubbles: true }))
    await settle()
    document.querySelector<HTMLElement>('[data-scheduler-part="save"]')?.click()
    await settle()
    await api.request('workshop', { start: at('2027-06-08T14:00') })
    expect(requestReschedule).toHaveBeenCalledTimes(2)
    const [[typed], [asked]] = requestReschedule.mock.calls as [
      [SchedulerRequest],
      [SchedulerRequest],
    ]
    expect(asked).toEqual(typed)
  })
})

describe('useGhostScheduler', () => {
  it('has the shown events in time order, also when the view has another one', () => {
    const { component, scheduler } = probe()
    mountRoot(() => [h(GhostSchedulerTimeline), h(component)], {
      events: [
        ...bookings(),
        booking('early', '00:00', '01:00', {
          start: at('2027-06-01T00:00'),
          end: at('2027-06-01T01:00'),
        }),
        booking('lunch', '12:30', '13:00'),
      ],
      resources: ROOMS,
      eventResource: ({ room }: Booking) => room,
    })
    const order = scheduler().events.value.map(({ id }) => id)
    expect(order).toEqual(['workshop', 'standup', 'review', 'lunch'])
    // By column, and then by time.
    expect(parts('row').map(({ dataset }) => dataset['eventId'])).toEqual([
      'workshop',
      'standup',
      'lunch',
      'review',
    ])
  })

  it('has a format that follows the locale after it was taken apart', async () => {
    const { component, scheduler } = probe()
    const { props } = mountRoot(() => [h(GhostSchedulerAgenda), h(component)])
    const {
      format: { time },
    } = scheduler()
    expect(time(at('2027-06-08T14:00'))).toBe('2:00 PM')
    props.locale = 'en-GB'
    await settle()
    expect(time(at('2027-06-08T14:00'))).toBe('14:00')
  })

  it('focuses an event and announces', async () => {
    const { component, scheduler } = probe()
    mountRoot(() => [h(GhostSchedulerAgenda), h(component)])
    const { announce, focusEvent } = scheduler()
    expect(focusEvent('review')).toBe(true)
    expect(focused()).toBe('review')
    expect(focusEvent('gone')).toBe(false)
    announce('Saved.')
    await settle()
    expect(status()).toBe('Saved.')
  })
})

describe('features', () => {
  it('sets each feature up once, in the setup of the root', async () => {
    const setup = vi.fn(() => ({}))
    const feature = schedulerFeatures.create('useIt', {}, setup)
    const { props } = mountRoot(() => h(GhostSchedulerAgenda), {
      features: [feature],
    })
    expect(setup).toHaveBeenCalledOnce()
    props.features = []
    await settle()
    expect(setup).toHaveBeenCalledOnce()
  })

  it('reaches the root through GhostScheduler', () => {
    const setup = vi.fn(() => ({}))
    const feature: SchedulerFeature = schedulerFeatures.create(
      'useIt',
      {},
      setup,
    )
    track(
      mount(GhostScheduler as Component, {
        props: baseProps({ features: [feature] }),
        attachTo: document.body,
      }),
    )
    expect(setup).toHaveBeenCalledOnce()
  })
})

describe('the slot `resource`', () => {
  it('is the heading of a column, with the resource', () => {
    const resource = vi.fn(
      ({ resource: { title } }: { resource: { title: string } }) =>
        `${title} (12 seats)`,
    )
    mountRoot(
      () => h(GhostSchedulerTimeline as Component, null, { resource }),
      {
        resources: ROOMS,
        eventResource: ({ room }: Booking) => room,
      },
    )
    expect(
      parts('column-heading').map(({ textContent }) => textContent.trim()),
    ).toEqual(['North room (12 seats)', 'South room (12 seats)'])
    expect(resource).toHaveBeenCalledWith({
      resource: ROOMS[0],
      level: 1,
      expanded: undefined,
    })
  })
})
