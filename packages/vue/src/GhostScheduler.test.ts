import type {
  SchedulerEvent,
  SchedulerInterval,
  SchedulerOutcome,
  SchedulerRequest,
} from '@ghostvue/core/scheduler'
import {
  parseZonedDateTime,
  Time,
  toCalendarDate,
  toTimeZone,
  type ZonedDateTime,
} from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  shallowReactive,
  shallowRef,
  type ShallowRef,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import {
  sameResource,
  twoResourceEvents,
  twoResourceRange,
  type ResourceEvent,
} from '../test-fixtures/scheduler'
import GhostScheduler from './GhostScheduler.vue'
import type {
  SchedulerExposed,
  SchedulerMessages,
  SchedulerSelectionMode,
  SchedulerShadedInterval,
  SchedulerSnapMinutes,
  SchedulerView,
} from './ghost-scheduler'

const instantOf = (value: ZonedDateTime) => value.toDate().getTime()

/** The value, or a thrown error naming what is missing. */
function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('missing value')
  return value
}

/*
 * GhostScheduler component behavior (docs/components/scheduler-spec.md,
 * "Test plan", Vue component tests) on the worked day, spring and fall
 * fixtures.
 */

const CHICAGO = 'America/Chicago'
const zoned = (value: string) => parseZonedDateTime(value)
const chicago = (local: string, offset: string) =>
  zoned(`${local}${offset}[${CHICAGO}]`)
const june8 = (time: string) => chicago(`2027-06-08T${time}`, '-05:00')
const DAY: SchedulerInterval = {
  start: june8('00:00'),
  end: chicago('2027-06-09T00:00', '-05:00'),
}
const SPRING: SchedulerInterval = {
  start: chicago('2027-03-14T00:00', '-06:00'),
  end: chicago('2027-03-15T00:00', '-05:00'),
}
const FALL: SchedulerInterval = {
  start: chicago('2027-11-07T00:00', '-05:00'),
  end: chicago('2027-11-08T00:00', '-06:00'),
}

interface Appointment extends SchedulerEvent {
  readonly room?: string
}

const dayFixture = (): Appointment[] => [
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
  { id: 'lunch', title: 'Lunch', start: june8('12:00'), end: june8('13:00') },
  {
    id: 'call',
    title: 'Planning call',
    start: zoned('2027-06-08T19:00+00:00[UTC]'),
    end: zoned('2027-06-08T19:45+00:00[UTC]'),
    editable: true,
  },
]

interface Deferred {
  request: SchedulerRequest
  resolve: (outcome: unknown) => void
  reject: (error: unknown) => void
}

interface HarnessOptions {
  events?: Appointment[]
  range?: SchedulerInterval
  timeZone?: string
  view?: SchedulerView
  requestReschedule?:
    | ((
        request: SchedulerRequest,
      ) => SchedulerOutcome | PromiseLike<SchedulerOutcome>)
    | null
  selectedEvents?: string[]
  selectionMode?: SchedulerSelectionMode
  selectedInterval?: SchedulerInterval
  resizable?: Resizable
  snapMinutes?: SchedulerSnapMinutes
  now?: ZonedDateTime
  locale?: string
  messages?: Partial<SchedulerMessages>
  parseTime?: (text: string) => Time | undefined
  formatTime?: (time: Time) => string
  attrs?: Record<string, unknown>
  slots?: Record<string, (props: never) => unknown>
}

type Resizable = boolean | ((event: Appointment) => boolean)

interface Harness {
  wrapper: VueWrapper
  resizable: ShallowRef<Resizable | undefined>
  events: ShallowRef<readonly Appointment[]>
  view: ShallowRef<SchedulerView>
  timeZone: ShallowRef<string>
  range: ShallowRef<SchedulerInterval>
  snap: ShallowRef<SchedulerSnapMinutes | undefined>
  selected: ShallowRef<string[] | undefined>
  bound: ShallowRef<boolean>
  deferred: Deferred[]
  requestReschedule: ReturnType<typeof vi.fn>
  updates: string[][]
  scheduler: () => SchedulerExposed
}

const mounted: VueWrapper[] = []

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountScheduler(options: HarnessOptions = {}): Harness {
  const events = shallowRef<readonly Appointment[]>(
    options.events ?? dayFixture(),
  )
  const view = shallowRef<SchedulerView>(options.view ?? 'timeline')
  const timeZone = shallowRef(options.timeZone ?? CHICAGO)
  const range = shallowRef(options.range ?? DAY)
  const snap = shallowRef(options.snapMinutes)
  const resizable = shallowRef<Resizable | undefined>(options.resizable)
  const selected = shallowRef<string[] | undefined>(options.selectedEvents)
  const bound = shallowRef(options.requestReschedule !== null)
  const deferred: Deferred[] = []
  const updates: string[][] = []
  const requestReschedule = vi.fn(
    options.requestReschedule ??
      ((request: SchedulerRequest) =>
        new Promise<SchedulerOutcome>((resolve, reject) => {
          deferred.push({
            request,
            resolve: resolve as (outcome: unknown) => void,
            reject,
          })
        })),
  )
  const ref = shallowRef<SchedulerExposed | null>(null)
  const Host = defineComponent({
    setup() {
      return () =>
        h('div', [
          h('h2', { id: 'schedule-heading' }, 'Schedule'),
          h(
            GhostScheduler<Appointment>,
            {
              ref: (value: unknown) => {
                ref.value = value as SchedulerExposed | null
              },
              'aria-labelledby': 'schedule-heading',
              events: events.value,
              timeZone: timeZone.value,
              range: range.value,
              view: view.value,
              requestReschedule: bound.value ? requestReschedule : undefined,
              selectedEvents: selected.value,
              ...(options.selectionMode
                ? { selectionMode: options.selectionMode }
                : {}),
              selectedInterval: options.selectedInterval,
              ...(snap.value ? { snapMinutes: snap.value } : {}),
              ...(resizable.value === undefined
                ? {}
                : { resizable: resizable.value }),
              now: options.now,
              ...(options.locale ? { locale: options.locale } : {}),
              messages: options.messages,
              parseTime: options.parseTime,
              formatTime: options.formatTime,
              'onUpdate:selectedEvents': (next: string[]) => {
                updates.push(next)
                selected.value = next
              },
              ...options.attrs,
            },
            options.slots,
          ),
        ])
    },
  })
  const wrapper = mount(Host, { attachTo: document.body })
  mounted.push(wrapper)
  return {
    wrapper,
    resizable,
    events,
    view,
    timeZone,
    range,
    snap,
    selected,
    bound,
    deferred,
    requestReschedule,
    updates,
    scheduler: () => {
      if (!ref.value) throw new Error('scheduler not mounted')
      return ref.value
    },
  }
}

async function settle(): Promise<void> {
  await flushPromises()
  await nextTick()
  await nextTick()
  await flushPromises()
}

const q = (selector: string, root: ParentNode = document) =>
  root.querySelector<HTMLElement>(selector)
const qa = (selector: string, root: ParentNode = document) => [
  ...root.querySelectorAll<HTMLElement>(selector),
]
const row = (id: string) => q(`[data-part="row"][data-event-id="${id}"]`)
const item = (id: string) => q(`[data-part="item"][data-event-id="${id}"]`)
const rootStatus = () =>
  q('[data-ghost-scheduler] > [data-part="status"]')?.textContent.trim() ?? ''
const editor = () => q('[data-scheduler-part="editor"]')
const editorStatus = () =>
  q('[data-part="status"]', editor() ?? document)?.textContent.trim() ?? ''
const dateInput = () =>
  document.querySelector<HTMLInputElement>(
    '[data-scheduler-part="date-field"] input:not([type="hidden"])',
  )
const timeInput = () =>
  document.querySelector<HTMLInputElement>(
    '[data-scheduler-part="time-field"] input',
  )
const saveButton = () => q('[data-scheduler-part="save"]')
const cancelButton = () => q('[data-scheduler-part="cancel"]')

function key(
  target: HTMLElement,
  keyName: string,
  init: KeyboardEventInit = {},
): void {
  target.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: keyName,
      bubbles: true,
      cancelable: true,
      ...init,
    }),
  )
}

async function openEditor(id: string): Promise<void> {
  const target = row(id)
  if (!target) throw new Error(`no row ${id}`)
  target.focus()
  key(target, 'Enter')
  await settle()
}

/** The two-telescope fixture, with the given scheduler props. */
function mountResources(
  props: Record<string, unknown>,
  options: HarnessOptions = {},
): Harness {
  return mountScheduler({
    events: twoResourceEvents(),
    range: twoResourceRange,
    ...options,
    attrs: props,
  })
}

const resourceIds = ['n1', 's1', 'n2', 's2']
const lanesOf = (id: string) => {
  const style = must(row(id)).style
  return [
    style.getPropertyValue('--ghost-scheduler-lane'),
    style.getPropertyValue('--ghost-scheduler-lanes'),
  ].join(' / ')
}
const overlapsOf = (id: string) =>
  q('[data-part="overlaps"]', must(row(id) ?? item(id)))?.textContent.trim()
const overlappingIds = () =>
  qa('[data-overlapping]').map((element) => element.dataset['eventId'])

async function typeTime(text: string): Promise<void> {
  const input = timeInput()
  if (!input) throw new Error('no time input')
  input.focus()
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  input.dispatchEvent(new FocusEvent('blur'))
  input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  await settle()
}

async function typeDate(text: string): Promise<void> {
  const input = dateInput()
  if (!input) throw new Error('no date input')
  input.focus()
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  input.dispatchEvent(new FocusEvent('blur'))
  await settle()
}

async function save(): Promise<void> {
  const form = saveButton()?.closest('form')
  if (!form) throw new Error('no editor form')
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  await settle()
}

describe('GhostScheduler', () => {
  describe('timeline rendering', () => {
    it('renders the day fixture as a named grid with described rows', () => {
      mountScheduler()
      const grid = q('[role="grid"]')
      expect(grid?.getAttribute('aria-labelledby')).toBe('schedule-heading')
      const zone = q('[data-part="time-zone"]')
      expect(zone?.textContent.trim()).toBe(
        'Times in Central Time (America/Chicago).',
      )
      expect(grid?.getAttribute('aria-describedby')).toBe(zone?.id)
      expect(
        qa('[role="columnheader"]').map((cell) => cell.textContent),
      ).toEqual(['Event', 'Time', 'Overlaps'])
      const rows = qa('[data-part="row"][data-event-id]')
      expect(rows.map((element) => element.dataset['eventId'])).toEqual([
        'workshop',
        'standup',
        'review',
        'lunch',
        'call',
      ])
      expect(rows.map((element) => element.getAttribute('tabindex'))).toEqual([
        '0',
        '-1',
        '-1',
        '-1',
        '-1',
      ])
      expect(q('[role="grid"]')?.getAttribute('aria-rowcount')).toBe('6')
      expect(
        rows.map((element) => element.getAttribute('aria-rowindex')),
      ).toEqual(['2', '3', '4', '5', '6'])
      expect(rows[0]?.hasAttribute('aria-selected')).toBe(false)

      const workshop = must(row('workshop'))
      expect(q('[data-part="time"]', workshop)?.textContent).toContain(
        '9:00 AM to 10:00 AM, 1 hour',
      )
      expect(q('[data-part="overlaps"]', workshop)?.textContent.trim()).toBe(
        'Overlaps Standup',
      )
      expect(workshop.style.getPropertyValue('--ghost-scheduler-offset')).toBe(
        '540',
      )
      expect(workshop.style.getPropertyValue('--ghost-scheduler-length')).toBe(
        '60',
      )
      expect(workshop.style.getPropertyValue('--ghost-scheduler-lane')).toBe(
        '0',
      )
      expect(workshop.style.getPropertyValue('--ghost-scheduler-lanes')).toBe(
        '2',
      )
      expect(
        row('standup')?.style.getPropertyValue('--ghost-scheduler-lane'),
      ).toBe('1')
      expect(workshop.hasAttribute('data-overlapping')).toBe(true)
      expect(workshop.hasAttribute('data-editable')).toBe(true)
      // The name is the title and the time; the description holds overlaps.
      const labelled = (workshop.getAttribute('aria-labelledby') ?? '').split(
        ' ',
      )
      expect(
        labelled.map((id) => document.getElementById(id)?.textContent.trim()),
      ).toEqual(['Workshop', '9:00 AM to 10:00 AM, 1 hour'])
      expect(
        q('[data-part="reschedule-button"]', workshop)
          ?.textContent.replace(/\s+/g, ' ')
          .trim(),
      ).toBe('Reschedule Workshop')
      expect(
        q('[data-part="reschedule-button"]', workshop)?.getAttribute(
          'tabindex',
        ),
      ).toBe('-1')

      const lunch = must(row('lunch'))
      expect(lunch.hasAttribute('data-editable')).toBe(false)
      expect(q('[data-part="reschedule-button"]', lunch)).toBeNull()
      expect(
        q('[data-part="time"]', lunch)?.getAttribute('aria-readonly'),
      ).toBe('true')
      // Supplied in UTC, shown at 2:00 PM Chicago time.
      expect(q('[data-part="time"]', must(row('call')))?.textContent).toContain(
        '2:00 PM to 2:45 PM, 45 minutes',
      )
      expect(qa('[data-part="hour"]')).toHaveLength(24)
      expect(q('[data-part="axis"]')?.getAttribute('aria-hidden')).toBe('true')
    })

    it('renders the fall day with both repeated hours and the clock change', () => {
      mountScheduler({
        range: FALL,
        events: [
          {
            id: 'backup',
            title: 'Backup',
            start: chicago('2027-11-07T00:30', '-05:00'),
            end: chicago('2027-11-07T01:30', '-05:00'),
            editable: true,
          },
        ],
      })
      expect(
        q('[data-part="time-zone"]')?.textContent.replace(/\s+/g, ' ').trim(),
      ).toBe(
        'Times in Central Time (America/Chicago). Clocks go back 1 hour at 2:00 AM on Sunday, November 7 (UTC-5 to UTC-6).',
      )
      const hours = qa('[data-part="hour"]')
      expect(hours.slice(0, 4).map((hour) => hour.textContent)).toEqual([
        '12:00 AM',
        '1:00 AM (UTC-5, first)',
        '1:00 AM (UTC-6, second)',
        '2:00 AM',
      ])
      expect(hours[1]?.hasAttribute('data-repeated')).toBe(true)
      expect(hours[3]?.hasAttribute('data-repeated')).toBe(false)
      const change = q('[data-part="clock-change"]')
      expect(change?.dataset['direction']).toBe('back')
      expect(change?.style.getPropertyValue('--ghost-scheduler-offset')).toBe(
        '120',
      )
      expect(
        q('[data-part="time"]', must(row('backup')))?.textContent,
      ).toContain('12:30 AM to 1:30 AM (UTC-5, first), 1 hour')
      expect(
        q('[role="grid"]')?.style.getPropertyValue(
          '--ghost-scheduler-range-minutes',
        ),
      ).toBe('1500')
    })

    it('describes the selected interval and the current time', () => {
      mountScheduler({
        selectedInterval: { start: june8('09:00'), end: june8('10:00') },
        now: june8('10:33'),
      })
      expect(
        q('[data-part="time-zone"]')?.textContent.replace(/\s+/g, ' ').trim(),
      ).toBe(
        'Times in Central Time (America/Chicago). Selected time: 9:00 AM to 10:00 AM. Now 10:33 AM.',
      )
      expect(
        q('[data-part="selected-interval"]')?.style.getPropertyValue(
          '--ghost-scheduler-length',
        ),
      ).toBe('60')
      expect(
        q('[data-part="now"]')?.style.getPropertyValue(
          '--ghost-scheduler-offset',
        ),
      ).toBe(String(10 * 60 + 33))
    })

    it('omits the current time outside the range', () => {
      mountScheduler({ now: chicago('2027-06-10T10:00', '-05:00') })
      expect(q('[data-part="now"]')).toBeNull()
      expect(q('[data-part="time-zone"]')?.textContent).not.toContain('Now')
    })

    it('makes the empty grid the Tab stop, described by the empty slot', () => {
      mountScheduler({
        events: [],
        slots: { empty: () => 'Nothing scheduled.' },
      })
      const grid = must(q('[role="grid"]'))
      expect(grid.getAttribute('tabindex')).toBe('0')
      // The header and the empty-state row.
      expect(grid.getAttribute('aria-rowcount')).toBe('2')
      expect(
        qa('[role="row"]', grid).map((element) =>
          element.getAttribute('aria-rowindex'),
        ),
      ).toEqual(['1', '2'])
      const described = (grid.getAttribute('aria-describedby') ?? '').split(' ')
      expect(
        described.map((id) => document.getElementById(id)?.textContent.trim()),
      ).toContain('Nothing scheduled.')
    })

    it('keeps vertical positions when the display zone changes', async () => {
      const harness = mountScheduler()
      const before = qa('[data-part="row"][data-event-id]').map((element) =>
        element.style.getPropertyValue('--ghost-scheduler-offset'),
      )
      harness.timeZone.value = 'Europe/Berlin'
      await settle()
      const after = qa('[data-part="row"][data-event-id]').map((element) =>
        element.style.getPropertyValue('--ghost-scheduler-offset'),
      )
      expect(after).toEqual(before)
      // In Berlin the range spans two local dates, so times carry their dates.
      expect(
        q('[data-part="time"]', must(row('workshop')))?.textContent,
      ).toMatch(/June 8.*4:00 PM to .*June 8.*5:00 PM/)
      expect(q('[data-part="time-zone"]')?.textContent).toContain(
        '(Europe/Berlin)',
      )
    })
  })

  describe('agenda rendering', () => {
    it('groups events under headed days with native buttons', () => {
      mountScheduler({
        view: 'agenda',
        selectedEvents: [],
        attrs: { 'aria-labelledby': undefined, 'aria-label': 'Agenda' },
      })
      const region = must(q('[role="region"]'))
      expect(region.getAttribute('aria-label')).toBe('Agenda')
      expect(region.getAttribute('tabindex')).toBe('0')
      const heading = q('h3[data-part="day-heading"]')
      expect(heading?.textContent).toBe('Tuesday, June 8')
      expect(q('[data-part="day"]')?.getAttribute('aria-labelledby')).toBe(
        heading?.id,
      )
      expect(
        qa('[data-part="item"]').map((element) => element.dataset['eventId']),
      ).toEqual(['workshop', 'standup', 'review', 'lunch', 'call'])
      const workshop = must(item('workshop'))
      expect(workshop.getAttribute('tabindex')).toBe('-1')
      expect(q('[data-part="time"]', workshop)?.textContent).toBe(
        '9:00 AM to 10:00 AM, 1 hour',
      )
      expect(q('[data-part="overlaps"]', workshop)?.textContent.trim()).toBe(
        'Overlaps Standup',
      )
      expect(
        q('[data-part="reschedule-button"]', workshop)?.hasAttribute(
          'tabindex',
        ),
      ).toBe(false)
      expect(
        q('[data-part="select-button"]', workshop)?.getAttribute(
          'aria-pressed',
        ),
      ).toBe('false')
      expect(
        q('[data-part="reschedule-button"]', must(item('lunch'))),
      ).toBeNull()
    })

    it('lists an event crossing midnight once, and one starting before the range under the first day', () => {
      const range = {
        start: june8('00:00'),
        end: chicago('2027-06-10T00:00', '-05:00'),
      }
      mountScheduler({
        view: 'agenda',
        range,
        attrs: { 'aria-labelledby': undefined, 'aria-label': 'Agenda' },
        events: [
          {
            id: 'early',
            title: 'Early',
            start: chicago('2027-06-07T23:00', '-05:00'),
            end: june8('01:00'),
          },
          {
            id: 'night',
            title: 'Night',
            start: june8('23:00'),
            end: chicago('2027-06-09T01:00', '-05:00'),
          },
        ],
        slots: {
          emptyDay: ({ date }: { date: { day: number } }) =>
            `Free on the ${String(date.day)}th`,
        },
      })
      const days = qa('[data-part="day"]')
      expect(days.map((day) => day.dataset['day'])).toEqual([
        '2027-06-08',
        '2027-06-09',
      ])
      expect(
        qa('[data-part="item"]', must(days[0])).map(
          (element) => element.dataset['eventId'],
        ),
      ).toEqual(['early', 'night'])
      expect(q('[data-part="empty-day"]', must(days[1]))?.textContent).toBe(
        'Free on the 9th',
      )
      expect(qa('[data-event-id="night"]')).toHaveLength(1)
      expect(q('[data-part="time"]', must(item('night')))?.textContent).toMatch(
        /^\s*11:00 PM to Wednesday, June 9.*1:00 AM/,
      )
      // Started before the range: under June 8, so its start keeps its date.
      expect(q('[data-part="time"]', must(item('early')))?.textContent).toMatch(
        /^\s*Monday, June 7.*11:00 PM to Tuesday, June 8.*1:00 AM/,
      )
    })

    it('does not repeat the heading date in agenda times, while the timeline keeps it', async () => {
      const harness = mountScheduler({
        view: 'agenda',
        locale: 'en-GB',
        range: {
          start: june8('00:00'),
          end: chicago('2027-06-10T00:00', '-05:00'),
        },
        attrs: { 'aria-labelledby': undefined, 'aria-label': 'Agenda' },
        events: [
          {
            id: 'early',
            title: 'Early',
            start: june8('00:00'),
            end: june8('01:15'),
          },
        ],
      })
      expect(q('[data-part="day-heading"]')?.textContent).toBe('Tuesday 8 June')
      expect(
        q('[data-part="time"]', must(item('early')))?.textContent.trim(),
      ).toBe('00:00 to 01:15, 1 hour 15 minutes')
      harness.view.value = 'timeline'
      await settle()
      expect(
        q('[data-part="time"]', must(row('early')))?.textContent.trim(),
      ).toMatch(/^Tuesday 8 June.* 00:00 to Tuesday 8 June.* 01:15, 1 hour/)
    })

    it('sets the day heading level', () => {
      mountScheduler({
        view: 'agenda',
        attrs: {
          'aria-label': 'Agenda',
          'aria-labelledby': undefined,
          headingLevel: 2,
        },
      })
      expect(q('h2[data-part="day-heading"]')?.textContent).toBe(
        'Tuesday, June 8',
      )
    })

    it('renders the empty slot for an inverted range in both views', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const harness = mountScheduler({
        range: { start: DAY.end, end: DAY.start },
        slots: { empty: () => 'Bad range' },
      })
      expect(q('[data-part="empty"]')?.textContent).toBe('Bad range')
      harness.view.value = 'agenda'
      await settle()
      expect(q('[data-part="agenda"] [data-part="empty"]')?.textContent).toBe(
        'Bad range',
      )
      expect(
        warn.mock.calls.some(([message]) =>
          String(message).includes('GHOST100'),
        ),
      ).toBe(true)
    })
  })

  describe('built-in control recipe classes', () => {
    /*
     * Reschedule and Select carry the standalone small neutral button recipe
     * hooks and nothing else new, so an unthemed page renders them as before
     * apart from these attributes.
     */
    const sorted = (names: readonly string[]) =>
      [...names].sort((a, b) => a.localeCompare(b))
    const attributeNames = (element: HTMLElement) =>
      sorted(element.getAttributeNames())
    const recipe = ['class', 'data-part', 'data-size', 'data-tone']

    function expectNeutralSmall(element: HTMLElement | null): void {
      expect(element?.className).toBe('ghost-button')
      expect(element?.dataset['tone']).toBe('neutral')
      expect(element?.dataset['size']).toBe('sm')
    }

    it('gives the timeline Reschedule and Select buttons the small neutral ghost-button hooks', () => {
      mountScheduler({ selectedEvents: [] })
      const workshop = must(row('workshop'))
      const reschedule = q('[data-part="reschedule-button"]', workshop)
      const select = q('[data-part="select-button"]', workshop)
      expectNeutralSmall(reschedule)
      expectNeutralSmall(select)
      expect(attributeNames(must(reschedule))).toEqual(
        sorted([...recipe, 'tabindex', 'type']),
      )
      expect(attributeNames(must(select))).toEqual(
        sorted([...recipe, 'aria-label', 'aria-pressed', 'tabindex', 'type']),
      )
      // Short visible text; the name keeps the title and starts with it.
      expect(select?.textContent.trim()).toBe('Select')
      expect(select?.getAttribute('aria-label')).toBe('Select Workshop')
      expect(qa('[data-part="reschedule-button"]')).toHaveLength(4)
      expect(qa('[data-part="select-button"]')).toHaveLength(5)
      for (const button of qa(
        '[data-part="reschedule-button"], [data-part="select-button"]',
      )) {
        expectNeutralSmall(button)
      }
      // Themed only inside a theme scope, never on an unthemed page.
      expect(qa('[data-themed]')).toEqual([])
    })

    it('gives the agenda Reschedule and Select buttons the same hooks', () => {
      mountScheduler({ view: 'agenda', selectedEvents: [] })
      const workshop = must(item('workshop'))
      const reschedule = q('[data-part="reschedule-button"]', workshop)
      const select = q('[data-part="select-button"]', workshop)
      expectNeutralSmall(reschedule)
      expectNeutralSmall(select)
      expect(attributeNames(must(reschedule))).toEqual(
        sorted([...recipe, 'type']),
      )
      expect(attributeNames(must(select))).toEqual(
        sorted([...recipe, 'aria-label', 'aria-pressed', 'type']),
      )
      expect(select?.textContent.trim()).toBe('Select')
      expect(select?.getAttribute('aria-label')).toBe('Select Workshop')
      for (const button of qa(
        '[data-part="reschedule-button"], [data-part="select-button"]',
      )) {
        expectNeutralSmall(button)
      }
      expect(qa('[data-themed]')).toEqual([])
    })

    it('gives the editor Cancel a neutral tone and leaves Save the default button', async () => {
      mountScheduler()
      await openEditor('workshop')
      const cancel = must(cancelButton())
      expect(cancel.classList).toContain('ghost-button')
      expect(cancel.dataset['tone']).toBe('neutral')
      expect(cancel.hasAttribute('data-size')).toBe(false)
      const saveControl = must(saveButton())
      expect(saveControl.classList).toContain('ghost-button')
      // Save is the default solid button, so it sets no tone.
      expect(saveControl.hasAttribute('data-tone')).toBe(false)
      expect(qa('[data-themed]')).toEqual([])
    })
  })

  describe('keyboard and selection', () => {
    it('moves between rows without wrapping and leaves selection alone', async () => {
      const harness = mountScheduler({ selectedEvents: ['workshop'] })
      const workshop = must(row('workshop'))
      workshop.focus()
      key(workshop, 'ArrowUp')
      expect(document.activeElement).toBe(workshop)
      key(workshop, 'ArrowDown')
      expect(document.activeElement).toBe(row('standup'))
      key(must(row('standup')), 'End')
      expect(document.activeElement).toBe(row('call'))
      key(must(row('call')), 'ArrowDown')
      expect(document.activeElement).toBe(row('call'))
      key(must(row('call')), 'Home', { ctrlKey: true })
      expect(document.activeElement).toBe(workshop)
      await settle()
      expect(harness.updates).toEqual([])
      expect(row('call')?.getAttribute('tabindex')).toBe('-1')
      expect(workshop.getAttribute('tabindex')).toBe('0')
    })

    it('moves by a visible height of elapsed time with PageDown and PageUp', () => {
      mountScheduler()
      const grid = must(q('[role="grid"]'))
      // 96 px at the default 48 px hour size is two elapsed hours.
      Object.defineProperty(grid, 'clientHeight', {
        value: 96,
        configurable: true,
      })
      must(row('workshop')).focus()
      key(must(row('workshop')), 'PageDown')
      expect(document.activeElement).toBe(row('review'))
      key(must(row('review')), 'PageDown')
      expect(document.activeElement).toBe(row('call'))
      key(must(row('call')), 'PageDown')
      expect(document.activeElement).toBe(row('call'))
      key(must(row('call')), 'PageUp')
      expect(document.activeElement).toBe(row('lunch'))
      // The nearest earlier row that starts at least two hours before 12:00 PM.
      key(must(row('lunch')), 'PageUp')
      expect(document.activeElement).toBe(row('standup'))
      key(must(row('standup')), 'PageUp')
      expect(document.activeElement).toBe(row('workshop'))
    })

    it('toggles selection with Space and the Select toggle in single mode', async () => {
      const harness = mountScheduler({ selectedEvents: ['workshop'] })
      expect(row('workshop')?.getAttribute('aria-selected')).toBe('true')
      expect(q('[role="grid"]')?.hasAttribute('aria-multiselectable')).toBe(
        false,
      )
      must(row('review')).focus()
      key(must(row('review')), ' ')
      await settle()
      expect(harness.updates).toEqual([['review']])
      key(must(row('review')), ' ')
      await settle()
      expect(harness.updates.at(-1)).toEqual([])
      must(q('[data-part="select-button"]', must(row('lunch')))).click()
      await settle()
      expect(harness.updates.at(-1)).toEqual(['lunch'])
      expect(
        q('[data-part="select-button"]', must(row('lunch')))?.getAttribute(
          'aria-pressed',
        ),
      ).toBe('true')
    })

    it('adds and removes only the acted-on ID in multiple mode, keeping absent IDs', async () => {
      const harness = mountScheduler({
        selectedEvents: ['workshop', 'gone'],
        selectionMode: 'multiple',
      })
      expect(q('[role="grid"]')?.getAttribute('aria-multiselectable')).toBe(
        'true',
      )
      must(row('review')).focus()
      key(must(row('review')), ' ')
      await settle()
      expect(harness.updates).toEqual([['workshop', 'gone', 'review']])
      harness.view.value = 'agenda'
      await settle()
      must(q('[data-part="select-button"]', must(item('workshop')))).click()
      await settle()
      expect(harness.updates.at(-1)).toEqual(['gone', 'review'])
    })

    it('opens the editor with Enter and F2 on editable rows only', async () => {
      mountScheduler()
      must(row('lunch')).focus()
      key(must(row('lunch')), 'Enter')
      await settle()
      expect(editor()).toBeNull()
      key(must(row('review')), 'F2')
      must(row('review')).focus()
      key(must(row('review')), 'F2')
      await settle()
      expect(editor()).not.toBeNull()
      expect(
        q(
          '[role="dialog"] h2, [data-scheduler-part="editor"] [data-part="title"]',
        )?.textContent,
      ).toContain('Reschedule Design review')
      expect(document.activeElement).toBe(dateInput())
    })

    it('focuses the row on a click of its body', async () => {
      mountScheduler()
      must(q('[data-part="title"]', must(row('review')))).click()
      await settle()
      expect(document.activeElement).toBe(row('review'))
    })
  })

  describe('editor and requests', () => {
    it('prefills the authoritative start and calls nothing for an untouched Save', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      expect(dateInput()?.value).toBe('2027-06-08')
      expect(timeInput()?.value).toBe('9:00 AM')
      expect(q('[data-scheduler-part="ends-at"]')?.textContent).toContain(
        'Ends 10:00 AM. 1 hour.',
      )
      expect(editor()?.textContent).toContain(
        'Currently Tuesday, June 8, 9:00 AM to 10:00 AM. 1 hour.',
      )
      await save()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
      expect(editor()).toBeNull()
      expect(document.activeElement).toBe(row('workshop'))
    })

    it('requests a changed start once, stays pending, and focuses the moved row on acceptance', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      expect(q('[data-scheduler-part="ends-at"]')?.textContent).toContain(
        'Ends 12:00 PM. 1 hour.',
      )
      expect(
        q('[data-scheduler-part="draft-overlaps"]')?.textContent,
      ).toContain('Overlaps Design review.')
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      const request = must(harness.deferred[0]).request
      expect(request.eventId).toBe('workshop')
      expect(request.original.start.toString()).toBe(
        '2027-06-08T09:00:00-05:00[America/Chicago]',
      )
      expect(request.proposed.start.toString()).toBe(
        '2027-06-08T11:00:00-05:00[America/Chicago]',
      )
      expect(request.proposed.end.toString()).toBe(
        '2027-06-08T12:00:00-05:00[America/Chicago]',
      )
      // Pending: Save is busy, the secondary button reads Close, fields are disabled.
      expect(saveButton()?.textContent).toContain('Rescheduling…')
      expect(saveButton()?.dataset['state']).toBe('loading')
      expect(cancelButton()?.textContent).toContain('Close')
      expect(timeInput()?.disabled).toBe(true)
      expect(row('workshop')?.hasAttribute('data-pending')).toBe(true)
      expect(rootStatus()).toBe('')

      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('11:00'), end: june8('12:00') }
          : event,
      )
      must(harness.deferred[0]).resolve({ status: 'accepted' })
      await settle()
      expect(editor()).toBeNull()
      expect(document.activeElement).toBe(row('workshop'))
      expect(rootStatus()).toBe(
        'Workshop moved to 11:00 AM to 12:00 PM. Overlaps Design review.',
      )
      expect(
        qa('[data-part="row"][data-event-id]').map(
          (element) => element.dataset['eventId'],
        ),
      ).toEqual(['standup', 'review', 'workshop', 'lunch', 'call'])
    })

    it('keeps the draft and focus on rejection, then accepts a new start', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      must(saveButton()).focus()
      await save()
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message:
          'Room 4 is booked from 11:00 AM to 11:30 AM for Design review.',
      })
      await settle()
      expect(editor()).not.toBeNull()
      expect(timeInput()?.value).toBe('11:00 AM')
      expect(timeInput()?.disabled).toBe(false)
      expect(
        q('[data-scheduler-part="reschedule-error"]')?.textContent,
      ).toContain('Room 4 is booked')
      expect(
        q('[data-scheduler-part="reschedule-error"]')?.dataset['tone'],
      ).toBe('danger')
      expect(saveButton()?.getAttribute('aria-describedby')).toContain(
        q('[data-scheduler-part="reschedule-error"]')?.id ?? 'missing',
      )
      expect(editorStatus()).toBe(
        'Room 4 is booked from 11:00 AM to 11:30 AM for Design review.',
      )
      expect(document.activeElement).toBe(saveButton())
      expect(
        q('[data-part="time"]', must(row('workshop')))?.textContent,
      ).toContain('9:00 AM to 10:00 AM')

      await typeTime('1:00 PM')
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(2)
      expect(q('[data-scheduler-part="reschedule-error"]')).toBeNull()
      expect(must(harness.deferred[1]).request.proposed.start.toString()).toBe(
        '2027-06-08T13:00:00-05:00[America/Chicago]',
      )
    })

    it('validates in field order and focuses the first failing field', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('')
      await save()
      expect(
        q('[data-scheduler-part="time-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a start time.')
      expect(document.activeElement).toBe(timeInput())
      await typeTime('half past nine')
      await save()
      expect(
        q('[data-scheduler-part="time-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a time like 9:30 AM or 21:30.')
      await typeDate('2027-13-45')
      await save()
      expect(
        q('[data-scheduler-part="date-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a date like 2027-06-08.')
      expect(document.activeElement).toBe(dateInput())
      await typeDate('')
      await save()
      expect(
        q('[data-scheduler-part="date-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a date.')
      expect(harness.requestReschedule).not.toHaveBeenCalled()
    })

    it('explains a skipped time on blur, keeps the text, and refuses Save', async () => {
      const harness = mountScheduler({
        range: SPRING,
        events: [
          {
            id: 'deploy',
            title: 'Night deploy',
            start: SPRING.start,
            end: chicago('2027-03-14T01:30', '-06:00'),
            editable: true,
          },
        ],
      })
      await openEditor('deploy')
      const input = must(timeInput())
      input.value = '2:30 AM'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      // Typing does not classify.
      expect(
        q('[data-scheduler-part="time-field"] [data-part="error"]')
          ?.textContent ?? '',
      ).toBe('')
      input.dispatchEvent(new FocusEvent('blur'))
      await settle()
      const error = q('[data-scheduler-part="time-field"] [data-part="error"]')
      expect(error?.textContent).toBe(
        '2:30 AM does not occur on Sunday, March 14 in Central Time. Clocks go forward from 2:00 AM to 3:00 AM. Choose a time before 2:00 AM or from 3:00 AM.',
      )
      expect(error?.getAttribute('role')).toBe('alert')
      await save()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
      expect(timeInput()?.value).toBe('2:30 AM')
      expect(document.activeElement).toBe(timeInput())

      await typeTime('1:30 AM')
      expect(
        q('[data-scheduler-part="time-field"] [data-part="error"]')
          ?.textContent ?? '',
      ).toBe('')
      expect(q('[data-scheduler-part="ends-at"]')?.textContent).toContain(
        'Starts 1:30 AM (UTC-6), ends 4:00 AM (UTC-5). 1 hour 30 minutes.',
      )
      await save()
      const request = must(harness.deferred[0]).request
      expect(request.proposed.start.toString()).toBe(
        '2027-03-14T01:30:00-06:00[America/Chicago]',
      )
      expect(request.proposed.end.toString()).toBe(
        '2027-03-14T04:00:00-05:00[America/Chicago]',
      )
      harness.events.value = [
        {
          ...must(harness.events.value[0]),
          start: request.proposed.start,
          end: request.proposed.end,
        },
      ]
      must(harness.deferred[0]).resolve({ status: 'accepted' })
      await settle()
      expect(rootStatus()).toBe(
        'Night deploy moved to 1:30 AM (UTC-6) to 4:00 AM (UTC-5).',
      )
    })

    it('makes a skipped time appear when the date commits', async () => {
      mountScheduler()
      await openEditor('workshop')
      await typeTime('2:30 AM')
      expect(
        q('[data-scheduler-part="time-field"] [data-part="error"]')
          ?.textContent ?? '',
      ).toBe('')
      await typeDate('2027-03-14')
      expect(
        q('[data-scheduler-part="time-field"] [data-part="error"]')
          ?.textContent,
      ).toContain('2:30 AM does not occur')
    })

    it('asks which repeated time, with no default, and requests the chosen occurrence', async () => {
      const harness = mountScheduler({
        range: FALL,
        events: [
          {
            id: 'backup',
            title: 'Backup',
            start: chicago('2027-11-07T00:30', '-05:00'),
            end: chicago('2027-11-07T01:30', '-05:00'),
            editable: true,
          },
        ],
      })
      await openEditor('backup')
      await typeTime('1:30 AM')
      const field = must(q('[data-scheduler-part="occurrence-field"]'))
      expect(field.textContent).toContain('Which 1:30 AM?')
      const radios = [
        ...field.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
      ]
      expect(
        radios.map((radio) => radio.closest('label')?.textContent.trim()),
      ).toEqual(['First 1:30 AM (UTC-5)', 'Second 1:30 AM (UTC-6)'])
      expect(radios.some((radio) => radio.checked)).toBe(false)
      await save()
      expect(q('[data-part="error"]', field)?.textContent).toBe(
        'Choose which 1:30 AM.',
      )
      expect(document.activeElement).toBe(radios[0])
      expect(harness.requestReschedule).not.toHaveBeenCalled()
      must(radios[1]).click()
      await settle()
      await save()
      expect(must(harness.deferred[0]).request.proposed.start.toString()).toBe(
        '2027-11-07T01:30:00-06:00[America/Chicago]',
      )
    })

    it('preselects the authoritative occurrence and calls nothing for an untouched Save', async () => {
      const harness = mountScheduler({
        range: FALL,
        events: [
          {
            id: 'backup',
            title: 'Backup',
            start: chicago('2027-11-07T01:30', '-06:00'),
            end: chicago('2027-11-07T02:30', '-06:00'),
            editable: true,
          },
        ],
      })
      await openEditor('backup')
      const radios = [
        ...document.querySelectorAll<HTMLInputElement>(
          '[data-scheduler-part="occurrence-field"] input[type="radio"]',
        ),
      ]
      expect(radios.map((radio) => radio.checked)).toEqual([false, true])
      await save()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
      expect(editor()).toBeNull()
    })

    it('calls nothing for an untouched start with seconds, and zeroes seconds once edited', async () => {
      const harness = mountScheduler({
        events: [
          {
            id: 'odd',
            title: 'Odd',
            start: june8('09:00:30'),
            end: june8('10:00:30'),
            editable: true,
          },
        ],
      })
      await openEditor('odd')
      await save()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
      await openEditor('odd')
      await typeDate('2027-06-09')
      await save()
      const request = must(harness.deferred[0]).request
      expect(request.proposed.start.toString()).toBe(
        '2027-06-09T09:00:00-05:00[America/Chicago]',
      )
      expect(request.proposed.end.toString()).toBe(
        '2027-06-09T10:00:00-05:00[America/Chicago]',
      )
    })

    it('Cancel and Escape close without a request and return focus to the row', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      must(cancelButton()).click()
      await settle()
      expect(editor()).toBeNull()
      expect(document.activeElement).toBe(row('workshop'))
      await openEditor('workshop')
      key(must(timeInput()), 'Escape')
      await settle()
      expect(editor()).toBeNull()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
    })

    it('treats a throw, a rejected promise and an invalid value as requestFailed', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const responses: (() => unknown)[] = [
        () => {
          throw new Error('offline')
        },
        () => Promise.reject(new Error('offline')),
        () => ({ status: 'maybe' }),
      ]
      const harness = mountScheduler({
        requestReschedule: () => responses.shift()?.() as SchedulerOutcome,
      })
      for (let attempt = 0; attempt < 3; attempt += 1) {
        await openEditor('workshop')
        await typeTime('11:00 AM')
        await save()
        expect(editorStatus()).toBe('Workshop was not changed. Try again.')
        expect(
          q('[data-scheduler-part="reschedule-error"]')?.textContent,
        ).toContain('Workshop was not changed. Try again.')
        must(cancelButton()).click()
        await settle()
      }
      expect(harness.requestReschedule).toHaveBeenCalledTimes(3)
      expect(
        warn.mock.calls.filter(([message]) =>
          String(message).includes('GHOST106'),
        ),
      ).toHaveLength(3)
    })

    it('shows a rejection after Close on the event until the next request, and again on reopening', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      must(cancelButton()).click()
      await settle()
      expect(editor()).toBeNull()
      expect(document.activeElement).toBe(row('workshop'))
      expect(
        q('[data-part="event-status"]', must(row('workshop')))?.textContent,
      ).toBe('Rescheduling…')
      // Reopening a pending event shows the pending editor with Close focused.
      key(must(row('workshop')), 'Enter')
      await settle()
      expect(document.activeElement).toBe(cancelButton())
      expect(timeInput()?.value).toBe('11:00 AM')
      must(cancelButton()).click()
      await settle()
      q('[data-part="title"]', must(row('lunch')))?.click()
      await settle()
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'Room 4 is booked.',
      })
      await settle()
      expect(rootStatus()).toBe('Room 4 is booked.')
      expect(document.activeElement).toBe(row('lunch'))
      expect(row('workshop')?.hasAttribute('data-reschedule-error')).toBe(true)
      expect(
        q('[data-part="event-status"]', must(row('workshop')))?.textContent,
      ).toBe('Room 4 is booked.')
      expect(row('workshop')?.getAttribute('aria-describedby')).toContain(
        q('[data-part="event-status"]', must(row('workshop')))?.id ?? 'x',
      )
      await openEditor('workshop')
      expect(
        q('[data-scheduler-part="reschedule-error"]')?.textContent,
      ).toContain('Room 4 is booked.')
      await typeTime('1:00 PM')
      await save()
      must(cancelButton()).click()
      await settle()
      expect(row('workshop')?.hasAttribute('data-reschedule-error')).toBe(false)
    })

    it('combines outcomes that settle in one tick, in settle order', async () => {
      const harness = mountScheduler()
      for (const [id, time] of [
        ['workshop', '1:00 PM'],
        ['review', '3:00 PM'],
      ] as const) {
        await openEditor(id)
        await typeTime(time)
        await save()
        must(cancelButton()).click()
        await settle()
      }
      must(harness.deferred[1]).resolve({
        status: 'rejected',
        message: 'Review rejected.',
      })
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'Workshop rejected.',
      })
      await settle()
      expect(rootStatus()).toBe('Review rejected. Workshop rejected.')
    })

    it('ignores outcomes after unmount', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      harness.wrapper.unmount()
      mounted.splice(0)
      must(harness.deferred[0]).resolve({ status: 'accepted' })
      await settle()
      expect(document.querySelector('[data-ghost-scheduler]')).toBeNull()
    })

    it('warns when an acceptance leaves the records unchanged', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      must(harness.deferred[0]).resolve({ status: 'accepted' })
      await settle()
      expect(
        warn.mock.calls.some(([message]) =>
          String(message).includes('GHOST105'),
        ),
      ).toBe(true)
    })

    it('keeps the pending request instant across a zone switch, so a resubmit after rejection proposes it again', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      const first = must(harness.deferred[0]).request.proposed
      harness.timeZone.value = 'America/New_York'
      await settle()
      // The pending fields show the requested start in the new zone.
      expect(must(timeInput()).value).toBe('12:00 PM')
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'Booked.',
      })
      await settle()
      expect(must(timeInput()).value).toBe('12:00 PM')
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(2)
      const second = must(harness.deferred[1]).request.proposed
      expect(second.start.compare(first.start)).toBe(0)
      expect(second.end.compare(first.end)).toBe(0)
      expect(second.start.toString()).toBe(
        '2027-06-08T12:00:00-04:00[America/New_York]',
      )
    })

    it('keeps the requested instant when a rejection and a zone switch land in the same tick', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      const first = must(harness.deferred[0]).request.proposed
      // The app answers and switches zones before Vue flushes.
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'Booked.',
      })
      harness.timeZone.value = 'America/New_York'
      await settle()
      expect(editorStatus()).toBe('Booked.')
      expect(must(timeInput()).value).toBe('12:00 PM')
      await save()
      const second = must(harness.deferred[1]).request.proposed
      expect(second.start.compare(first.start)).toBe(0)
      expect(second.end.compare(first.end)).toBe(0)
    })

    it('reports malformed date text on Save even when nothing else was edited', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeDate('2027-13-45')
      await save()
      expect(editor()).not.toBeNull()
      expect(
        q('[data-scheduler-part="date-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a date like 2027-06-08.')
      expect(document.activeElement).toBe(dateInput())
      expect(harness.requestReschedule).not.toHaveBeenCalled()
    })

    it('rewrites an edited draft in the new zone when the times and the zone change together', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      const chosen = june8('11:00')
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('10:00'), end: june8('11:30') }
          : event,
      )
      harness.timeZone.value = 'America/New_York'
      await settle()
      expect(must(timeInput()).value).toBe('12:00 PM')
      // The day range spans two New York dates, so the times carry dates.
      expect(editorStatus()).toMatch(
        /^Workshop changed to .*11:00 AM to .*12:30 PM\. Review your changes and save again\.$/,
      )
      await save()
      const request = must(harness.deferred[0]).request
      expect(request.proposed.start.compare(chosen)).toBe(0)
      expect(request.proposed.end.compare(june8('12:30'))).toBe(0)
    })

    it('follows the new start in the new zone for an untouched draft when the times and the zone change together', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('10:00'), end: june8('11:00') }
          : event,
      )
      harness.timeZone.value = 'America/New_York'
      await settle()
      expect(must(timeInput()).value).toBe('11:00 AM')
      await save()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
    })

    it('classifies an incomplete repeated draft again in the new zone', async () => {
      const harness = mountScheduler({
        range: FALL,
        events: [
          {
            id: 'backup',
            title: 'Backup',
            start: chicago('2027-11-07T00:30', '-05:00'),
            end: chicago('2027-11-07T01:30', '-05:00'),
            editable: true,
          },
        ],
      })
      await openEditor('backup')
      await typeTime('1:15 AM')
      const labels = () =>
        qa(
          '[data-scheduler-part="occurrence-field"] [data-part="occurrence-option"]',
        ).map((label) => label.textContent.trim())
      expect(labels()).toEqual([
        'First 1:15 AM (UTC-5)',
        'Second 1:15 AM (UTC-6)',
      ])
      // New York repeats 1:15 AM on the same date, one hour earlier.
      harness.timeZone.value = 'America/New_York'
      await settle()
      expect(must(timeInput()).value).toBe('1:15 AM')
      expect(labels()).toEqual([
        'First 1:15 AM (UTC-4)',
        'Second 1:15 AM (UTC-5)',
      ])
      expect(
        qa('[data-scheduler-part="occurrence-field"] input[type="radio"]').some(
          (radio) => (radio as HTMLInputElement).checked,
        ),
      ).toBe(false)
    })

    it('clears the reading and its previews when Start time is emptied', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      expect(q('[data-scheduler-part="ends-at"]')?.textContent).toContain(
        'Ends 12:00 PM.',
      )
      expect(q('[data-scheduler-part="draft-overlaps"]')).not.toBeNull()
      await typeTime('')
      expect(q('[data-scheduler-part="ends-at"]')).toBeNull()
      expect(q('[data-scheduler-part="draft-overlaps"]')).toBeNull()
      await save()
      expect(
        q('[data-scheduler-part="time-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a start time.')
      expect(q('[data-scheduler-part="ends-at"]')).toBeNull()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
    })

    it('clears the previews when the Date field is emptied', async () => {
      mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await typeDate('')
      expect(q('[data-scheduler-part="ends-at"]')).toBeNull()
      expect(q('[data-scheduler-part="draft-overlaps"]')).toBeNull()
      await save()
      expect(
        q('[data-scheduler-part="date-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a date.')
    })

    it('removes the occurrence field when a repeated Start time is emptied', async () => {
      mountScheduler({
        range: FALL,
        events: [
          {
            id: 'backup',
            title: 'Backup',
            start: chicago('2027-11-07T00:30', '-05:00'),
            end: chicago('2027-11-07T01:30', '-05:00'),
            editable: true,
          },
        ],
      })
      await openEditor('backup')
      await typeTime('1:15 AM')
      expect(q('[data-scheduler-part="occurrence-field"]')).not.toBeNull()
      await typeTime('')
      expect(q('[data-scheduler-part="occurrence-field"]')).toBeNull()
      await save()
      expect(q('[data-scheduler-part="occurrence-field"]')).toBeNull()
    })

    it('drops malformed date text when an untouched draft follows another change', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeDate('2027-13-45')
      expect(must(dateInput()).value).toBe('2027-13-45')
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('10:00'), end: june8('11:00') }
          : event,
      )
      await settle()
      expect(must(dateInput()).value).toBe('2027-06-08')
      expect(must(timeInput()).value).toBe('10:00 AM')
      // Focus stays in the Date field of the re-created picker.
      expect(document.activeElement).toBe(dateInput())
      await save()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
      expect(editor()).toBeNull()
    })

    it('keeps focus inside an open calendar when another change rewrites the draft', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      must(
        q('[data-scheduler-part="date-field"] [data-part="trigger"]'),
      ).click()
      await settle()
      const calendar = must(q('[data-ghost-date-picker][role="dialog"]'))
      const cell = must(
        calendar.querySelector<HTMLElement>('button, [tabindex="0"]'),
      )
      cell.focus()
      expect(calendar.contains(document.activeElement)).toBe(true)
      const focused = document.activeElement
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('10:00'), end: june8('11:00') }
          : event,
      )
      await settle()
      expect(must(timeInput()).value).toBe('10:00 AM')
      expect(document.activeElement).toBe(focused)
      expect(must(focused).isConnected).toBe(true)
      expect(calendar.isConnected).toBe(true)
    })

    it('puts focus back on the Date trigger when malformed text is reset', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeDate('2027-13-45')
      must(
        q('[data-scheduler-part="date-field"] [data-part="trigger"]'),
      ).focus()
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('10:00'), end: june8('11:00') }
          : event,
      )
      await settle()
      expect(must(dateInput()).value).toBe('2027-06-08')
      expect(document.activeElement).toBe(
        q('[data-scheduler-part="date-field"] [data-part="trigger"]'),
      )
    })

    it('keeps malformed date text across a zone change and reports it on Save', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeDate('2027-13-45')
      expect(must(timeInput()).value).toBe('9:00 AM')
      harness.timeZone.value = 'America/New_York'
      await settle()
      // Uncommitted text is an edit, so the draft is invalid: its typed text
      // stays and is checked again at Save (spec "Display zone").
      expect(must(dateInput()).value).toBe('2027-13-45')
      expect(must(timeInput()).value).toBe('9:00 AM')
      await save()
      expect(editor()).not.toBeNull()
      expect(
        q('[data-scheduler-part="date-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a date like 2027-06-08.')
      expect(harness.requestReschedule).not.toHaveBeenCalled()
    })

    it('keeps an edited time and malformed date text across a zone change', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await typeDate('2027-13-45')
      harness.timeZone.value = 'Europe/Berlin'
      await settle()
      expect(must(dateInput()).value).toBe('2027-13-45')
      expect(must(timeInput()).value).toBe('11:00 AM')
      await save()
      expect(
        q('[data-scheduler-part="date-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a date like 2027-06-08.')
      expect(harness.requestReschedule).not.toHaveBeenCalled()
    })

    it('expresses a request after a zone switch in the new zone', async () => {
      const harness = mountScheduler()
      harness.timeZone.value = 'Europe/Berlin'
      await settle()
      await openEditor('workshop')
      expect(timeInput()?.value).toBe('4:00 PM')
      await typeTime('6:00 PM')
      await save()
      expect(must(harness.deferred[0]).request.proposed.start.toString()).toBe(
        '2027-06-08T18:00:00+02:00[Europe/Berlin]',
      )
      expect(must(harness.deferred[0]).request.original.start.toString()).toBe(
        '2027-06-08T16:00:00+02:00[Europe/Berlin]',
      )
    })
  })

  describe('draft outside the visible range', () => {
    const june9 = (time: string) => chicago(`2027-06-09T${time}`, '-05:00')
    const OVERNIGHT: SchedulerInterval = {
      start: june8('18:00'),
      end: june9('06:00'),
    }
    const appointment = (
      id: string,
      title: string,
      start: ZonedDateTime,
      end: ZonedDateTime,
      editable = false,
    ): Appointment => ({ id, title, start, end, editable })
    const overnightFixture = (...extra: Appointment[]): Appointment[] => [
      appointment('batch', 'Batch run', june9('01:15'), june9('02:15'), true),
      appointment('handover', 'Handover', june9('05:30'), june9('06:00')),
      ...extra,
    ]
    const mountOvernight = (options: HarnessOptions = {}) =>
      mountScheduler({
        range: OVERNIGHT,
        events: overnightFixture(),
        ...options,
      })
    const note = () => q('[data-scheduler-part="draft-outside-range"]')
    const noteText = () =>
      note()?.querySelector('[data-part="message"]')?.textContent.trim()
    const describedParts = () =>
      (saveButton()?.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) =>
          document.getElementById(id)?.getAttribute('data-scheduler-part'),
        )
    const LATE =
      'Starts Wednesday, June 9 at 10:15 PM, outside the times shown.'

    /** Types without leaving the field, as before `Enter`. */
    async function typeTimeOnly(text: string): Promise<void> {
      const input = must(timeInput())
      input.focus()
      input.value = text
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }

    /** Every text the editor's status element takes, in order. */
    function recordStatus(): string[] {
      const seen: string[] = []
      const status = must(q('[data-part="status"]', must(editor())))
      const observer = new MutationObserver(() => {
        const text = status.textContent.trim()
        if (seen[seen.length - 1] !== text) seen.push(text)
      })
      observer.observe(status, {
        childList: true,
        characterData: true,
        subtree: true,
      })
      return seen
    }

    it('shows on Start time blur, not while typing, and clears on a fix', async () => {
      mountOvernight()
      await openEditor('batch')
      expect(note()).toBeNull()
      const seen = recordStatus()
      await typeTimeOnly('10:15 PM')
      expect(note()).toBeNull()
      expect(seen).toEqual([])
      await typeTime('10:15 PM')
      expect(noteText()).toBe(LATE)
      expect(note()?.dataset['tone']).toBe('warning')
      expect(note()?.hasAttribute('role')).toBe(false)
      expect(describedParts()).toEqual(['ends-at', 'draft-outside-range'])
      expect(seen).toEqual([LATE])
      for (const input of [must(dateInput()), must(timeInput())]) {
        expect(input.getAttribute('aria-invalid')).not.toBe('true')
        expect(input.getAttribute('aria-describedby') ?? '').not.toContain(
          must(note()).id,
        )
      }
      // Leaving the field again changes nothing and says nothing.
      await typeTime('10:15 PM')
      expect(seen).toEqual([LATE])
      await typeDate('2027-06-08')
      expect(note()).toBeNull()
      expect(seen).toEqual([LATE, ''])
      expect(describedParts()).toEqual(['ends-at'])
    })

    it.each([
      ['2027-06-09', '5:30 AM', false],
      ['2027-06-09', '6:00 AM', true],
      ['2027-06-08', '5:30 PM', true],
      ['2027-06-08', '6:00 PM', false],
    ])('a start on %s at %s is outside: %s', async (date, time, outside) => {
      mountOvernight()
      await openEditor('batch')
      await typeDate(date)
      await typeTime(time)
      expect(note() !== null).toBe(outside)
    })

    it('stays away from the authoritative start of a clipped event', async () => {
      mountOvernight({
        events: overnightFixture(
          appointment('setup', 'Setup', june8('17:00'), june8('19:00'), true),
        ),
      })
      await openEditor('setup')
      expect(note()).toBeNull()
      await typeTime('4:00 PM')
      expect(noteText()).toBe(
        'Starts Tuesday, June 8 at 4:00 PM, outside the times shown.',
      )
      await typeTime('5:00 PM')
      expect(note()).toBeNull()
      expect(editorStatus()).toBe('')
    })

    it.each(['', '2:30 AM'])(
      'clears when the draft stops naming one instant (%j)',
      async (text) => {
        mountOvernight()
        await openEditor('batch')
        // Clocks go forward from 2:00 AM to 3:00 AM on this date.
        await typeDate('2027-03-14')
        expect(note()).not.toBeNull()
        await typeTime(text)
        expect(note()).toBeNull()
        expect(editorStatus()).toBe('')
      },
    )

    it('sends the same request as without the note', async () => {
      const requests: SchedulerRequest[] = []
      for (const range of [
        OVERNIGHT,
        { start: june8('18:00'), end: june9('23:30') },
      ]) {
        const harness = mountOvernight({ range })
        await openEditor('batch')
        await typeTime('10:15 PM')
        expect(note() !== null).toBe(range === OVERNIGHT)
        await save()
        expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
        requests.push(must(harness.deferred[0]).request)
        harness.wrapper.unmount()
        mounted.pop()
      }
      const plain = (request: SchedulerRequest | undefined) =>
        JSON.stringify(must(request))
      expect(plain(requests[0])).toBe(plain(requests[1]))
    })

    it('stands beside the overlap note for a clipped proposal, whose acceptance announces moved', async () => {
      const harness = mountOvernight({
        events: overnightFixture(
          appointment('intake', 'Intake', june8('18:00'), june8('18:30')),
        ),
      })
      await openEditor('batch')
      await typeDate('2027-06-08')
      await typeTime('5:30 PM')
      expect(
        q('[data-scheduler-part="draft-overlaps"]')?.textContent,
      ).toContain('Overlaps Intake.')
      expect(describedParts()).toEqual([
        'ends-at',
        'draft-overlaps',
        'draft-outside-range',
      ])
      await save()
      const { request, resolve } = must(harness.deferred[0])
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'batch' ? { ...event, ...request.proposed } : event,
      )
      resolve({ status: 'accepted' })
      await settle()
      expect(rootStatus()).toMatch(/^Batch run moved to .*Overlaps Intake\.$/)
    })

    it('stands beside the overlap note for a draft wholly outside the range', async () => {
      mountOvernight({
        events: overnightFixture(
          appointment('audit', 'Audit', june9('04:00'), june9('23:30')),
        ),
      })
      await openEditor('batch')
      await typeTime('10:15 PM')
      expect(noteText()).toBe(LATE)
      expect(
        q('[data-scheduler-part="draft-overlaps"]')?.textContent,
      ).toContain('Overlaps Audit.')
    })

    it('stays while pending, through an optimistic update, and returns after a rejection', async () => {
      const harness = mountOvernight({
        // Keeps the event shown at its requested time.
        range: { start: june8('18:00'), end: june9('06:00') },
        events: overnightFixture(
          appointment('setup', 'Setup', june8('18:00'), june8('20:00'), true),
        ),
      })
      await openEditor('setup')
      await typeTime('5:00 PM')
      const early =
        'Starts Tuesday, June 8 at 5:00 PM, outside the times shown.'
      const seen = recordStatus()
      await save()
      expect(saveButton()?.textContent).toContain('Rescheduling…')
      expect(noteText()).toBe(early)
      const original = harness.events.value
      const { request, resolve } = must(harness.deferred[0])
      harness.events.value = original.map((event) =>
        event.id === 'setup' ? { ...event, ...request.proposed } : event,
      )
      await settle()
      expect(noteText()).toBe(early)
      // Entering Pending and the optimistic update announce nothing.
      expect(seen).toEqual([])
      harness.events.value = original
      resolve({ status: 'rejected', message: 'Booked.' })
      await settle()
      expect(noteText()).toBe(early)
      expect(editorStatus()).toBe('Booked.')
      expect(describedParts()).toEqual([
        'ends-at',
        'draft-outside-range',
        'reschedule-error',
      ])
      // A later fix leaves the reason in the status element.
      await typeTime('6:30 PM')
      expect(note()).toBeNull()
      expect(editorStatus()).toBe('Booked.')
    })

    it('shows, without announcing, when a pending editor is reopened', async () => {
      mountOvernight()
      await openEditor('batch')
      await typeTime('10:15 PM')
      await save()
      must(cancelButton()).click()
      await settle()
      expect(editor()).toBeNull()
      await openEditor('batch')
      expect(noteText()).toBe(LATE)
      expect(editorStatus()).toBe('')
    })

    it('announces with Enter in Start time while the request is outstanding', async () => {
      const harness = mountOvernight()
      await openEditor('batch')
      await typeTimeOnly('10:15 PM')
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      expect(noteText()).toBe(LATE)
      expect(editorStatus()).toBe(LATE)
    })

    it('announces only the outcome when it settles in the same tick', async () => {
      let outcome: SchedulerOutcome = { status: 'rejected', message: 'Booked.' }
      const harness: Harness = mountOvernight({
        requestReschedule: (request) => {
          if (outcome.status === 'accepted') {
            harness.events.value = harness.events.value.map((event) =>
              event.id === request.eventId
                ? { ...event, ...request.proposed }
                : event,
            )
          }
          return outcome
        },
      })
      await openEditor('batch')
      await typeTimeOnly('10:15 PM')
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      expect(noteText()).toBe(LATE)
      expect(editorStatus()).toBe('Booked.')
      outcome = { status: 'accepted' }
      await typeTimeOnly('10:30 PM')
      await save()
      expect(editor()).toBeNull()
      expect(rootStatus()).toBe('Batch run moved. It is no longer shown.')
    })

    it('announces the first occurrence choice only, and never leaves the earlier text', async () => {
      mountOvernight()
      await openEditor('batch')
      const seen = recordStatus()
      // 1:15 AM is repeated that day too, so the draft names no instant yet.
      await typeDate('2027-11-07')
      expect(note()).toBeNull()
      const radios = () => [
        ...document.querySelectorAll<HTMLInputElement>(
          '[data-scheduler-part="occurrence-field"] input[type="radio"]',
        ),
      ]
      await typeTime('1:30 AM')
      expect(note()).toBeNull()
      must(radios()[0]).click()
      await settle()
      const first =
        'Starts Sunday, November 7 at 1:30 AM (UTC-5, first), outside the times shown.'
      expect(noteText()).toBe(first)
      expect(seen).toEqual([first])
      must(radios()[1]).click()
      await settle()
      expect(noteText()).toBe(
        'Starts Sunday, November 7 at 1:30 AM (UTC-6, second), outside the times shown.',
      )
      expect(seen).toEqual([first, ''])
    })

    it('announces a changed text after a field commit', async () => {
      mountOvernight()
      await openEditor('batch')
      const seen = recordStatus()
      await typeTime('10:15 PM')
      await typeDate('2027-06-10')
      expect(seen.filter((text) => text !== '')).toEqual([
        LATE,
        'Starts Thursday, June 10 at 10:15 PM, outside the times shown.',
      ])
    })

    it('follows range, zone and event changes silently, and leaves other messages alone', async () => {
      const harness = mountOvernight()
      await openEditor('batch')
      await typeTime('10:15 PM')
      expect(editorStatus()).toBe(LATE)
      harness.timeZone.value = 'America/New_York'
      await settle()
      expect(noteText()).toBe(
        'Starts Wednesday, June 9 at 11:15 PM, outside the times shown.',
      )
      expect(editorStatus()).toBe('')
      harness.range.value = { start: june8('18:00'), end: june9('23:30') }
      await settle()
      expect(note()).toBeNull()
      expect(editorStatus()).toBe('')
      harness.scheduler().announce('Saved elsewhere.')
      await settle()
      harness.range.value = OVERNIGHT
      await settle()
      expect(note()).not.toBeNull()
      expect(editorStatus()).toBe('Saved elsewhere.')
      // The event moves to the draft's own start: Save would send nothing.
      harness.range.value = { start: june8('18:00'), end: june9('06:00') }
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'batch'
          ? { ...event, start: june9('02:15'), end: june9('03:15') }
          : event,
      )
      await settle()
      expect(note()).not.toBeNull()
      expect(editorStatus()).toBe(
        'Batch run changed to Wednesday, June 9 at 3:15 AM to Wednesday, June 9 at 4:15 AM. Review your changes and save again.',
      )
    })

    it('announces a day chosen in the calendar once the editor is interactive again', async () => {
      mountOvernight()
      await openEditor('batch')
      const status = must(q('[data-part="status"]', must(editor())))
      const inertAtWrite: boolean[] = []
      new MutationObserver(() => {
        if (status.textContent.trim() !== '') {
          inertAtWrite.push(status.closest('[inert]') !== null)
        }
      }).observe(status, {
        childList: true,
        characterData: true,
        subtree: true,
      })
      must(
        q('[data-scheduler-part="date-field"] [data-part="trigger"]'),
      ).click()
      await settle()
      expect(status.closest('[inert]')).not.toBeNull()
      const day = must(
        qa('[data-ghost-date-picker][role="dialog"] button').find(
          (button) => button.textContent.trim() === '10',
        ),
      )
      day.click()
      await vi.waitFor(() => {
        expect(editorStatus()).toBe(
          'Starts Thursday, June 10 at 1:15 AM, outside the times shown.',
        )
      })
      expect(q('[data-ghost-date-picker][role="dialog"]')).toBeNull()
      expect(inertAtWrite).toEqual([false])
    })

    it('uses the draftOutsideRange override', async () => {
      const draftOutsideRange = vi.fn(
        (proposed: SchedulerInterval) =>
          `Hors plage : ${proposed.start.toString()}`,
      )
      mountOvernight({ messages: { draftOutsideRange } })
      await openEditor('batch')
      await typeTime('10:15 PM')
      expect(noteText()).toBe(
        'Hors plage : 2027-06-09T22:15:00-05:00[America/Chicago]',
      )
    })
  })

  describe('overlap predicate', () => {
    it('narrows the lanes, the Overlaps text and the slot to the pairs that count', () => {
      const slot = vi.fn((props: { event: ResourceEvent }) => props.event.title)
      mountResources(
        { countsAsOverlap: sameResource },
        { slots: { event: slot } },
      )
      expect(resourceIds.map(lanesOf)).toEqual([
        '0 / 2',
        '0 / 1',
        '1 / 2',
        '0 / 1',
      ])
      expect(resourceIds.map(overlapsOf)).toEqual([
        'Overlaps North calibration',
        '',
        'Overlaps North deep field',
        '',
      ])
      expect(overlappingIds()).toEqual(['n1', 'n2'])
      // The row description starts with the same Overlaps cell.
      const described = must(row('n1')).getAttribute('aria-describedby')
      expect(q(`#${CSS.escape(must(described))}`)?.textContent.trim()).toBe(
        'Overlaps North calibration',
      )
      expect(
        slot.mock.calls.map(([props]) => [
          props.event.id,
          (props as unknown as { overlaps: string[] }).overlaps,
        ]),
      ).toEqual([
        ['n1', ['North calibration']],
        ['s1', []],
        ['n2', ['North deep field']],
        ['s2', []],
      ])
    })

    it('narrows the agenda overlaps line', () => {
      mountResources({ countsAsOverlap: sameResource }, { view: 'agenda' })
      expect(resourceIds.map(overlapsOf)).toEqual([
        'Overlaps North calibration',
        undefined,
        'Overlaps North deep field',
        undefined,
      ])
      expect(overlappingIds()).toEqual(['n1', 'n2'])
    })

    it('names only the pairs that count in the draft note and the acceptance', async () => {
      const harness = mountResources({ countsAsOverlap: sameResource })
      await openEditor('s2')
      await typeTime('10:00 AM')
      expect(
        q('[data-scheduler-part="draft-overlaps"]')?.textContent.trim(),
      ).toBe('Overlaps South comet watch.')
      await save()
      const { request, resolve } = must(harness.deferred[0])
      harness.events.value = harness.events.value.map((event) =>
        event.id === 's2' ? { ...event, ...request.proposed } : event,
      )
      resolve({ status: 'accepted' })
      await settle()
      expect(rootStatus()).toBe(
        'South survey moved to 10:00 AM to 11:00 AM. Overlaps South comet watch.',
      )
      expect(document.activeElement).toBe(row('s2'))
    })

    it('has no draft note when no intersecting event counts', async () => {
      mountResources({ countsAsOverlap: () => false })
      await openEditor('s2')
      await typeTime('10:00 AM')
      expect(q('[data-scheduler-part="ends-at"]')).not.toBeNull()
      expect(q('[data-scheduler-part="draft-overlaps"]')).toBeNull()
    })

    it('follows a replaced predicate without moving focus or announcing', async () => {
      const props = shallowReactive<Record<string, unknown>>({})
      mountResources(props)
      const focused = must(row('s1'))
      focused.focus()
      expect(resourceIds.map(lanesOf)).toEqual([
        '0 / 2',
        '1 / 2',
        '1 / 2',
        '0 / 2',
      ])
      props['countsAsOverlap'] = sameResource
      await settle()
      expect(lanesOf('s1')).toBe('0 / 1')
      expect(overlapsOf('s1')).toBe('')
      expect(row('s1')).toBe(focused)
      expect(document.activeElement).toBe(focused)
      expect(rootStatus()).toBe('')
    })

    it('follows a reactive field the predicate and the attributes read', async () => {
      const events = twoResourceEvents().map((event) => shallowReactive(event))
      mountResources(
        {
          countsAsOverlap: sameResource,
          eventAttrs: (event: ResourceEvent) => ({
            'data-resource': event.resource,
          }),
        },
        { events },
      )
      const focused = must(row('s1'))
      focused.focus()
      Object.assign(must(events[1]), { resource: 'north' })
      await settle()
      expect(resourceIds.map(lanesOf)).toEqual([
        '0 / 2',
        '1 / 2',
        '1 / 2',
        '0 / 1',
      ])
      expect(overlapsOf('n1')).toBe(
        'Overlaps South comet watch and North calibration',
      )
      expect(focused.dataset['resource']).toBe('north')
      expect(document.activeElement).toBe(focused)
      expect(rootStatus()).toBe('')
    })

    it('counts every pair and warns when the predicate throws or answers no boolean', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const props = shallowReactive<Record<string, unknown>>({
        countsAsOverlap: () => {
          throw new Error('No resource')
        },
      })
      mountResources(props)
      expect(overlapsOf('s2')).toBe('Overlaps North calibration')
      expect(warn.mock.calls.flat()).toEqual([
        expect.stringMatching(/GHOST107.*threw \(No resource\)/),
      ])
      warn.mockClear()
      props['countsAsOverlap'] = () => Promise.resolve(false)
      await settle()
      props['countsAsOverlap'] = () => undefined
      await settle()
      expect(overlapsOf('s2')).toBe('Overlaps North calibration')
      expect(warn.mock.calls.flat()).toEqual([
        expect.stringMatching(/GHOST108.*returned a promise/),
      ])
    })
  })

  describe('event attributes', () => {
    it.each(['timeline', 'agenda'] as const)(
      'renders class and data attributes on the event root only, in the %s',
      async (view) => {
        const classes: Record<string, unknown> = {
          n1: 'north',
          s1: ['south', 'watch'],
          n2: { north: true, hidden: false },
        }
        mountResources(
          {
            eventAttrs: (event: ResourceEvent) =>
              event.id === 's2'
                ? undefined
                : {
                    class: classes[event.id],
                    'data-resource': event.resource,
                    'data-priority': 2,
                    'data-shared': true,
                    'data-hold': false,
                    'data-owner': null,
                    'data-note': undefined,
                  },
          },
          { view },
        )
        const root = (id: string) => must(row(id) ?? item(id))
        expect(resourceIds.map((id) => root(id).className)).toEqual([
          'north',
          'south watch',
          'north',
          '',
        ])
        expect(root('n1').dataset).toMatchObject({
          resource: 'north',
          priority: '2',
          shared: '',
          eventId: 'n1',
        })
        for (const name of ['data-hold', 'data-owner', 'data-note']) {
          expect(root('n1').hasAttribute(name)).toBe(false)
        }
        expect(root('s2').hasAttribute('data-resource')).toBe(false)

        if (view === 'timeline') await openEditor('n1')
        expect(qa('[data-resource]')).toEqual(
          ['n1', 's1', 'n2'].map((id) => root(id)),
        )
      },
    )

    it('renders nothing on the empty row', () => {
      const eventAttrs = vi.fn(() => ({ 'data-resource': 'north' }))
      mountResources({ eventAttrs }, { events: [] })
      expect(eventAttrs).not.toHaveBeenCalled()
      expect(q('[data-resource]')).toBeNull()
    })

    it('keeps the attributes through a pending request and a rejection', async () => {
      const seen = new Set<unknown>()
      const events = twoResourceEvents()
      const harness = mountResources(
        {
          eventAttrs: (event: ResourceEvent) => {
            if (event.id === 's2') seen.add(event)
            return { class: 'telescope', 'data-resource': event.resource }
          },
        },
        { events },
      )
      const marks = () => [
        must(row('s2')).className,
        must(row('s2')).dataset['resource'],
      ]
      await openEditor('s2')
      await typeTime('10:00 AM')
      await save()
      expect(must(row('s2')).hasAttribute('data-pending')).toBe(true)
      expect(marks()).toEqual(['telescope', 'south'])
      cancelButton()?.click()
      await settle()
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'The dome is closed then.',
      })
      await settle()
      expect(must(row('s2')).hasAttribute('data-reschedule-error')).toBe(true)
      expect(marks()).toEqual(['telescope', 'south'])
      // It gets the record as supplied throughout.
      expect([...seen]).toEqual([events[3]])

      harness.events.value = events.map((event) => ({
        ...event,
        resource: 'north',
      }))
      await settle()
      expect(marks()).toEqual(['telescope', 'north'])
    })

    it.each(['timeline', 'agenda'] as const)(
      'drops every protected name with one warning each and keeps its own values, in the %s',
      (view) => {
        const warn = vi
          .spyOn(console, 'warn')
          .mockImplementation(() => undefined)
        const base = mountResources({}, { view })
        // Without the IDs, which differ between two schedulers.
        const markup = () =>
          must(
            q('[data-ghost-scheduler] > :is([role="grid"], [role="region"])'),
          ).outerHTML.replace(/v-\d+(-\d+)*/g, '')
        const expected = markup()
        base.wrapper.unmount()
        document.body.innerHTML = ''

        const onClick = vi.fn()
        const attributes: Record<string, unknown> = {
          id: 'mine',
          role: 'button',
          tabindex: 5,
          style: 'color: red',
          title: 'Mine',
          hidden: true,
          inert: true,
          draggable: true,
          lang: 'fr',
          dir: 'rtl',
          'aria-label': 'Mine',
          onClick,
          'data-part': 'mine',
          'data-scheduler-part': 'mine',
          'data-event-id': 'mine',
          'data-editable': false,
          'data-selected': true,
          'data-pending': true,
          'data-reschedule-error': true,
          'data-overlapping': true,
          'data-clipped-start': true,
          'data-clipped-end': true,
          'data-state': 'previewing',
          'data-repeated': true,
          'data-direction': 'back',
          'data-view': 'mine',
          'data-day': 'mine',
          'data-ghost-scheduler': true,
          'data-scheduler-editor': 'mine',
          'data-Pending': true,
        }
        mountResources({ eventAttrs: () => attributes }, { view })
        expect(markup()).toBe(expected)
        must(row('n1') ?? item('n1')).click()
        expect(onClick).not.toHaveBeenCalled()
        // data-Pending is data-pending, so it adds no second warning.
        const names = Object.keys(attributes).slice(0, -1)
        expect(
          warn.mock.calls.map(
            ([message]) =>
              /GHOST109.*returned "([^"]+)"/.exec(String(message))?.[1],
          ),
        ).toEqual(names)
      },
    )

    it('renders an event whose attributes throw without them, and logs one error', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mountResources({
        eventAttrs: (event: ResourceEvent) => {
          if (event.resource === 'south') throw new Error('No color')
          return { 'data-resource': event.resource }
        },
      })
      expect(qa('[data-part="row"]').map((r) => r.dataset['resource'])).toEqual(
        ['north', undefined, 'north', undefined],
      )
      expect(warn.mock.calls.flat()).toEqual([
        expect.stringMatching(/GHOST110.*event "s1" \(No color\)/),
      ])
    })
  })

  describe('changes while editing', () => {
    it('rewrites an untouched draft on another change, so Save calls nothing', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('10:00'), end: june8('11:00') }
          : event,
      )
      await settle()
      expect(timeInput()?.value).toBe('10:00 AM')
      expect(editorStatus()).toBe('Workshop changed to 10:00 AM to 11:00 AM.')
      await save()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
    })

    it('keeps an edited draft and asks for review', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('10:00'), end: june8('11:30') }
          : event,
      )
      await settle()
      expect(timeInput()?.value).toBe('11:00 AM')
      expect(editorStatus()).toBe(
        'Workshop changed to 10:00 AM to 11:30 AM. Review your changes and save again.',
      )
      expect(q('[data-scheduler-part="ends-at"]')?.textContent).toContain(
        'Ends 12:30 PM. 1 hour 30 minutes.',
      )
    })

    it('closes on removal and recovers focus to the next row', async () => {
      const harness = mountScheduler()
      await openEditor('standup')
      harness.events.value = harness.events.value.filter(
        (event) => event.id !== 'standup',
      )
      await settle()
      expect(editor()).toBeNull()
      expect(rootStatus()).toBe('Standup is no longer shown. Move canceled.')
      expect(document.activeElement).toBe(row('review'))
    })

    it('closes when the event becomes read-only', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop' ? { ...event, editable: false } : event,
      )
      await settle()
      expect(editor()).toBeNull()
      expect(rootStatus()).toBe('Workshop can no longer be rescheduled.')
      expect(document.activeElement).toBe(row('workshop'))
    })

    it('does not announce an optimistic change, and a restore with rejection announces only the reason', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      const original = harness.events.value
      harness.events.value = original.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('11:00'), end: june8('12:00') }
          : event,
      )
      await settle()
      expect(editorStatus()).toBe('')
      harness.events.value = original
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'Booked.',
      })
      await settle()
      expect(editorStatus()).toBe('Booked.')
      expect(timeInput()?.value).toBe('11:00 AM')
    })

    it('keeps a pending editor open when its event leaves, then recovers on acceptance', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeDate('2027-06-09')
      await save()
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? {
              ...event,
              start: chicago('2027-06-09T09:00', '-05:00'),
              end: chicago('2027-06-09T10:00', '-05:00'),
            }
          : event,
      )
      await settle()
      expect(editor()).not.toBeNull()
      expect(rootStatus()).toBe('')
      // Only the note of the date commit; the move itself is not announced.
      expect(editorStatus()).toBe(
        'Starts Wednesday, June 9 at 9:00 AM, outside the times shown.',
      )
      // The next row is removed meanwhile; recovery skips it.
      harness.events.value = harness.events.value.filter(
        (event) => event.id !== 'standup',
      )
      await settle()
      must(harness.deferred[0]).resolve({ status: 'accepted' })
      await settle()
      expect(editor()).toBeNull()
      expect(rootStatus()).toBe('Workshop moved. It is no longer shown.')
      expect(document.activeElement).toBe(row('review'))
    })

    it('announces the reason and noLongerShown when a rejected event is still not shown', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeDate('2027-06-09')
      await save()
      harness.events.value = harness.events.value.filter(
        (event) => event.id !== 'workshop',
      )
      await settle()
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'Booked.',
      })
      await settle()
      expect(editor()).toBeNull()
      expect(rootStatus()).toBe('Booked. Workshop is no longer shown.')
      expect(document.activeElement).toBe(row('standup'))
    })

    it('Close on a pending editor whose event left recovers and announces noLongerShown', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeDate('2027-06-09')
      await save()
      harness.events.value = harness.events.value.filter(
        (event) => event.id !== 'workshop',
      )
      await settle()
      must(cancelButton()).click()
      await settle()
      expect(rootStatus()).toBe('Workshop is no longer shown.')
      expect(document.activeElement).toBe(row('standup'))
    })

    it('closes a pending editor at the outcome when the event became read-only, keeping the reason on it', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      harness.bound.value = false
      await settle()
      expect(editor()).not.toBeNull()
      expect(editorStatus()).toBe('')
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'Booked.',
      })
      await settle()
      expect(editor()).toBeNull()
      expect(document.activeElement).toBe(row('workshop'))
      expect(row('workshop')?.hasAttribute('data-reschedule-error')).toBe(true)
      expect(
        q('[data-part="reschedule-button"]', must(row('workshop'))),
      ).toBeNull()
      expect(rootStatus()).toBe('Booked.')
    })

    it('keeps the editor open across a view change and returns focus in the new view', async () => {
      const harness = mountScheduler({
        attrs: { 'aria-labelledby': undefined, 'aria-label': 'Schedule' },
      })
      await openEditor('workshop')
      harness.view.value = 'agenda'
      await settle()
      expect(editor()).not.toBeNull()
      must(cancelButton()).click()
      await settle()
      expect(document.activeElement).toBe(
        q('[data-part="reschedule-button"]', must(item('workshop'))),
      )
    })
  })

  describe('canceled outcome', () => {
    const cancelFirst = async (harness: Harness) => {
      must(harness.deferred[0]).resolve({ status: 'canceled' })
      await settle()
    }

    it('returns to Editing with the draft and says nothing', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'Booked.',
      })
      await settle()
      expect(editorStatus()).toBe('Booked.')
      await typeTime('1:00 PM')
      await save()
      must(saveButton()).focus()
      const before = editorStatus()
      must(harness.deferred[1]).resolve({ status: 'canceled' })
      await settle()
      expect(timeInput()?.value).toBe('1:00 PM')
      expect(timeInput()?.disabled).toBe(false)
      expect(saveButton()?.textContent).toBe('Save')
      expect(document.activeElement).toBe(saveButton())
      // The earlier reason went with the new request; nothing replaces it.
      expect(q('[data-scheduler-part="reschedule-error"]')).toBeNull()
      expect(editorStatus()).toBe(before)
      expect(rootStatus()).toBe('')
      // The same draft can be saved again.
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(3)
      expect(must(harness.deferred[2]).request).toEqual(
        must(harness.deferred[1]).request,
      )
    })

    it('removes the pending text of a closed editor, without an error or a warning', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      must(cancelButton()).click()
      await settle()
      expect(row('workshop')?.hasAttribute('data-pending')).toBe(true)
      await cancelFirst(harness)
      expect(row('workshop')?.hasAttribute('data-pending')).toBe(false)
      expect(row('workshop')?.hasAttribute('data-reschedule-error')).toBe(false)
      expect(q('[data-part="event-status"]', must(row('workshop')))).toBeNull()
      expect(document.activeElement).toBe(row('workshop'))
      expect(rootStatus()).toBe('')
      expect(warn).not.toHaveBeenCalled()
    })

    it('says nothing about an early change that is restored with it', async () => {
      const harness = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      const original = harness.events.value
      harness.events.value = original.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('11:00'), end: june8('12:00') }
          : event,
      )
      await settle()
      harness.events.value = original
      await cancelFirst(harness)
      expect(timeInput()?.value).toBe('11:00 AM')
      expect(editorStatus()).toBe('')
      expect(rootStatus()).toBe('')
    })

    it('closes the editor of an event that has gone, or can no longer be changed', async () => {
      const gone = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      gone.events.value = gone.events.value.filter(
        (event) => event.id !== 'workshop',
      )
      await settle()
      await cancelFirst(gone)
      expect(editor()).toBeNull()
      expect(rootStatus()).toBe('Workshop is no longer shown.')
      expect(document.activeElement).toBe(row('standup'))
      gone.wrapper.unmount()

      const readOnly = mountScheduler()
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await save()
      readOnly.bound.value = false
      await settle()
      await cancelFirst(readOnly)
      expect(editor()).toBeNull()
      expect(document.activeElement).toBe(row('workshop'))
      expect(row('workshop')?.hasAttribute('data-reschedule-error')).toBe(false)
      expect(rootStatus()).toBe('')
    })
  })

  describe('focus continuity and recovery', () => {
    it('recovers focus to the next row when the focused event is removed', async () => {
      const harness = mountScheduler()
      must(row('standup')).focus()
      harness.events.value = harness.events.value.filter(
        (event) => event.id !== 'standup',
      )
      await settle()
      expect(document.activeElement).toBe(row('review'))
      expect(rootStatus()).toBe('Standup is no longer shown.')
    })

    it('recovers to the next event that day, then the day section, in the agenda', async () => {
      const harness = mountScheduler({
        view: 'agenda',
        attrs: { 'aria-labelledby': undefined, 'aria-label': 'Agenda' },
      })
      must(q('[data-part="reschedule-button"]', must(item('standup')))).focus()
      harness.events.value = harness.events.value.filter(
        (event) => event.id !== 'standup',
      )
      await settle()
      expect(document.activeElement).toBe(
        q('[data-part="reschedule-button"]', must(item('review'))),
      )
      must(q('[data-part="reschedule-button"]', must(item('review')))).focus()
      harness.events.value = []
      await settle()
      expect(document.activeElement).toBe(q('[data-part="day"]'))
    })

    it('moves focus from the empty grid to the new Tab stop row when events appear', async () => {
      const harness = mountScheduler({ events: [] })
      const grid = must(q('[role="grid"]'))
      expect(grid.getAttribute('tabindex')).toBe('0')
      grid.focus()
      harness.events.value = dayFixture()
      await settle()
      // The grid stops being a Tab stop, so focus follows the roving stop
      // instead of staying where the row keys are not handled.
      expect(grid.hasAttribute('tabindex')).toBe(false)
      expect(document.activeElement).toBe(row('workshop'))
      expect(row('workshop')?.getAttribute('tabindex')).toBe('0')
      key(must(row('workshop')), 'ArrowDown')
      expect(document.activeElement).toBe(row('standup'))
      expect(rootStatus()).toBe('')
    })

    it('keeps focus on the same event by ID across a reorder', async () => {
      const harness = mountScheduler()
      must(row('review')).focus()
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'review'
          ? { ...event, start: june8('08:00'), end: june8('08:30') }
          : event,
      )
      await settle()
      expect(document.activeElement).toBe(row('review'))
      expect(
        qa('[data-part="row"][data-event-id]')[0]?.dataset['eventId'],
      ).toBe('review')
    })

    it('moves focus to the event in the new view on a view change', async () => {
      const harness = mountScheduler({
        attrs: { 'aria-labelledby': undefined, 'aria-label': 'Schedule' },
      })
      must(row('lunch')).focus()
      harness.view.value = 'agenda'
      await settle()
      expect(document.activeElement).toBe(item('lunch'))
      harness.view.value = 'timeline'
      await settle()
      expect(document.activeElement).toBe(row('lunch'))
    })

    it('keeps focus on the event in the agenda when its focused button goes away', async () => {
      const harness = mountScheduler({
        view: 'agenda',
        attrs: { 'aria-labelledby': undefined, 'aria-label': 'Agenda' },
      })
      const events = dayFixture().map((event) => shallowReactive({ ...event }))
      harness.events.value = events
      await settle()
      const rescheduleButton = (id: string) =>
        q('[data-part="reschedule-button"]', must(item(id)))
      // Made read-only in place: no time changed, only the button is removed.
      must(rescheduleButton('standup')).focus()
      must(events.find((event) => event.id === 'standup')).editable = false
      await settle()
      expect(rescheduleButton('standup')).toBeNull()
      expect(document.activeElement).toBe(item('standup'))
      // The whole scheduler made read-only.
      must(rescheduleButton('review')).focus()
      harness.bound.value = false
      await settle()
      expect(document.activeElement).toBe(item('review'))
    })

    it('does not move focus when focus is outside the scheduler', async () => {
      const harness = mountScheduler()
      const outside = document.createElement('button')
      document.body.append(outside)
      outside.focus()
      harness.events.value = harness.events.value.filter(
        (event) => event.id !== 'workshop',
      )
      await settle()
      expect(document.activeElement).toBe(outside)
      expect(rootStatus()).toBe('')
    })
  })

  describe('exposed methods', () => {
    it('focusEvent, openReschedule and announce follow their rules', async () => {
      const harness = mountScheduler()
      const api = harness.scheduler()
      expect(api.focusEvent('lunch')).toBe(true)
      expect(document.activeElement).toBe(row('lunch'))
      expect(api.focusEvent('missing')).toBe(false)
      expect(api.openReschedule('lunch')).toBe(false)
      expect(api.openReschedule('missing')).toBe(false)
      api.announce('Follow-up moved.')
      await settle()
      expect(rootStatus()).toBe('Follow-up moved.')
      expect(api.openReschedule('workshop')).toBe(true)
      await settle()
      expect(api.openReschedule('review')).toBe(false)
      expect(api.focusEvent('lunch')).toBe(false)
      api.announce('Inside the editor.')
      await settle()
      expect(editorStatus()).toBe('Inside the editor.')
    })

    it('offers nothing without requestReschedule', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const harness = mountScheduler({ requestReschedule: null })
      expect(q('[data-part="reschedule-button"]')).toBeNull()
      expect(harness.scheduler().openReschedule('workshop')).toBe(false)
      expect(
        warn.mock.calls.some(([message]) =>
          String(message).includes('GHOST102'),
        ),
      ).toBe(true)
    })
  })

  describe('messages and locale', () => {
    it('passes every date picker label and renders French previous and next text', async () => {
      mountScheduler({
        messages: {
          datePickerTrigger: 'Choisir la date',
          datePickerDialog: 'Choisir une date',
          datePickerClose: 'Fermer le calendrier',
          calendarPrevious: 'Mois précédent',
          calendarNext: 'Mois suivant',
          calendarNavigation: 'Navigation du calendrier',
        },
      })
      await openEditor('workshop')
      const trigger = must(q('[data-scheduler-part="date-field"] button'))
      expect(trigger.getAttribute('aria-label')).toBe('Choisir la date')
      trigger.click()
      await settle()
      const dialog = must(q('[role="dialog"][data-ghost-date-picker]'))
      expect(dialog.getAttribute('aria-label')).toBe('Choisir une date')
      expect(dialog.textContent).toContain('Mois précédent')
      expect(dialog.textContent).toContain('Mois suivant')
      expect(
        q('[aria-label="Navigation du calendrier"]', dialog),
      ).not.toBeNull()
      expect(q('[aria-label="Fermer le calendrier"]', dialog)).not.toBeNull()
    })

    it('uses the selectButtonLabel and selectButton overrides', () => {
      mountScheduler({
        selectedEvents: [],
        messages: {
          selectButtonLabel: 'Choisir',
          selectButton: (event) => `Choisir ${event.title}`,
        },
      })
      const select = must(
        q('[data-part="select-button"]', must(row('workshop'))),
      )
      expect(select.textContent.trim()).toBe('Choisir')
      expect(select.getAttribute('aria-label')).toBe('Choisir Workshop')
    })

    it('writes 24-hour, zero-padded times and hints in a 24-hour locale', async () => {
      mountScheduler({ locale: 'en-GB' })
      expect(
        q('[data-part="time"]', must(row('workshop')))?.textContent.trim(),
      ).toMatch(/^09:00 to 10:00, 1 hour/)
      expect(qa('[data-part="hour"]')[0]?.textContent).toBe('00:00')
      await openEditor('workshop')
      expect(timeInput()?.value).toBe('09:00')
      expect(q('[data-scheduler-part="time-field"]')?.textContent).toContain(
        'For example, 09:30 or 21:30.',
      )
      await typeTime('nine')
      await save()
      expect(
        q('[data-scheduler-part="time-field"] [data-part="error"]')
          ?.textContent,
      ).toBe('Enter a time like 09:30 or 21:30.')
    })

    it('keeps the 12-hour time text and hints in en-US', async () => {
      mountScheduler()
      await openEditor('workshop')
      expect(timeInput()?.value).toBe('9:00 AM')
      expect(q('[data-scheduler-part="time-field"]')?.textContent).toContain(
        'For example, 9:30 AM or 21:30.',
      )
    })

    it('uses overridden messages for rendered and announced text', async () => {
      const harness = mountScheduler({
        locale: 'fr-FR',
        parseTime: (text) => {
          const match = /^(\d{1,2}) h (\d{2})$/.exec(text.trim())
          return match
            ? new Time(Number(match[1]), Number(match[2]))
            : undefined
        },
        formatTime: (time) =>
          `${String(time.hour)} h ${String(time.minute).padStart(2, '0')}`,
        messages: {
          timeRange: (start, end) => `${start} à ${end}`,
          duration: (hours, minutes) =>
            hours > 0
              ? `${String(hours)} h ${String(minutes)} min`
              : `${String(minutes)} min`,
          eventTime: (interval, duration) => `${interval}, ${duration}`,
          timeZoneLabel: (_format, zone) => `Heures de ${zone}`,
          overlaps: (titles) =>
            titles.length ? `Chevauche ${titles.join(' et ')}` : '',
          rescheduleButton: 'Replanifier',
          moved: (event) => `${event.title} déplacé.`,
          endsAt: () => 'Fin bientôt.',
          draftOutsideRange: () => 'Début hors des heures affichées.',
          editorCurrent: () => 'Actuellement.',
          editorTitle: (event) => `Replanifier ${event.title}`,
        },
      })
      expect(q('[data-part="time-zone"]')?.textContent.trim()).toBe(
        'Heures de America/Chicago',
      )
      expect(
        q('[data-part="time"]', must(row('workshop')))?.textContent,
      ).toMatch(/^0?9:00 à 10:00, 1 h 0 min/)
      expect(
        q('[data-part="overlaps"]', must(row('workshop')))?.textContent.trim(),
      ).toBe('Chevauche Standup')
      await openEditor('workshop')
      expect(timeInput()?.value).toBe('9 h 00')
      await typeDate('2027-06-09')
      expect(
        q(
          '[data-scheduler-part="draft-outside-range"] [data-part="message"]',
        )?.textContent.trim(),
      ).toBe('Début hors des heures affichées.')
      expect(editorStatus()).toBe('Début hors des heures affichées.')
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      expect(
        q('[data-scheduler-part="time-field"] [data-part="error"]')
          ?.textContent ?? '',
      ).toBe('')
    })
  })

  describe('development warnings', () => {
    it('warns about a missing name, duplicates, inverted events, an unknown zone and unpaired parsing', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mountScheduler({
        attrs: { 'aria-labelledby': undefined },
        timeZone: 'Mars/Olympus_Mons',
        parseTime: () => undefined,
        events: [
          ...dayFixture(),
          {
            id: 'workshop',
            title: 'Copy',
            start: june8('15:00'),
            end: june8('16:00'),
          },
          {
            id: 'flat',
            title: 'Flat',
            start: june8('15:00'),
            end: june8('15:00'),
          },
        ],
      })
      const codes = warn.mock.calls.map(
        ([message]) => /GHOST\d{3}/.exec(String(message))?.[0],
      )
      expect(codes).toEqual(
        expect.arrayContaining([
          'GHOST097',
          'GHOST098',
          'GHOST099',
          'GHOST101',
          'GHOST103',
        ]),
      )
      // An unknown zone shows UTC, and the label says so.
      expect(q('[data-part="time-zone"]')?.textContent).toContain('(UTC)')
    })

    it('warns when a non-English locale uses the English Start time defaults', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mountScheduler({ locale: 'fi-FI' })
      expect(
        warn.mock.calls.some(([message]) =>
          String(message).includes('GHOST104'),
        ),
      ).toBe(true)
    })
  })

  describe('hydration', () => {
    it.each(['timeline', 'days', 'agenda'] as const)(
      'hydrates the %s without mismatches, announcements or focus moves',
      async (view) => {
        const Page = defineComponent({
          setup: () => () =>
            h(GhostScheduler, {
              'aria-label': 'Schedule',
              events: dayFixture(),
              range: DAY,
              timeZone: CHICAGO,
              view,
              selectedEvents: ['workshop'],
              requestReschedule: () => ({ status: 'accepted' as const }),
            }),
        })
        const host = document.createElement('div')
        document.body.append(host)
        host.innerHTML = await renderToString(createSSRApp(Page))
        const serverHtml = host.innerHTML
        const client = createSSRApp(Page)
        const warnings: string[] = []
        client.config.warnHandler = (message) => {
          warnings.push(message)
        }
        const warn = vi
          .spyOn(console, 'warn')
          .mockImplementation(() => undefined)
        client.mount(host)
        await settle()
        expect(warnings).toEqual([])
        expect(warn.mock.calls.flat().join(' ')).not.toContain('Hydration')
        expect(document.activeElement).toBe(document.body)
        expect(host.innerHTML).toBe(serverHtml)
        client.unmount()
      },
    )

    it.each(['timeline', 'days', 'agenda'] as const)(
      'hydrates the %s with resources',
      async (view) => {
        const Page = defineComponent({
          setup: () => () =>
            h(GhostScheduler<ResourceEvent>, {
              'aria-label': 'Telescopes',
              events: twoResourceEvents().filter(
                ({ resource }) => resource !== 'both',
              ),
              range: twoResourceRange,
              timeZone: CHICAGO,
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
        })
        const host = document.createElement('div')
        document.body.append(host)
        host.innerHTML = await renderToString(createSSRApp(Page))
        const serverHtml = host.innerHTML
        expect(serverHtml).toContain('data-part="resource"')
        const warn = vi
          .spyOn(console, 'warn')
          .mockImplementation(() => undefined)
        const client = createSSRApp(Page)
        client.mount(host)
        await settle()
        expect(warn).not.toHaveBeenCalled()
        expect(host.innerHTML).toBe(serverHtml)
        client.unmount()
      },
    )

    it.each(['timeline', 'days', 'agenda'] as const)(
      'hydrates the %s with all-day events',
      async (view) => {
        const Page = defineComponent({
          setup: () => () =>
            h(GhostScheduler, {
              'aria-label': 'Schedule',
              events: dayFixture(),
              range: DAY,
              timeZone: CHICAGO,
              view,
              allDayEvents: [
                {
                  id: 'conference',
                  title: 'Conference',
                  start: toCalendarDate(DAY.start).subtract({ days: 1 }),
                  end: toCalendarDate(DAY.start),
                },
              ],
              requestReschedule: () => ({ status: 'accepted' as const }),
            }),
        })
        const host = document.createElement('div')
        document.body.append(host)
        host.innerHTML = await renderToString(createSSRApp(Page))
        const serverHtml = host.innerHTML
        expect(serverHtml).toContain('data-part="all-day-event"')
        const warn = vi
          .spyOn(console, 'warn')
          .mockImplementation(() => undefined)
        const client = createSSRApp(Page)
        client.mount(host)
        await settle()
        expect(warn).not.toHaveBeenCalled()
        expect(host.innerHTML).toBe(serverHtml)
        client.unmount()
      },
    )

    it.each(['timeline', 'agenda'] as const)(
      'hydrates the %s with an overlap predicate and event attributes',
      async (view) => {
        const Page = defineComponent({
          setup: () => () =>
            h(GhostScheduler<ResourceEvent>, {
              'aria-label': 'Telescopes',
              events: twoResourceEvents(),
              range: twoResourceRange,
              timeZone: CHICAGO,
              view,
              countsAsOverlap: sameResource,
              requestReschedule: () => ({ status: 'accepted' as const }),
              eventAttrs: (event: ResourceEvent) => ({
                class: ['telescope', event.resource],
                'data-resource': event.resource,
                'data-shared': event.resource === 'both',
                'data-booked': true,
              }),
            }),
        })
        const host = document.createElement('div')
        document.body.append(host)
        host.innerHTML = await renderToString(createSSRApp(Page))
        const serverHtml = host.innerHTML
        expect(serverHtml).toContain('data-resource="south"')
        const warn = vi
          .spyOn(console, 'warn')
          .mockImplementation(() => undefined)
        const client = createSSRApp(Page)
        client.mount(host)
        await settle()
        expect(warn).not.toHaveBeenCalled()
        expect(host.innerHTML).toBe(serverHtml)
        client.unmount()
      },
    )
  })
})

describe('GhostScheduler direct dragging', () => {
  /*
   * jsdom has no layout. The hour-size probe the scheduler measures at
   * activation reports HOUR pixels, and the grid reports a tall viewport, so
   * the test pointer stays out of the auto-scroll zones.
   */
  const HOUR = 48
  const START_Y = 500
  /** Where the timeline is on screen; a page scroll moves it. */
  let gridTop = 0
  const toChicago = (value: ZonedDateTime) => toTimeZone(value, CHICAGO)
  let nextPointerId = 0

  function mountForDrag(options: HarnessOptions = {}): Harness {
    gridTop = 0
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const height = this.style.cssText.includes(
          '--ghost-scheduler-hour-size',
        )
          ? HOUR
          : 0
        const top = this.getAttribute('role') === 'grid' ? gridTop : 0
        return {
          x: 0,
          y: top,
          top,
          left: 0,
          bottom: top + height,
          right: 0,
          width: 0,
          height,
          toJSON: () => ({}),
        }
      },
    )
    const harness = mountScheduler(options)
    tallGrid()
    return harness
  }

  /* The grid is re-created when the view returns to the timeline. */
  function tallGrid(): void {
    const grid = q('[role="grid"]')
    if (grid) Object.defineProperty(grid, 'clientHeight', { value: 2000 })
  }

  const frame = () =>
    new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        resolve()
      })
    })

  function pointer(
    type: string,
    target: EventTarget,
    init: PointerEventInit,
  ): PointerEvent {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      pointerType: 'mouse',
      clientX: 100,
      ...init,
    })
    target.dispatchEvent(event)
    return event
  }

  function body(id: string): HTMLElement {
    const element = row(id)
    if (!element) throw new Error(`no row ${id}`)
    return element
  }

  const timeText = (id: string) =>
    q(
      `#${CSS.escape(body(id).getAttribute('aria-labelledby')?.split(' ')[1] ?? '')}`,
    )?.textContent.trim()
  const overlapsCell = (id: string) =>
    q('[data-part="overlaps"]', body(id))?.textContent.trim()

  /** Presses an event body, passes the threshold, moves `minutes` of elapsed time, waits a frame. */
  async function startDrag(
    id: string,
    minutes: number,
    pointerType = 'mouse',
  ): Promise<number> {
    nextPointerId += 1
    const pointerId = nextPointerId
    pointer('pointerdown', body(id), {
      pointerId,
      pointerType,
      clientY: START_Y,
    })
    pointer('pointermove', window, {
      pointerId,
      pointerType,
      clientY: START_Y + (minutes < 0 ? -5 : 5),
    })
    await moveTo(pointerId, minutes, pointerType)
    return pointerId
  }

  async function moveTo(
    pointerId: number,
    minutes: number,
    pointerType = 'mouse',
  ): Promise<void> {
    pointer('pointermove', window, {
      pointerId,
      pointerType,
      clientY: START_Y + (minutes / 60) * HOUR,
    })
    await frame()
    await flushPromises()
  }

  async function release(pointerId: number, minutes: number): Promise<void> {
    pointer('pointerup', window, {
      pointerId,
      clientY: START_Y + (minutes / 60) * HOUR,
    })
    await settle()
  }

  const describeRequest = (request: SchedulerRequest) => ({
    eventId: request.eventId,
    original: [
      request.original.start.toString(),
      request.original.end.toString(),
    ],
    proposed: [
      request.proposed.start.toString(),
      request.proposed.end.toString(),
    ],
  })

  it('gives editable, non-pending timeline events a drag target and behavioral styles, and nothing else', async () => {
    const harness = mountForDrag({
      events: [
        ...dayFixture(),
        {
          id: 'allday',
          title: 'All day',
          start: chicago('2027-06-07T22:00', '-05:00'),
          end: chicago('2027-06-09T02:00', '-05:00'),
          editable: true,
        },
      ],
    })
    expect(body('workshop').style.getPropertyValue('touch-action')).toBe(
      'pan-x pan-y',
    )
    expect(body('workshop').style.getPropertyValue('user-select')).toBe('none')
    // Read-only, and longer than the range: no target, touch stays passive.
    expect(body('lunch').style.getPropertyValue('touch-action')).toBe('')
    expect(body('allday').style.getPropertyValue('touch-action')).toBe('')
    const down = pointer('pointerdown', body('lunch'), {
      pointerId: 1,
      clientY: START_Y,
    })
    expect(down.defaultPrevented).toBe(false)

    // Pending: no target until the outcome.
    await openEditor('workshop')
    await typeTime('11:00 AM')
    await save()
    expect(body('workshop').style.getPropertyValue('touch-action')).toBe('')
    const pending = pointer('pointerdown', body('workshop'), {
      pointerId: 2,
      clientY: START_Y,
    })
    expect(pending.defaultPrevented).toBe(false)

    // Without requestReschedule nothing is draggable.
    harness.bound.value = false
    await settle()
    expect(body('call').style.getPropertyValue('touch-action')).toBe('')
  })

  it('previews a snapped move with its overlaps, focuses the row on activation, and requests once on release', async () => {
    const harness = mountForDrag()
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    nextPointerId += 1
    const pointerId = nextPointerId
    const down = pointer('pointerdown', body('workshop'), {
      pointerId,
      clientY: START_Y,
    })
    // Mouse presses select no text and do not move focus.
    expect(down.defaultPrevented).toBe(true)
    pointer('pointermove', window, { pointerId, clientY: START_Y + 3 })
    await frame()
    expect(document.activeElement).toBe(outside)
    expect(body('workshop').hasAttribute('data-state')).toBe(false)

    // 116 minutes snaps to 11:00 AM.
    await moveTo(pointerId, 116)
    expect(document.activeElement).toBe(body('workshop'))
    expect(body('workshop').getAttribute('data-state')).toBe('previewing')
    expect(
      body('workshop').style.getPropertyValue('--ghost-scheduler-offset'),
    ).toBe(String(11 * 60))
    expect(timeText('workshop')).toBe('11:00 AM to 12:00 PM, 1 hour')
    expect(overlapsCell('workshop')).toBe('Overlaps Design review')
    expect(body('workshop').hasAttribute('data-overlapping')).toBe(true)
    // Lanes of other events do not change during a drag.
    expect(
      body('standup').style.getPropertyValue('--ghost-scheduler-lanes'),
    ).toBe('2')
    expect(harness.requestReschedule).not.toHaveBeenCalled()
    expect(harness.scheduler().focusEvent('review')).toBe(false)
    expect(harness.scheduler().openReschedule('review')).toBe(false)
    // Row keys wait for the drag.
    key(body('workshop'), 'ArrowDown')
    expect(document.activeElement).toBe(body('workshop'))

    await release(pointerId, 120)
    expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
    expect(describeRequest(must(harness.deferred[0]).request)).toEqual({
      eventId: 'workshop',
      original: [
        '2027-06-08T09:00:00-05:00[America/Chicago]',
        '2027-06-08T10:00:00-05:00[America/Chicago]',
      ],
      proposed: [
        '2027-06-08T11:00:00-05:00[America/Chicago]',
        '2027-06-08T12:00:00-05:00[America/Chicago]',
      ],
    })
    // The proposal is not shown as booked: authoritative times and pending text.
    expect(body('workshop').hasAttribute('data-state')).toBe(false)
    expect(timeText('workshop')).toBe('9:00 AM to 10:00 AM, 1 hour')
    expect(body('workshop').hasAttribute('data-pending')).toBe(true)
    expect(document.activeElement).toBe(body('workshop'))
    // The click that ends a drag does not reveal or refocus anything.
    body('workshop').click()
    expect(rootStatus()).toBe('')
  })

  it('follows the overlap predicate in the preview, keeps every lane and the event attributes', async () => {
    const countsAsOverlap = vi.fn(sameResource)
    const events = twoResourceEvents()
    mountForDrag({
      events,
      range: twoResourceRange,
      attrs: {
        countsAsOverlap,
        eventAttrs: (event: ResourceEvent) => ({
          'data-resource': event.resource,
        }),
      },
    })
    const lanes = resourceIds.map(lanesOf)
    countsAsOverlap.mockClear()
    // South survey from 11:00 to 10:00 AM.
    const pointerId = await startDrag('s2', -60)
    expect(timeText('s2')).toBe('10:00 AM to 11:00 AM, 1 hour')
    expect(overlapsCell('s2')).toBe('Overlaps South comet watch')
    expect(resourceIds.map(lanesOf)).toEqual(lanes)
    expect(body('s2').dataset['resource']).toBe('south')
    // The moved record comes first, with its authoritative times.
    for (const [moved] of countsAsOverlap.mock.calls) {
      expect(moved).toBe(events[3])
    }
    expect(countsAsOverlap.mock.calls.map(([, other]) => other.id)).toEqual(
      expect.arrayContaining(['n1', 's1', 'n2']),
    )
    await release(pointerId, -60)
  })

  it('makes the same request as the editor for the same start', async () => {
    const dragged = mountForDrag({ events: dayFixture() })
    const pointerId = await startDrag('workshop', 120)
    await release(pointerId, 120)
    const fromDrag = describeRequest(must(dragged.deferred[0]).request)
    dragged.wrapper.unmount()
    mounted.length = 0
    document.body.innerHTML = ''

    const edited = mountScheduler({ events: dayFixture() })
    await openEditor('workshop')
    await typeTime('11:00 AM')
    await save()
    expect(describeRequest(must(edited.deferred[0]).request)).toEqual(fromDrag)
  })

  it('proposes the fall drops one hour apart, and keeps the elapsed duration across the spring change', async () => {
    const backup: Appointment = {
      id: 'backup',
      title: 'Backup',
      start: chicago('2027-11-07T00:30', '-05:00'),
      end: chicago('2027-11-07T01:30', '-05:00'),
      editable: true,
    }
    const fall = mountForDrag({ events: [backup], range: FALL })
    let pointerId = await startDrag('backup', 60)
    expect(timeText('backup')).toBe(
      '1:30 AM (UTC-5, first) to 1:30 AM (UTC-6, second), 1 hour',
    )
    await release(pointerId, 60)
    // One outstanding request per event: drop B waits for drop A's outcome.
    expect(fall.requestReschedule).toHaveBeenCalledTimes(1)
    fall.deferred[0]?.resolve({ status: 'rejected', message: 'No.' })
    await settle()
    pointerId = await startDrag('backup', 120)
    expect(timeText('backup')).toBe(
      '1:30 AM (UTC-6, second) to 2:30 AM, 1 hour',
    )
    await release(pointerId, 120)
    expect(
      fall.deferred.map((entry) => describeRequest(entry.request).proposed[0]),
    ).toEqual([
      '2027-11-07T01:30:00-05:00[America/Chicago]',
      '2027-11-07T01:30:00-06:00[America/Chicago]',
    ])
    fall.wrapper.unmount()
    mounted.length = 0
    document.body.innerHTML = ''

    const spring = mountForDrag({
      events: [
        {
          id: 'deploy',
          title: 'Night deploy',
          start: chicago('2027-03-14T00:00', '-06:00'),
          end: chicago('2027-03-14T01:30', '-06:00'),
          editable: true,
        },
      ],
      range: SPRING,
    })
    pointerId = await startDrag('deploy', 90)
    expect(timeText('deploy')).toBe(
      '1:30 AM (UTC-6) to 4:00 AM (UTC-5), 1 hour 30 minutes',
    )
    await release(pointerId, 90)
    expect(describeRequest(must(spring.deferred[0]).request)).toEqual({
      eventId: 'deploy',
      original: [
        '2027-03-14T00:00:00-06:00[America/Chicago]',
        '2027-03-14T01:30:00-06:00[America/Chicago]',
      ],
      proposed: [
        '2027-03-14T01:30:00-06:00[America/Chicago]',
        '2027-03-14T04:00:00-05:00[America/Chicago]',
      ],
    })
  })

  it('follows snapMinutes', async () => {
    const harness = mountForDrag({ snapMinutes: 60 })
    const pointerId = await startDrag('workshop', 100)
    expect(timeText('workshop')).toBe('11:00 AM to 12:00 PM, 1 hour')
    await release(pointerId, 80)
    expect(describeRequest(must(harness.deferred[0]).request).proposed).toEqual(
      [
        '2027-06-08T10:00:00-05:00[America/Chicago]',
        '2027-06-08T11:00:00-05:00[America/Chicago]',
      ],
    )
  })

  it('treats a press without movement as a click that focuses the row, and an unchanged drop as nothing', async () => {
    const harness = mountForDrag()
    pointer('pointerdown', body('review'), { pointerId: 40, clientY: START_Y })
    pointer('pointermove', window, { pointerId: 40, clientY: START_Y + 2 })
    pointer('pointerup', window, { pointerId: 40, clientY: START_Y + 2 })
    await settle()
    expect(document.activeElement).toBe(body('review'))
    expect(body('review').hasAttribute('data-state')).toBe(false)

    const pointerId = await startDrag('workshop', 30)
    await moveTo(pointerId, 4)
    expect(timeText('workshop')).toBe('9:00 AM to 10:00 AM, 1 hour')
    await release(pointerId, 4)
    expect(harness.requestReschedule).not.toHaveBeenCalled()
    expect(rootStatus()).toBe('')
  })

  it('cancels on Escape, prevented only while a drag is active, and on every interruption', async () => {
    const harness = mountForDrag()
    const idle = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    })
    body('workshop').dispatchEvent(idle)
    expect(idle.defaultPrevented).toBe(false)

    const interruptions: [string, (pointerId: number) => void][] = [
      [
        'Escape',
        () => {
          const escape = new KeyboardEvent('keydown', {
            key: 'Escape',
            bubbles: true,
            cancelable: true,
          })
          body('workshop').dispatchEvent(escape)
          expect(escape.defaultPrevented).toBe(true)
        },
      ],
      [
        'pointercancel',
        (pointerId) => pointer('pointercancel', window, { pointerId }),
      ],
      [
        'lost capture',
        (pointerId) => {
          // The pressed row losing its implicit touch capture to the grid
          // bubbles to the grid too, and is not an interruption.
          body('workshop').dispatchEvent(
            new PointerEvent('lostpointercapture', {
              pointerId,
              bubbles: true,
            }),
          )
          expect(body('workshop').getAttribute('data-state')).toBe('previewing')
          q('[role="grid"]')?.dispatchEvent(
            new PointerEvent('lostpointercapture', { pointerId }),
          )
        },
      ],
      ['blur', () => window.dispatchEvent(new Event('blur'))],
      [
        'hidden page',
        () => {
          const hidden = vi
            .spyOn(document, 'visibilityState', 'get')
            .mockReturnValue('hidden')
          document.dispatchEvent(new Event('visibilitychange'))
          hidden.mockRestore()
        },
      ],
      [
        'second touch',
        () =>
          pointer('pointerdown', document.body, {
            pointerId: 999,
            pointerType: 'touch',
            isPrimary: false,
          }),
      ],
    ]
    for (const [name, interrupt] of interruptions) {
      const pointerId = await startDrag('workshop', 120)
      expect(body('workshop').getAttribute('data-state'), name).toBe(
        'previewing',
      )
      interrupt(pointerId)
      await settle()
      expect(body('workshop').hasAttribute('data-state'), name).toBe(false)
      expect(timeText('workshop'), name).toBe('9:00 AM to 10:00 AM, 1 hour')
      await release(pointerId, 120)
      expect(harness.requestReschedule, name).not.toHaveBeenCalled()
      expect(document.activeElement, name).toBe(body('workshop'))
    }
    expect(rootStatus()).toBe('')
  })

  it('cancels and announces when the dragged times change elsewhere, and continues on a title change or reorder', async () => {
    const harness = mountForDrag()
    let pointerId = await startDrag('workshop', 120)
    harness.events.value = harness.events.value.map((event) =>
      event.id === 'workshop'
        ? { ...event, start: june8('10:00'), end: june8('11:00') }
        : event,
    )
    await settle()
    expect(rootStatus()).toBe(
      'Workshop changed to 10:00 AM to 11:00 AM. Move canceled.',
    )
    expect(body('workshop').hasAttribute('data-state')).toBe(false)
    expect(timeText('workshop')).toBe('10:00 AM to 11:00 AM, 1 hour')
    expect(document.activeElement).toBe(body('workshop'))
    await release(pointerId, 120)
    expect(harness.requestReschedule).not.toHaveBeenCalled()

    // The same instants in another zone are not a change.
    pointerId = await startDrag('call', 60)
    harness.events.value = harness.events.value.map((event) =>
      event.id === 'call'
        ? {
            ...event,
            title: 'Team call',
            start: toChicago(event.start),
            end: toChicago(event.end),
          }
        : event,
    )
    await settle()
    // A reorder: an event inserted first in `events`.
    harness.events.value = [
      {
        id: 'early',
        title: 'Early',
        start: june8('07:00'),
        end: june8('07:30'),
      },
      ...harness.events.value,
    ]
    await settle()
    expect(body('call').getAttribute('data-state')).toBe('previewing')
    expect(document.activeElement).toBe(body('call'))
    await release(pointerId, 60)
    expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
    expect(harness.deferred[0]?.request.eventId).toBe('call')
    expect(describeRequest(must(harness.deferred[0]).request).proposed[0]).toBe(
      '2027-06-08T15:00:00-05:00[America/Chicago]',
    )
  })

  it('cancels instead of requesting when the app changes the record in its own pointerup handler', async () => {
    // A reactive change to a read field is a change too (spec "Consumer
    // data"); the scheduler sees it at once, before any update is flushed.
    const records = dayFixture().map((record) => shallowReactive(record))
    const harness = mountForDrag({ events: records })
    const grid = must(q('[role="grid"]'))
    // Runs on the way up from the row, before the session's window listener.
    grid.addEventListener(
      'pointerup',
      () => {
        Object.assign(must(records[0]), {
          start: june8('10:00'),
          end: june8('11:00'),
        })
      },
      { once: true },
    )
    const pointerId = await startDrag('workshop', 120)
    pointer('pointerup', body('workshop'), {
      pointerId,
      clientY: START_Y + 2 * HOUR,
    })
    await settle()
    expect(harness.requestReschedule).not.toHaveBeenCalled()
    expect(rootStatus()).toBe(
      'Workshop changed to 10:00 AM to 11:00 AM. Move canceled.',
    )
    expect(timeText('workshop')).toBe('10:00 AM to 11:00 AM, 1 hour')
  })

  it('cancels on removal with one announcement and recovers focus, also when focus already left', async () => {
    const harness = mountForDrag()
    let pointerId = await startDrag('standup', 60)
    harness.events.value = harness.events.value.filter(
      (event) => event.id !== 'standup',
    )
    await settle()
    expect(rootStatus()).toBe('Standup is no longer shown. Move canceled.')
    expect(document.activeElement).toBe(body('review'))
    await release(pointerId, 60)
    expect(harness.requestReschedule).not.toHaveBeenCalled()

    pointerId = await startDrag('review', 60)
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    harness.events.value = harness.events.value.filter(
      (event) => event.id !== 'review',
    )
    await settle()
    expect(rootStatus()).toBe(
      'Design review is no longer shown. Move canceled.',
    )
    expect(document.activeElement).toBe(outside)
    await release(pointerId, 60)
    expect(harness.requestReschedule).not.toHaveBeenCalled()
  })

  it('cancels with noLongerEditable when the event becomes read-only or requestReschedule is unbound', async () => {
    const harness = mountForDrag()
    let pointerId = await startDrag('workshop', 120)
    harness.events.value = harness.events.value.map((event) =>
      event.id === 'workshop' ? { ...event, editable: false } : event,
    )
    await settle()
    expect(rootStatus()).toBe('Workshop can no longer be rescheduled.')
    expect(document.activeElement).toBe(body('workshop'))
    await release(pointerId, 120)

    pointerId = await startDrag('review', 60)
    harness.bound.value = false
    await settle()
    expect(rootStatus()).toBe('Design review can no longer be rescheduled.')
    await release(pointerId, 60)
    expect(harness.requestReschedule).not.toHaveBeenCalled()
  })

  it('cancels silently on a change to the agenda, and continues across a zone change at the same instant', async () => {
    const harness = mountForDrag()
    let pointerId = await startDrag('workshop', 120)
    harness.view.value = 'agenda'
    await settle()
    harness.view.value = 'timeline'
    await settle()
    tallGrid()
    await release(pointerId, 120)
    expect(harness.requestReschedule).not.toHaveBeenCalled()
    expect(rootStatus()).toBe('')

    pointerId = await startDrag('workshop', 120)
    harness.timeZone.value = 'Europe/Berlin'
    await settle()
    expect(body('workshop').getAttribute('data-state')).toBe('previewing')
    // The range spans two Berlin dates, so the text carries the date.
    expect(timeText('workshop')).toBe(
      'Tuesday, June 8 at 6:00 PM to Tuesday, June 8 at 7:00 PM, 1 hour',
    )
    await release(pointerId, 120)
    expect(describeRequest(must(harness.deferred[0]).request)).toEqual({
      eventId: 'workshop',
      original: [
        '2027-06-08T16:00:00+02:00[Europe/Berlin]',
        '2027-06-08T17:00:00+02:00[Europe/Berlin]',
      ],
      proposed: [
        '2027-06-08T18:00:00+02:00[Europe/Berlin]',
        '2027-06-08T19:00:00+02:00[Europe/Berlin]',
      ],
    })
  })

  it('releases the visible preview after a zone change, and re-snaps only a final unreported movement', async () => {
    const harness = mountForDrag({ snapMinutes: 60 })
    let pointerId = await startDrag('workshop', 120)
    expect(timeText('workshop')).toBe('11:00 AM to 12:00 PM, 1 hour')
    // At +5:30 the same instant reads 9:30 PM, halfway between hourly targets.
    harness.timeZone.value = 'Asia/Kolkata'
    await settle()
    expect(timeText('workshop')).toContain('9:30 PM')
    await release(pointerId, 120)
    expect(describeRequest(must(harness.deferred[0]).request).proposed).toEqual(
      [
        '2027-06-08T21:30:00+05:30[Asia/Kolkata]',
        '2027-06-08T22:30:00+05:30[Asia/Kolkata]',
      ],
    )
    must(harness.deferred[0]).resolve({ status: 'rejected', message: 'No.' })
    await settle()

    // Movement no frame reported yet is snapped in the current zone.
    pointerId = await startDrag('review', 0)
    // 9:30 PM plus 30 minutes: 10:00 PM, a whole hour in this zone.
    await release(pointerId, 30)
    expect(describeRequest(must(harness.deferred[1]).request).proposed[0]).toBe(
      '2027-06-08T22:00:00+05:30[Asia/Kolkata]',
    )
  })

  it('re-snaps a shown preview that a range change in the same task left out of bounds', async () => {
    // A reactive change to the range's fields is seen at once, before any
    // update is flushed.
    const range = shallowReactive({ start: DAY.start, end: DAY.end })
    const harness = mountForDrag({ range })
    const grid = must(q('[role="grid"]'))
    grid.addEventListener(
      'pointerup',
      () => {
        range.end = june8('14:00')
      },
      { once: true },
    )
    const pointerId = await startDrag('workshop', 6 * 60)
    expect(timeText('workshop')).toBe('3:00 PM to 4:00 PM, 1 hour')
    pointer('pointerup', body('workshop'), {
      pointerId,
      clientY: START_Y + 6 * HOUR,
    })
    await settle()
    // The latest start that still ends inside the new range.
    expect(describeRequest(must(harness.deferred[0]).request).proposed).toEqual(
      [
        '2027-06-08T13:00:00-05:00[America/Chicago]',
        '2027-06-08T14:00:00-05:00[America/Chicago]',
      ],
    )
  })

  it('re-snaps a shown preview whose snap candidates a range-start change in the same task replaced', async () => {
    const range = shallowReactive({
      start: june8('08:00'),
      end: june8('16:00'),
    })
    const harness = mountForDrag({
      range,
      events: [
        {
          id: 'early',
          title: 'Early shift',
          start: june8('07:00'),
          end: june8('09:00'),
          editable: true,
        },
      ],
    })
    const grid = must(q('[role="grid"]'))
    grid.addEventListener(
      'pointerup',
      () => {
        range.start = june8('08:30')
      },
      { once: true },
    )
    // Clipped at the range start: one hour later previews 8:00 AM.
    const pointerId = await startDrag('early', 60)
    expect(timeText('early')).toBe('8:00 AM to 10:00 AM, 2 hours')
    pointer('pointerup', body('early'), {
      pointerId,
      clientY: START_Y + HOUR,
    })
    await settle()
    // 8:00 AM is no longer a target; the nearest candidate now is 8:30 AM.
    expect(describeRequest(must(harness.deferred[0]).request).proposed).toEqual(
      [
        '2027-06-08T08:30:00-05:00[America/Chicago]',
        '2027-06-08T10:30:00-05:00[America/Chicago]',
      ],
    )
  })

  it('snaps the shown preview again when snapMinutes changes mid-drag, and releases it', async () => {
    const harness = mountForDrag()
    const pointerId = await startDrag('workshop', 40)
    expect(timeText('workshop')).toBe('9:45 AM to 10:45 AM, 1 hour')
    harness.snap.value = 60
    await settle()
    // Raw 9:40 AM is nearest 10:00 AM on the hourly grid.
    expect(timeText('workshop')).toBe('10:00 AM to 11:00 AM, 1 hour')
    await release(pointerId, 40)
    expect(describeRequest(must(harness.deferred[0]).request).proposed[0]).toBe(
      '2027-06-08T10:00:00-05:00[America/Chicago]',
    )
  })

  it('follows timeline scrolling by other means during a drag, and stops listening after it', async () => {
    const harness = mountForDrag()
    const grid = must(q('[role="grid"]'))
    const removed = vi.spyOn(grid, 'removeEventListener')
    const pointerId = await startDrag('workshop', 60)
    expect(timeText('workshop')).toBe('10:00 AM to 11:00 AM, 1 hour')
    // A wheel or the app scrolls the timeline one hour; the pointer is still.
    grid.scrollTop += HOUR
    grid.dispatchEvent(new Event('scroll'))
    await frame()
    await flushPromises()
    expect(timeText('workshop')).toBe('11:00 AM to 12:00 PM, 1 hour')
    await release(pointerId, 60)
    expect(describeRequest(must(harness.deferred[0]).request).proposed[0]).toBe(
      '2027-06-08T11:00:00-05:00[America/Chicago]',
    )
    expect(removed.mock.calls.map(([type]) => type)).toContain('scroll')
  })

  it('keeps the event under a still pointer while the page or an ancestor scrolls, and stops listening after it', async () => {
    const harness = mountForDrag()
    const removed = vi.spyOn(window, 'removeEventListener')
    const pointerId = await startDrag('workshop', 60)
    expect(timeText('workshop')).toBe('10:00 AM to 11:00 AM, 1 hour')
    // The page scrolls the timeline up one hour; the pointer is still.
    gridTop -= HOUR
    document.dispatchEvent(new Event('scroll'))
    await frame()
    await flushPromises()
    expect(timeText('workshop')).toBe('11:00 AM to 12:00 PM, 1 hour')
    // An ancestor scrolls it back down; its scroll event does not bubble.
    gridTop += 2 * HOUR
    document.body.dispatchEvent(new Event('scroll'))
    await frame()
    await flushPromises()
    expect(timeText('workshop')).toBe('9:00 AM to 10:00 AM, 1 hour')
    // Scrolled in the same task as the release: no frame has shown it yet.
    gridTop -= 3 * HOUR
    await release(pointerId, 60)
    expect(describeRequest(must(harness.deferred[0]).request).proposed[0]).toBe(
      '2027-06-08T12:00:00-05:00[America/Chicago]',
    )
    expect(removed.mock.calls.map(([type]) => type)).toContain('scroll')
  })

  it('reads the auto-scroll edges where the timeline is after a page scroll, and only a pointer move starts it', async () => {
    mountForDrag()
    const grid = must(q('[role="grid"]'))
    const pointerId = await startDrag('workshop', 0)
    // The timeline's top edge arrives 10 px above the still pointer.
    gridTop = START_Y - 10
    document.dispatchEvent(new Event('scroll'))
    await frame()
    await frame()
    expect(grid.scrollTop).toBe(0)
    grid.scrollTop = 100
    await moveTo(pointerId, 1)
    expect(grid.scrollTop).toBeLessThan(100)
    await release(pointerId, 1)
  })

  it('shows a rejected drop on the event, keeps Reschedule and dragging, and never moves focus', async () => {
    const harness = mountForDrag()
    const pointerId = await startDrag('workshop', 120)
    await release(pointerId, 120)
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    harness.deferred[0]?.resolve({
      status: 'rejected',
      message: 'Room 4 is booked.',
    })
    await settle()
    expect(rootStatus()).toBe('Room 4 is booked.')
    expect(document.activeElement).toBe(outside)
    expect(body('workshop').hasAttribute('data-reschedule-error')).toBe(true)
    expect(q('[data-part="event-status"]', body('workshop'))?.textContent).toBe(
      'Room 4 is booked.',
    )
    expect(timeText('workshop')).toBe('9:00 AM to 10:00 AM, 1 hour')
    expect(
      q('[data-part="reschedule-button"]', body('workshop')),
    ).not.toBeNull()
    expect(body('workshop').style.getPropertyValue('touch-action')).toBe(
      'pan-x pan-y',
    )
    // A second drag clears the reason with its request.
    const again = await startDrag('workshop', 60)
    await release(again, 60)
    expect(harness.requestReschedule).toHaveBeenCalledTimes(2)
    expect(body('workshop').hasAttribute('data-reschedule-error')).toBe(false)
  })

  it('shows the saved times again after a canceled drop, and says nothing', async () => {
    const harness = mountForDrag()
    const pointerId = await startDrag('workshop', 120)
    await release(pointerId, 120)
    expect(body('workshop').hasAttribute('data-pending')).toBe(true)
    harness.deferred[0]?.resolve({ status: 'canceled' })
    await settle()
    expect(body('workshop').hasAttribute('data-pending')).toBe(false)
    expect(body('workshop').hasAttribute('data-reschedule-error')).toBe(false)
    expect(timeText('workshop')).toBe('9:00 AM to 10:00 AM, 1 hour')
    expect(document.activeElement).toBe(body('workshop'))
    expect(rootStatus()).toBe('')
    const again = await startDrag('workshop', 60)
    await release(again, 60)
    expect(harness.requestReschedule).toHaveBeenCalledTimes(2)
  })

  it('activates a touch drag after a 500 ms hold, abandons it on an early swipe, and blocks scrolling only while active', async () => {
    const harness = mountForDrag()
    const swipe = pointer('pointerdown', body('workshop'), {
      pointerId: 80,
      pointerType: 'touch',
      clientY: START_Y,
    })
    expect(swipe.defaultPrevented).toBe(false)
    const early = new TouchEvent('touchmove', {
      bubbles: true,
      cancelable: true,
    })
    body('workshop').dispatchEvent(early)
    expect(early.defaultPrevented).toBe(false)
    pointer('pointermove', window, {
      pointerId: 80,
      pointerType: 'touch',
      clientY: START_Y + 8,
    })
    await new Promise((resolve) => setTimeout(resolve, 520))
    expect(body('workshop').hasAttribute('data-state')).toBe(false)
    pointer('pointerup', window, { pointerId: 80, pointerType: 'touch' })
    await settle()
    expect(harness.requestReschedule).not.toHaveBeenCalled()

    pointer('pointerdown', body('workshop'), {
      pointerId: 81,
      pointerType: 'touch',
      clientY: START_Y,
    })
    pointer('pointermove', window, {
      pointerId: 81,
      pointerType: 'touch',
      clientX: 103,
      clientY: START_Y + 4,
    })
    const callout = new Event('contextmenu', {
      bubbles: true,
      cancelable: true,
    })
    body('workshop').dispatchEvent(callout)
    expect(callout.defaultPrevented).toBe(true)
    await new Promise((resolve) => setTimeout(resolve, 520))
    await flushPromises()
    expect(body('workshop').getAttribute('data-state')).toBe('previewing')
    expect(document.activeElement).toBe(body('workshop'))
    const scroll = new TouchEvent('touchmove', {
      bubbles: true,
      cancelable: true,
    })
    body('workshop').dispatchEvent(scroll)
    expect(scroll.defaultPrevented).toBe(true)
    pointer('pointermove', window, {
      pointerId: 81,
      pointerType: 'touch',
      clientY: START_Y + HOUR,
    })
    await frame()
    pointer('pointerup', window, {
      pointerId: 81,
      pointerType: 'touch',
      clientY: START_Y + HOUR,
    })
    await settle()
    expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
    expect(describeRequest(must(harness.deferred[0]).request).proposed[0]).toBe(
      '2027-06-08T10:00:00-05:00[America/Chicago]',
    )
  })

  it('cancels when the hour size cannot be measured', async () => {
    const harness = mountScheduler()
    pointer('pointerdown', body('workshop'), {
      pointerId: 70,
      clientY: START_Y,
    })
    pointer('pointermove', window, { pointerId: 70, clientY: START_Y + 96 })
    await frame()
    expect(body('workshop').hasAttribute('data-state')).toBe(false)
    pointer('pointerup', window, { pointerId: 70, clientY: START_Y + 96 })
    await settle()
    expect(harness.requestReschedule).not.toHaveBeenCalled()
  })

  it('removes its listeners when the scheduler unmounts mid-drag', async () => {
    const harness = mountForDrag()
    const removed = vi.spyOn(window, 'removeEventListener')
    const gridRemoved = vi.spyOn(
      must(q('[role="grid"]')),
      'removeEventListener',
    )
    const pointerId = await startDrag('workshop', 120)
    harness.wrapper.unmount()
    expect(gridRemoved.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(['scroll', 'lostpointercapture']),
    )
    mounted.length = 0
    const types = new Set(removed.mock.calls.map(([type]) => type))
    for (const type of [
      'pointermove',
      'pointerup',
      'pointercancel',
      'pointerdown',
      'keydown',
      'blur',
    ]) {
      expect(types.has(type)).toBe(true)
    }
    await release(pointerId, 120)
    expect(harness.requestReschedule).not.toHaveBeenCalled()
  })
  /*
   * Changing the length (spec "0.9.0 additions", "Changing the length"):
   * the end edge and the Duration field, on the worked fixtures in
   * America/Chicago.
   */
  describe('resizing', () => {
    const NIGHT_DEPLOY: Appointment = {
      id: 'deploy',
      title: 'Night deploy',
      start: chicago('2027-03-14T00:00', '-06:00'),
      end: chicago('2027-03-14T01:30', '-06:00'),
      editable: true,
    }
    const BACKUP: Appointment = {
      id: 'backup',
      title: 'Backup',
      start: chicago('2027-11-07T00:30', '-05:00'),
      end: chicago('2027-11-07T01:30', '-05:00'),
      editable: true,
    }

    const edge = (id: string) => q('[data-part="end-edge"]', body(id))
    const durationInput = () =>
      document.querySelector<HTMLInputElement>(
        '[data-scheduler-part="duration-field"] input',
      )
    const endsAt = () =>
      q('[data-scheduler-part="ends-at"]')?.textContent.trim()
    const fieldError = (field: string) =>
      q(
        `[data-scheduler-part="${field}-field"] [data-part="error"]`,
      )?.textContent.trim() ?? ''

    /** Presses the end edge, passes the threshold, moves `minutes`, waits a frame. */
    async function startResize(
      id: string,
      minutes: number,
      pointerType = 'mouse',
    ): Promise<number> {
      nextPointerId += 1
      const pointerId = nextPointerId
      pointer('pointerdown', must(edge(id)), {
        pointerId,
        pointerType,
        clientY: START_Y,
      })
      pointer('pointermove', window, {
        pointerId,
        pointerType,
        clientY: START_Y + (minutes < 0 ? -5 : 5),
      })
      await moveTo(pointerId, minutes, pointerType)
      return pointerId
    }

    function pressEscape(): void {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        }),
      )
    }

    async function typeDuration(text: string): Promise<void> {
      const input = must(durationInput())
      input.focus()
      input.value = text
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      input.dispatchEvent(new FocusEvent('blur'))
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
      await settle()
    }

    it('adds no edge, field, attribute or length change without resizable', async () => {
      const harness = mountForDrag()
      expect(qa('[data-part="end-edge"]')).toHaveLength(0)
      expect(qa('[data-resizable]')).toHaveLength(0)
      // A press at the last pixel of the block moves the event.
      const pointerId = await startDrag('workshop', 60)
      expect(body('workshop').hasAttribute('data-gesture')).toBe(false)
      await release(pointerId, 60)
      const request = must(harness.deferred[0]).request
      expect(describeRequest(request).proposed).toEqual([
        '2027-06-08T10:00:00-05:00[America/Chicago]',
        '2027-06-08T11:00:00-05:00[America/Chicago]',
      ])
      must(harness.deferred[0]).resolve({ status: 'accepted' })
      await settle()
      await openEditor('review')
      expect(q('[data-scheduler-part="duration-field"]')).toBeNull()
    })

    it('puts the edge on allowed, draggable events whose end is in range, and protects its attributes', () => {
      mountForDrag({
        events: [
          ...dayFixture(),
          {
            id: 'late',
            title: 'Late shift',
            start: june8('22:00'),
            end: chicago('2027-06-09T02:00', '-05:00'),
            editable: true,
          },
        ],
        resizable: (event) => event.id !== 'review',
        attrs: {
          eventAttrs: () => ({
            'data-resizable': 'app',
            'data-gesture': 'app',
          }),
        },
      })
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      expect(
        qa('[data-part="row"][data-resizable]').map(
          (element) => element.dataset['eventId'],
        ),
      ).toEqual(['workshop', 'standup', 'call'])
      // Read-only, not allowed, and ending after the range: no edge.
      expect(edge('lunch')).toBeNull()
      expect(edge('review')).toBeNull()
      expect(edge('late')).toBeNull()
      expect(must(edge('workshop')).getAttribute('aria-hidden')).toBe('true')
      expect(must(edge('workshop')).hasAttribute('tabindex')).toBe(false)
      expect(body('review').hasAttribute('data-resizable')).toBe(false)
      expect(body('review').hasAttribute('data-gesture')).toBe(false)
    })

    it('trace 1: drags the spring end one elapsed hour and requests the new end', async () => {
      const harness = mountForDrag({
        events: [NIGHT_DEPLOY],
        range: SPRING,
        resizable: true,
      })
      const outside = document.createElement('button')
      document.body.append(outside)
      outside.focus()
      const pointerId = await startResize('deploy', 60)
      expect(document.activeElement).toBe(body('deploy'))
      expect(body('deploy').getAttribute('data-state')).toBe('previewing')
      expect(body('deploy').getAttribute('data-gesture')).toBe('resize')
      expect(timeText('deploy')).toBe(
        '12:00 AM (UTC-6) to 3:30 AM (UTC-5), 2 hours 30 minutes',
      )
      // The start does not move; 150 elapsed minutes long.
      expect(
        body('deploy').style.getPropertyValue('--ghost-scheduler-offset'),
      ).toBe('0')
      expect(
        body('deploy').style.getPropertyValue('--ghost-scheduler-length'),
      ).toBe('150')
      await release(pointerId, 60)
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      expect(describeRequest(must(harness.deferred[0]).request)).toEqual({
        eventId: 'deploy',
        original: [
          '2027-03-14T00:00:00-06:00[America/Chicago]',
          '2027-03-14T01:30:00-06:00[America/Chicago]',
        ],
        proposed: [
          '2027-03-14T00:00:00-06:00[America/Chicago]',
          '2027-03-14T03:30:00-05:00[America/Chicago]',
        ],
      })
      // The proposal is not shown as booked.
      expect(body('deploy').hasAttribute('data-gesture')).toBe(false)
      expect(timeText('deploy')).toBe('12:00 AM to 1:30 AM, 1 hour 30 minutes')
      expect(body('deploy').hasAttribute('data-pending')).toBe(true)
      // Acceptance after the app stores the proposed end announces resized.
      const { proposed } = must(harness.deferred[0]).request
      harness.events.value = [{ ...NIGHT_DEPLOY, end: proposed.end }]
      must(harness.deferred[0]).resolve({ status: 'accepted' })
      await settle()
      expect(rootStatus()).toBe(
        'Night deploy is now 12:00 AM (UTC-6) to 3:30 AM (UTC-5), 2 hours 30 minutes.',
      )
      // The stored instant and the displayed end agree.
      expect(instantOf(must(harness.events.value[0]).end)).toBe(
        Date.parse('2027-03-14T08:30:00Z'),
      )
      expect(timeText('deploy')).toBe(
        '12:00 AM (UTC-6) to 3:30 AM (UTC-5), 2 hours 30 minutes',
      )
    })

    it('trace 2 and the fall change: the edge and the Duration field send equal requests', async () => {
      const dragged = mountForDrag({
        events: [NIGHT_DEPLOY],
        range: SPRING,
        resizable: true,
      })
      const pointerId = await startResize('deploy', 60)
      await release(pointerId, 60)
      const fromEdge = describeRequest(must(dragged.deferred[0]).request)
      dragged.wrapper.unmount()
      mounted.length = 0
      document.body.innerHTML = ''

      const edited = mountScheduler({
        events: [NIGHT_DEPLOY],
        range: SPRING,
        resizable: true,
      })
      await openEditor('deploy')
      expect(must(durationInput()).value).toBe('90')
      expect(must(durationInput()).getAttribute('inputmode')).toBe('numeric')
      await typeDuration('150')
      expect(endsAt()).toBe(
        'Starts 12:00 AM (UTC-6), ends 3:30 AM (UTC-5). 2 hours 30 minutes.',
      )
      await save()
      expect(describeRequest(must(edited.deferred[0]).request)).toEqual(
        fromEdge,
      )
      edited.wrapper.unmount()
      mounted.length = 0
      document.body.innerHTML = ''

      // Fall: 120 minutes from the first 12:30 AM ends at the second 1:30 AM.
      const fall = mountForDrag({
        events: [BACKUP],
        range: FALL,
        resizable: true,
      })
      const fallPointer = await startResize('backup', 60)
      expect(timeText('backup')).toBe(
        '12:30 AM (UTC-5) to 1:30 AM (UTC-6, second), 2 hours',
      )
      await release(fallPointer, 60)
      const fallEdge = describeRequest(must(fall.deferred[0]).request)
      expect(fallEdge.proposed).toEqual([
        '2027-11-07T00:30:00-05:00[America/Chicago]',
        '2027-11-07T01:30:00-06:00[America/Chicago]',
      ])
      fall.wrapper.unmount()
      mounted.length = 0
      document.body.innerHTML = ''

      const fallEdited = mountScheduler({
        events: [BACKUP],
        range: FALL,
        resizable: true,
      })
      await openEditor('backup')
      await typeDuration('120')
      // No occurrence question for a length.
      expect(q('[data-scheduler-part="occurrence-field"]')).toBeNull()
      await save()
      expect(describeRequest(must(fallEdited.deferred[0]).request)).toEqual(
        fallEdge,
      )
    })

    it('snaps the end after the start, at range.end, and back to an end off the grid', async () => {
      const harness = mountForDrag({
        events: [
          ...dayFixture(),
          {
            id: 'odd',
            title: 'Odd end',
            start: june8('15:00'),
            end: june8('16:07'),
            editable: true,
          },
          {
            id: 'evening',
            title: 'Evening',
            start: june8('23:00'),
            end: june8('23:30'),
            editable: true,
          },
        ],
        resizable: true,
      })
      // Above the start: the first target after it, never zero or inverted.
      let pointerId = await startResize('workshop', -180)
      expect(timeText('workshop')).toBe('9:00 AM to 9:15 AM, 15 minutes')
      await moveTo(pointerId, -60)
      expect(timeText('workshop')).toBe('9:00 AM to 9:15 AM, 15 minutes')
      pressEscape()
      await release(pointerId, -60)
      // Past range.end: the end stays at the end of the range.
      pointerId = await startResize('evening', 600)
      expect(timeText('evening')).toBe(
        '11:00 PM to Wednesday, June 9 at 12:00 AM, 1 hour',
      )
      pressEscape()
      await release(pointerId, 600)
      // An end off the grid is its own candidate, so a return is no change.
      pointerId = await startResize('odd', 3)
      expect(timeText('odd')).toBe('3:00 PM to 4:07 PM, 1 hour 7 minutes')
      await moveTo(pointerId, 10)
      expect(timeText('odd')).toBe('3:00 PM to 4:15 PM, 1 hour 15 minutes')
      await moveTo(pointerId, 1)
      await release(pointerId, 1)
      expect(harness.requestReschedule).not.toHaveBeenCalled()
    })

    it('trace 4: a rejected longer Workshop shows its times again with the reason, keeps focus and both gestures', async () => {
      const harness = mountForDrag({ resizable: true })
      const pointerId = await startResize('workshop', 90)
      expect(timeText('workshop')).toBe(
        '9:00 AM to 11:30 AM, 2 hours 30 minutes',
      )
      expect(overlapsCell('workshop')).toBe(
        'Overlaps Standup and Design review',
      )
      await release(pointerId, 90)
      must(harness.deferred[0]).resolve({
        status: 'rejected',
        message: 'The room is taken at 11:00 AM.',
      })
      await settle()
      expect(rootStatus()).toBe('The room is taken at 11:00 AM.')
      expect(timeText('workshop')).toBe('9:00 AM to 10:00 AM, 1 hour')
      expect(body('workshop').hasAttribute('data-reschedule-error')).toBe(true)
      expect(
        q('[data-part="event-status"]', body('workshop'))?.textContent.trim(),
      ).toBe('The room is taken at 11:00 AM.')
      expect(document.activeElement).toBe(body('workshop'))
      expect(edge('workshop')).not.toBeNull()
      // Moving still works as before, and keeps the duration.
      const move = await startDrag('workshop', 60)
      await release(move, 60)
      expect(
        describeRequest(must(harness.deferred[1]).request).proposed,
      ).toEqual([
        '2027-06-08T10:00:00-05:00[America/Chicago]',
        '2027-06-08T11:00:00-05:00[America/Chicago]',
      ])
    })

    it('cancels on Escape and on every change during the drag with resizeCanceled', async () => {
      const harness = mountForDrag({ resizable: true })
      let pointerId = await startResize('workshop', 60)
      const escape = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      })
      window.dispatchEvent(escape)
      expect(escape.defaultPrevented).toBe(true)
      await settle()
      expect(body('workshop').hasAttribute('data-state')).toBe(false)
      expect(timeText('workshop')).toBe('9:00 AM to 10:00 AM, 1 hour')
      expect(document.activeElement).toBe(body('workshop'))
      expect(rootStatus()).toBe('')
      await release(pointerId, 60)

      // Another cause changes the times.
      pointerId = await startResize('review', 60)
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'review' ? { ...event, end: june8('12:00') } : event,
      )
      await settle()
      expect(rootStatus()).toBe(
        'Design review changed to 11:00 AM to 12:00 PM. Resize canceled.',
      )
      await release(pointerId, 60)

      // A reorder and a title change continue on the same ID.
      pointerId = await startResize('call', 30)
      harness.events.value = [...harness.events.value]
        .reverse()
        .map((event) =>
          event.id === 'call' ? { ...event, title: 'Planning' } : event,
        )
      await settle()
      expect(body('call').getAttribute('data-gesture')).toBe('resize')
      await release(pointerId, 30)
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      expect(
        describeRequest(must(harness.deferred[0]).request).proposed,
      ).toEqual([
        '2027-06-08T14:00:00-05:00[America/Chicago]',
        '2027-06-08T15:15:00-05:00[America/Chicago]',
      ])

      // `resizable` stops allowing the event: canceled, and it can still move.
      pointerId = await startResize('standup', 30)
      harness.resizable.value = (event) => event.id !== 'standup'
      await settle()
      expect(rootStatus()).toBe('Resize canceled.')
      expect(edge('standup')).toBeNull()
      expect(body('standup').style.getPropertyValue('touch-action')).toBe(
        'pan-x pan-y',
      )
      await release(pointerId, 30)

      // Removal of the focused, resized event.
      harness.resizable.value = true
      await settle()
      pointerId = await startResize('standup', 30)
      harness.events.value = harness.events.value.filter(
        (event) => event.id !== 'standup',
      )
      await settle()
      expect(rootStatus()).toBe('Standup is no longer shown. Resize canceled.')
      await release(pointerId, 30)
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
    })

    it('combines resize outcomes that settle out of order, in settle order', async () => {
      const harness = mountForDrag({ resizable: true })
      let pointerId = await startResize('workshop', 30)
      await release(pointerId, 30)
      pointerId = await startResize('call', 15)
      await release(pointerId, 15)
      const [workshop, call] = harness.deferred
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'call'
          ? { ...event, end: must(call).request.proposed.end }
          : event.id === 'workshop'
            ? { ...event, end: must(workshop).request.proposed.end }
            : event,
      )
      must(call).resolve({ status: 'accepted' })
      must(workshop).resolve({ status: 'accepted' })
      await settle()
      expect(rootStatus()).toBe(
        'Planning call is now 2:00 PM to 3:00 PM, 1 hour. Workshop is now 9:00 AM to 10:30 AM, 1 hour 30 minutes. Overlaps Standup.',
      )
    })

    it('opens the Duration field with whole elapsed minutes and keeps an unedited length exact', async () => {
      const harness = mountScheduler({
        events: [
          {
            id: 'ping',
            title: 'Ping',
            start: june8('09:00'),
            end: june8('09:01:30'),
            editable: true,
          },
          {
            id: 'tick',
            title: 'Tick',
            start: june8('10:00'),
            end: june8('10:00:30'),
            editable: true,
          },
          {
            id: 'sabbatical',
            title: 'Sabbatical',
            start: june8('11:00'),
            end: chicago('2027-07-18T11:00', '-05:00'),
            editable: true,
          },
        ],
        resizable: true,
      })
      await openEditor('ping')
      expect(must(durationInput()).value).toBe('1')
      // Untouched: nothing to request.
      await save()
      expect(harness.requestReschedule).not.toHaveBeenCalled()
      // A move of a 90-second event keeps its 90 seconds.
      await openEditor('ping')
      await typeTime('9:30 AM')
      await save()
      expect(
        describeRequest(must(harness.deferred[0]).request).proposed,
      ).toEqual([
        '2027-06-08T09:30:00-05:00[America/Chicago]',
        '2027-06-08T09:31:30-05:00[America/Chicago]',
      ])
      must(harness.deferred[0]).resolve({ status: 'rejected', message: 'No.' })
      await settle()
      await save()
      cancelButton()?.click()
      await settle()
      // 30 seconds shows 0 and 40 days more than 44,640, yet both still move.
      await openEditor('tick')
      expect(must(durationInput()).value).toBe('0')
      await typeTime('10:30 AM')
      await save()
      expect(fieldError('duration')).toBe('')
      expect(harness.requestReschedule).toHaveBeenCalledTimes(3)
      must(harness.deferred[2]).resolve({ status: 'rejected', message: 'No.' })
      await settle()
      cancelButton()?.click()
      await settle()
      await openEditor('sabbatical')
      expect(must(durationInput()).value).toBe(String(40 * 24 * 60))
      await typeTime('11:30 AM')
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(4)
      expect(
        describeRequest(must(harness.deferred[3]).request).proposed[1],
      ).toBe('2027-07-18T11:30:00-05:00[America/Chicago]')
    })

    it('refuses an edited length that is missing, unreadable, 0 or over 31 days, last and with focus', async () => {
      const harness = mountScheduler({ resizable: true })
      await openEditor('workshop')
      for (const text of ['', 'abc', '1.5', '0', '44641', '１２']) {
        await typeDuration(text)
        await save()
        expect(fieldError('duration')).toBe(
          'Enter a whole number of minutes from 1 to 44640, such as 90.',
        )
        expect(document.activeElement).toBe(durationInput())
        expect(must(durationInput()).getAttribute('aria-invalid')).toBe('true')
        // No end preview while the length cannot be used.
        expect(endsAt()).toBeUndefined()
      }
      // A start error is reported, and focused, first.
      await typeTime('25:00')
      await save()
      expect(fieldError('time')).not.toBe('')
      expect(document.activeElement).toBe(timeInput())
      await typeTime('9:00 AM')
      // Spaces around the digits are accepted; 44,640 is the longest.
      await typeDuration(' 44640 ')
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      expect(
        describeRequest(must(harness.deferred[0]).request).proposed[1],
      ).toBe('2027-07-09T09:00:00-05:00[America/Chicago]')
    })

    it('keeps an edited length when a colleague moves the event, and follows an unedited one', async () => {
      const harness = mountScheduler({ resizable: true })
      await openEditor('workshop')
      await typeDuration('90')
      expect(endsAt()).toBe('Ends 10:30 AM. 1 hour 30 minutes.')
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('10:00'), end: june8('11:00') }
          : event,
      )
      await settle()
      // The unedited start follows the move; the edited length stays.
      expect(must(timeInput()).value).toBe('10:00 AM')
      expect(must(durationInput()).value).toBe('90')
      expect(editorStatus()).toBe(
        'Workshop changed to 10:00 AM to 11:00 AM. Review your changes and save again.',
      )
      await save()
      expect(describeRequest(must(harness.deferred[0]).request)).toEqual({
        eventId: 'workshop',
        original: [
          '2027-06-08T10:00:00-05:00[America/Chicago]',
          '2027-06-08T11:00:00-05:00[America/Chicago]',
        ],
        proposed: [
          '2027-06-08T10:00:00-05:00[America/Chicago]',
          '2027-06-08T11:30:00-05:00[America/Chicago]',
        ],
      })
      must(harness.deferred[0]).resolve({ status: 'rejected', message: 'No.' })
      await settle()
      cancelButton()?.click()
      await settle()

      // An edited start and an unedited length: the length follows.
      await openEditor('review')
      await typeTime('1:00 PM')
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'review' ? { ...event, end: june8('12:00') } : event,
      )
      await settle()
      expect(must(timeInput()).value).toBe('1:00 PM')
      expect(must(durationInput()).value).toBe('60')
      expect(endsAt()).toBe('Ends 2:00 PM. 1 hour.')
      await save()
      expect(
        describeRequest(must(harness.deferred[1]).request).proposed,
      ).toEqual([
        '2027-06-08T13:00:00-05:00[America/Chicago]',
        '2027-06-08T14:00:00-05:00[America/Chicago]',
      ])
    })

    it('announces resized after an editor acceptance that kept the start, and moved otherwise', async () => {
      const harness = mountScheduler({
        resizable: true,
        requestReschedule: (request) => {
          harness.events.value = harness.events.value.map((event) =>
            event.id === request.eventId
              ? {
                  ...event,
                  start: request.proposed.start,
                  end: request.proposed.end,
                }
              : event,
          )
          return { status: 'accepted' }
        },
      })
      await openEditor('workshop')
      await typeDuration('90')
      await save()
      expect(rootStatus()).toBe(
        'Workshop is now 9:00 AM to 10:30 AM, 1 hour 30 minutes. Overlaps Standup.',
      )
      expect(document.activeElement).toBe(row('workshop'))
      await openEditor('workshop')
      await typeTime('12:30 PM')
      await typeDuration('30')
      await save()
      expect(rootStatus()).toBe(
        'Workshop moved to 12:30 PM to 1:00 PM. Overlaps Lunch.',
      )
    })

    it('removes the field and its edit when resizable stops allowing the event, moving focus to Start time', async () => {
      const harness = mountScheduler({ resizable: true })
      await openEditor('workshop')
      await typeTime('11:00 AM')
      await typeDuration('90')
      must(durationInput()).focus()
      harness.resizable.value = false
      await settle()
      expect(durationInput()).toBeNull()
      expect(document.activeElement).toBe(timeInput())
      expect(must(timeInput()).value).toBe('11:00 AM')
      expect(endsAt()).toBe('Ends 12:00 PM. 1 hour.')
      await save()
      expect(
        describeRequest(must(harness.deferred[0]).request).proposed,
      ).toEqual([
        '2027-06-08T11:00:00-05:00[America/Chicago]',
        '2027-06-08T12:00:00-05:00[America/Chicago]',
      ])
    })

    it('keeps both drafts across a reopened pending resize after an optimistic update, so a retry is the same request', async () => {
      const pending: Deferred[] = []
      const original: Appointment = {
        id: 'workshop',
        title: 'Workshop',
        start: june8('09:00:30'),
        end: june8('10:00:30'),
        editable: true,
      }
      const harness = mountScheduler({
        events: [original],
        resizable: true,
        requestReschedule: (request) =>
          new Promise<SchedulerOutcome>((resolve, reject) => {
            // Optimistic: the proposal is shown before the answer.
            harness.events.value = [
              {
                ...original,
                start: request.proposed.start,
                end: request.proposed.end,
              },
            ]
            pending.push({
              request,
              resolve: resolve as (outcome: unknown) => void,
              reject,
            })
          }),
      })
      await openEditor('workshop')
      await typeDuration('90')
      await save()
      cancelButton()?.click()
      await settle()
      await openEditor('workshop')
      expect(must(durationInput()).value).toBe('90')
      // The app restores its record in the same tick as rejecting.
      harness.events.value = [original]
      must(pending[0]).resolve({ status: 'rejected', message: 'No.' })
      await settle()
      expect(q('[data-scheduler-part="reschedule-error"]')).not.toBeNull()
      await save()
      expect(pending).toHaveLength(2)
      expect(describeRequest(must(pending[1]).request)).toEqual(
        describeRequest(must(pending[0]).request),
      )
      expect(describeRequest(must(pending[1]).request).proposed).toEqual([
        '2027-06-08T09:00:30-05:00[America/Chicago]',
        '2027-06-08T10:30:30-05:00[America/Chicago]',
      ])
    })

    it('reads typed minutes the same with Enter as after leaving the field, also after a retained length', async () => {
      const ping = (): Appointment => ({
        id: 'ping',
        title: 'Ping',
        start: june8('09:00'),
        end: june8('09:01:30'),
        editable: true,
      })
      /** Types each text into Duration in turn, without leaving the field. */
      async function retype(...texts: string[]): Promise<void> {
        const input = must(durationInput())
        input.focus()
        for (const text of texts) {
          input.value = text
          input.dispatchEvent(new Event('input', { bubbles: true }))
          await nextTick()
        }
      }
      const proposedEnds = async (blur: boolean): Promise<string[]> => {
        const harness = mountScheduler({ events: [ping()], resizable: true })
        await openEditor('ping')
        expect(must(durationInput()).value).toBe('1')
        await retype('2', '1')
        if (blur) {
          must(durationInput()).dispatchEvent(new FocusEvent('blur'))
          await settle()
        }
        // Enter in the field submits the form without a blur.
        await save()
        const ends = harness.deferred.map(
          (entry) => describeRequest(entry.request).proposed[1] ?? '',
        )
        // Reopened and rejected, the request's length is retained until the
        // field gets input; typed minutes are then read as whole minutes.
        cancelButton()?.click()
        await settle()
        await openEditor('ping')
        must(harness.deferred[0]).resolve({
          status: 'rejected',
          message: 'No.',
        })
        await settle()
        await retype('1')
        await save()
        ends.push(
          ...harness.deferred
            .slice(1)
            .map((entry) => describeRequest(entry.request).proposed[1] ?? ''),
        )
        harness.wrapper.unmount()
        mounted.length = 0
        document.body.innerHTML = ''
        return ends
      }
      const withEnter = await proposedEnds(false)
      expect(withEnter).toEqual([
        '2027-06-08T09:01:00-05:00[America/Chicago]',
        '2027-06-08T09:01:00-05:00[America/Chicago]',
      ])
      expect(await proposedEnds(true)).toEqual(withEnter)
    })

    it('shows the new start when a length request is rejected after the event moved', async () => {
      const harness = mountScheduler({ resizable: true })
      await openEditor('workshop')
      await typeDuration('90')
      await save()
      harness.events.value = harness.events.value.map((event) =>
        event.id === 'workshop'
          ? { ...event, start: june8('11:00'), end: june8('12:00') }
          : event,
      )
      await settle()
      must(harness.deferred[0]).resolve({ status: 'rejected', message: 'No.' })
      await settle()
      expect(must(timeInput()).value).toBe('11:00 AM')
      expect(must(durationInput()).value).toBe('90')
      expect(endsAt()).toBe('Ends 12:30 PM. 1 hour 30 minutes.')
      await save()
      expect(
        describeRequest(must(harness.deferred[1]).request).proposed,
      ).toEqual([
        '2027-06-08T11:00:00-05:00[America/Chicago]',
        '2027-06-08T12:30:00-05:00[America/Chicago]',
      ])
    })

    it('discards a length edit when resizable stops allowing the event while pending', async () => {
      const harness = mountScheduler({ resizable: true })
      await openEditor('workshop')
      await typeDuration('90')
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      harness.resizable.value = false
      await settle()
      expect(durationInput()).toBeNull()
      // The request already made is unchanged.
      expect(endsAt()).toBe('Ends 10:30 AM. 1 hour 30 minutes.')
      must(harness.deferred[0]).resolve({ status: 'rejected', message: 'No.' })
      await settle()
      harness.resizable.value = true
      await settle()
      expect(must(durationInput()).value).toBe('60')
      expect(endsAt()).toBe('Ends 10:00 AM. 1 hour.')
      // Nothing is left to request.
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      expect(editor()).toBeNull()
    })

    it('reopens a pending end-edge resize with its start untouched', async () => {
      const harness = mountForDrag({
        events: [
          {
            id: 'odd',
            title: 'Odd start',
            start: june8('09:00:30'),
            end: june8('10:00:30'),
            editable: true,
          },
        ],
        resizable: true,
      })
      const pointerId = await startResize('odd', 30)
      await release(pointerId, 30)
      await openEditor('odd')
      must(harness.deferred[0]).resolve({ status: 'rejected', message: 'No.' })
      await settle()
      await save()
      expect(
        describeRequest(must(harness.deferred[1]).request).proposed[0],
      ).toBe('2027-06-08T09:00:30-05:00[America/Chicago]')
      expect(describeRequest(must(harness.deferred[1]).request)).toEqual(
        describeRequest(must(harness.deferred[0]).request),
      )
    })

    it('shows no note about the start while a new length is saved for an event that began before the range', async () => {
      const harness = mountScheduler({
        events: [
          {
            id: 'night',
            title: 'Night shift',
            start: june8('00:00').subtract({ hours: 2 }),
            end: june8('10:00'),
            editable: true,
          },
        ],
        resizable: true,
      })
      const note = () => q('[data-scheduler-part="draft-outside-range"]')
      await openEditor('night')
      await typeDuration('660')
      expect(note()).toBeNull()
      await save()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      expect(note()).toBeNull()
      expect(editorStatus()).toBe('')
      // Closed and reopened, the request still names no new start.
      cancelButton()?.click()
      await settle()
      await openEditor('night')
      expect(note()).toBeNull()
      must(harness.deferred[0]).resolve({ status: 'rejected', message: 'No.' })
      await settle()
      expect(editorStatus()).toBe('No.')
    })

    it('reopens a pending resize with its requested length, disabled', async () => {
      const harness = mountScheduler({ resizable: true })
      await openEditor('workshop')
      await typeDuration('45')
      await save()
      cancelButton()?.click()
      await settle()
      expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
      await openEditor('workshop')
      expect(must(durationInput()).value).toBe('45')
      expect(must(durationInput()).disabled).toBe(true)
      expect(endsAt()).toBe('Ends 9:45 AM. 45 minutes.')
    })
  })
})

describe('GhostScheduler defaultSelectedEvents', () => {
  const selectedIds = () =>
    qa('[role="row"][aria-selected="true"]').map(
      (element) => element.dataset['eventId'],
    )
  function mountUncontrolled(
    defaultSelectedEvents: readonly string[],
    selectionMode: SchedulerSelectionMode = 'single',
  ) {
    const updates: string[][] = []
    const harness = mountScheduler({
      selectionMode,
      attrs: {
        selectedEvents: undefined,
        defaultSelectedEvents,
        'onUpdate:selectedEvents': (next: string[]) => updates.push(next),
      },
    })
    return { harness, updates }
  }

  it('keeps the selection itself and still reports it', async () => {
    const { harness, updates } = mountUncontrolled(['workshop'])
    expect(selectedIds()).toEqual(['workshop'])
    key(must(row('standup')), ' ')
    await settle()
    expect(selectedIds()).toEqual(['standup'])
    harness.view.value = 'agenda'
    await settle()
    q('[data-part="select-button"]', item('lunch') ?? undefined)?.click()
    await settle()
    expect(item('lunch')?.hasAttribute('data-selected')).toBe(true)
    expect(updates).toEqual([['standup'], ['lunch']])
  })

  it('turns selection on with an empty array', async () => {
    const { updates } = mountUncontrolled([], 'multiple')
    expect(q('[role="grid"]')?.getAttribute('aria-multiselectable')).toBe(
      'true',
    )
    expect(qa('[data-part="select-button"]')).toHaveLength(5)
    expect(row('workshop')?.getAttribute('aria-selected')).toBe('false')
    key(must(row('workshop')), ' ')
    await settle()
    key(must(row('review')), ' ')
    await settle()
    expect(selectedIds()).toEqual(['workshop', 'review'])
    expect(updates).toEqual([['workshop'], ['workshop', 'review']])
  })

  it('has no effect while selectedEvents is bound', async () => {
    const harness = mountScheduler({
      selectedEvents: ['workshop'],
      attrs: { defaultSelectedEvents: ['standup'] },
    })
    expect(selectedIds()).toEqual(['workshop'])
    harness.selected.value = ['review']
    await settle()
    expect(selectedIds()).toEqual(['review'])
  })

  it('has no selection state without either prop', () => {
    mountScheduler()
    expect(qa('[data-part="select-button"], [aria-selected]')).toEqual([])
  })
})

describe('GhostScheduler shaded intervals', () => {
  const shaded = (
    label: string,
    start: ZonedDateTime,
    end: ZonedDateTime,
  ): SchedulerShadedInterval => ({ label, start, end })
  const bands = () =>
    qa('[data-part="axis"] > [data-part="shaded-interval"]').map((band) => ({
      text: band.textContent.trim(),
      offset: band.style.getPropertyValue('--ghost-scheduler-offset'),
      length: band.style.getPropertyValue('--ghost-scheduler-length'),
    }))
  const list = () => q('[data-part="shaded-list"]')
  const listTexts = () =>
    qa('[data-part="shaded-list"] > li').map((entry) =>
      entry.textContent.trim(),
    )
  const lunch = shaded('Lunch break', june8('12:00'), june8('13:00'))
  const evening = shaded(
    'Closed',
    june8('18:00'),
    chicago('2027-06-09T08:00', '-05:00'),
  )

  it('draws clipped bands and lists every shown interval in time order', () => {
    const intervals = [
      evening,
      shaded(
        'Closed',
        chicago('2027-06-09T18:00', '-05:00'),
        chicago('2027-06-10T08:00', '-05:00'),
      ),
      lunch,
      shaded('Closed', chicago('2027-06-07T18:00', '-05:00'), june8('08:00')),
    ]
    mountScheduler({ attrs: { shadedIntervals: intervals } })
    expect(bands()).toEqual([
      { text: 'Closed', offset: '0', length: '480' },
      { text: 'Lunch break', offset: '720', length: '60' },
      { text: 'Closed', offset: '1080', length: '360' },
    ])
    expect(list()?.getAttribute('role')).toBe('list')
    expect(list()?.getAttribute('aria-label')).toBe('Shaded times')
    expect(listTexts()).toEqual([
      'Closed, 6:00 PM to Tuesday, June 8 at 8:00 AM',
      'Lunch break, 12:00 PM to 1:00 PM',
      'Closed, 6:00 PM to Wednesday, June 9 at 8:00 AM',
    ])
    // The application's list is read, never sorted in place.
    expect(intervals[0]).toBe(evening)
  })

  it('comes after the zone text, hidden in the timeline and under its day in the agenda', async () => {
    const harness = mountScheduler({ attrs: { shadedIntervals: [lunch] } })
    expect(list()?.previousElementSibling?.getAttribute('data-part')).toBe(
      'time-zone',
    )
    expect(list()?.style.position).toBe('absolute')
    const describedBy = q('[role="grid"]')?.getAttribute('aria-describedby')
    expect(describedBy).toBe(q('[data-part="time-zone"]')?.id)
    harness.view.value = 'agenda'
    await settle()
    expect(list()?.getAttribute('style') ?? '').toBe('')
    expect(listTexts()).toEqual(['Lunch break, 12:00 PM to 1:00 PM'])
    expect(bands()).toEqual([])
  })

  it('keeps the bands and rewrites the list when the display zone changes', async () => {
    const harness = mountScheduler({
      range: FALL,
      events: [],
      attrs: {
        shadedIntervals: [
          shaded(
            'Closed',
            chicago('2027-11-07T00:00', '-05:00'),
            chicago('2027-11-07T01:30', '-06:00'),
          ),
        ],
      },
    })
    const before = bands()
    expect(before).toEqual([{ text: 'Closed', offset: '0', length: '150' }])
    expect(listTexts()).toEqual([
      'Closed, 12:00 AM (UTC-5) to 1:30 AM (UTC-6, second)',
    ])
    harness.timeZone.value = 'UTC'
    await settle()
    expect(bands()).toEqual(before)
    expect(listTexts()).toEqual([
      'Closed, Sunday, November 7 at 5:00 AM to Sunday, November 7 at 7:30 AM',
    ])
  })

  it('takes its texts from messages', () => {
    mountScheduler({
      attrs: { shadedIntervals: [lunch] },
      messages: {
        shadedIntervals: 'Times off',
        shadedInterval: (interval, format) =>
          `${format.duration(interval)} of ${interval.label}`,
      },
    })
    expect(list()?.getAttribute('aria-label')).toBe('Times off')
    expect(listTexts()).toEqual(['1 hour of Lunch break'])
  })

  it('leaves out an interval that does not end after its start, with a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountScheduler({
      attrs: {
        shadedIntervals: [
          shaded('Backwards', june8('13:00'), june8('12:00')),
          shaded('Empty', june8('13:00'), june8('13:00')),
          lunch,
        ],
      },
    })
    expect(listTexts()).toEqual(['Lunch break, 12:00 PM to 1:00 PM'])
    expect(bands()).toHaveLength(1)
    const messages = warn.mock.calls
      .map(([message]) => String(message))
      .filter((message) => message.includes('GHOST111'))
    expect(messages).toHaveLength(2)
    expect(messages[0]).toContain('"Backwards"')
  })

  it('renders nothing without shown intervals', async () => {
    const harness = mountScheduler()
    expect(list()).toBeNull()
    harness.view.value = 'agenda'
    await settle()
    expect(list()).toBeNull()
  })
})

describe('GhostScheduler scrollToTime', () => {
  const HOUR = 48
  const SURFACE_TOP = 100
  const DAY_HEADING_TOP = 400

  /* jsdom has no layout: an hour is HOUR pixels and the axis has scrolled. */
  function mountScrolled(options: HarnessOptions = {}) {
    const harness = mountScheduler(options)
    const surface = must(q('[data-part="timeline"], [data-part="agenda"]'))
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const probe = this.style.cssText.includes('--ghost-scheduler-hour-size')
        const part = this.dataset['part']
        const top =
          part === 'axis'
            ? SURFACE_TOP - surface.scrollTop
            : part === 'day-heading'
              ? DAY_HEADING_TOP - surface.scrollTop
              : SURFACE_TOP
        return new DOMRect(0, top, 0, probe ? HOUR : 0)
      },
    )
    return { harness, surface }
  }

  it('puts the instant at the top of the timeline and leaves focus alone', () => {
    const { harness, surface } = mountScrolled()
    const api = harness.scheduler()
    api.focusEvent('workshop')
    expect(api.scrollToTime(june8('08:00'))).toBe(true)
    expect(surface.scrollTop).toBe(8 * HOUR)
    // From an already scrolled position, and with an instant in another zone.
    expect(api.scrollToTime(zoned('2027-06-08T15:30+00:00[UTC]'))).toBe(true)
    expect(surface.scrollTop).toBe(10.5 * HOUR)
    expect(document.activeElement).toBe(row('workshop'))
    expect(row('workshop')?.tabIndex).toBe(0)
    expect(surface.querySelector(':scope > div:not([data-part])')).toBeNull()
  })

  it('counts elapsed time across a clock change', () => {
    const { harness, surface } = mountScrolled({ range: SPRING, events: [] })
    expect(
      harness.scheduler().scrollToTime(chicago('2027-03-14T08:00', '-05:00')),
    ).toBe(true)
    expect(surface.scrollTop).toBe(7 * HOUR)
  })

  it('goes to the local day in the agenda', () => {
    const { harness, surface } = mountScrolled({ view: 'agenda' })
    expect(harness.scheduler().scrollToTime(june8('08:00'))).toBe(true)
    expect(surface.scrollTop).toBe(DAY_HEADING_TOP - SURFACE_TOP)
  })

  it('answers false for an instant outside the range', () => {
    const { harness, surface } = mountScrolled()
    const api = harness.scheduler()
    expect(api.scrollToTime(chicago('2027-06-07T23:59', '-05:00'))).toBe(false)
    expect(api.scrollToTime(DAY.end)).toBe(false)
    expect(api.scrollToTime(DAY.start)).toBe(true)
    expect(surface.scrollTop).toBe(0)
  })

  it('answers false when the range is invalid', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { harness } = mountScrolled({
      range: { start: DAY.end, end: DAY.start },
    })
    expect(harness.scheduler().scrollToTime(june8('08:00'))).toBe(false)
  })
})

describe('GhostScheduler startCreate', () => {
  /* jsdom has no layout: an hour is HOUR pixels, midnight is at SURFACE_TOP. */
  const HOUR = 48
  const SURFACE_TOP = 100
  let pageScroll = 0
  let pointerId = 1000

  function mountForDrawing(options: HarnessOptions = {}) {
    pageScroll = 0
    const startCreate = vi.fn<(interval: SchedulerInterval) => void>()
    const attrs = shallowReactive<Record<string, unknown>>({
      ...options.attrs,
      startCreate,
    })
    const harness = mountScheduler({ ...options, attrs })
    const surface = must(q('[data-part="timeline"], [data-part="agenda"]'))
    Object.defineProperty(surface, 'clientHeight', { value: 4000 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const probe = this.style.cssText.includes('--ghost-scheduler-hour-size')
        const top =
          SURFACE_TOP -
          pageScroll -
          (this.dataset['part'] === 'axis' ? surface.scrollTop : 0)
        return new DOMRect(0, top, 0, probe ? HOUR : 0)
      },
    )
    return { harness, surface, startCreate, attrs }
  }

  const axis = () => must(q('[data-part="axis"]'))
  const draft = () => q('[data-part="draft-interval"]')
  /** The height on screen of a wall-clock time on a day without a change. */
  const at = (time: string) => {
    const [hours = 0, minutes = 0] = time.split(':').map(Number)
    return SURFACE_TOP + (hours + minutes / 60) * HOUR
  }
  const texts = (interval: SchedulerInterval | undefined) =>
    interval && [interval.start.toString(), interval.end.toString()]

  function fire(
    type: string,
    clientY: number,
    target: EventTarget = window,
    init: PointerEventInit = {},
  ): PointerEvent {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      pointerType: 'mouse',
      pointerId,
      clientX: 100,
      clientY,
      ...init,
    })
    target.dispatchEvent(event)
    return event
  }

  const frame = async () => {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve)
    })
    await flushPromises()
  }

  async function press(
    from: string,
    to: string,
    target: Element = axis(),
  ): Promise<PointerEvent> {
    pointerId += 1
    const down = fire('pointerdown', at(from), target)
    fire('pointermove', at(to))
    await frame()
    return down
  }

  it('calls startCreate once with the span, and leaves nothing (trace 5)', async () => {
    const { harness, startCreate } = mountForDrawing()
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()

    const down = await press('15:05', '15:50')
    expect(down.defaultPrevented).toBe(true)
    const band = must(draft())
    expect(band.textContent).toBe('3:00 PM to 4:00 PM')
    expect(band.style.getPropertyValue('--ghost-scheduler-offset')).toBe('900')
    expect(band.style.getPropertyValue('--ghost-scheduler-length')).toBe('60')
    expect(band.closest('[aria-hidden="true"]')).toBe(axis())
    expect(startCreate).not.toHaveBeenCalled()

    fire('pointerup', at('15:50'))
    await settle()
    expect(startCreate).toHaveBeenCalledTimes(1)
    expect(texts(startCreate.mock.calls[0]?.[0])).toEqual([
      '2027-06-08T15:00:00-05:00[America/Chicago]',
      '2027-06-08T16:00:00-05:00[America/Chicago]',
    ])
    expect(draft()).toBeNull()
    expect(document.activeElement).toBe(outside)
    expect(harness.requestReschedule).not.toHaveBeenCalled()
    expect(rootStatus()).toBe('')
  })

  it('draws upwards, over shading, and on an empty timeline', async () => {
    const { startCreate } = mountForDrawing({
      events: [],
      slots: { empty: () => h('p', 'Nothing booked') },
      attrs: {
        shadedIntervals: [
          { label: 'Closed', start: june8('00:00'), end: june8('08:00') },
        ],
      },
    })
    await press('07:20', '06:10', must(q('[data-part="shaded-interval"]')))
    fire('pointerup', at('06:10'))
    await press('10:01', '10:29', must(q('[data-part="empty"] p')))
    fire('pointerup', at('10:29'))
    expect(startCreate.mock.calls.map(([span]) => texts(span))).toEqual([
      [
        '2027-06-08T06:00:00-05:00[America/Chicago]',
        '2027-06-08T07:30:00-05:00[America/Chicago]',
      ],
      [
        '2027-06-08T10:00:00-05:00[America/Chicago]',
        '2027-06-08T10:30:00-05:00[America/Chicago]',
      ],
    ])
  })

  it('gives the span in the display zone', async () => {
    const { startCreate } = mountForDrawing({ timeZone: 'Asia/Kolkata' })
    await press('15:05', '15:50')
    fire('pointerup', at('15:50'))
    expect(texts(startCreate.mock.calls[0]?.[0])).toEqual([
      '2027-06-09T01:30:00+05:30[Asia/Kolkata]',
      '2027-06-09T02:30:00+05:30[Asia/Kolkata]',
    ])
  })

  it('does nothing for a click, a press on an event, another button or without the prop', async () => {
    const { startCreate, attrs } = mountForDrawing()
    pointerId += 1
    fire('pointerdown', at('15:05'), axis())
    fire('pointermove', at('15:05') + 3)
    fire('pointerup', at('15:05') + 3)
    // A read-only event takes its press too.
    await press('12:05', '14:00', must(row('lunch')))
    expect(draft()).toBeNull()
    fire('pointerup', at('14:00'))
    pointerId += 1
    fire('pointerdown', at('15:05'), axis(), { button: 2, buttons: 2 })
    fire('pointermove', at('16:05'), window, { buttons: 2 })
    fire('pointerup', at('16:05'))

    attrs['startCreate'] = undefined
    await settle()
    const down = await press('15:05', '16:50')
    expect(down.defaultPrevented).toBe(false)
    expect(draft()).toBeNull()
    fire('pointerup', at('16:50'))
    expect(startCreate).not.toHaveBeenCalled()
  })

  it('leaves a press on a control in the empty slot to the control', async () => {
    const { startCreate } = mountForDrawing({
      events: [],
      slots: { empty: () => h('button', 'Add') },
    })
    const down = await press(
      '10:00',
      '12:00',
      must(q('[data-part="empty"] button')),
    )
    expect(down.defaultPrevented).toBe(false)
    fire('pointerup', at('12:00'))
    expect(startCreate).not.toHaveBeenCalled()
  })

  it('moves an event and draws nothing when the press is on the event', async () => {
    const { harness, startCreate } = mountForDrawing()
    await press('09:10', '11:10', must(row('workshop')))
    expect(draft()).toBeNull()
    expect(row('workshop')?.dataset['state']).toBe('previewing')
    fire('pointerup', at('11:10'))
    await settle()
    expect(harness.requestReschedule).toHaveBeenCalledTimes(1)
    expect(startCreate).not.toHaveBeenCalled()
  })

  it('carries the touch behavior of an editable event only while it is bound', async () => {
    const { surface, attrs } = mountForDrawing()
    expect(surface.style.getPropertyValue('touch-action')).toBe('pan-x pan-y')
    expect(surface.style.getPropertyValue('user-select')).toBe('none')
    const touchmove = () => {
      const event = new Event('touchmove', { bubbles: true, cancelable: true })
      axis().dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(touchmove()).toBe(false)
    await press('15:05', '15:50')
    expect(touchmove()).toBe(true)
    fire('pointercancel', at('15:50'))

    attrs['startCreate'] = undefined
    await settle()
    expect(surface.style.getPropertyValue('touch-action')).toBe('')
    expect(surface.style.getPropertyValue('user-select')).toBe('')
  })

  it('activates by touch after the hold, and a swipe before it scrolls', () => {
    vi.useFakeTimers()
    try {
      const { startCreate } = mountForDrawing()
      const touch = { pointerType: 'touch' }
      pointerId += 1
      const down = fire('pointerdown', at('15:05'), axis(), touch)
      expect(down.defaultPrevented).toBe(false)
      const menu = new Event('contextmenu', { bubbles: true, cancelable: true })
      axis().dispatchEvent(menu)
      expect(menu.defaultPrevented).toBe(true)
      fire('pointermove', at('15:05') + 9, window, touch)
      vi.advanceTimersByTime(600)
      fire('pointerup', at('16:05'), window, touch)
      expect(startCreate).not.toHaveBeenCalled()

      pointerId += 1
      fire('pointerdown', at('15:05'), axis(), touch)
      vi.advanceTimersByTime(500)
      fire('pointerup', at('15:50'), window, touch)
      expect(startCreate).toHaveBeenCalledTimes(1)
      const later = new Event('contextmenu', {
        bubbles: true,
        cancelable: true,
      })
      axis().dispatchEvent(later)
      expect(later.defaultPrevented).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps the first end when the timeline or the page scrolls', async () => {
    const { surface, startCreate } = mountForDrawing()
    await press('08:05', '09:05')
    surface.scrollTop = 2 * HOUR
    surface.dispatchEvent(new Event('scroll'))
    await frame()
    expect(draft()?.textContent).toBe('8:00 AM to 11:15 AM')
    pageScroll = HOUR
    document.dispatchEvent(new Event('scroll'))
    await frame()
    expect(draft()?.textContent).toBe('8:00 AM to 12:15 PM')
    fire('pointerup', at('09:05'))
    expect(texts(startCreate.mock.calls[0]?.[0])?.[1]).toBe(
      '2027-06-08T12:15:00-05:00[America/Chicago]',
    )
  })

  it.each<[string, (context: ReturnType<typeof mountForDrawing>) => void]>([
    [
      'Escape',
      () => {
        key(document.body, 'Escape')
      },
    ],
    [
      'pointercancel',
      () => {
        fire('pointercancel', at('15:50'))
      },
    ],
    [
      'window blur',
      () => {
        window.dispatchEvent(new Event('blur'))
      },
    ],
    [
      'the agenda view',
      ({ harness }) => {
        harness.view.value = 'agenda'
      },
    ],
    [
      'another range',
      ({ harness }) => {
        harness.range.value = { start: DAY.start, end: june8('20:00') }
      },
    ],
    [
      'another zone',
      ({ harness }) => {
        harness.timeZone.value = 'UTC'
      },
    ],
    [
      'startCreate becoming undefined',
      ({ attrs }) => {
        attrs['startCreate'] = undefined
      },
    ],
  ])('is canceled by %s, without a call or an announcement', async (_, act) => {
    const context = mountForDrawing()
    await press('15:05', '15:50')
    expect(draft()).not.toBeNull()
    act(context)
    await settle()
    expect(draft()).toBeNull()
    fire('pointerup', at('15:50'))
    await settle()
    expect(context.startCreate).not.toHaveBeenCalled()
    expect(rootStatus()).toBe('')
  })

  it('is canceled by a range that changes in the task of the release', async () => {
    const { harness, startCreate } = mountForDrawing()
    const range = shallowReactive<{ start: ZonedDateTime; end: ZonedDateTime }>(
      {
        ...DAY,
      },
    )
    harness.range.value = range
    await settle()
    await press('15:05', '15:50')
    expect(draft()).not.toBeNull()
    // Mutated in place, so no render or watcher runs before the release.
    range.end = june8('14:00')
    fire('pointerup', at('15:50'))
    await settle()
    expect(startCreate).not.toHaveBeenCalled()
    expect(draft()).toBeNull()
  })

  it('continues with other events, another callback and another step', async () => {
    const { harness, attrs, startCreate } = mountForDrawing()
    await press('15:05', '15:50')
    const next = vi.fn<(interval: SchedulerInterval) => void>()
    attrs['startCreate'] = next
    harness.events.value = dayFixture().slice(1)
    harness.range.value = { ...DAY }
    harness.snap.value = 30
    await settle()
    fire('pointermove', at('16:10'))
    await frame()
    expect(draft()?.textContent).toBe('3:00 PM to 4:30 PM')
    fire('pointerup', at('16:10'))
    expect(startCreate).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('answers the exposed methods and the row keys as a drag does', async () => {
    const { harness, startCreate } = mountForDrawing()
    const api = harness.scheduler()
    expect(api.focusEvent('workshop')).toBe(true)
    await press('15:05', '15:50')
    expect(api.focusEvent('review')).toBe(false)
    expect(api.openReschedule('review')).toBe(false)
    expect(api.scrollToTime(june8('08:00'))).toBe(false)
    key(must(row('workshop')), 'Enter')
    key(must(row('workshop')), 'ArrowDown')
    await settle()
    expect(editor()).toBeNull()
    expect(document.activeElement).toBe(row('workshop'))
    fire('pointerup', at('15:50'))
    expect(startCreate).toHaveBeenCalledTimes(1)
    expect(api.openReschedule('review')).toBe(true)
  })

  it('gets no press while the editor is open, and unmounting ends a drawing', async () => {
    const { harness, startCreate } = mountForDrawing()
    await openEditor('workshop')
    // The modal editor makes the timeline inert, so a browser sends it none.
    expect(axis().closest('[inert]')).not.toBeNull()
    must(cancelButton()).click()
    await settle()

    await press('15:05', '15:50')
    expect(draft()).not.toBeNull()
    harness.wrapper.unmount()
    mounted.length = 0
    fire('pointerup', at('15:50'))
    expect(startCreate).not.toHaveBeenCalled()
  })

  it('leaves nothing when startCreate throws', async () => {
    const { attrs } = mountForDrawing()
    const reported = vi.fn((event: ErrorEvent) => {
      event.preventDefault()
    })
    window.addEventListener('error', reported)
    try {
      attrs['startCreate'] = () => {
        throw new Error('No form')
      }
      await settle()
      await press('15:05', '15:50')
      fire('pointerup', at('15:50'))
      await settle()
      expect(reported).toHaveBeenCalledTimes(1)
      expect(draft()).toBeNull()
    } finally {
      window.removeEventListener('error', reported)
    }
  })

  it('does nothing in an unstyled timeline, which has no hour size', async () => {
    const { startCreate } = mountForDrawing()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(),
    )
    await press('15:05', '15:50')
    expect(draft()).toBeNull()
    fire('pointerup', at('15:50'))
    expect(startCreate).not.toHaveBeenCalled()
  })
})
