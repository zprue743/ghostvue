import {
  applyGanttChanges,
  setGanttTask,
  type GanttChange,
  type GanttChangeAction,
  type GanttChangeRequest,
  type GanttDependency,
  type GanttOutcome,
  type GanttProject,
  type GanttTask,
  type GanttTaskError,
} from '@ghostvue/core/gantt'
import { CalendarDate } from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  type Component,
} from 'vue'

import { ganttFeatures, type GanttFeatureHooks } from './gantt-features'
import type {
  GanttExposed,
  GanttFeature,
  GhostGanttProps,
  GhostGanttSlots,
} from './ghost-gantt'
import { GhostGantt, useGhostGantt, type UseGhostGanttReturn } from './index'

/*
 * `requestChange` and the places where a feature plugs in
 * (docs/components/gantt-spec.md#gantt-0-12-changes and #gantt-0-12-features). The
 * features here are made for the tests. Real ones have files of their own.
 */

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number) =>
  ({ kind: 'span', start: june(start), finish: june(finish) }) as const

/** June 5 and 6, 2027 are a weekend. */
const TASKS: readonly GanttTask[] = [
  { id: 'release', title: 'Release', schedule: span(1, 11) },
  {
    id: 'design',
    parentId: 'release',
    title: 'Design',
    schedule: span(1, 3),
    editable: true,
  },
  {
    id: 'build',
    parentId: 'release',
    title: 'Build',
    schedule: span(4, 8),
    editable: true,
    duration: 3,
  },
  {
    id: 'review',
    parentId: 'release',
    title: 'Review',
    schedule: span(9, 11),
  },
]
const isWeekend = (date: CalendarDate) =>
  [0, 6].includes(date.toDate('UTC').getUTCDay())

let mounted: VueWrapper | undefined
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      // jsdom has no layout. A day is DAY wide, and a row ROW high.
      const isTimeline = ['lane', 'plot'].includes(this.dataset['part'] ?? '')
      const index = Math.max(rows().indexOf(this), lanes().indexOf(this))
      const top = Math.max(0, index) * ROW
      return new DOMRect(0, top, isTimeline ? 30 * DAY : 0, index < 0 ? 0 : ROW)
    },
  )
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(2000)
  Object.assign(document, {
    elementsFromPoint: (_x: number, y: number) => {
      const hit = rows()[Math.floor(y / ROW)]
      return hit ? [hit] : []
    },
  })
})
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  Reflect.deleteProperty(document, 'elementsFromPoint')
  vi.restoreAllMocks()
})

type Answer = GanttOutcome | PromiseLike<GanttOutcome>

/** An application that keeps the plan and answers as `answer` says. */
function mountPlan(
  options: {
    props?: Partial<GhostGanttProps>
    project?: Partial<GanttProject>
    slots?: GhostGanttSlots
    /** Without it, every change is applied and accepted. */
    answer?: (request: GanttChangeRequest, project: GanttProject) => Answer
  } = {},
) {
  const project = shallowRef<GanttProject>({
    tasks: TASKS,
    dependencies: [],
    isNonWorkingDay: isWeekend,
    ...options.project,
  })
  const errors = shallowRef<readonly GanttTaskError[]>([])
  const expanded = shallowRef<readonly string[]>(['release'])
  const selected = shallowRef<readonly string[]>([])
  const requests: GanttChangeRequest[] = []
  const edits = vi.fn()
  const chart = ref<GanttExposed>()
  const accept = (request: GanttChangeRequest): GanttOutcome => {
    project.value = applyGanttChanges(project.value, request.changes)
    return { status: 'accepted' }
  }
  const state = { answer: options.answer ?? accept }
  mounted = mount(
    () =>
      h(
        // Attributes, models and listeners come along too.
        GhostGantt as Component,
        {
          ref: chart,
          'aria-label': 'Release plan',
          range: { start: june(1), finish: june(30) },
          ...project.value,
          taskErrors: errors.value,
          expanded: expanded.value,
          selected: selected.value,
          'onUpdate:expanded': (next: string[]) => (expanded.value = next),
          'onUpdate:selected': (next: string[]) => (selected.value = next),
          onEditRequest: edits,
          requestChange: (request: GanttChangeRequest) => {
            requests.push(request)
            return state.answer(request, project.value)
          },
          ...options.props,
        },
        options.slots && { ...options.slots },
      ),
    { attachTo: document.body },
  )
  const request = (
    action: GanttChangeAction,
    changes: readonly GanttChange[],
  ) => {
    if (!chart.value) throw new Error('No chart')
    return chart.value.request(action, changes)
  }
  return {
    project,
    errors,
    expanded,
    selected,
    requests,
    edits,
    accept,
    state,
    request,
  }
}

/** An answer that waits until the test gives it. */
function later() {
  let resolve: (outcome: GanttOutcome) => void = () => undefined
  const promise = new Promise<GanttOutcome>((done) => {
    resolve = done
  })
  return {
    answer: () => promise,
    settle: async (outcome: GanttOutcome) => {
      resolve(outcome)
      await flushPromises()
    },
  }
}

const DAY = 28
const ROW = 40
const rows = () => [
  ...document.querySelectorAll<HTMLElement>('[role="row"][data-part="row"]'),
]
const lanes = () => [
  ...document.querySelectorAll<HTMLElement>('[data-part="lane"]'),
]
const titleOf = (element: HTMLElement) =>
  element.querySelector('[role="rowheader"]')?.textContent.trim()
const titles = () => rows().map(titleOf)
function row(title: string): HTMLElement {
  const found = rows().find((element) => titleOf(element) === title)
  if (!found) throw new Error(`No row ${title}`)
  return found
}
const lane = (title: string) => {
  const found = lanes()[rows().indexOf(row(title))]
  if (!found) throw new Error(`No lane ${title}`)
  return found
}
const inLane = (title: string, part: string) => {
  const found = lane(title).querySelector<HTMLElement>(`[data-part="${part}"]`)
  if (!found) throw new Error(`No ${part} for ${title}`)
  return found
}
const dates = (title: string) =>
  row(title).querySelector('[data-part="dates"] > span')?.textContent.trim()
const error = (title: string) =>
  row(title).querySelector('[data-part="error"]')?.textContent.trim()
const status = () =>
  document.querySelector('[data-part="status"]')?.textContent.trim()
const isPending = () =>
  document
    .querySelector('[data-part="root"]')
    ?.hasAttribute('data-gantt-pending')
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')

async function press(target: HTMLElement, key: string) {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  )
  await flushPromises()
}

async function editDates(
  title: string,
  values: Partial<Record<'Start' | 'Finish', string>>,
) {
  row(title).focus()
  await press(row(title), 'Enter')
  for (const [label, value] of Object.entries(values)) {
    const id = [...document.querySelectorAll('label')]
      .find((element) => element.textContent.trim() === label)
      ?.getAttribute('for')
    const input = document.getElementById(id ?? '') as HTMLInputElement
    input.focus()
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.blur()
    await flushPromises()
  }
}
async function save() {
  ;[...document.querySelectorAll('button')]
    .find((element) => element.textContent.trim() === 'Save')
    ?.click()
  await flushPromises()
}

let pointerId = 0
function pointer(type: string, target: EventTarget, init: PointerEventInit) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      pointerType: 'mouse',
      pointerId,
      ...init,
    }),
  )
}
async function drag(
  target: HTMLElement,
  from: PointerEventInit,
  to: PointerEventInit,
) {
  pointerId += 1
  pointer('pointerdown', target, from)
  pointer('pointermove', window, to)
  await new Promise(requestAnimationFrame)
  await flushPromises()
}
async function drop(to: PointerEventInit) {
  pointer('pointerup', window, to)
  await flushPromises()
}
const startMove = (title: string, days: number, part = 'bar') =>
  drag(inLane(title, part), { clientX: 100 }, { clientX: 100 + days * DAY })
const move = async (title: string, days: number, part = 'bar') => {
  await startMove(title, days, part)
  await drop({ clientX: 100 + days * DAY })
}

const task = (project: GanttProject, id: string): GanttTask => {
  const found = project.tasks.find((entry) => entry.id === id)
  if (!found) throw new Error(`No task ${id}`)
  return found
}
const ids = (project: GanttProject) => project.tasks.map(({ id }) => id)
function last(requests: readonly GanttChangeRequest[]): GanttChangeRequest {
  const request = requests.at(-1)
  if (!request) throw new Error('No request')
  return request
}
const DESIGN = task({ tasks: TASKS }, 'design')
const BUILD = task({ tasks: TASKS }, 'build')
const later5 = setGanttTask(DESIGN, { schedule: span(3, 5) })

/* eslint-disable @typescript-eslint/no-deprecated -- `startDependency` and its replacement side by side. */
describe('requestChange', () => {
  it('gets the same request from a drag and from Edit dates', async () => {
    const plan = mountPlan({ answer: () => ({ status: 'canceled' }) })
    await move('Design', 2)
    await editDates('Design', { Start: '2027-06-03', Finish: '2027-06-05' })
    await save()

    const [dragged, typed] = plan.requests
    expect(dragged).toEqual({
      action: 'edit',
      taskIds: ['design'],
      changes: [
        {
          kind: 'set-task',
          taskId: 'design',
          values: { schedule: span(3, 5) },
          previous: { schedule: span(1, 3) },
        },
      ],
    })
    expect(typed).toEqual(dragged)
    expect(plan.requests).toHaveLength(2)
    expect(plan.edits).not.toHaveBeenCalled()
  })

  it('counts the duration of a task that has one, without its days off', async () => {
    const plan = mountPlan()
    // June 4 to 10, with the weekend between.
    await move('Build', 2, 'finish-edge')
    expect(plan.requests[0]?.changes).toEqual([
      setGanttTask(BUILD, { schedule: span(4, 10), duration: 5 }),
    ])
    expect(task(plan.project.value, 'build').duration).toBe(5)
  })

  it('counts in the calendar of the task', async () => {
    const plan = mountPlan({
      project: {
        calendars: [{ id: 'always', isNonWorkingDay: () => false }],
        tasks: TASKS.map((entry) =>
          entry.id === 'build' ? { ...entry, calendarId: 'always' } : entry,
        ),
      },
    })
    await move('Build', 2, 'finish-edge')
    expect(task(plan.project.value, 'build').duration).toBe(7)
  })

  it('asks nothing when nothing changed', async () => {
    const plan = mountPlan()
    await startMove('Design', 2)
    await drop({ clientX: 100 })
    await expect(
      plan.request('edit', [
        setGanttTask(DESIGN, { schedule: span(1, 3), progress: null }),
        {
          kind: 'move-task',
          taskId: 'design',
          from: { parentId: 'release', beforeId: 'build' },
          to: { parentId: 'release', beforeId: 'build' },
        },
        {
          kind: 'set-assignments',
          taskId: 'design',
          previous: [
            { taskId: 'design', resourceId: 'ana' },
            { taskId: 'design', resourceId: 'bo', share: 0.5 },
          ],
          assignments: [
            { taskId: 'design', resourceId: 'bo', share: 0.5 },
            { taskId: 'design', resourceId: 'ana', share: 1 },
          ],
        },
      ]),
    ).resolves.toEqual({ status: 'accepted' })
    expect(plan.requests).toEqual([])
  })

  it.each([
    ['the same lists', { list: [{ a: 1 }] }, { list: [{ a: 1 }] }, false],
    ['an empty field', { note: null }, {}, false],
    ['a list with one more', { list: [] }, { list: [null] }, true],
    ['a list for an object', { list: {} }, { list: [] }, true],
    ['another Map', { map: new Map([[1, 2]]) }, { map: new Map() }, true],
    ['another Date', { at: new Date(1) }, { at: new Date(2) }, true],
  ])('compares own data by content: %s', async (_, before, after, isAsked) => {
    const plan = mountPlan()
    const design = { ...DESIGN, meta: before }
    plan.project.value = {
      ...plan.project.value,
      tasks: TASKS.map((entry) => (entry.id === 'design' ? design : entry)),
    }
    await plan.request('edit', [setGanttTask(design, { meta: after })])
    expect(plan.requests).toHaveLength(isAsked ? 1 : 0)
  })

  it('shows what was accepted, and says it', async () => {
    const plan = mountPlan()
    await move('Design', 2)
    expect(dates('Design')).toBe('June 3 to June 5, 3 days')
    expect(status()).toBe('Design: June 3 to June 5.')
    expect(isPending()).toBe(false)

    // The application has the last word.
    plan.state.answer = ({ changes }) => {
      plan.project.value = applyGanttChanges(plan.project.value, [
        ...changes,
        setGanttTask(task(plan.project.value, 'build'), {
          schedule: span(7, 9),
        }),
      ])
      return { status: 'accepted' }
    }
    await plan.request('edit', [
      setGanttTask(task(plan.project.value, 'design'), { title: 'Sketches' }),
    ])
    expect(status()).toBe('Sketches changed.')
    expect(dates('Build')).toBe('June 7 to June 9, 3 days')
  })

  it('shows a request that waits, and starts no other', async () => {
    const wait = later()
    const plan = mountPlan({ answer: wait.answer })
    await move('Design', 2)
    expect(dates('Design')).toBe('June 3 to June 5, 3 days')
    expect(isPending()).toBe(true)
    expect(row('Design').hasAttribute('data-gantt-pending')).toBe(true)
    expect(lane('Design').hasAttribute('data-gantt-pending')).toBe(true)
    expect(row('Build').hasAttribute('data-gantt-pending')).toBe(false)
    expect(status()).toBe('')

    await move('Build', 2)
    expect(dates('Build')).toBe('June 4 to June 8, 5 days')
    row('Build').focus()
    await press(row('Build'), 'Enter')
    expect(dialog()).toBeNull()
    expect(status()).toBe(
      'The last change is being saved. Try again in a moment.',
    )
    await expect(plan.request('edit', [later5])).resolves.toEqual({
      status: 'canceled',
    })
    expect(plan.requests).toHaveLength(1)

    // Everything that changes no data still works.
    await press(row('Build'), 'ArrowUp')
    expect(document.activeElement).toBe(row('Design'))
    await press(row('Design'), 'ArrowLeft')
    await press(row('Release'), 'ArrowLeft')
    expect(titles()).toEqual(['Release'])

    await wait.settle(plan.accept(last(plan.requests)))
    expect(isPending()).toBe(false)
    expect(status()).toBe('Design: June 3 to June 5.')
  })

  it('applies a request that waits to data that arrives meanwhile', async () => {
    const wait = later()
    const plan = mountPlan({ answer: wait.answer })
    await move('Design', 2)
    plan.project.value = applyGanttChanges(plan.project.value, [
      setGanttTask(DESIGN, { title: 'Sketches' }),
    ])
    await nextTick()
    expect(dates('Sketches')).toBe('June 3 to June 5, 3 days')
    await wait.settle({ status: 'canceled' })
    expect(dates('Sketches')).toBe('June 1 to June 3, 3 days')
  })

  it('keeps an editor open that is saved while another change waits', async () => {
    const wait = later()
    const plan = mountPlan({ answer: wait.answer })
    await editDates('Design', { Finish: '2027-06-05' })
    void plan.request('edit', [setGanttTask(BUILD, { title: 'Build it' })])
    await flushPromises()
    await save()
    expect(dialog()?.textContent).toContain(
      'The last change is being saved. Try again in a moment.',
    )
    expect(plan.requests).toHaveLength(1)

    plan.state.answer = plan.accept
    await wait.settle({ status: 'canceled' })
    await save()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(row('Design'))
    expect(plan.requests[1]?.changes).toEqual([
      setGanttTask(DESIGN, { schedule: span(1, 5) }),
    ])
  })

  it('ends a drag when the application asks for a change', async () => {
    const plan = mountPlan()
    await startMove('Design', 2)
    expect(dates('Design')).toBe('June 3 to June 5, 3 days')
    await plan.request('edit', [setGanttTask(BUILD, { title: 'Build it' })])
    expect(dates('Design')).toBe('June 1 to June 3, 3 days')
    await drop({ clientX: 100 + 2 * DAY })
    expect(plan.requests).toHaveLength(1)
  })

  it('says how many other tasks moved', async () => {
    const plan = mountPlan()
    await plan.request('edit', [
      later5,
      setGanttTask(BUILD, { schedule: span(8, 10) }),
    ])
    // Its own button acted on both.
    expect(status()).toBe('2 tasks changed.')
  })

  describe('outcomes', () => {
    it('puts a rejected change back, with the message at its task', async () => {
      const wait = later()
      const plan = mountPlan({ answer: wait.answer })
      row('Design').focus()
      await move('Design', 2)
      await wait.settle({
        status: 'rejected',
        message: 'Design is signed off.',
      })
      expect(dates('Design')).toBe('June 1 to June 3, 3 days')
      expect(error('Design')).toBe('Design is signed off.')
      expect(row('Design').hasAttribute('data-invalid')).toBe(true)
      expect(status()).toBe('Design is signed off.')
      expect(document.activeElement).toBe(row('Design'))

      // It stays until the next change of this task.
      plan.state.answer = plan.accept
      await move('Build', 1)
      expect(error('Design')).toBe('Design is signed off.')
      await move('Design', 1)
      expect(error('Design')).toBeUndefined()
    })

    it('goes back without a word when it was canceled', async () => {
      const plan = mountPlan({ answer: () => ({ status: 'canceled' }) })
      await expect(plan.request('edit', [later5])).resolves.toEqual({
        status: 'canceled',
      })
      expect(dates('Design')).toBe('June 1 to June 3, 3 days')
      expect(error('Design')).toBeUndefined()
      expect(status()).toBe('')
    })

    it.each<[string, () => Answer]>([
      [
        'throws',
        () => {
          throw new Error('offline')
        },
      ],
      ['rejects', () => Promise.reject(new Error('offline'))],
      ['returns nothing', () => undefined as never],
      [
        'resolves with something else',
        () => Promise.resolve({ status: 'rejected' } as never),
      ],
    ])('takes a function that %s for a rejection', async (_, answer) => {
      const report = vi.spyOn(console, 'error').mockReturnValue(undefined)
      const plan = mountPlan({ answer })
      await expect(plan.request('edit', [later5])).resolves.toEqual({
        status: 'rejected',
        message: 'Design was not changed. Try again.',
      })
      expect(error('Design')).toBe('Design was not changed. Try again.')
      expect(isPending()).toBe(false)
      expect(String(report.mock.calls[0]?.[0])).toContain('GHOST314')
    })

    it('shows its message before an older entry of taskErrors', async () => {
      const plan = mountPlan({
        answer: () => ({ status: 'rejected', message: 'Signed off.' }),
      })
      plan.errors.value = [{ taskId: 'design', message: 'Too early.' }]
      await nextTick()
      await plan.request('edit', [later5])
      expect(error('Design')).toBe('Signed off.')
      plan.errors.value = [{ taskId: 'design', message: 'Sent back.' }]
      await nextTick()
      expect(error('Design')).toBe('Sent back.')

      // The newer entry ended the rejection, so nothing is left without it.
      plan.errors.value = []
      await nextTick()
      expect(error('Design')).toBeUndefined()
    })

    it('shows why a task was not added at the one above its place', async () => {
      const plan = mountPlan({
        answer: () => ({ status: 'rejected', message: 'The plan is full.' }),
      })
      const add = (beforeId: string | null): GanttChange => ({
        kind: 'add-task',
        task: { id: 'new', title: 'New', schedule: { kind: 'unscheduled' } },
        at: { parentId: 'release', beforeId },
      })
      await plan.request('add', [add('build')])
      expect(error('Design')).toBe('The plan is full.')
      await plan.request('add', [add(null)])
      expect(error('Design')).toBe('The plan is full.')
      expect(error('Review')).toBe('The plan is full.')
    })

    it('shows it in a chart without tasks', async () => {
      const plan = mountPlan({
        project: { tasks: [] },
        slots: { empty: () => 'Nothing planned' },
        answer: () => ({ status: 'rejected', message: 'The plan is closed.' }),
      })
      const empty = () =>
        document.querySelector('[data-part="empty"]')?.textContent.trim()
      expect(empty()).toBe('Nothing planned')
      await plan.request('add', [
        {
          kind: 'add-task',
          task: { id: 'new', title: 'New', schedule: { kind: 'unscheduled' } },
          at: { parentId: null, beforeId: null },
        },
      ])
      expect(empty()).toBe('The plan is closed.')
      expect(status()).toBe('The plan is closed.')
    })

    it('keeps the focus, the selection and open parents under saved IDs', async () => {
      const wait = later()
      const plan = mountPlan({ answer: wait.answer })
      const phase = { id: 'temp', title: 'Phase 2', schedule: span(14, 18) }
      const sent = plan.request('add', [
        {
          kind: 'add-task',
          task: phase,
          at: { parentId: null, beforeId: null },
        },
        {
          kind: 'add-task',
          task: { id: 'temp-2', title: 'Launch', schedule: span(14, 14) },
          at: { parentId: 'temp', beforeId: null },
        },
      ])
      await flushPromises()
      plan.expanded.value = ['release', 'temp']
      plan.selected.value = ['temp-2']
      await nextTick()
      row('Launch').focus()

      const saved = { temp: 'T-1', 'temp-2': 'T-2' }
      plan.project.value = applyGanttChanges(
        plan.project.value,
        last(plan.requests).changes,
        { ids: saved },
      )
      await wait.settle({ status: 'accepted', ids: saved })
      await sent
      expect(ids(plan.project.value).slice(-2)).toEqual(['T-1', 'T-2'])
      expect(titles().slice(-2)).toEqual(['Phase 2', 'Launch'])
      expect(plan.expanded.value).toEqual(['release', 'T-1'])
      expect(plan.selected.value).toEqual(['T-2'])
      expect(document.activeElement).toBe(row('Launch'))
      expect(status()).toBe('2 tasks changed.')
    })

    it('moves the focus from a task that it deletes, and says it once', async () => {
      const plan = mountPlan()
      row('Build').focus()
      await plan.request('delete', [
        {
          kind: 'remove-task',
          task: BUILD,
          at: { parentId: 'release', beforeId: 'review' },
        },
      ])
      await flushPromises()
      expect(titles()).toEqual(['Release', 'Design', 'Review'])
      expect(document.activeElement).toBe(row('Review'))
      expect(status()).toBe('Build deleted.')
    })

    it('reports an accepted change that the data does not have', async () => {
      const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined)
      const plan = mountPlan({ answer: () => ({ status: 'accepted' }) })
      await plan.request('edit', [later5])
      expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST315')
      expect(dates('Design')).toBe('June 1 to June 3, 3 days')
    })

    it('does nothing with an answer after the chart is gone', async () => {
      const wait = later()
      const plan = mountPlan({ answer: wait.answer })
      const sent = plan.request('edit', [later5])
      mounted?.unmount()
      mounted = undefined
      await wait.settle({ status: 'rejected', message: 'Too late.' })
      await expect(sent).resolves.toEqual({
        status: 'rejected',
        message: 'Too late.',
      })
    })
  })

  describe('links', () => {
    const at = (title: string, day: number) => ({
      clientX: (day - 0.5) * DAY,
      clientY: (rows().indexOf(row(title)) + 0.5) * ROW,
    })
    const link = async () => {
      await drag(
        inLane('Design', 'link-finish'),
        at('Design', 3),
        at('Build', 4),
      )
      await drop(at('Build', 4))
    }
    const handles = () => document.querySelector('[data-part="link-finish"]')

    it('sends a drawn link, with an ID of its own', async () => {
      vi.spyOn(console, 'warn').mockReturnValue(undefined)
      const start = vi.fn()
      const plan = mountPlan({
        props: { linkHandles: true, startDependency: start },
      })
      await link()
      const [request] = plan.requests
      const change = request?.changes[0]
      const dependency = {
        predecessorId: 'design',
        successorId: 'build',
        type: 'finish-to-start',
      }
      expect(request).toMatchObject({ action: 'link', taskIds: ['build'] })
      expect(change).toMatchObject({
        kind: 'add-dependency',
        dependency,
        beforeId: null,
      })
      expect(plan.project.value.dependencies?.[0]?.id).toMatch(/^[\da-f-]{36}$/)
      expect(start).not.toHaveBeenCalled()
      expect(status()).toBe('Build changed.')

      // The same link again is no change.
      await link()
      expect(plan.requests).toHaveLength(1)
    })

    it('marks a link that waits', async () => {
      vi.spyOn(console, 'warn').mockReturnValue(undefined)
      const wait = later()
      mountPlan({ props: { linkHandles: true }, answer: wait.answer })
      await link()
      const line = () => document.querySelector('[data-part="connector"]')
      expect(line()?.hasAttribute('data-gantt-pending')).toBe(true)
      await wait.settle({ status: 'canceled' })
      expect(line()).toBeNull()
    })

    it('has handles when people have another way to add a link', () => {
      const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined)
      const handlesWith = (props: Partial<GhostGanttProps>) => {
        mounted?.unmount()
        mountPlan({ props })
        return handles() !== null
      }
      expect(handlesWith({})).toBe(false)
      const startDependency = () => undefined
      expect(handlesWith({ startDependency })).toBe(true)
      expect(handlesWith({ startDependency, linkHandles: false })).toBe(false)
      expect(handlesWith({ requestChange: undefined, linkHandles: true })).toBe(
        false,
      )
      expect(warn).not.toHaveBeenCalled()

      const features = [feature({ hasLinkColumn: () => true })]
      expect(handlesWith({ features })).toBe(true)
      expect(warn).not.toHaveBeenCalled()

      expect(handlesWith({ linkHandles: true })).toBe(true)
      expect(warn).not.toHaveBeenCalled()
    })

    it('names the other ways to add a link once a person draws one', async () => {
      const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined)
      const features = [feature({ hasLinkColumn: () => true })]
      mountPlan({ props: { linkHandles: true, features } })
      await link()
      expect(warn).not.toHaveBeenCalled()
      mounted?.unmount()

      mountPlan({ props: { linkHandles: true } })
      await link()
      await link()
      expect(warn).toHaveBeenCalledOnce()
      expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST312')
    })
  })

  it('has nothing to send a request to without requestChange', async () => {
    const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined)
    const plan = mountPlan({ props: { requestChange: undefined } })
    await expect(plan.request('edit', [later5])).resolves.toEqual({
      status: 'canceled',
    })
    expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST313')
    // And works as before.
    await move('Design', 2)
    expect(plan.edits).toHaveBeenCalledWith({
      taskId: 'design',
      intent: 'move',
      proposed: span(3, 5),
    })
  })
})

// ---- Features --------------------------------------------------------------------------

/** A feature that only consists of its hooks. */
const feature = (hooks: GanttFeatureHooks, name = 'useTestFeature') =>
  ganttFeatures.create<object>(name, {}, () => hooks) satisfies GanttFeature

describe('features', () => {
  /** Moves Build along with Design, as planning would. */
  const follow: GanttFeatureHooks = {
    complete(request) {
      const moved = request.changes.find(
        (change) => change.kind === 'set-task' && change.taskId === 'design',
      )
      const schedule = moved?.kind === 'set-task' && moved.values.schedule
      if (!schedule || schedule.kind !== 'span') return request
      const start = schedule.finish.add({ days: 1 })
      return {
        ...request,
        changes: [
          ...request.changes,
          setGanttTask(BUILD, {
            schedule: { kind: 'span', start, finish: start.add({ days: 4 }) },
          }),
        ],
      }
    },
  }

  it('shows while dragging what the request will have', async () => {
    const plan = mountPlan({ props: { features: [feature(follow)] } })
    await startMove('Design', 2)
    expect(dates('Design')).toBe('June 3 to June 5, 3 days')
    expect(dates('Build')).toBe('June 6 to June 10, 5 days')
    // Only the one under the pointer is being dragged.
    expect(inLane('Design', 'bar').dataset['state']).toBe('previewing')
    expect(inLane('Build', 'bar').dataset['state']).toBeUndefined()

    await drop({ clientX: 100 + 2 * DAY })
    expect(plan.requests[0]).toEqual({
      action: 'edit',
      taskIds: ['design'],
      changes: [later5, setGanttTask(BUILD, { schedule: span(6, 10) })],
    })
    expect(status()).toBe('Design: June 3 to June 5. 1 more task moved.')
  })

  it('plans an undo no second time', async () => {
    const plan = mountPlan({ props: { features: [feature(follow)] } })
    await plan.request('undo', [later5])
    expect(plan.requests[0]?.changes).toEqual([later5])
  })

  it('can add to the outcome, and say why nothing happened', async () => {
    const accepted = vi.fn()
    const plan = mountPlan({
      props: {
        features: [
          feature({
            complete: (request) => ({
              ...request,
              changes: request.taskIds.includes('build') ? [] : request.changes,
            }),
            outcome: ({ request }) =>
              request.changes.length === 0
                ? 'Build waits for Design.'
                : 'The plan ends June 11.',
            accepted,
          }),
        ],
      },
    })
    await move('Design', 2)
    expect(status()).toBe('Design: June 3 to June 5. The plan ends June 11.')
    expect(accepted).toHaveBeenCalledWith(plan.requests[0], {
      status: 'accepted',
    })
    await move('Build', -2)
    expect(plan.requests).toHaveLength(1)
    expect(status()).toBe('Build waits for Design.')
    expect(accepted).toHaveBeenCalledTimes(1)
  })

  it('can keep the dates of a task', async () => {
    const plan = mountPlan({
      props: { features: [feature({ isFixed: ({ id }) => id === 'design' })] },
    })
    expect(row('Design').hasAttribute('data-editable')).toBe(false)
    expect(row('Design').querySelector('button')).toBeNull()
    expect(row('Build').querySelector('button')).not.toBeNull()
    await move('Design', 2)
    row('Design').focus()
    await press(row('Design'), 'Enter')
    expect(dialog()).toBeNull()
    expect(plan.requests).toEqual([])
  })

  it('draws in the rows, lanes, links and the root', async () => {
    const isLate = shallowRef(false)
    const keys: string[] = []
    const dependency: GanttDependency = {
      id: 'link',
      predecessorId: 'design',
      successorId: 'build',
      type: 'finish-to-start',
    }
    mountPlan({
      project: { dependencies: [dependency] },
      props: {
        features: [
          feature({
            rowAttrs: ({ id }) =>
              id === 'build' && isLate.value
                ? { 'data-gantt-late': '' }
                : undefined,
            linkAttrs: ({ id }) => ({ 'data-link-id': id }),
            details: ({ id }) => (id === 'build' ? 'Critical.' : undefined),
            lane: ({ id }) =>
              h('span', { 'data-part': 'float' }, isLate.value ? '' : id),
            root: () => h('p', { id: 'menu' }, 'Menu'),
            viewListeners: {
              onKeydown: ({ key }: KeyboardEvent) => keys.push(key),
            },
          }),
        ],
      },
    })
    expect(row('Build').hasAttribute('data-gantt-late')).toBe(false)
    const float = inLane('Build', 'float')
    expect(float.textContent).toBe('build')
    expect(
      document.querySelector<HTMLElement>('[data-part="connector"]')?.dataset[
        'linkId'
      ],
    ).toBe('link')
    expect(
      row('Build').querySelector('[data-part="details"]')?.textContent,
    ).toMatch(/Critical\.$/)
    expect(
      document.getElementById('menu')?.parentElement?.dataset['part'],
    ).toBe('root')
    await press(row('Build'), 'x')
    expect(keys).toEqual(['x'])

    isLate.value = true
    await nextTick()
    expect(row('Build').hasAttribute('data-gantt-late')).toBe(true)
    expect(lane('Build').hasAttribute('data-gantt-late')).toBe(true)
    expect(lane('Design').hasAttribute('data-gantt-late')).toBe(false)
    // Patched, not mounted again.
    expect(inLane('Build', 'float')).toBe(float)
    expect(float.textContent).toBe('')
  })

  it('can replace the cells and keep the rows', async () => {
    const pressed: string[] = []
    mountPlan({
      props: {
        features: [
          feature({
            table: {
              header: () => h('div', { role: 'columnheader' }, 'Name'),
              cells: ({ task: { title } }) =>
                h('div', { role: 'rowheader', tabindex: -1 }, title),
              rowAttrs: ({ id }) => ({
                tabindex: undefined,
                'aria-labelledby': undefined,
                'aria-label': id,
                onKeydown: () => pressed.push(id),
              }),
              tableAttrs: () => ({ 'aria-colcount': 1 }),
            },
            focusTask: (id, element) => {
              if (id === 'review') return false
              element.querySelector<HTMLElement>('[role="rowheader"]')?.focus()
              return true
            },
          }),
        ],
      },
    })
    expect(
      document
        .querySelector('[role="treegrid"]')
        ?.getAttribute('aria-colcount'),
    ).toBe('1')
    expect(document.querySelectorAll('[role="columnheader"]')).toHaveLength(1)
    expect(titles()).toEqual(['Release', 'Design', 'Build', 'Review'])
    const build = row('Build')
    expect(build.children).toHaveLength(1)
    expect(build.hasAttribute('tabindex')).toBe(false)
    expect(build.hasAttribute('aria-labelledby')).toBe(false)
    expect(build.getAttribute('aria-level')).toBe('2')
    await press(build, 'Enter')
    expect(pressed).toEqual(['build'])
    expect(dialog()).toBeNull()

    const chart = mounted?.findComponent(GhostGantt).vm as unknown as
      GanttExposed | undefined
    chart?.focusTask('build')
    expect(document.activeElement).toBe(build.firstElementChild)
  })

  it('can draw more days than the range', async () => {
    const days = shallowRef(30)
    mountPlan({
      props: {
        features: [
          feature({
            range: ({ start }) => ({
              start,
              finish: start.add({ days: days.value - 1 }),
            }),
          }),
        ],
      },
    })
    const width = () =>
      document
        .querySelector<HTMLElement>('[data-part="view"]')
        ?.style.getPropertyValue('--ghost-gantt-range-days')
    expect(width()).toBe('30')
    days.value = 40
    await nextTick()
    expect(width()).toBe('40')
    expect(document.querySelectorAll('[data-gantt-day]')).toHaveLength(40)
  })

  it('reports one that needs requestChange', () => {
    const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined)
    const features = () => [
      feature({ needsRequestChange: 'useGhostGanttHistory' }),
    ]
    mountPlan({ props: { features: features() } })
    expect(warn).not.toHaveBeenCalled()
    mounted?.unmount()
    mountPlan({ props: { features: features(), requestChange: undefined } })
    expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST311')
    expect(String(warn.mock.calls[0]?.[0])).toContain('useGhostGanttHistory')
  })
})

describe('useGhostGantt', () => {
  it('has the data on the screen, and sends requests', async () => {
    let chart: UseGhostGanttReturn | undefined
    const wait = later()
    const Own = defineComponent(() => {
      chart = useGhostGantt()
      return () => null
    })
    const resources = [{ id: 'ana', name: 'Ana' }]
    const plan = mountPlan({
      answer: wait.answer,
      project: { resources },
      slots: { bar: () => h(Own) },
    })
    const schedule = () => chart && task(chart.shown.value, 'design').schedule
    expect(schedule()).toEqual(span(1, 3))
    expect(chart?.shown.value.resources).toEqual(resources)
    await startMove('Design', 2)
    expect(schedule()).toEqual(span(3, 5))
    await drop({ clientX: 100 })
    expect(schedule()).toEqual(span(1, 3))

    const sent = chart?.request('edit', [later5])
    await nextTick()
    expect(chart?.pending.value).toBe(true)
    expect(schedule()).toEqual(span(3, 5))
    await wait.settle(plan.accept(last(plan.requests)))
    await expect(sent).resolves.toEqual({ status: 'accepted' })
    expect(chart?.pending.value).toBe(false)
    expect(schedule()).toEqual(span(3, 5))
  })
})
