import {
  applyGanttChanges,
  planGantt,
  setGanttTask,
  type GanttChangeRequest,
  type GanttDependency,
  type GanttOutcome,
  type GanttProject,
  type GanttTask,
} from '@ghostvue/core/gantt'
import { CalendarDate } from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, ref, shallowRef, type Component } from 'vue'

import type { GanttContext } from './gantt-context'
import { ganttFeatures } from './gantt-features'
import type { GanttExposed, GhostGanttProps } from './ghost-gantt'
import {
  GhostGantt,
  useGhostGanttPlanning,
  type UseGhostGanttPlanningOptions,
} from './index'

/* Planning on the chart (docs/components/gantt-spec.md#gantt-0-12-planning). */

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number) =>
  ({ kind: 'span', start: june(start), finish: june(finish) }) as const
const on = (day: number) => ({ kind: 'milestone', date: june(day) }) as const
/** June 5 and 6, 2027 are a weekend, and so are 12 and 13. */
const isWeekend = (date: CalendarDate) =>
  [0, 6].includes(date.toDate('UTC').getUTCDay())
const link = (from: string, to: string): GanttDependency => ({
  id: `${from}-${to}`,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})

/** The worked trace of the contract, below one parent. */
const TASKS: readonly GanttTask[] = [
  { id: 'release', title: 'Release', schedule: span(1, 10) },
  ...[
    { id: 'design', title: 'Design', schedule: span(1, 3) },
    { id: 'build', title: 'Build', schedule: span(4, 9) },
    { id: 'docs', title: 'Docs', schedule: span(4, 7) },
    { id: 'launch', title: 'Launch', schedule: on(10) },
  ].map((task) => ({ ...task, parentId: 'release', editable: true })),
]
const LINKS = [
  link('design', 'build'),
  link('design', 'docs'),
  link('build', 'launch'),
]

const DAY = 28
const ROW = 40
/** Where drags begin, away from the edges, where the chart scrolls. */
const PRESS = 1000
let mounted: VueWrapper | undefined
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      // jsdom has no layout. A day is DAY wide.
      const isTimeline = ['lane', 'plot'].includes(this.dataset['part'] ?? '')
      return new DOMRect(0, 0, isTimeline ? days() * DAY : 0, ROW)
    },
  )
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(2000)
})
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

interface ChartOptions {
  planning?: UseGhostGanttPlanningOptions
  project?: Partial<GanttProject>
  props?: Partial<GhostGanttProps>
  answer?: (request: GanttChangeRequest) => GanttOutcome | Promise<GanttOutcome>
}

/** An application that keeps the plan. Without `answer` it accepts every change. */
function mountChart(options: ChartOptions = {}) {
  const project = shallowRef<GanttProject>({
    tasks: TASKS,
    dependencies: LINKS,
    isNonWorkingDay: isWeekend,
    ...options.project,
  })
  const requests: GanttChangeRequest[] = []
  const edits = vi.fn()
  const chart = ref<GanttExposed>()
  const planning = useGhostGanttPlanning(options.planning)
  // What the other parts and features of the chart get.
  let context: GanttContext | undefined
  const spy = ganttFeatures.create('spy', {}, (given) => {
    context = given
    return {}
  })
  const hooks = () => context?.hooks.value.find((hook) => hook.plan)
  const tooltip = (id: string) =>
    hooks()?.tooltip?.(find(project.value, id)) ?? []
  const isShown = ref(true)
  mounted = mount(
    () =>
      isShown.value &&
      h(GhostGantt as Component, {
        ref: chart,
        'aria-label': 'Release plan',
        range: { start: june(1), finish: june(15) },
        ...project.value,
        features: [planning, spy],
        onEditRequest: edits,
        requestChange: (request: GanttChangeRequest) => {
          requests.push(request)
          if (options.answer) return options.answer(request)
          project.value = applyGanttChanges(project.value, request.changes)
          return { status: 'accepted' }
        },
        ...options.props,
      }),
    { attachTo: document.body },
  )
  return { project, requests, edits, planning, chart, isShown, hooks, tooltip }
}

const parts = (part: string, within: ParentNode = document) => [
  ...within.querySelectorAll<HTMLElement>(`[data-part="${part}"]`),
]
const rows = () => parts('row').filter((element) => element.role === 'row')
const titleOf = (element: HTMLElement) =>
  element.querySelector('[role="rowheader"]')?.textContent.trim()
function row(title: string): HTMLElement {
  const found = rows().find((element) => titleOf(element) === title)
  if (!found) throw new Error(`No row ${title}`)
  return found
}
function lane(title: string): HTMLElement {
  const found =
    parts('lane')[
      rows()
        .filter((element) => titleOf(element) !== undefined)
        .indexOf(row(title))
    ]
  if (!found) throw new Error(`No lane ${title}`)
  return found
}
const dates = (title: string) =>
  row(title).querySelector('[data-part="dates"] > span')?.textContent.trim()
const details = (title: string) =>
  parts('details', row(title))[0]?.textContent.trim()
const error = (title: string) =>
  parts('error', row(title))[0]?.textContent.trim()
const status = () => parts('status')[0]?.textContent.trim()
const connector = (at: number) => parts('connector')[at]
const days = () => {
  const name = '--ghost-gantt-range-days'
  return Number(
    document
      .querySelector<HTMLElement>(`[style*="${name}"]`)
      ?.style.getPropertyValue(name),
  )
}
const place = (element: HTMLElement | undefined) =>
  element && [
    element.style.getPropertyValue('--ghost-gantt-offset'),
    element.style.getPropertyValue('--ghost-gantt-days'),
  ]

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
async function settle() {
  await new Promise(requestAnimationFrame)
  await flushPromises()
}
async function startDrag(title: string, byDays: number, part = 'bar') {
  const [target] = parts(part, lane(title))
  if (!target) throw new Error(`No ${part} for ${title}`)
  pointerId += 1
  pointer('pointerdown', target, { clientX: PRESS })
  await dragTo(byDays)
}
async function dragTo(byDays: number) {
  pointer('pointermove', window, { clientX: PRESS + byDays * DAY })
  await settle()
}
async function drop(byDays: number) {
  pointer('pointerup', window, { clientX: PRESS + byDays * DAY })
  await flushPromises()
}
async function drag(title: string, byDays: number, part?: string) {
  await startDrag(title, byDays, part)
  await drop(byDays)
}
async function press(target: HTMLElement | Window, key: string) {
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
  ;[...document.querySelectorAll('button')]
    .find((element) => element.textContent.trim() === 'Save')
    ?.click()
  await flushPromises()
}
const find = (project: GanttProject, id: string): GanttTask => {
  const found = project.tasks.find((entry) => entry.id === id)
  if (!found) throw new Error(`No task ${id}`)
  return found
}
const set = (id: string, schedule: GanttTask['schedule']) =>
  setGanttTask(find({ tasks: TASKS }, id), { schedule })
const withTask = (
  id: string,
  values: Partial<GanttTask>,
): Partial<GanttProject> => ({
  tasks: TASKS.map((entry) =>
    entry.id === id ? { ...entry, ...values } : entry,
  ),
})

/** What the trace of the contract asks for: Design ends on June 7. */
const CASCADE = [
  set('design', span(1, 7)),
  set('release', span(1, 14)),
  set('build', span(8, 11)),
  set('docs', span(8, 9)),
  set('launch', on(14)),
]

describe('a change with planning', () => {
  it('moves the linked tasks on the screen while someone drags', async () => {
    const { requests } = mountChart()
    await startDrag('Design', 4, 'finish-edge')
    expect(dates('Design')).toBe('June 1 to June 7, 7 days')
    expect(dates('Build')).toBe('June 8 to June 11, 4 days')
    expect(dates('Launch')).toBe('Milestone, June 14')
    expect(dates('Release')).toBe('June 1 to June 14, 14 days')
    expect(place(parts('bar', lane('Build'))[0])).toEqual(['7', '4'])
    expect(requests).toEqual([])
  })

  it('asks for all of them in one request', async () => {
    const { requests, project } = mountChart()
    await drag('Design', 4, 'finish-edge')
    expect(requests).toHaveLength(1)
    const [request] = requests
    expect(request).toMatchObject({ action: 'edit', taskIds: ['design'] })
    expect(request?.changes).toEqual(CASCADE)
    expect(request?.plan?.finish).toEqual(june(14))
    expect(find(project.value, 'launch').schedule).toEqual(on(14))
  })

  it('sends the same from a drag, from Edit dates and from code', async () => {
    const { requests, chart } = mountChart({
      answer: () => ({ status: 'canceled' }),
    })
    await drag('Design', 4, 'finish-edge')
    await editDates('Design', { Finish: '2027-06-07' })
    await chart.value?.request('edit', [set('design', span(1, 7))])
    expect(requests).toHaveLength(3)
    expect(requests[1]).toEqual(requests[0])
    expect(requests[2]).toEqual(requests[0])
  })

  it('puts everything back with Escape', async () => {
    const { requests } = mountChart()
    await startDrag('Design', 4, 'finish-edge')
    await press(window, 'Escape')
    expect(dates('Build')).toBe('June 4 to June 9, 6 days')
    expect(dates('Launch')).toBe('Milestone, June 10')
    expect(dates('Release')).toBe('June 1 to June 10, 10 days')
    expect(requests).toEqual([])
  })

  it('puts everything back when the application says no', async () => {
    let answer: (outcome: GanttOutcome) => void = () => undefined
    mountChart({
      answer: () =>
        new Promise((resolve) => {
          answer = resolve
        }),
    })
    await drag('Design', 4, 'finish-edge')
    expect(dates('Launch')).toBe('Milestone, June 14')
    answer({ status: 'rejected', message: 'Design is signed off.' })
    await flushPromises()
    for (const title of ['Design', 'Build', 'Docs', 'Launch', 'Release']) {
      const task = TASKS.find((entry) => entry.title === title)
      expect(place(parts('bar', lane(title))[0])).toEqual(
        task?.schedule.kind === 'span'
          ? [
              String(task.schedule.start.day - 1),
              String(task.schedule.finish.day - task.schedule.start.day + 1),
            ]
          : undefined,
      )
    }
    expect(error('Design')).toBe('Design is signed off.')
    expect(status()).toBe('Design is signed off.')
  })

  it('says how many tasks moved and when the plan ends', async () => {
    mountChart()
    await drag('Design', 4, 'finish-edge')
    expect(status()).toBe(
      'Design: June 1 to June 7. 4 more tasks moved. The plan ends June 14, 2 working days later.',
    )
    await drag('Design', -4, 'finish-edge')
    expect(status()).toBe('Design: June 1 to June 3.')
  })

  it('keeps the working days of a bar that is moved', async () => {
    const { requests } = mountChart({
      project: withTask('docs', { duration: 2 }),
    })
    // Friday and Monday. One day later are Monday and Tuesday.
    await drag('Docs', 1)
    expect(requests[0]?.changes[0]).toMatchObject({
      taskId: 'docs',
      values: { schedule: span(7, 8), duration: 2 },
    })
  })

  it('keeps a task behind what it waits for, and says so', async () => {
    const { requests } = mountChart()
    await startDrag('Build', -2)
    expect(dates('Build')).toBe('June 4 to June 9, 6 days')
    await drop(-2)
    // Nothing is left to ask for.
    expect(requests).toEqual([])
    expect(status()).toBe('Build waits for Design. It starts June 4.')
  })

  it('takes no dates for a parent', async () => {
    const { chart, requests } = mountChart({
      project: withTask('release', { editable: true }),
    })
    expect(row('Release').hasAttribute('data-editable')).toBe(false)
    expect(row('Design').hasAttribute('data-editable')).toBe(true)
    await press(row('Release'), 'Enter')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    await chart.value?.request('edit', [set('release', span(1, 30))])
    expect(requests).toEqual([])
  })

  it('plans again when the data changes during a drag', async () => {
    const { project, requests } = mountChart()
    await startDrag('Design', 4, 'finish-edge')
    project.value = applyGanttChanges(project.value, [
      set('build', span(4, 11)),
    ])
    await flushPromises()
    expect(dates('Build')).toBe('June 8 to June 15, 8 days')
    await drop(4)
    expect(requests[0]?.changes).toContainEqual({
      kind: 'set-task',
      taskId: 'build',
      values: { schedule: span(8, 15) },
      previous: { schedule: span(4, 11) },
    })
  })

  it('shows the days past the range while tasks move there', async () => {
    let answer: (outcome: GanttOutcome) => void = () => undefined
    mountChart({
      answer: () =>
        new Promise((resolve) => {
          answer = resolve
        }),
    })
    expect(days()).toBe(15)
    await startDrag('Design', 10, 'finish-edge')
    // Launch is on June 18.
    expect(days()).toBe(15 + 28)
    expect(parts('milestone', lane('Launch'))).toHaveLength(1)
    await drop(10)
    expect(days()).toBe(15 + 28)
    answer({ status: 'canceled' })
    await flushPromises()
    expect(days()).toBe(15)
  })

  it('draws first dates that make other tasks go past the range', async () => {
    const { requests } = mountChart({
      project: {
        ...withTask('design', { schedule: { kind: 'unscheduled' } }),
      },
    })
    pointerId += 1
    pointer('pointerdown', lane('Design'), { clientX: 10 * DAY + 5 })
    for (const day of [12, 13, 14]) {
      pointer('pointermove', window, { clientX: day * DAY + 5 })
      await settle()
    }
    pointer('pointerup', window, { clientX: 14 * DAY + 5 })
    await flushPromises()
    expect(requests[0]?.changes[0]).toMatchObject({
      taskId: 'design',
      values: { schedule: span(11, 15) },
    })
  })
})

describe('the plan of useGhostGanttPlanning', () => {
  it('is the one on the screen', async () => {
    const { planning, project, isShown } = mountChart()
    expect(planning.plan.value).toEqual(
      planGantt(project.value, { changed: [] }),
    )
    await startDrag('Design', 4, 'finish-edge')
    expect(planning.plan.value?.finish).toEqual(june(14))
    await press(window, 'Escape')
    expect(planning.plan.value?.finish).toEqual(june(10))
    isShown.value = false
    await flushPromises()
    expect(planning.plan.value).toBeNull()
  })

  it('is null without a chart', () => {
    const planning = useGhostGanttPlanning()
    expect(planning.plan.value).toBeNull()
    expect(planning.replan()).toBe(false)
  })

  it('counts a day whose question throws as worked', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { planning } = mountChart({
      project: {
        isNonWorkingDay: (date) => {
          if (date.day === 8) throw new Error('No holidays')
          return isWeekend(date)
        },
      },
    })
    expect(planning.plan.value?.tasks.get('build')?.duration).toBe(4)
    await drag('Design', 4, 'finish-edge')
    expect(dates('Build')).toBe('June 8 to June 11, 4 days')
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe('the tooltip with planning', () => {
  it('says what holds a task back, and when the plan ends', async () => {
    const { tooltip, hooks, planning } = mountChart()
    expect(tooltip('design')).toEqual([])
    await startDrag('Build', -2)
    expect(tooltip('build')).toEqual([
      { text: 'Waits for Design.', isWarning: true },
    ])
    await dragTo(1)
    expect(tooltip('build')).toEqual([
      { text: 'The plan ends 1 working day later.' },
    ])
    expect(tooltip('launch')).toEqual([])
    expect(hooks()?.plan?.()).toBe(planning.plan.value)
  })

  it('has the notes of the row', () => {
    const { tooltip } = mountChart({
      project: withTask('launch', { deadline: june(9) }),
      planning: { showCritical: true },
    })
    expect(tooltip('launch')).toEqual([
      { text: 'Critical.' },
      { text: 'Deadline June 9, 1 working day late.', isWarning: true },
    ])
  })
})

describe('replan', () => {
  const broken = withTask('build', { schedule: span(2, 3) })

  it('asks for what links and limits need, and only then', async () => {
    const { planning, requests, project } = mountChart({ project: broken })
    expect(dates('Build')).toBe('June 2 to June 3, 2 days')
    expect(planning.replan()).toBe(true)
    await flushPromises()
    expect(requests).toHaveLength(1)
    expect(requests[0]).toMatchObject({
      action: 'replan',
      taskIds: ['build'],
      changes: [{ taskId: 'build', values: { schedule: span(4, 7) } }],
      plan: {
        moves: [{ because: { kind: 'link', dependencyId: 'design-build' } }],
      },
    })
    expect(find(project.value, 'build').schedule).toEqual(span(4, 7))
    expect(planning.replan()).toBe(false)
    expect(requests).toHaveLength(1)
  })

  it('does nothing while a change waits for its answer', async () => {
    const { planning, requests } = mountChart({
      project: broken,
      answer: () => new Promise(() => undefined),
    })
    expect(planning.replan()).toBe(true)
    await flushPromises()
    expect(planning.replan()).toBe(false)
    expect(requests).toHaveLength(1)
  })

  it('says in development that it needs requestChange', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { planning } = mountChart({
      project: broken,
      props: { requestChange: undefined },
    })
    expect(warn).not.toHaveBeenCalled()
    expect(planning.replan()).toBe(false)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST313'))
  })
})

describe('what planning shows', () => {
  const project: Partial<GanttProject> = {
    tasks: TASKS.map((task) =>
      task.id === 'launch'
        ? { ...task, deadline: june(9) }
        : task.id === 'docs'
          ? {
              ...task,
              constraints: {
                startNoEarlierThan: june(4),
                startNoLaterThan: june(4),
                finishNoLaterThan: june(14),
              },
            }
          : task,
    ),
  }

  it('is nothing more than deadlines, limits and conflicts by default', () => {
    mountChart({ project })
    expect(document.querySelector('[data-gantt-critical]')).toBeNull()
    expect(parts('float')).toEqual([])
    expect(details('Design')).toBe('3 working days.')
    expect(details('Launch')).toBe('Deadline June 9, 1 working day late.')
    expect(details('Docs')).toBe(
      '2 working days. Starts on June 4. Finishes no later than June 14.',
    )
    expect(row('Launch').hasAttribute('data-gantt-late')).toBe(true)
    expect(lane('Launch').hasAttribute('data-gantt-late')).toBe(true)
    expect(place(parts('deadline', lane('Launch'))[0])).toEqual(['9', ''])
    expect(
      parts('constraint', lane('Docs')).map((element) => [
        element.dataset['kind'],
        ...(place(element) ?? []),
      ]),
    ).toEqual([
      ['start-no-earlier-than', '3', ''],
      ['start-no-later-than', '4', ''],
      ['finish-no-later-than', '14', ''],
    ])
  })

  it('marks the critical path, and names it in the rows', () => {
    mountChart({ planning: { showCritical: true } })
    expect(
      rows()
        .filter((element) => element.hasAttribute('data-gantt-critical'))
        .map(titleOf),
    ).toEqual(['Release', 'Design', 'Build', 'Launch'])
    expect(details('Build')).toBe('4 working days. Critical.')
    expect(details('Docs')).toBe('2 working days.')
    expect(lane('Build').hasAttribute('data-gantt-critical')).toBe(true)
    expect(lane('Docs').hasAttribute('data-gantt-noncritical')).toBe(true)
    expect(connector(0)?.hasAttribute('data-gantt-critical')).toBe(true)
    expect(connector(1)?.hasAttribute('data-gantt-critical')).toBe(false)
  })

  it('draws float behind the bars, over days off', async () => {
    const showFloat = ref(true)
    mountChart({ planning: { showFloat } })
    // Docs ends on Monday, June 7, and can end with the plan, on June 10.
    expect(place(parts('float', lane('Docs'))[0])).toEqual(['7', '3'])
    expect(details('Docs')).toBe('2 working days. 3 working days of float.')
    expect(parts('float', lane('Design'))).toEqual([])
    expect(details('Design')).toBe('3 working days. No float.')
    showFloat.value = false
    await flushPromises()
    expect(parts('float')).toEqual([])
  })

  it('says how many days a task is behind', () => {
    mountChart({ project, planning: { showFloat: true } })
    expect(details('Launch')).toBe(
      '1 working day behind. Deadline June 9, 1 working day late.',
    )
  })

  it('marks what breaks a link, a limit or a circle, without moving it', () => {
    mountChart({
      project: {
        tasks: TASKS.map((task) =>
          task.id === 'build'
            ? { ...task, schedule: span(2, 3), manual: true }
            : task.id === 'docs'
              ? { ...task, constraints: { startNoEarlierThan: june(8) } }
              : task,
        ),
        dependencies: [
          link('design', 'build'),
          link('docs', 'launch'),
          link('launch', 'docs'),
        ],
      },
    })
    expect(dates('Build')).toBe('June 2 to June 3, 2 days')
    expect(row('Build').hasAttribute('data-gantt-conflict')).toBe(true)
    expect(lane('Build').hasAttribute('data-gantt-conflict')).toBe(true)
    expect(row('Build').hasAttribute('data-gantt-manual')).toBe(true)
    expect(row('Design').hasAttribute('data-gantt-conflict')).toBe(false)
    expect(
      [0, 1, 2].map((at) => connector(at)?.hasAttribute('data-gantt-conflict')),
    ).toEqual([true, true, true])
    expect(details('Build')).toBe(
      '2 working days. Set by hand. Conflict: the link from Design allows June 4 at the earliest.',
    )
    expect(details('Docs')).toBe(
      '2 working days. Starts no earlier than June 8. Conflict: its dates are outside its limits. Conflict: Docs and Launch wait for each other.',
    )
  })

  it('cuts at the end of the range', () => {
    mountChart({
      project: withTask('docs', {
        deadline: june(9),
        constraints: {
          startNoEarlierThan: june(4),
          finishNoLaterThan: june(14),
        },
      }),
      planning: { showFloat: true },
      props: { range: { start: june(1), finish: june(8) } },
    })
    const [tail] = parts('float', lane('Docs'))
    expect(place(tail)).toEqual(['7', '1'])
    expect(tail?.hasAttribute('data-clipped-finish')).toBe(true)
    expect(parts('deadline')).toEqual([])
    expect(parts('constraint', lane('Docs'))).toHaveLength(1)
  })

  it('needs no requestChange, and then changes nothing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { edits } = mountChart({
      planning: { showCritical: true },
      props: { requestChange: undefined },
    })
    expect(details('Build')).toContain('Critical.')
    await startDrag('Design', 4, 'finish-edge')
    expect(dates('Build')).toBe('June 4 to June 9, 6 days')
    await drop(4)
    expect(edits).toHaveBeenCalledTimes(1)
    expect(warn).not.toHaveBeenCalled()
  })

  it('takes other words', () => {
    mountChart({
      planning: {
        showCritical: true,
        messages: {
          critical: 'Kritisch.',
          ...({ float: undefined } as object),
        },
        showFloat: true,
      },
    })
    expect(details('Design')).toBe('3 working days. Kritisch. No float.')
  })
})
