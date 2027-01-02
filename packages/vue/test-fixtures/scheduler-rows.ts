import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import { defineComponent, h, shallowReactive } from 'vue'

import type {
  GhostSchedulerProps,
  SchedulerEvent,
  SchedulerExposed,
  SchedulerRequest,
  SchedulerResource,
} from '../src/ghost-scheduler'
import type {
  UseGhostSchedulerRowsOptions,
  UseGhostSchedulerRowsReturn,
} from '../src/ghost-scheduler-rows'
import GhostScheduler from '../src/GhostScheduler.vue'
import { useGhostSchedulerRows } from '../src/use-ghost-scheduler-rows'
import {
  CHICAGO,
  event,
  part,
  parts,
  range,
  settle,
  track,
} from './scheduler-columns'

/*
 * What the tests of the view `rows` have in common: two groups, a resource of
 * its own, and events that overlap. June 8, 2027 is a Tuesday.
 */

export const RESOURCES: readonly SchedulerResource[] = [
  { id: 'rooms', title: 'Rooms', acceptsEvents: false },
  { id: 'people', title: 'People' },
  { id: 'a', title: 'Room A', parentId: 'rooms' },
  { id: 'mei', title: 'Mei', parentId: 'people' },
  { id: 'b', title: 'Room B', parentId: 'rooms' },
  { id: 'van', title: 'Van' },
]

/** An event whose resource is in its ID: `a-class` is in Room A. */
export const resourceIn = ({ id }: SchedulerEvent) => id.split('-')[0]

export const EVENTS: readonly SchedulerEvent[] = [
  event('a-class', '2027-06-08T09:00', '2027-06-08T10:30'),
  event('a-talk', '2027-06-08T10:00', '2027-06-08T11:00'),
  event('a-late', '2027-06-09T16:00', '2027-06-09T17:00'),
  event('b-tour', '2027-06-08T13:00', '2027-06-08T14:00'),
  event('van-trip', '2027-06-08T10:15', '2027-06-08T12:00'),
]

export type RowsProps = Partial<GhostSchedulerProps<SchedulerEvent>> &
  Record<string, unknown>

export function mountRows(
  options: RowsProps = {},
  rowOptions: UseGhostSchedulerRowsOptions = {},
  slots = {},
) {
  const requestReschedule = vi.fn<
    (request: SchedulerRequest) => Promise<never>
  >(() => new Promise(() => undefined))
  const props = shallowReactive<RowsProps>({
    'aria-label': 'Schedule',
    view: 'rows',
    timeZone: CHICAGO,
    range: range('2027-06-08', '2027-06-10'),
    resources: RESOURCES,
    eventResource: resourceIn,
    events: EVENTS,
    requestReschedule,
    ...options,
  })
  let exposed: SchedulerExposed | null = null
  const made: { rows?: UseGhostSchedulerRowsReturn } = {}
  const wrapper = mount(
    defineComponent({
      setup() {
        const rows = useGhostSchedulerRows(rowOptions)
        made.rows = rows
        return () =>
          h(
            GhostScheduler,
            {
              features: [rows],
              ...(props as unknown as GhostSchedulerProps<SchedulerEvent>),
              ref: (value: unknown) => {
                exposed = value as SchedulerExposed | null
              },
            },
            slots,
          )
      },
    }),
    { attachTo: document.body },
  )
  track(wrapper)
  const { rows } = made
  if (!rows) throw new Error('not mounted')
  return {
    props,
    rows,
    requestReschedule,
    wrapper,
    api: () => {
      if (!exposed) throw new Error('not mounted')
      return exposed
    },
  }
}

/**
 * As `mountRows`, with a size, so that events can be dragged: jsdom has no
 * layout. A range of two days has 1,920 pixels, and a row of one lane 44.
 */
export async function mountLaidOutRows(options: RowsProps = {}) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      const lanes = this.style.getPropertyValue('--ghost-scheduler-lanes')
      const isProbe = this.hasAttribute('data-virtual-spacer')
      return new DOMRect(0, 0, 1920, isProbe ? 4 + Number(lanes) * 40 : 0)
    },
  )
  const mounted = mountRows(options)
  await settle()
  Object.defineProperties(part('timeline'), {
    clientHeight: { value: 4000 },
    clientWidth: { value: 4000 },
  })
  return mounted
}

export const cell = (id: string) => {
  const found = parts('event-cell').find(
    ({ dataset }) => dataset['eventId'] === id,
  )
  if (!found) throw new Error(`no cell ${id}`)
  return found
}

/** The heading of a resource, by its title. */
export const heading = (title: string) => {
  const found = parts('resource-heading').find(
    (element) =>
      element.querySelector('[data-part="title"]')?.textContent === title,
  )
  if (!found) throw new Error(`no heading ${title}`)
  return found
}

/** Where the focus is: the ID of an event, or the title of a resource. */
export const focusedAt = () => {
  const active = document.activeElement as HTMLElement | null
  return (
    active?.dataset['eventId'] ??
    active?.querySelector('[data-part="title"]')?.textContent
  )
}

/** The headings and the events of each row, from the top. */
export const shownRows = () =>
  parts('resource-row').map((row) => [
    row.querySelector('[data-part="resource-heading"] [data-part="title"]')
      ?.textContent,
    ...[...row.querySelectorAll<HTMLElement>('[data-part="event-cell"]')].map(
      ({ dataset }) => dataset['eventId'],
    ),
  ])
