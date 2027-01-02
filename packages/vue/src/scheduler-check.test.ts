import type { SchedulerEvent } from '@ghostvue/core/scheduler'
import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { defineComponent, h } from 'vue'

import {
  at,
  cleanUp,
  drag,
  drop,
  event,
  key,
  mountLaidOut,
  move,
  part,
  parts,
  point,
  range,
  row,
  settle,
  track,
} from '../test-fixtures/scheduler-columns'
import { cell, mountRows } from '../test-fixtures/scheduler-rows'
import { mount } from '@vue/test-utils'
import type {
  SchedulerRequest,
  UseGhostSchedulerReturn,
} from './ghost-scheduler'
import GhostSchedulerRoot from './GhostSchedulerRoot.vue'
import GhostSchedulerTimeline from './GhostSchedulerTimeline.vue'
import { useGhostScheduler } from './use-ghost-scheduler'

/*
 * `checkReschedule`, in every view, in the editor and from `useGhostScheduler`
 * (docs/components/scheduler-spec.md#scheduler-0-12-check). June 7, 2027 is a
 * Monday, and on Mondays Tom is away.
 */

const PEOPLE = [
  { id: 'mei', title: 'Mei' },
  { id: 'tom', title: 'Tom' },
  { id: 'storage', title: 'Storage', acceptsEvents: false },
]
const SENTENCE = 'Tom is away on Monday.'
const inRow = ({ id }: SchedulerEvent) => id.split('-')[0]

const answer = (request: SchedulerRequest): string | undefined =>
  request.resource?.proposed === 'tom' && request.proposed.start.day === 7
    ? SENTENCE
    : undefined
const isAway = () => vi.fn(answer)

const people = (more = {}) => ({
  range: range('2027-06-07', '2027-06-09'),
  resources: PEOPLE,
  eventResource: inRow,
  events: [event('mei-class', '2027-06-07T09:00', '2027-06-07T10:30')],
  reassignable: true,
  resizable: true,
  ...more,
})

const status = () => part('status').textContent.trim()
const places = () =>
  parts('drop-place').map((place) => [
    place.textContent.trim(),
    place.hasAttribute('data-refused'),
  ])
const save = async () => {
  const button = [
    ...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'),
  ].find(({ textContent }) => textContent.trim() === 'Save')
  button?.click()
  await settle()
}

afterEach(cleanUp)

describe('checkReschedule while dragging', () => {
  it('is asked once for each new place, shows its sentence and is announced, in `timeline`', async () => {
    const checkReschedule = isAway()
    const { requestReschedule } = mountLaidOut(people({ checkReschedule }))
    await drag(row('mei-class'), point(0, 9.5), point(1, 9.5))
    expect(places()).toEqual([[SENTENCE, true]])
    expect(checkReschedule).toHaveBeenCalledOnce()
    const [request, record] = checkReschedule.mock.calls[0] as unknown as [
      SchedulerRequest,
      SchedulerEvent,
    ]
    expect(request.resource).toEqual({ original: 'mei', proposed: 'tom' })
    expect(request.proposed).toEqual(request.original)
    expect(record.id).toBe('mei-class')
    // The same place again.
    await move([point(1, 9.5)[0] + 3, point(1, 9.5)[1] + 2])
    expect(checkReschedule).toHaveBeenCalledOnce()
    await drop(point(1, 9.5))
    expect(checkReschedule).toHaveBeenCalledOnce()
    expect(requestReschedule).not.toHaveBeenCalled()
    expect(places()).toEqual([])
    expect(row('mei-class').dataset['state']).toBeUndefined()
    expect(status()).toBe(SENTENCE)
  })

  it('is asked for the place of the release, also when no frame showed it', async () => {
    const { requestReschedule } = mountLaidOut(
      people({ checkReschedule: answer }),
    )
    await drag(row('mei-class'), point(0, 9.5), point(0, 11.5))
    expect(places()).toEqual([])
    await drop(point(1, 9.5))
    expect(requestReschedule).not.toHaveBeenCalled()
    expect(status()).toBe(SENTENCE)
  })

  it('does not ask about the place where the event is', async () => {
    const checkReschedule = vi.fn(() => 'Never.')
    mountLaidOut(people({ checkReschedule }))
    await drag(row('mei-class'), point(0, 9.5), point(0, 9.6))
    await drop(point(0, 9.6))
    expect(checkReschedule).not.toHaveBeenCalled()
  })

  it('works for a day and for an edge, in `days`', async () => {
    const checkReschedule = ({ proposed: { start, end } }: SchedulerRequest) =>
      start.day === 8
        ? 'Closed on Tuesday.'
        : end.hour > 12
          ? 'Too long.'
          : undefined
    const { requestReschedule } = mountLaidOut({
      view: 'days',
      range: range('2027-06-07', '2027-06-09'),
      events: [event('class', '2027-06-07T09:00', '2027-06-07T10:30')],
      resizable: true,
      checkReschedule,
    })
    await drag(row('class'), point(0, 9.5), point(1, 9.5))
    expect(places()).toEqual([['Closed on Tuesday.', true]])
    await drop(point(1, 9.5))
    expect(status()).toBe('Closed on Tuesday.')
    await drag(part('end-edge'), point(0, 10.5), point(0, 13))
    expect(places()).toEqual([['Too long.', true]])
    await drop(point(0, 13))
    expect(requestReschedule).not.toHaveBeenCalled()
  })

  it('works in `rows`, where the place has the sentence instead of its times', async () => {
    const checkReschedule = isAway()
    // Two days of 960 pixels, and rows of 44. jsdom has no layout.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const lanes = this.style.getPropertyValue('--ghost-scheduler-lanes')
        const isProbe = this.hasAttribute('data-virtual-spacer')
        return new DOMRect(0, 0, 1920, isProbe ? 4 + Number(lanes) * 40 : 0)
      },
    )
    const { requestReschedule } = mountRows(people({ checkReschedule }))
    await settle()
    Object.defineProperties(part('timeline'), {
      clientHeight: { value: 4000 },
      clientWidth: { value: 4000 },
    })
    await drag(cell('mei-class'), [400, 20], [400, 64])
    expect(places()).toEqual([[SENTENCE, true]])
    expect(part('drop-place').closest('[data-part="resource-row"]')).toBe(
      parts('resource-row')[1],
    )
    await drop([400, 64])
    expect(requestReschedule).not.toHaveBeenCalled()
    expect(checkReschedule).toHaveBeenCalledOnce()
    expect(status()).toBe(SENTENCE)

    // Tuesday is fine: a day is 960 pixels.
    await drag(cell('mei-class'), [400, 20], [1360, 64])
    expect(places()).toEqual([['9:00 AM to 10:30 AM', false]])
    await drop([1360, 64])
    expect(requestReschedule).toHaveBeenCalledOnce()
    expect(requestReschedule.mock.calls[0]?.[0]).toMatchObject({
      resource: { original: 'mei', proposed: 'tom' },
      proposed: { start: at('2027-06-08T09:00') },
    })
  })
})

describe('checkReschedule in the editor', () => {
  it('is shown by Save like a rejection, requests nothing and keeps the draft', async () => {
    const { api, requestReschedule } = mountLaidOut(
      people({ checkReschedule: answer }),
    )
    api().openReschedule('mei-class')
    await settle()
    const select = document.querySelector<HTMLSelectElement>(
      '[role="dialog"] select',
    )
    if (!select) throw new Error('no select')
    const option = [...select.options].find(
      ({ textContent }) => textContent.trim() === 'Tom',
    )
    select.value = option?.value ?? ''
    select.dispatchEvent(new Event('change', { bubbles: true }))
    await save()
    expect(requestReschedule).not.toHaveBeenCalled()
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog?.textContent).toContain(SENTENCE)
    expect(select.selectedOptions[0]?.textContent.trim()).toBe('Tom')
    key('Escape')
    await settle()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })
})

describe('an empty answer', () => {
  let warn: MockInstance<typeof console.warn>

  it('allows the place, with one warning', async () => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { requestReschedule } = mountLaidOut(
      people({ checkReschedule: () => '' }),
    )
    await drag(row('mei-class'), point(0, 9.5), point(0, 11.5))
    await move(point(0, 12.5))
    expect(places()).toEqual([])
    await drop(point(0, 12.5))
    expect(requestReschedule).toHaveBeenCalledOnce()
    expect(
      warn.mock.calls.filter(([first]) => String(first).includes('GHOST324')),
    ).toHaveLength(1)
  })
})

describe('check() of useGhostScheduler', () => {
  function mountCheck(checkReschedule: typeof answer) {
    let found: UseGhostSchedulerReturn | undefined
    const Probe = defineComponent({
      setup() {
        found = useGhostScheduler()
        return () => null
      },
    })
    const requestReschedule = vi.fn(() => ({ status: 'accepted' as const }))
    track(
      mount(
        () =>
          h(
            GhostSchedulerRoot,
            {
              'aria-label': 'Plan',
              timeZone: 'America/Chicago',
              requestReschedule,
              checkReschedule,
              ...people(),
            },
            () => [h(GhostSchedulerTimeline), h(Probe)],
          ),
        { attachTo: document.body },
      ),
    )
    if (!found) throw new Error('not mounted')
    return { check: found.check, requestReschedule }
  }

  it('gives the sentence for a change, and nothing for one that could not be asked for', () => {
    const checkReschedule = isAway()
    const { check, requestReschedule } = mountCheck(checkReschedule)
    expect(check('mei-class', { resourceId: 'tom' })).toBe(SENTENCE)
    expect(
      check('mei-class', {
        resourceId: 'tom',
        start: at('2027-06-08T09:00'),
      }),
    ).toBeUndefined()
    expect(checkReschedule).toHaveBeenCalledTimes(2)
    // Gone, unchanged, and a resource that takes nothing.
    expect(check('gone', { resourceId: 'tom' })).toBeUndefined()
    expect(check('mei-class', {})).toBeUndefined()
    expect(check('mei-class', { resourceId: 'storage' })).toBeUndefined()
    expect(checkReschedule).toHaveBeenCalledTimes(2)
    expect(requestReschedule).not.toHaveBeenCalled()
  })
})
