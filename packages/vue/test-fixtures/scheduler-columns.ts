import { parseZonedDateTime, type ZonedDateTime } from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { vi } from 'vitest'
import { h, nextTick, shallowReactive } from 'vue'

import type {
  GhostSchedulerProps,
  SchedulerEvent,
  SchedulerExposed,
  SchedulerInterval,
  SchedulerRequest,
} from '../src/ghost-scheduler'
import GhostScheduler from '../src/GhostScheduler.vue'

/*
 * What the tests of GhostScheduler's day and resource columns have in common:
 * a mounted scheduler with reactive props, its parts, and a pointer on a
 * stated layout, because jsdom has none.
 */

export const CHICAGO = 'America/Chicago'
export const at = (text: string) => parseZonedDateTime(`${text}[${CHICAGO}]`)
export const range = (from: string, to: string): SchedulerInterval => ({
  start: at(`${from}T00:00`),
  end: at(`${to}T00:00`),
})

export const event = (
  id: string,
  start: string,
  end: string,
  more: Partial<SchedulerEvent> = {},
): SchedulerEvent => ({
  id,
  title: id.charAt(0).toUpperCase() + id.slice(1),
  start: at(start),
  end: at(end),
  editable: true,
  ...more,
})

export type ColumnProps = Partial<GhostSchedulerProps<SchedulerEvent>> &
  Record<string, unknown>

const mounted: { unmount: () => void }[] = []

/** Unmounts `wrapper` after the test. */
export function track(wrapper: { unmount: () => void }): void {
  mounted.push(wrapper)
}

export function cleanUp(): void {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('dir')
  vi.restoreAllMocks()
}

export function mountColumns(options: ColumnProps, slots = {}) {
  const requestReschedule = vi.fn<
    (request: SchedulerRequest) => Promise<never>
  >(() => new Promise(() => undefined))
  const props = shallowReactive<ColumnProps>({
    'aria-label': 'Schedule',
    timeZone: CHICAGO,
    requestReschedule,
    ...options,
  })
  let exposed: SchedulerExposed | null = null
  const wrapper: VueWrapper = mount(
    {
      render: () =>
        h(
          GhostScheduler,
          {
            ...(props as unknown as GhostSchedulerProps<SchedulerEvent>),
            ref: (value: unknown) => {
              exposed = value as SchedulerExposed | null
            },
          },
          slots,
        ),
    },
    { attachTo: document.body },
  )
  track(wrapper)
  return {
    props,
    requestReschedule,
    api: () => {
      if (!exposed) throw new Error('not mounted')
      return exposed
    },
  }
}

export const parts = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`),
]
export const part = (name: string) => {
  const [first] = parts(name)
  if (!first) throw new Error(`no part ${name}`)
  return first
}
export const row = (id: string) => {
  const found = parts('row').find(({ dataset }) => dataset['eventId'] === id)
  if (!found) throw new Error(`no row ${id}`)
  return found
}
export const later = (id: string) =>
  parts('continuation').filter(({ dataset }) => dataset['eventId'] === id)

const NAMES = ['column', 'offset', 'length', 'lane', 'lanes'] as const
/** The geometry of an element, by the variables that it carries. */
export const place = (element: HTMLElement) =>
  Object.fromEntries(
    NAMES.flatMap((name) => {
      const value = element.style.getPropertyValue(`--ghost-scheduler-${name}`)
      return value === '' ? [] : [[name, Number(value)]]
    }),
  )

export async function settle(): Promise<void> {
  await flushPromises()
  await nextTick()
}

export function key(name: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const pressed = new KeyboardEvent('keydown', {
    key: name,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  document.activeElement?.dispatchEvent(pressed)
  return pressed
}
export const focused = () =>
  (document.activeElement as HTMLElement | null)?.dataset['eventId']

// ---- Pointer -----------------------------------------------------------------------

export const HOUR = 48
export const GUTTER = 100
export const COLUMN = 90
let pointerId = 0

/*
 * jsdom has no layout: an hour is HOUR pixels, a column COLUMN pixels after
 * the labels, and nothing is scrolled.
 */
export function mountLaidOut(options: ColumnProps) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      const probe = this.style.cssText.includes('--ghost-scheduler-hour-size')
      if (this.dataset['part'] === 'column-heading') {
        const column = Number(
          this.style.getPropertyValue('--ghost-scheduler-column'),
        )
        return new DOMRect(GUTTER + column * COLUMN, 0, COLUMN, 20)
      }
      const grid = this.closest('[role="grid"]')
      const top = this.dataset['part'] === 'axis' ? -(grid?.scrollTop ?? 0) : 0
      return new DOMRect(0, top, 0, probe ? HOUR : 0)
    },
  )
  const harness = mountColumns(options)
  const grid = part('timeline')
  Object.defineProperty(grid, 'clientHeight', { value: 4000 })
  Object.defineProperty(grid, 'clientWidth', { value: 4000 })
  return harness
}

export const frame = async () => {
  await new Promise((resolve) => {
    requestAnimationFrame(resolve)
  })
  await flushPromises()
}

type Point = readonly [x: number, y: number]

/** The middle of a column at a height in hours of the axis. */
export const point = (column: number, hours: number): Point => [
  GUTTER + (column + 0.5) * COLUMN,
  hours * HOUR,
]

export function fire(type: string, target: EventTarget, [x, y]: Point): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      pointerType: 'mouse',
      pointerId,
      clientX: x,
      clientY: y,
    }),
  )
}

export function press(target: Element, from: Point): void {
  pointerId += 1
  fire('pointerdown', target, from)
}

export async function move(to: Point): Promise<void> {
  fire('pointermove', window, to)
  await frame()
}

export async function drag(
  target: Element,
  from: Point,
  to: Point,
): Promise<void> {
  press(target, from)
  await move(to)
}

export async function drop(to: Point): Promise<void> {
  fire('pointerup', window, to)
  await settle()
}

const text = (value: ZonedDateTime) => value.toString().replace(/\[.*/, '')

/** The times that a request proposes. */
export const proposed = (request: SchedulerRequest | undefined) =>
  request && [text(request.proposed.start), text(request.proposed.end)]
