import {
  applyGanttChanges,
  setGanttTask,
  type GanttChangeRequest,
  type GanttOutcome,
  type GanttTask,
} from '@ghostvue/core/gantt'
import { CalendarDate } from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import { defineComponent, h, shallowRef, type Component } from 'vue'

import { ganttFeatures } from './gantt-features'
import {
  GhostGanttBars,
  GhostGanttEditor,
  GhostGanttRoot,
  GhostGanttTable,
  GhostGanttTimeline,
  GhostGanttView,
  useGhostGantt,
  type GhostGanttProps,
  type UseGhostGanttReturn,
} from './index'

/*
 * The editor as a part (docs/components/gantt-spec.md#gantt-0-12-parts): a layout with
 * it, without it, and with an editor of the application. What the built-in one does is
 * in GhostGantt.test.ts.
 */

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number) =>
  ({ kind: 'span', start: june(start), finish: june(finish) }) as const
const TASKS: readonly GanttTask[] = [
  { id: 'design', title: 'Design', schedule: span(1, 3), editable: true },
  { id: 'build', title: 'Build', schedule: span(4, 8), editable: true },
  { id: 'review', title: 'Review', schedule: span(9, 11) },
]

let warn: MockInstance<typeof console.warn>
let mounted: VueWrapper | undefined
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const codes = () =>
  warn.mock.calls.flatMap(([text]) => String(text).match(/GHOST\d+/g))
const row = (id: string) => {
  const title = TASKS.find((task) => task.id === id)?.title ?? id
  const found = [
    ...document.querySelectorAll<HTMLElement>('[role="row"][data-kind]'),
  ].find((element) => element.textContent.includes(title))
  if (!found) throw new Error(`no row ${id}`)
  return found
}
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const button = (id: string) =>
  row(id).querySelector<HTMLElement>('[data-part="edit-button"]')
const settle = async () => {
  await flushPromises()
  await flushPromises()
}
async function press(id: string, key: string): Promise<void> {
  row(id).focus()
  row(id).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  await settle()
}

/** An own part that can do all, and reads `editing` only if `reads` says so. */
function ownPart(reads: boolean) {
  let chart: UseGhostGanttReturn | undefined
  const component = defineComponent(() => {
    chart = useGhostGantt()
    const { editing } = chart
    return () => h('output', reads ? (editing.value ?? 'none') : '')
  })
  return {
    component,
    shown: () => document.querySelector('output')?.textContent,
    chart: () => {
      if (!chart) throw new Error('not mounted')
      return chart
    },
  }
}

function mountLayout(
  parts: () => readonly Component[],
  options: {
    props?: Partial<GhostGanttProps>
    answer?: (request: GanttChangeRequest) => PromiseLike<GanttOutcome>
  } = {},
) {
  const tasks = shallowRef(TASKS)
  const requestChange = vi.fn(
    async (request: GanttChangeRequest): Promise<GanttOutcome> => {
      const outcome = (await options.answer?.(request)) ?? {
        status: 'accepted',
      }
      if (outcome.status === 'accepted') {
        tasks.value = applyGanttChanges(
          { tasks: tasks.value, dependencies: [] },
          request.changes,
        ).tasks
      }
      return outcome
    },
  )
  mounted = mount(
    () =>
      h(
        GhostGanttRoot,
        {
          'aria-label': 'Plan',
          tasks: tasks.value,
          range: { start: june(1), finish: june(20) },
          locale: 'en-US',
          requestChange,
          ...options.props,
        },
        () => [
          h(GhostGanttView, () => [
            h(GhostGanttTable),
            h(GhostGanttTimeline, () => h(GhostGanttBars)),
          ]),
          ...parts().map((part) => h(part)),
        ],
      ),
    { attachTo: document.body },
  )
  return { tasks, requestChange }
}

describe('an editor of the application', () => {
  it.each(['Enter', 'F2', 'Edit dates'])('opens with %s', async (way) => {
    const own = ownPart(true)
    mountLayout(() => [own.component])
    expect(own.shown()).toBe('none')
    if (way === 'Edit dates') button('build')?.click()
    else await press('build', way)
    await settle()
    expect(own.shown()).toBe('build')
    expect(dialog()).toBeNull()

    own.chart().closeEditor()
    await settle()
    expect(own.shown()).toBe('none')
    expect(document.activeElement).toBe(row('build'))
    vi.runAllTimers()
    expect(codes()).toEqual([])
  })

  it('asks for a change while it is open, and ends when it says so', async () => {
    const own = ownPart(true)
    let answer: (outcome: GanttOutcome) => void = () => undefined
    const { requestChange } = mountLayout(() => [own.component], {
      answer: () =>
        new Promise((resolve) => {
          answer = resolve
        }),
    })
    const { closeEditor, editing, openEditor, request } = own.chart()
    expect(openEditor('build')).toBe(true)
    await settle()
    const [, build] = TASKS
    if (!build) throw new Error('no task')
    const ask = () =>
      request('edit', [setGanttTask(build, { schedule: span(5, 9) })])

    const refused = ask()
    await settle()
    answer({ status: 'rejected', message: 'The crew is away.' })
    expect(await refused).toEqual({
      status: 'rejected',
      message: 'The crew is away.',
    })
    expect(editing.value).toBe('build')
    expect(row('build').textContent).toContain('The crew is away.')

    const accepted = ask()
    await settle()
    answer({ status: 'accepted' })
    expect(await accepted).toEqual({ status: 'accepted' })
    expect(editing.value).toBe('build')
    expect(requestChange).toHaveBeenCalledTimes(2)
    closeEditor()
    await settle()
    expect(document.activeElement).toBe(row('build'))
  })

  it('opens only for a task that can be edited now', async () => {
    const own = ownPart(true)
    let answer: (outcome: GanttOutcome) => void = () => undefined
    mountLayout(() => [own.component], {
      answer: () =>
        new Promise((resolve) => {
          answer = resolve
        }),
    })
    const { closeEditor, editing, openEditor, request } = own.chart()
    expect(openEditor('review')).toBe(false)
    expect(openEditor('absent')).toBe(false)
    expect(openEditor('build')).toBe(true)
    expect(openEditor('design')).toBe(false)
    expect(editing.value).toBe('build')
    closeEditor()
    await settle()

    const [design] = TASKS
    if (!design) throw new Error('no task')
    const done = request('edit', [
      setGanttTask(design, { schedule: span(2, 3) }),
    ])
    await settle()
    expect(openEditor('build')).toBe(false)
    answer({ status: 'accepted' })
    await done
    expect(openEditor('build')).toBe(true)
  })

  it.each(['goes away', 'becomes read-only'])(
    'ends when the task %s',
    async (why) => {
      const own = ownPart(true)
      const { tasks } = mountLayout(() => [own.component])
      await press('build', 'Enter')
      expect(own.shown()).toBe('build')
      tasks.value =
        why === 'goes away'
          ? TASKS.filter(({ id }) => id !== 'build')
          : TASKS.map((task) =>
              task.id === 'build' ? { ...task, editable: false } : task,
            )
      await settle()
      expect(own.shown()).toBe('none')
      expect(document.activeElement).toBe(
        row(why === 'goes away' ? 'review' : 'build'),
      )
    },
  )
})

describe('a layout without an editor', () => {
  it('says that dates have no way by keyboard', async () => {
    mountLayout(() => [])
    await settle()
    expect(codes()).toEqual([])
    vi.advanceTimersByTime(1000)
    expect(codes()).toEqual(['GHOST316'])
    await press('build', 'Enter')
    vi.runAllTimers()
    expect(codes()).toEqual(['GHOST316'])
  })

  it('does not wait for an editor that is not there', async () => {
    const own = ownPart(false)
    mountLayout(() => [own.component])
    await press('build', 'Enter')
    expect(codes()).toEqual(['GHOST316'])
    expect(document.activeElement).toBe(row('build'))
    // Reading it now is too late for the first one, and in time for the next.
    expect(own.chart().editing.value).toBeNull()
    expect(own.chart().openEditor('design')).toBe(true)
  })

  it.each<[string, readonly Component[], Partial<GhostGanttProps>]>([
    ['the built-in editor', [GhostGanttEditor], {}],
    ['a part that reads `editing`', [ownPart(true).component], {}],
    [
      'a table that edits dates in cells',
      [],
      {
        features: [
          ganttFeatures.create('cells', {}, () => ({ editsDates: () => true })),
        ],
      },
    ],
    [
      'nothing to edit',
      [],
      { tasks: TASKS.map((task) => ({ ...task, editable: false })) },
    ],
  ])('says nothing with %s', async (_name, parts, props) => {
    mountLayout(() => parts, { props })
    await settle()
    vi.runAllTimers()
    expect(codes()).toEqual([])
  })

  it('waits for an editor that loads later', async () => {
    const own = ownPart(true)
    const isLoaded = shallowRef(false)
    mountLayout(() => (isLoaded.value ? [own.component] : []))
    vi.advanceTimersByTime(900)
    isLoaded.value = true
    await settle()
    vi.runAllTimers()
    expect(codes()).toEqual([])
  })
})

it('passes attributes of GhostGanttEditor to its dialog', async () => {
  mountLayout(() => [
    defineComponent(() => () => h(GhostGanttEditor, { class: 'wide' })),
  ])
  await press('build', 'Enter')
  expect(dialog()?.classList.contains('wide')).toBe(true)
  expect(dialog()?.hasAttribute('data-ghost-gantt-editor')).toBe(true)
})
