import { CalendarDate, isWeekend } from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  shallowReactive,
  shallowRef,
  type Ref,
  type ShallowRef,
} from 'vue'

import GhostGantt from './GhostGantt.vue'
import {
  provideGhostConfig,
  type GhostConfigOptions,
} from './ghost-config-provider'
import type {
  GanttCellSlotProps,
  GanttColumn,
  GanttDependency,
  GanttDependencyDraft,
  GanttEditRequest,
  GanttExposed,
  GanttMessages,
  GanttRange,
  GanttSchedule,
  GanttSpan,
  GanttTask,
  GanttTaskError,
  GanttTimeScale,
} from './ghost-gantt'
import { useGhostGanttRowWindow } from './use-ghost-gantt-row-window'

/*
 * GhostGantt component behavior (docs/components/gantt-spec.md, "Test plan",
 * Vue component tests) on the worked fixture: a release plan in LTR,
 * `locale="en-US"`, `range` June 1–30, 2027, with `selected` bound in
 * single mode where a case needs it.
 */

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number): GanttSpan => ({
  kind: 'span',
  start: june(start),
  finish: june(finish),
})
const RANGE: GanttRange = { start: june(1), finish: june(30) }

const RELEASE: GanttTask = {
  id: 'release',
  title: 'Release',
  schedule: span(1, 10),
}
const DESIGN: GanttTask = {
  id: 'design',
  parentId: 'release',
  title: 'Design',
  schedule: span(1, 3),
  editable: true,
}
const BUILD: GanttTask = {
  id: 'build',
  parentId: 'release',
  title: 'Build',
  schedule: span(4, 6),
  editable: true,
}
const REVIEW: GanttTask = {
  id: 'review',
  parentId: 'release',
  title: 'Review',
  schedule: span(7, 7),
  editable: true,
}
const LAUNCH: GanttTask = {
  id: 'launch',
  parentId: 'release',
  title: 'Launch',
  schedule: { kind: 'milestone', date: june(9) },
  editable: true,
}
const DOCS: GanttTask = {
  id: 'docs',
  title: 'Docs',
  schedule: { kind: 'unscheduled' },
  editable: true,
}
const TASKS: readonly GanttTask[] = [
  RELEASE,
  DESIGN,
  BUILD,
  REVIEW,
  LAUNCH,
  DOCS,
]

const link = (id: string, from: string, to: string): GanttDependency => ({
  id,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})
const DEPENDENCIES: readonly GanttDependency[] = [
  link('design-build', 'design', 'build'),
  link('build-review', 'build', 'review'),
  link('review-launch', 'review', 'launch'),
  link('qa-launch', 'qa', 'launch'),
]

interface Harness {
  wrapper: VueWrapper
  tasks: ShallowRef<readonly GanttTask[]>
  taskErrors: ShallowRef<readonly GanttTaskError[]>
  expanded: Ref<readonly string[] | undefined>
  selected: Ref<readonly string[] | undefined>
  requests: GanttEditRequest[]
  /** Element focused when each request was emitted. */
  focusAtEmit: (Element | null)[]
  chart: Ref<GanttExposed | null>
  timeScale: Ref<GanttTimeScale | undefined>
  range: ShallowRef<GanttRange>
}

let mounted: VueWrapper | undefined

afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountGantt(
  options: {
    tasks?: readonly GanttTask[]
    taskErrors?: readonly GanttTaskError[]
    expanded?: readonly string[]
    selected?: readonly string[]
    selectionMode?: 'single' | 'multiple'
    messages?: Partial<GanttMessages>
    dir?: 'ltr' | 'rtl'
    timeScale?: GanttTimeScale
    attrs?: Record<string, unknown>
    empty?: boolean
    slots?: Record<string, unknown>
    provided?: GhostConfigOptions
  } = {},
): Harness {
  const tasks = shallowRef<readonly GanttTask[]>(options.tasks ?? TASKS)
  const taskErrors = shallowRef<readonly GanttTaskError[]>(
    options.taskErrors ?? [],
  )
  const expanded = ref<readonly string[] | undefined>(options.expanded)
  const selected = ref<readonly string[] | undefined>(options.selected)
  const chart = ref<GanttExposed | null>(null)
  const timeScale = ref(options.timeScale)
  const range = shallowRef<GanttRange>(RANGE)
  const requests: GanttEditRequest[] = []
  const focusAtEmit: (Element | null)[] = []
  const Host = defineComponent({
    setup() {
      if (options.provided) provideGhostConfig(options.provided)
      return () =>
        h('div', [
          h('button', { id: 'outside' }, 'Details'),
          h(
            GhostGantt,
            {
              ref: chart,
              tasks: tasks.value,
              dependencies: DEPENDENCIES,
              range: range.value,
              taskErrors: taskErrors.value,
              expanded: expanded.value,
              'onUpdate:expanded': (next: string[]) => {
                if (expanded.value !== undefined) expanded.value = next
              },
              selected: selected.value,
              'onUpdate:selected': (next: string[]) => {
                selected.value = next
              },
              selectionMode: options.selectionMode ?? 'single',
              messages: options.messages,
              dir: options.dir,
              ...(timeScale.value && { timeScale: timeScale.value }),
              onEditRequest: (request: GanttEditRequest) => {
                requests.push(request)
                focusAtEmit.push(document.activeElement)
              },
              'aria-label': 'Release plan',
              ...options.attrs,
            },
            options.empty ? { empty: () => 'No tasks yet' } : options.slots,
          ),
        ])
    },
  })
  const wrapper = mount(Host, { attachTo: document.body })
  mounted = wrapper
  return {
    wrapper,
    tasks,
    taskErrors,
    expanded,
    selected,
    requests,
    focusAtEmit,
    chart,
    timeScale,
    range,
  }
}

const treegrid = () => document.querySelector<HTMLElement>('[role="treegrid"]')
/** The element that scrolls. */
const view = () => {
  const found = document.querySelector<HTMLElement>('[data-part="view"]')
  if (!found) throw new Error('No view')
  return found
}
const rows = () => [
  ...document.querySelectorAll<HTMLElement>('[role="row"][data-part="row"]'),
]
const row = (title: string) => {
  const found = rows().find(
    (element) =>
      element.querySelector('[role="rowheader"]')?.textContent.trim() === title,
  )
  if (!found) throw new Error(`No row ${title}`)
  return found
}
/* Lanes are mounted from the same list as rows. */
const lanes = () => [
  ...document.querySelectorAll<HTMLElement>('[data-part="lane"]'),
]
const lane = (title: string) => {
  const found = lanes()[rows().indexOf(row(title))]
  if (!found) throw new Error(`No lane ${title}`)
  return found
}
const titles = () =>
  rows().map((element) =>
    element.querySelector('[role="rowheader"]')?.textContent.trim(),
  )
const outside = () => {
  const element = document.getElementById('outside')
  if (!element) throw new Error('No outside button')
  return element
}
const status = () =>
  document.querySelector('[data-part="status"]')?.textContent.trim() ?? ''
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const field = (label: string) => {
  const labelElement = [...document.querySelectorAll('label')].find(
    (element) => element.textContent.trim() === label,
  )
  const id = labelElement?.getAttribute('for')
  const input = id ? document.getElementById(id) : null
  if (!(input instanceof HTMLInputElement)) throw new Error(`No field ${label}`)
  return input
}
const button = (name: string) => {
  const found = [...document.querySelectorAll('button')].find(
    (element) => element.textContent.trim() === name,
  )
  if (!found) throw new Error(`No button ${name}`)
  return found
}

async function press(
  target: HTMLElement,
  key: string,
  init: KeyboardEventInit = {},
) {
  target.dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    }),
  )
  await flushPromises()
}

async function focusRow(title: string) {
  row(title).focus()
  await flushPromises()
}

async function typeDate(label: string, value: string) {
  const input = field(label)
  input.focus()
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.blur()
  await flushPromises()
}

async function openEditor(title: string) {
  await focusRow(title)
  await press(row(title), 'Enter')
  expect(dialog()).not.toBeNull()
}

describe('GhostGantt rendering', () => {
  it('renders the fixture as a named treegrid with hierarchy and state', () => {
    mountGantt({ selected: ['design'] })
    expect(treegrid()?.getAttribute('aria-label')).toBe('Release plan')
    expect(titles()).toEqual([
      'Release',
      'Design',
      'Build',
      'Review',
      'Launch',
      'Docs',
    ])
    const release = row('Release')
    expect(release.getAttribute('aria-level')).toBe('1')
    expect(release.getAttribute('aria-expanded')).toBe('true')
    expect(release.getAttribute('aria-setsize')).toBe('2')
    const build = row('Build')
    expect(build.getAttribute('aria-level')).toBe('2')
    expect(build.getAttribute('aria-posinset')).toBe('2')
    expect(build.getAttribute('aria-setsize')).toBe('4')
    expect(build.hasAttribute('aria-expanded')).toBe(false)
    expect(row('Design').getAttribute('aria-selected')).toBe('true')
    expect(build.getAttribute('aria-selected')).toBe('false')
    expect(
      [...document.querySelectorAll('[role="columnheader"]')].map((cell) =>
        cell.textContent.trim(),
      ),
    ).toEqual(['Task', 'Dates', 'Dependencies'])
  })

  it('names rows by title and dates and describes them by dependencies', () => {
    mountGantt()
    const launch = row('Launch')
    const names = (launch.getAttribute('aria-labelledby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent.trim())
    expect(names).toEqual(['Launch', 'Milestone, June 9'])
    const description = document.getElementById(
      launch.getAttribute('aria-describedby') ?? '',
    )
    expect(description?.textContent.replace(/\s+/g, ' ').trim()).toBe(
      'After Review finishes (finish-to-start) After a missing task, qa, finishes (finish-to-start; not in this schedule)',
    )
    expect(
      description?.querySelector('[data-dangling]')?.textContent,
    ).toContain('qa')
    const dates = (title: string) =>
      row(title).querySelector('[data-part="dates"] > span')?.textContent.trim()
    expect(dates('Design')).toBe('June 1 to June 3, 3 days')
    expect(dates('Review')).toBe('June 7, 1 day')
    expect(dates('Docs')).toBe('Not scheduled')
  })

  it('exposes bars, milestones, and connectors as aria-hidden styling hooks', () => {
    mountGantt()
    const designBar =
      lane('Design').querySelector<HTMLElement>('[data-part="bar"]')
    expect(designBar?.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(designBar?.dataset['kind']).toBe('span')
    expect(designBar?.style.getPropertyValue('--ghost-gantt-offset')).toBe('0')
    expect(designBar?.style.getPropertyValue('--ghost-gantt-days')).toBe('3')
    const reviewBar =
      lane('Review').querySelector<HTMLElement>('[data-part="bar"]')
    expect(reviewBar?.style.getPropertyValue('--ghost-gantt-days')).toBe('1')
    expect(
      lane('Launch')
        .querySelector('[data-part="milestone"]')
        ?.getAttribute('data-kind'),
    ).toBe('milestone')
    expect(lane('Docs').querySelector('[data-part="bar"]')).toBeNull()
    // Three connectors: none for the dangling qa link.
    expect(document.querySelectorAll('[data-part="connector"]')).toHaveLength(3)
    expect(row('Release').hasAttribute('data-editable')).toBe(false)
    expect(
      row('Release')
        .querySelector('[data-part="dates"]')
        ?.getAttribute('aria-readonly'),
    ).toBe('true')
    // Short visible text; the full name, which starts with that text, comes
    // from aria-label (WCAG 2.5.3 Label in Name).
    const edit = row('Design').querySelector('[data-part="edit-button"]')
    expect(edit?.textContent.trim()).toBe('Edit dates')
    expect(edit?.getAttribute('aria-label')).toBe('Edit dates for Design')
  })

  it('draws supplied overlaps and parent spans without conflict state', () => {
    const overlapping = TASKS.map((task) =>
      task.id === 'design' ? { ...task, schedule: span(3, 5) } : task,
    )
    mountGantt({ tasks: overlapping })
    expect(document.querySelectorAll('[data-part="connector"]')).toHaveLength(3)
    expect(document.querySelector('[data-invalid]')).toBeNull()
    expect(
      lane('Release').querySelector('[data-part="bar"]')?.getAttribute('style'),
    ).toContain('--ghost-gantt-days: 10')
  })

  it('clips bars to the range', () => {
    const clipped = [
      {
        ...DESIGN,
        parentId: null,
        schedule: {
          kind: 'span',
          start: new CalendarDate(2027, 5, 28),
          finish: june(2),
        },
      } satisfies GanttTask,
    ]
    mountGantt({ tasks: clipped })
    const bar = lane('Design').querySelector<HTMLElement>('[data-part="bar"]')
    expect(bar?.hasAttribute('data-clipped-start')).toBe(true)
    expect(bar?.hasAttribute('data-clipped-finish')).toBe(false)
    expect(bar?.style.getPropertyValue('--ghost-gantt-days')).toBe('2')
    expect(
      row('Design').querySelector('[data-part="dates"] > span')?.textContent,
    ).toBe('May 28 to June 2, 6 days')
  })

  it('has data-empty on the treegrid only while there are no tasks', async () => {
    const { tasks } = mountGantt()
    expect(treegrid()?.hasAttribute('data-empty')).toBe(false)
    tasks.value = []
    await nextTick()
    expect(treegrid()?.getAttribute('data-empty')).toBe('')
  })

  it('makes the empty chart the Tab stop, described by the empty slot', () => {
    mountGantt({ tasks: [], empty: true })
    const grid = treegrid()
    expect(grid?.getAttribute('tabindex')).toBe('0')
    const described = document.getElementById(
      grid?.getAttribute('aria-describedby') ?? '',
    )
    expect(described?.textContent.trim()).toBe('No tasks yet')
  })
})

describe('GhostGantt keyboard', () => {
  it('has one Tab stop on the first row and moves between visible rows', async () => {
    mountGantt()
    expect(rows().filter((element) => element.tabIndex === 0)).toEqual([
      row('Release'),
    ])
    await focusRow('Release')
    await press(row('Release'), 'ArrowDown')
    expect(document.activeElement).toBe(row('Design'))
    await press(row('Design'), 'End')
    expect(document.activeElement).toBe(row('Docs'))
    await press(row('Docs'), 'ArrowDown')
    expect(document.activeElement).toBe(row('Docs'))
    await press(row('Docs'), 'Home', { ctrlKey: true })
    expect(document.activeElement).toBe(row('Release'))
    await press(row('Release'), 'ArrowUp')
    expect(document.activeElement).toBe(row('Release'))
    expect(row('Release').tabIndex).toBe(0)
    await press(row('Release'), 'PageDown')
    expect(document.activeElement).not.toBe(row('Release'))
  })

  it('collapses, expands, and moves between parent and child', async () => {
    const harness = mountGantt({ expanded: ['release'] })
    await focusRow('Design')
    await press(row('Design'), 'ArrowLeft')
    expect(document.activeElement).toBe(row('Release'))
    await press(row('Release'), 'ArrowLeft')
    expect(harness.expanded.value).toEqual([])
    expect(titles()).toEqual(['Release', 'Docs'])
    expect(row('Release').getAttribute('aria-expanded')).toBe('false')
    await press(row('Release'), 'ArrowLeft')
    expect(document.activeElement).toBe(row('Release'))
    await press(row('Release'), 'ArrowRight')
    expect(harness.expanded.value).toEqual(['release'])
    expect(document.activeElement).toBe(row('Release'))
    await press(row('Release'), 'ArrowRight')
    expect(document.activeElement).toBe(row('Design'))
    await press(row('Design'), 'ArrowRight')
    expect(document.activeElement).toBe(row('Design'))
  })

  it('swaps ArrowLeft and ArrowRight in RTL', async () => {
    const harness = mountGantt({ expanded: ['release'], dir: 'rtl' })
    await focusRow('Release')
    await press(row('Release'), 'ArrowRight')
    expect(harness.expanded.value).toEqual([])
    await press(row('Release'), 'ArrowLeft')
    expect(harness.expanded.value).toEqual(['release'])
    await press(row('Release'), 'ArrowLeft')
    expect(document.activeElement).toBe(row('Design'))
    await press(row('Design'), 'ArrowRight')
    expect(document.activeElement).toBe(row('Release'))
  })

  it('keeps unknown IDs in v-model:expanded', async () => {
    const harness = mountGantt({ expanded: ['release', 'gone', 'design'] })
    await focusRow('Release')
    await press(row('Release'), 'ArrowLeft')
    expect(harness.expanded.value).toEqual(['gone', 'design'])
  })

  it('toggles expansion from the pointer toggle and focuses the row', async () => {
    mountGantt()
    const toggle = row('Release').querySelector<HTMLElement>(
      '[data-part="toggle"]',
    )
    toggle?.click()
    await flushPromises()
    expect(titles()).toEqual(['Release', 'Docs'])
    expect(document.activeElement).toBe(row('Release'))
  })

  it('selects with Space only when selected is bound, and arrows never select', async () => {
    const harness = mountGantt({ selected: ['design'] })
    await focusRow('Design')
    await press(row('Design'), 'ArrowDown')
    expect(harness.selected.value).toEqual(['design'])
    await press(row('Build'), ' ')
    expect(harness.selected.value).toEqual(['build'])
    expect(row('Build').getAttribute('aria-selected')).toBe('true')
    expect(row('Design').getAttribute('aria-selected')).toBe('false')
  })

  it('toggles rows in multiple mode', async () => {
    const harness = mountGantt({
      selected: ['design'],
      selectionMode: 'multiple',
    })
    expect(treegrid()?.getAttribute('aria-multiselectable')).toBe('true')
    await focusRow('Build')
    await press(row('Build'), ' ')
    expect(harness.selected.value).toEqual(['design', 'build'])
    await press(row('Build'), ' ')
    expect(harness.selected.value).toEqual(['design'])
  })

  it('has no selection state when selected is not bound', async () => {
    const harness = mountGantt()
    expect(row('Design').hasAttribute('aria-selected')).toBe(false)
    await focusRow('Design')
    await press(row('Design'), ' ')
    expect(harness.selected.value).toBeUndefined()
  })

  it('opens Edit dates with Enter or F2 only on editable rows', async () => {
    mountGantt()
    await focusRow('Release')
    await press(row('Release'), 'Enter')
    expect(dialog()).toBeNull()
    await press(row('Release'), 'ArrowDown')
    await press(row('Design'), 'F2')
    expect(dialog()).not.toBeNull()
  })

  it('preserves selection of hidden rows across collapse', async () => {
    const harness = mountGantt({ selected: ['design'], expanded: ['release'] })
    harness.expanded.value = []
    await flushPromises()
    expect(harness.selected.value).toEqual(['design'])
    harness.expanded.value = ['release']
    await flushPromises()
    expect(row('Design').getAttribute('aria-selected')).toBe('true')
  })
})

describe('GhostGantt Edit dates', () => {
  it('opens with the authoritative dates and a title from messages', async () => {
    mountGantt()
    await openEditor('Build')
    expect(dialog()?.querySelector('h2')?.textContent.trim()).toBe(
      'Edit dates: Build',
    )
    expect(field('Start').value).toBe('2027-06-04')
    expect(field('Finish').value).toBe('2027-06-06')
    expect(document.activeElement).toBe(field('Start'))
  })

  it('closes, returns focus to the row, then emits once for a changed save', async () => {
    const harness = mountGantt()
    await openEditor('Build')
    await typeDate('Finish', '2027-06-08')
    button('Save').click()
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(harness.requests).toEqual([
      {
        taskId: 'build',
        intent: 'change-finish',
        proposed: { kind: 'span', start: june(4), finish: june(8) },
      },
    ])
    expect(harness.focusAtEmit).toEqual([row('Build')])
    expect(document.activeElement).toBe(row('Build'))
    // Nothing is announced on emission (D5), and the bar keeps authoritative dates.
    expect(status()).toBe('')
    expect(
      row('Build').querySelector('[data-part="dates"] > span')?.textContent,
    ).toBe('June 4 to June 6, 3 days')
  })

  it('emits a move for the same shift on both dates', async () => {
    const harness = mountGantt()
    await openEditor('Design')
    await typeDate('Start', '2027-06-03')
    await typeDate('Finish', '2027-06-05')
    button('Save').click()
    await flushPromises()
    expect(harness.requests[0]).toEqual({
      taskId: 'design',
      intent: 'move',
      proposed: { kind: 'span', start: june(3), finish: june(5) },
    })
  })

  it('emits nothing for an unchanged save, Cancel, or Escape', async () => {
    const harness = mountGantt()
    await openEditor('Build')
    button('Save').click()
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(row('Build'))

    await openEditor('Build')
    await typeDate('Finish', '2027-06-08')
    button('Cancel').click()
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(row('Build'))

    await openEditor('Build')
    await typeDate('Finish', '2027-06-08')
    await press(field('Start'), 'Escape')
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(row('Build'))
    expect(harness.requests).toEqual([])
    expect(
      row('Build').querySelector('[data-part="dates"] > span')?.textContent,
    ).toBe('June 4 to June 6, 3 days')
  })

  it('validates structurally and keeps the editor open', async () => {
    const harness = mountGantt()
    await openEditor('Build')
    await typeDate('Finish', '2027-06-02')
    button('Save').click()
    await flushPromises()
    expect(dialog()).not.toBeNull()
    const finish = field('Finish')
    expect(finish.getAttribute('aria-invalid')).toBe('true')
    const describedBy = finish.getAttribute('aria-describedby') ?? ''
    expect(
      describedBy
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent.trim()),
    ).toContain('Finish must be on or after start.')
    await typeDate('Finish', '')
    button('Save').click()
    await flushPromises()
    expect(document.body.textContent).toContain('Enter a finish date.')
    expect(harness.requests).toEqual([])
  })

  it('edits a milestone with one Date field and schedules an unscheduled task', async () => {
    const harness = mountGantt()
    await openEditor('Launch')
    expect(() => field('Start')).toThrow()
    expect(field('Date').value).toBe('2027-06-09')
    await typeDate('Date', '2027-06-11')
    button('Save').click()
    await flushPromises()
    await openEditor('Docs')
    expect(field('Start').value).toBe('')
    await typeDate('Start', '2027-06-12')
    await typeDate('Finish', '2027-06-14')
    button('Save').click()
    await flushPromises()
    expect(harness.requests).toEqual([
      {
        taskId: 'launch',
        intent: 'move',
        proposed: { kind: 'milestone', date: june(11) },
      },
      {
        taskId: 'docs',
        intent: 'schedule',
        proposed: { kind: 'span', start: june(12), finish: june(14) },
      },
    ])
  })

  it('opens from the row Edit dates button', async () => {
    mountGantt()
    row('Review')
      .querySelector<HTMLElement>('[data-part="edit-button"]')
      ?.click()
    await flushPromises()
    expect(dialog()?.textContent).toContain('Edit dates: Review')
  })

  it('gives the Edit dates, Save and Cancel buttons and the editor their standalone recipe classes', async () => {
    mountGantt()
    const edit = row('Review').querySelector<HTMLElement>(
      '[data-part="edit-button"]',
    )
    expect(edit?.classList).toContain('ghost-button')
    expect(edit?.dataset['tone']).toBe('neutral')
    expect(edit?.dataset['size']).toBe('sm')
    await openEditor('Build')
    const editor = dialog()
    expect(editor?.classList).toContain('ghost-dialog-content')
    expect(editor?.hasAttribute('data-ghost-gantt-editor')).toBe(true)
    // Themed only inside a theme scope, never on an unthemed page.
    expect(editor?.hasAttribute('data-themed')).toBe(false)
    expect(
      document.querySelector('[data-ghost-gantt-editor-overlay]')?.classList,
    ).toContain('ghost-dialog-overlay')
    const save = editor?.querySelector<HTMLElement>('[data-part="save"]')
    expect(save?.classList).toContain('ghost-button')
    // Save is the default solid button, so it sets no tone.
    expect(save?.hasAttribute('data-tone')).toBe(false)
    const cancel = editor?.querySelector<HTMLElement>('[data-part="cancel"]')
    expect(cancel?.classList).toContain('ghost-button')
    expect(cancel?.dataset['tone']).toBe('neutral')
  })

  it('refreshes the draft on an external date change without closing', async () => {
    const harness = mountGantt()
    await openEditor('Build')
    await typeDate('Finish', '2027-06-08')
    harness.tasks.value = TASKS.map((task) =>
      task.id === 'build' ? { ...task, schedule: span(5, 7) } : task,
    )
    await flushPromises()
    expect(dialog()).not.toBeNull()
    expect(field('Start').value).toBe('2027-06-05')
    expect(field('Finish').value).toBe('2027-06-07')
    expect(status()).toBe(
      'Build changed to June 5 to June 7. Review the dates and save again.',
    )
    expect(dialog()?.textContent).toContain('Review the dates and save again.')
    // A title change does not touch the draft.
    await typeDate('Finish', '2027-06-09')
    harness.tasks.value = harness.tasks.value.map((task) =>
      task.id === 'build' ? { ...task, title: 'Build v2' } : task,
    )
    await flushPromises()
    expect(field('Finish').value).toBe('2027-06-09')
    expect(harness.requests).toEqual([])
  })

  it('refreshes or closes on in-place changes to a reactive task', async () => {
    // Tasks the application mutates in place on a reactive array.
    const tasks = shallowReactive(
      TASKS.map((task) => shallowReactive({ ...task })),
    )
    const requests: GanttEditRequest[] = []
    mounted = mount(
      defineComponent({
        setup: () => () =>
          h(GhostGantt, {
            'aria-label': 'Release plan',
            tasks,
            range: RANGE,
            onEditRequest: (request: GanttEditRequest) =>
              requests.push(request),
          }),
      }),
      { attachTo: document.body },
    )
    const build = tasks.find((task) => task.id === 'build')
    if (!build) throw new Error('No Build task')
    await openEditor('Build')
    await typeDate('Finish', '2027-06-08')
    Object.assign(build, { schedule: span(5, 7) })
    await flushPromises()
    expect(field('Start').value).toBe('2027-06-05')
    expect(field('Finish').value).toBe('2027-06-07')
    expect(status()).toBe(
      'Build changed to June 5 to June 7. Review the dates and save again.',
    )
    Object.assign(build, { editable: false })
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(row('Build'))
    expect(requests).toEqual([])
  })

  it('keeps the editor open and emits nothing while a field holds unparsed text', async () => {
    const harness = mountGantt()
    await openEditor('Build')
    await typeDate('Start', '2027-06-05')
    await typeDate('Finish', '2027-06-99')
    button('Save').click()
    await flushPromises()
    expect(dialog()).not.toBeNull()
    expect(harness.requests).toEqual([])
    await typeDate('Finish', '2027-06-08')
    button('Save').click()
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(harness.requests).toEqual([
      {
        taskId: 'build',
        intent: 'change-dates',
        proposed: { kind: 'span', start: june(5), finish: june(8) },
      },
    ])
  })

  it('moves focus to the new first field when the field set changes', async () => {
    const harness = mountGantt()
    await openEditor('Build')
    field('Finish').focus()
    harness.tasks.value = TASKS.map((task) =>
      task.id === 'build'
        ? { ...task, schedule: { kind: 'milestone', date: june(8) } }
        : task,
    )
    await flushPromises()
    expect(document.activeElement).toBe(field('Date'))
    expect(field('Date').value).toBe('2027-06-08')
  })

  it('closes and recovers focus when the edited task is removed', async () => {
    const harness = mountGantt()
    await openEditor('Design')
    harness.tasks.value = TASKS.filter((task) => task.id !== 'design')
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(status()).toBe('Design is no longer shown.')
    expect(document.activeElement).toBe(row('Build'))
    expect(harness.requests).toEqual([])
  })

  it('closes like Cancel when the task becomes read-only', async () => {
    const harness = mountGantt()
    await openEditor('Build')
    harness.tasks.value = TASKS.map((task) =>
      task.id === 'build' ? { ...task, editable: false } : task,
    )
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(row('Build'))
  })

  it('keeps the editor open when a controlled collapse hides the row', async () => {
    const harness = mountGantt({ expanded: ['release'] })
    await openEditor('Build')
    harness.expanded.value = []
    await flushPromises()
    expect(dialog()).not.toBeNull()
    await typeDate('Finish', '2027-06-08')
    button('Save').click()
    await flushPromises()
    expect(harness.requests).toHaveLength(1)
    expect(harness.requests[0]?.taskId).toBe('build')
    expect(document.activeElement).toBe(row('Release'))

    // Read-only while hidden: close to the collapsed parent row.
    await focusRow('Release')
    harness.expanded.value = ['release']
    await flushPromises()
    await openEditor('Build')
    harness.expanded.value = []
    await flushPromises()
    harness.tasks.value = TASKS.map((task) =>
      task.id === 'build' ? { ...task, editable: false } : task,
    )
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(row('Release'))
    expect(harness.requests).toHaveLength(1)
  })

  it('returns focus to the row when its parent is expanded again before closing', async () => {
    const harness = mountGantt({ expanded: ['release'] })
    await openEditor('Build')
    harness.expanded.value = []
    await flushPromises()
    harness.expanded.value = ['release']
    await flushPromises()
    button('Cancel').click()
    await flushPromises()
    expect(document.activeElement).toBe(row('Build'))
  })

  it('shows a task error in the editor and references it from the fields', async () => {
    mountGantt({
      taskErrors: [{ taskId: 'build', message: 'Build not moved: freeze.' }],
    })
    await openEditor('Build')
    const describedBy = field('Start').getAttribute('aria-describedby') ?? ''
    expect(
      describedBy
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent.trim()),
    ).toContain('Build not moved: freeze.')
  })
})

describe('GhostGantt acceptance and rejection', () => {
  async function propose(
    harness: Harness,
    title: string,
    finish: string,
  ): Promise<void> {
    await openEditor(title)
    await typeDate('Finish', finish)
    button('Save').click()
    await flushPromises()
    expect(harness.requests.length).toBeGreaterThan(0)
  }

  const withSchedule = (
    tasks: readonly GanttTask[],
    id: string,
    schedule: GanttSchedule,
  ) => tasks.map((task) => (task.id === id ? { ...task, schedule } : task))

  it('announces acceptance once for the task with the outstanding request', async () => {
    const harness = mountGantt()
    await propose(harness, 'Build', '2027-06-08')
    harness.tasks.value = withSchedule(
      withSchedule(TASKS, 'build', span(4, 8)),
      'review',
      span(9, 9),
    )
    await flushPromises()
    expect(status()).toBe('Build: June 4 to June 8.')
    // A later app-initiated change is not announced.
    harness.tasks.value = withSchedule(harness.tasks.value, 'build', span(4, 9))
    await flushPromises()
    expect(status()).toBe('Build: June 4 to June 8.')
  })

  it('announces acceptance before the application message sent in the same update', async () => {
    const harness = mountGantt()
    await propose(harness, 'Build', '2027-06-08')
    harness.tasks.value = withSchedule(
      withSchedule(TASKS, 'build', span(4, 8)),
      'review',
      span(9, 9),
    )
    harness.chart.value?.announce('Review moved.')
    await flushPromises()
    expect(status()).toBe('Build: June 4 to June 8. Review moved.')
  })

  it('shows and announces a rejection without moving focus', async () => {
    const harness = mountGantt()
    await propose(harness, 'Build', '2027-06-08')
    outside().focus()
    harness.taskErrors.value = [
      {
        taskId: 'build',
        message: 'Build not moved: the release freeze starts June 7.',
      },
    ]
    await flushPromises()
    expect(status()).toBe('Build not moved: the release freeze starts June 7.')
    expect(document.activeElement?.id).toBe('outside')
    const build = row('Build')
    expect(build.hasAttribute('data-invalid')).toBe(true)
    expect(build.getAttribute('aria-describedby')).toContain(
      build.querySelector('[data-part="error"]')?.id ?? 'missing',
    )
    expect(build.querySelector('[data-part="edit-button"]')).not.toBeNull()
  })

  it('accepts a retry after a rejection and clears the error', async () => {
    const harness = mountGantt()
    await propose(harness, 'Build', '2027-06-08')
    harness.taskErrors.value = [{ taskId: 'build', message: 'E' }]
    await flushPromises()
    await propose(harness, 'Build', '2027-06-07')
    harness.tasks.value = withSchedule(TASKS, 'build', span(4, 7))
    harness.taskErrors.value = []
    await flushPromises()
    expect(status()).toBe('Build: June 4 to June 7.')
    expect(row('Build').hasAttribute('data-invalid')).toBe(false)
    await openEditor('Build')
    expect(dialog()?.querySelector('[data-part="error"]')).toBeNull()
  })

  it('announces a repeated rejection with a new entry object and resolves the retry', async () => {
    const harness = mountGantt()
    await propose(harness, 'Build', '2027-06-08')
    harness.taskErrors.value = [{ taskId: 'build', message: 'E' }]
    await flushPromises()
    await propose(harness, 'Build', '2027-06-07')
    harness.taskErrors.value = [{ taskId: 'build', message: 'E' }]
    await flushPromises()
    await nextTick()
    expect(status()).toBe('E')
    // The retry is resolved: a later app change is not an acceptance.
    harness.tasks.value = withSchedule(TASKS, 'build', span(5, 7))
    await flushPromises()
    expect(status()).toBe('E')
  })

  it('does not treat the same error entry object as an answer', async () => {
    const harness = mountGantt()
    await propose(harness, 'Build', '2027-06-08')
    const entry = { taskId: 'build', message: 'E' }
    harness.taskErrors.value = [entry]
    await flushPromises()
    await propose(harness, 'Build', '2027-06-07')
    harness.taskErrors.value = [entry]
    await flushPromises()
    harness.tasks.value = withSchedule(TASKS, 'build', span(4, 7))
    await flushPromises()
    expect(status()).toBe('Build: June 4 to June 7.')
  })

  it('resolves requests for different tasks in any order, combining one update', async () => {
    const harness = mountGantt()
    await propose(harness, 'Design', '2027-06-04')
    await propose(harness, 'Build', '2027-06-08')
    harness.tasks.value = withSchedule(TASKS, 'build', span(4, 8))
    await flushPromises()
    expect(status()).toBe('Build: June 4 to June 8.')
    harness.taskErrors.value = [
      { taskId: 'design', message: 'Design rejected.' },
    ]
    await flushPromises()
    expect(status()).toBe('Design rejected.')

    await propose(harness, 'Design', '2027-06-05')
    await propose(harness, 'Review', '2027-06-08')
    harness.tasks.value = withSchedule(
      withSchedule(harness.tasks.value, 'review', span(7, 8)),
      'design',
      span(1, 5),
    )
    harness.taskErrors.value = []
    await flushPromises()
    expect(status()).toBe('Design: June 1 to June 5. Review: June 7 to June 8.')
  })

  it('announces a rejection added to a reactive array in place', async () => {
    const errors = reactive<GanttTaskError[]>([])
    const harness = mountGantt({ taskErrors: errors })
    await propose(harness, 'Build', '2027-06-08')
    errors.push({ taskId: 'build', message: 'The freeze starts June 7.' })
    await flushPromises()
    expect(row('Build').hasAttribute('data-invalid')).toBe(true)
    expect(status()).toBe('The freeze starts June 7.')
    // The request is answered: a later app change is not its acceptance.
    harness.tasks.value = withSchedule(TASKS, 'build', span(5, 7))
    await flushPromises()
    expect(status()).toBe('The freeze starts June 7.')
  })

  it('ignores a rejection for a removed task and errors for missing tasks', async () => {
    const harness = mountGantt()
    harness.taskErrors.value = [{ taskId: 'nobody', message: 'Nobody.' }]
    await flushPromises()
    expect(status()).toBe('')
  })

  it('does not announce server-rendered or initial errors', () => {
    mountGantt({ taskErrors: [{ taskId: 'build', message: 'Initial.' }] })
    expect(status()).toBe('')
    expect(row('Build').querySelector('[data-part="error"]')?.textContent).toBe(
      'Initial.',
    )
  })
})

describe('GhostGantt focus recovery', () => {
  it('recovers to the next, then previous row, then the empty chart', async () => {
    const harness = mountGantt({ tasks: [RELEASE, DESIGN, BUILD] })
    await focusRow('Design')
    harness.tasks.value = [RELEASE, BUILD]
    await flushPromises()
    expect(status()).toBe('Design is no longer shown.')
    expect(document.activeElement).toBe(row('Build'))
    harness.tasks.value = [RELEASE]
    await flushPromises()
    expect(document.activeElement).toBe(row('Release'))
    harness.tasks.value = []
    await flushPromises()
    expect(document.activeElement).toBe(treegrid())
  })

  it('never moves focus when it is outside the chart', async () => {
    const harness = mountGantt()
    await focusRow('Design')
    outside().focus()
    harness.tasks.value = TASKS.filter((task) => task.id !== 'design')
    await flushPromises()
    expect(document.activeElement?.id).toBe('outside')
    expect(status()).toBe('')
    // The remembered row moved to the recovery target.
    expect(row('Build').tabIndex).toBe(0)
  })

  it('moves focus to the parent when a controlled collapse hides the focused row', async () => {
    const harness = mountGantt({ expanded: ['release'] })
    await focusRow('Review')
    harness.expanded.value = []
    await flushPromises()
    expect(document.activeElement).toBe(row('Release'))
  })

  it('keeps focus on the same task across reorder, insertion, and title change', async () => {
    const harness = mountGantt()
    await focusRow('Build')
    harness.tasks.value = [
      RELEASE,
      { ...BUILD, title: 'Build v2' },
      { id: 'new', parentId: 'release', title: 'New', schedule: span(2, 2) },
      DESIGN,
      REVIEW,
      LAUNCH,
      DOCS,
    ]
    await flushPromises()
    expect(document.activeElement).toBe(row('Build v2'))
    expect(status()).toBe('')
  })

  it('focuses rows through focusTask and announces through announce()', async () => {
    const harness = mountGantt({ expanded: [] })
    expect(harness.chart.value?.focusTask('design')).toBe(false)
    expect(harness.chart.value?.focusTask('docs')).toBe(true)
    expect(document.activeElement).toBe(row('Docs'))
    await nextTick()
    expect(row('Docs').tabIndex).toBe(0)
    harness.chart.value?.announce('Review and Launch moved.')
    await flushPromises()
    expect(status()).toBe('Review and Launch moved.')
    // The same text again is announced again.
    harness.chart.value?.announce('Review and Launch moved.')
    await flushPromises()
    expect(status()).toBe('Review and Launch moved.')
  })
})

describe('GhostGantt gestures', () => {
  /*
   * jsdom has no layout: every day column is DAY pixels wide because a lane (the
   * one element measured at activation) and the plot report 30 × DAY pixels.
   */
  const DAY = 28
  /** Where the chart is on screen; a sideways page scroll moves it. */
  let gridLeft = 0
  let nextPointerId = 0

  function layoutTimeline() {
    gridLeft = 0
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const part = this.getAttribute('data-part') ?? ''
        const width = ['lane', 'plot'].includes(part) ? 30 * DAY : 0
        const left = part === 'view' ? gridLeft : 0
        return {
          x: left,
          y: 0,
          top: 0,
          left,
          bottom: 0,
          right: left + width,
          width,
          height: 0,
          toJSON: () => ({}),
        }
      },
    )
  }

  /* A wide chart, so the test pointer stays out of the auto-scroll zones. */
  function mountForGestures(options: Parameters<typeof mountGantt>[0] = {}) {
    layoutTimeline()
    const harness = mountGantt(options)
    Object.defineProperty(view(), 'clientWidth', { value: 2000 })
    return harness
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
      // The primary button is held until it is released.
      buttons: type === 'pointerup' ? 0 : 1,
      pointerType: 'mouse',
      ...init,
    })
    target.dispatchEvent(event)
    return event
  }

  const timelineElement = (title: string, part = 'bar') => {
    const element =
      part === 'lane'
        ? lane(title)
        : lane(title).querySelector<HTMLElement>(`[data-part="${part}"]`)
    if (!element) throw new Error(`No ${part} for ${title}`)
    return element
  }

  const datesText = (title: string) =>
    row(title).querySelector('[data-part="dates"] > span')?.textContent.trim()

  /** Presses `target`, moves past the threshold to `days` columns, and waits a frame. */
  async function startDrag(
    target: HTMLElement,
    days: number,
    pointerType = 'mouse',
  ): Promise<number> {
    nextPointerId += 1
    const pointerId = nextPointerId
    pointer('pointerdown', target, { pointerId, pointerType, clientX: 100 })
    pointer('pointermove', window, {
      pointerId,
      pointerType,
      clientX: 100 + (days < 0 ? -5 : 5),
    })
    pointer('pointermove', window, {
      pointerId,
      pointerType,
      clientX: 100 + days * DAY,
    })
    await frame()
    await flushPromises()
    return pointerId
  }

  async function release(pointerId: number, days: number) {
    pointer('pointerup', window, { pointerId, clientX: 100 + days * DAY })
    await flushPromises()
  }

  it('gives editable spans a body and two edges, and nothing else any target', () => {
    const clipped: GanttTask = {
      id: 'clipped',
      title: 'Clipped',
      schedule: {
        kind: 'span',
        start: new CalendarDate(2027, 5, 28),
        finish: june(2),
      },
      editable: true,
    }
    mountForGestures({ tasks: [...TASKS, clipped] })
    const design = timelineElement('Design')
    expect(design.querySelector('[data-part="start-edge"]')).not.toBeNull()
    expect(design.querySelector('[data-part="finish-edge"]')).not.toBeNull()
    expect(design.style.getPropertyValue('touch-action')).toBe('pan-x pan-y')
    // A one-day span still has both edges; a milestone has none.
    expect(
      timelineElement('Review').querySelectorAll('[data-part$="-edge"]'),
    ).toHaveLength(2)
    expect(
      timelineElement('Launch', 'milestone').querySelectorAll(
        '[data-part$="-edge"]',
      ),
    ).toHaveLength(0)
    // Read-only bars have no targets and no behavioral styles.
    const release = timelineElement('Release')
    expect(release.querySelectorAll('[data-part$="-edge"]')).toHaveLength(0)
    expect(release.style.getPropertyValue('touch-action')).toBe('')
    // A clipped edge has no resize target.
    const clippedBar = timelineElement('Clipped')
    expect(clippedBar.querySelector('[data-part="start-edge"]')).toBeNull()
    expect(clippedBar.querySelector('[data-part="finish-edge"]')).not.toBeNull()
  })

  it('previews a move, focuses the row on activation, and emits once on release', async () => {
    const harness = mountForGestures()
    outside().focus()
    const design = timelineElement('Design')
    const pointerId = await startDrag(design, 2)
    expect(document.activeElement).toBe(row('Design'))
    expect(design.getAttribute('data-state')).toBe('previewing')
    expect(design.style.getPropertyValue('--ghost-gantt-offset')).toBe('2')
    expect(datesText('Design')).toBe('June 3 to June 5, 3 days')
    // The connector to Build follows the preview.
    const connector = document.querySelector<HTMLElement>(
      '[data-part="connector"]',
    )
    expect(connector?.style.getPropertyValue('--ghost-gantt-from-day')).toBe(
      '5',
    )
    expect(harness.requests).toEqual([])
    await release(pointerId, 2)
    expect(harness.requests).toEqual([
      {
        taskId: 'design',
        intent: 'move',
        proposed: { kind: 'span', start: june(3), finish: june(5) },
      },
    ])
    // The proposal is not shown as accepted.
    expect(design.hasAttribute('data-state')).toBe(false)
    expect(datesText('Design')).toBe('June 1 to June 3, 3 days')
    expect(document.activeElement).toBe(row('Design'))
    expect(status()).toBe('')
  })

  it('counts the preview dates, and a new progress or baseline cancels nothing', async () => {
    const harness = mountForGestures({
      attrs: {
        isNonWorkingDay: (date: CalendarDate) =>
          isWeekend(date, 'en-US') || date.compare(june(7)) === 0,
      },
    })
    const details = () =>
      row('Build').querySelector('[data-part="details"]')?.textContent
    const plan = (progress: number) => {
      harness.tasks.value = TASKS.map((task) =>
        task.id === 'build'
          ? { ...task, progress, baseline: span(3, 4) }
          : task,
      )
    }
    plan(10)
    await nextTick()
    expect(details()).toBe(
      '1 working day. 10% complete. Baseline June 3 to June 4, 2 days.',
    )
    const finish = timelineElement('Build').querySelector<HTMLElement>(
      '[data-part="finish-edge"]',
    )
    if (!finish) throw new Error('No finish edge')
    const pointerId = await startDrag(finish, 2)
    expect(datesText('Build')).toBe('June 4 to June 8, 5 days')
    plan(20)
    await flushPromises()
    expect(datesText('Build')).toBe('June 4 to June 8, 5 days')
    expect(details()).toBe(
      '2 working days. 20% complete. Baseline June 3 to June 4, 2 days.',
    )
    const baseline = lane('Build').querySelector<HTMLElement>(
      '[data-part="baseline"]',
    )
    expect(baseline?.style.getPropertyValue('--ghost-gantt-offset')).toBe('2')
    await release(pointerId, 2)
    expect(harness.requests).toEqual([
      {
        taskId: 'build',
        intent: 'change-finish',
        proposed: { kind: 'span', start: june(4), finish: june(8) },
      },
    ])
    // Still an open request: progress is no answer to it.
    plan(30)
    await flushPromises()
    expect(status()).toBe('')
  })

  it('resizes each edge with the same payload the editor produces', async () => {
    const harness = mountForGestures()
    const finish = timelineElement('Design').querySelector<HTMLElement>(
      '[data-part="finish-edge"]',
    )
    if (!finish) throw new Error('No finish edge')
    // June 3 through June 4 and June 5 to June 6.
    nextPointerId += 1
    const pointerId = nextPointerId
    pointer('pointerdown', finish, { pointerId, clientX: 100 })
    for (const days of [1, 2, 3]) {
      pointer('pointermove', window, { pointerId, clientX: 100 + days * DAY })
      await frame()
    }
    await flushPromises()
    expect(datesText('Design')).toBe('June 1 to June 6, 6 days')
    await release(pointerId, 3)

    await openEditor('Design')
    await typeDate('Finish', '2027-06-06')
    button('Save').click()
    await flushPromises()
    expect(harness.requests).toHaveLength(2)
    expect(harness.requests[0]).toEqual(harness.requests[1])
    expect(harness.requests[0]).toEqual({
      taskId: 'design',
      intent: 'change-finish',
      proposed: { kind: 'span', start: june(1), finish: june(6) },
    })

    const start = timelineElement('Build').querySelector<HTMLElement>(
      '[data-part="start-edge"]',
    )
    if (!start) throw new Error('No start edge')
    // Clamped to the finish: at least one day.
    const startId = await startDrag(start, 5)
    expect(datesText('Build')).toBe('June 6, 1 day')
    await release(startId, 5)
    expect(harness.requests[2]).toEqual({
      taskId: 'build',
      intent: 'change-start',
      proposed: { kind: 'span', start: june(6), finish: june(6) },
    })
  })

  it('moves a milestone and mirrors movement in RTL', async () => {
    const harness = mountForGestures({ dir: 'rtl' })
    const launch = timelineElement('Launch', 'milestone')
    // In RTL, later dates are to the left.
    const pointerId = await startDrag(launch, -2)
    expect(datesText('Launch')).toBe('Milestone, June 11')
    await release(pointerId, -2)
    expect(harness.requests).toEqual([
      {
        taskId: 'launch',
        intent: 'move',
        proposed: { kind: 'milestone', date: june(11) },
      },
    ])
  })

  it('treats a press without enough movement as a click that only focuses', async () => {
    const harness = mountForGestures()
    outside().focus()
    const design = timelineElement('Design')
    const down = pointer('pointerdown', design, { pointerId: 50, clientX: 10 })
    // Focus is unchanged until activation.
    expect(down.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(outside())
    pointer('pointermove', window, { pointerId: 50, clientX: 13 })
    pointer('pointerup', window, { pointerId: 50, clientX: 13 })
    await flushPromises()
    expect(document.activeElement).toBe(row('Design'))
    expect(harness.requests).toEqual([])
    expect(design.hasAttribute('data-state')).toBe(false)
  })

  it('emits nothing for an unchanged release or a read-only bar', async () => {
    const harness = mountForGestures()
    const design = timelineElement('Design')
    const pointerId = await startDrag(design, 2)
    pointer('pointermove', window, { pointerId, clientX: 100 })
    await frame()
    await release(pointerId, 0)
    expect(harness.requests).toEqual([])

    const releaseBar = timelineElement('Release')
    const down = pointer('pointerdown', releaseBar, {
      pointerId: 60,
      clientX: 10,
    })
    expect(down.defaultPrevented).toBe(false)
    pointer('pointermove', window, { pointerId: 60, clientX: 100 })
    await frame()
    expect(releaseBar.hasAttribute('data-state')).toBe(false)
    pointer('pointerup', window, { pointerId: 60, clientX: 100 })
    await flushPromises()
    expect(harness.requests).toEqual([])
  })

  it('cancels on Escape without emitting or announcing, and leaves focus on the row', async () => {
    const harness = mountForGestures()
    const design = timelineElement('Design')
    const pointerId = await startDrag(design, 2)
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    })
    row('Design').dispatchEvent(escape)
    await flushPromises()
    expect(escape.defaultPrevented).toBe(true)
    expect(design.hasAttribute('data-state')).toBe(false)
    expect(datesText('Design')).toBe('June 1 to June 3, 3 days')
    await release(pointerId, 2)
    expect(harness.requests).toEqual([])
    expect(status()).toBe('')
    expect(document.activeElement).toBe(row('Design'))
    // Without a gesture, Escape is not handled.
    const idle = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    })
    row('Design').dispatchEvent(idle)
    expect(idle.defaultPrevented).toBe(false)
  })

  it.each([
    [
      'pointercancel',
      (id: number) => pointer('pointercancel', window, { pointerId: id }),
    ],
    ['window blur', () => window.dispatchEvent(new Event('blur'))],
    [
      'a second touch',
      () =>
        pointer('pointerdown', document.body, {
          pointerId: 999,
          pointerType: 'touch',
          isPrimary: false,
        }),
    ],
    [
      'lost capture',
      (id: number) => pointer('lostpointercapture', view(), { pointerId: id }),
    ],
  ])('cancels on %s and emits nothing', async (_name, interrupt) => {
    const harness = mountForGestures()
    const design = timelineElement('Design')
    const pointerId = await startDrag(design, 2)
    interrupt(pointerId)
    await flushPromises()
    expect(design.hasAttribute('data-state')).toBe(false)
    await release(pointerId, 2)
    expect(harness.requests).toEqual([])
    expect(status()).toBe('')
  })

  it("keeps the gesture when the pressed bar's touch capture moves to the chart, and cancels on the chart's own loss", async () => {
    const harness = mountForGestures()
    const design = timelineElement('Design')
    nextPointerId += 1
    const pointerId = nextPointerId
    pointer('pointerdown', design, {
      pointerId,
      pointerType: 'touch',
      clientX: 100,
    })
    await new Promise((resolve) => setTimeout(resolve, 520))
    await flushPromises()
    expect(design.getAttribute('data-state')).toBe('previewing')
    // A touch press is implicitly captured by the bar; the view taking capture
    // makes the bar lose it, and that loss bubbles to the view.
    design.dispatchEvent(
      new PointerEvent('lostpointercapture', { pointerId, bubbles: true }),
    )
    await flushPromises()
    expect(design.getAttribute('data-state')).toBe('previewing')
    view().dispatchEvent(new PointerEvent('lostpointercapture', { pointerId }))
    await flushPromises()
    expect(design.hasAttribute('data-state')).toBe(false)
    pointer('pointerup', window, {
      pointerId,
      pointerType: 'touch',
      clientX: 100 + 2 * DAY,
    })
    await flushPromises()
    expect(harness.requests).toEqual([])
  })

  it.each([
    ['ltr', 2, DAY],
    ['rtl', -2, -DAY],
  ] as const)(
    'follows chart scrolling by other means during a gesture, and stops listening after it (%s)',
    async (dir, days, scroll) => {
      const harness = mountForGestures({ dir })
      const removed = vi.spyOn(view(), 'removeEventListener')
      const design = timelineElement('Design')
      const pointerId = await startDrag(design, days)
      expect(datesText('Design')).toBe('June 3 to June 5, 3 days')
      // A wheel or the app scrolls the chart one day later; the pointer is still.
      view().scrollLeft += scroll
      view().dispatchEvent(new Event('scroll'))
      await frame()
      await flushPromises()
      expect(datesText('Design')).toBe('June 4 to June 6, 3 days')
      await release(pointerId, days)
      expect(harness.requests).toEqual([
        {
          taskId: 'design',
          intent: 'move',
          proposed: { kind: 'span', start: june(4), finish: june(6) },
        },
      ])
      expect(removed.mock.calls.map(([type]) => type)).toContain('scroll')
    },
  )

  it.each([
    ['ltr', 2, 'bar', { start: june(5), finish: june(7) }],
    ['rtl', -2, 'bar', { start: june(5), finish: june(7) }],
    ['ltr', 2, 'finish-edge', { start: june(1), finish: june(7) }],
  ] as const)(
    'keeps the bar under a still pointer while the page or an ancestor scrolls sideways (%s, %i days, %s)',
    async (dir, days, part, proposed) => {
      const harness = mountForGestures({ dir })
      const later = dir === 'ltr' ? -DAY : DAY
      const removed = vi.spyOn(window, 'removeEventListener')
      const pointerId = await startDrag(timelineElement('Design', part), days)
      expect(datesText('Design')).toContain('to June 5')
      // The page scrolls the chart one day sideways; the pointer is still.
      gridLeft += later
      document.dispatchEvent(new Event('scroll'))
      await frame()
      await flushPromises()
      expect(datesText('Design')).toContain('to June 6')
      // Scrolled in the same task as the release: no frame has shown it yet.
      gridLeft += later
      await release(pointerId, days)
      expect(harness.requests.map((request) => request.proposed)).toEqual([
        { kind: 'span', ...proposed },
      ])
      expect(removed.mock.calls.map(([type]) => type)).toContain('scroll')
    },
  )

  it('keeps the preview untouched while the pointer moves within one day', async () => {
    mountForGestures()
    const design = timelineElement('Design')
    const pointerId = await startDrag(design, 2)
    expect(datesText('Design')).toBe('June 3 to June 5, 3 days')
    const observer = new MutationObserver(() => undefined)
    observer.observe(view(), {
      subtree: true,
      attributes: true,
      childList: true,
      characterData: true,
    })
    for (const offset of [5, 13, -5, -13, 0]) {
      pointer('pointermove', window, {
        pointerId,
        clientX: 100 + 2 * DAY + offset,
      })
      await frame()
      await flushPromises()
    }
    expect(observer.takeRecords()).toEqual([])
    observer.disconnect()
    expect(design.style.getPropertyValue('--ghost-gantt-offset')).toBe('2')
    await release(pointerId, 2)
  })

  it('cancels and announces when the dates change mid-gesture, naming the gesture', async () => {
    const harness = mountForGestures()
    const pointerId = await startDrag(timelineElement('Design'), 2)
    harness.tasks.value = TASKS.map((task) =>
      task.id === 'design' ? { ...task, schedule: span(2, 4) } : task,
    )
    await flushPromises()
    expect(status()).toBe('Design changed to June 2 to June 4. Move canceled.')
    expect(datesText('Design')).toBe('June 2 to June 4, 3 days')
    await release(pointerId, 2)
    expect(harness.requests).toEqual([])

    const finish = timelineElement('Build').querySelector<HTMLElement>(
      '[data-part="finish-edge"]',
    )
    if (!finish) throw new Error('No finish edge')
    const resizeId = await startDrag(finish, 2)
    harness.tasks.value = harness.tasks.value.map((task) =>
      task.id === 'build' ? { ...task, schedule: span(5, 7) } : task,
    )
    await flushPromises()
    expect(status()).toBe('Build changed to June 5 to June 7. Resize canceled.')
    await release(resizeId, 2)
    expect(harness.requests).toEqual([])
  })

  it('cancels instead of requesting when the app changes the task in its own pointerup handler', async () => {
    // A reactive change to a read field is a change too (spec "Consumer
    // data"); the chart sees it at once, before any update is flushed.
    const tasks = TASKS.map((task) => shallowReactive({ ...task }))
    const harness = mountForGestures({ tasks })
    const pointerId = await startDrag(timelineElement('Design'), 2)
    // Runs on the way up from the chart, before the session's window
    // listener, so no update has been watched when the release is handled.
    view().addEventListener(
      'pointerup',
      () => {
        const design = tasks.find((task) => task.id === 'design')
        if (design) design.schedule = span(2, 4)
      },
      { once: true },
    )
    pointer('pointerup', timelineElement('Design'), {
      pointerId,
      clientX: 100 + 2 * DAY,
    })
    await flushPromises()
    expect(harness.requests).toEqual([])
    expect(status()).toBe('Design changed to June 2 to June 4. Move canceled.')
    expect(datesText('Design')).toBe('June 2 to June 4, 3 days')
    expect(timelineElement('Design').hasAttribute('data-state')).toBe(false)
  })

  it('cancels a resize when the task becomes read-only', async () => {
    const harness = mountForGestures()
    const start = timelineElement('Build').querySelector<HTMLElement>(
      '[data-part="start-edge"]',
    )
    if (!start) throw new Error('No start edge')
    const pointerId = await startDrag(start, -1)
    harness.tasks.value = TASKS.map((task) =>
      task.id === 'build' ? { ...task, editable: false } : task,
    )
    await flushPromises()
    expect(status()).toBe('Resize canceled.')
    await release(pointerId, -1)
    expect(harness.requests).toEqual([])
    expect(document.activeElement).toBe(row('Build'))
  })

  it('keeps the gesture on the same ID across rename, reorder, and insertion', async () => {
    const harness = mountForGestures()
    const pointerId = await startDrag(timelineElement('Design'), 2)
    const renamed = { ...DESIGN, title: 'Design review' }
    const inserted: GanttTask = {
      id: 'qa',
      parentId: 'release',
      title: 'QA',
      schedule: span(8, 8),
    }
    harness.tasks.value = [
      RELEASE,
      inserted,
      BUILD,
      renamed,
      REVIEW,
      LAUNCH,
      DOCS,
    ]
    await flushPromises()
    expect(status()).toBe('')
    expect(timelineElement('Design review').getAttribute('data-state')).toBe(
      'previewing',
    )
    await release(pointerId, 2)
    expect(harness.requests).toEqual([
      {
        taskId: 'design',
        intent: 'move',
        proposed: { kind: 'span', start: june(3), finish: june(5) },
      },
    ])
  })

  it('cancels, announces, and recovers focus when the task is removed', async () => {
    const harness = mountForGestures()
    const pointerId = await startDrag(timelineElement('Design'), 2)
    harness.tasks.value = TASKS.filter((task) => task.id !== 'design')
    await flushPromises()
    expect(status()).toBe('Design is no longer shown.')
    expect(document.activeElement).toBe(row('Build'))
    await release(pointerId, 2)
    expect(harness.requests).toEqual([])
  })

  it('announces removal but leaves focus alone when it already left the chart', async () => {
    const harness = mountForGestures()
    const pointerId = await startDrag(timelineElement('Design'), 2)
    outside().focus()
    harness.tasks.value = TASKS.filter((task) => task.id !== 'design')
    await flushPromises()
    expect(status()).toBe('Design is no longer shown.')
    expect(document.activeElement).toBe(outside())
    await release(pointerId, 2)
    expect(harness.requests).toEqual([])
  })

  it('recovers focus to the empty chart when the last task is removed mid-gesture', async () => {
    const harness = mountForGestures({ tasks: [DESIGN], empty: true })
    const pointerId = await startDrag(timelineElement('Design'), 2)
    harness.tasks.value = []
    await flushPromises()
    expect(status()).toBe('Design is no longer shown.')
    expect(document.activeElement).toBe(treegrid())
    await release(pointerId, 2)
    expect(harness.requests).toEqual([])
  })

  it('cancels when a controlled collapse hides the row and focuses the parent', async () => {
    const harness = mountForGestures({ expanded: ['release'] })
    const pointerId = await startDrag(timelineElement('Design'), 2)
    harness.expanded.value = []
    await flushPromises()
    expect(status()).toBe('Move canceled.')
    expect(document.activeElement).toBe(row('Release'))
    await release(pointerId, 2)
    expect(harness.requests).toEqual([])
  })

  it.each(['month', 'quarter'] as const)(
    'has no gesture targets in the %s scale, and Edit dates still works',
    async (timeScale) => {
      const harness = mountForGestures({ timeScale })
      const bar = timelineElement('Design')
      expect(
        document.querySelector(
          '[data-part="start-edge"], [data-part="finish-edge"]',
        ),
      ).toBeNull()
      expect(bar.style.touchAction).toBe('')
      const pointerId = await startDrag(bar, 3)
      expect(bar.hasAttribute('data-state')).toBe(false)
      await release(pointerId, 3)
      expect(harness.requests).toEqual([])
      await openEditor('Design')
    },
  )

  it('drags in the week scale', async () => {
    const harness = mountForGestures({ timeScale: 'week' })
    const pointerId = await startDrag(timelineElement('Design'), 2)
    await release(pointerId, 2)
    expect(harness.requests).toEqual([
      { taskId: 'design', intent: 'move', proposed: span(3, 5) },
    ])
  })

  it.each(['week', 'month'] as const)(
    'cancels a drag silently when the scale changes to %s',
    async (timeScale) => {
      const harness = mountForGestures({ timeScale: 'day' })
      const pointerId = await startDrag(timelineElement('Design'), 2)
      expect(datesText('Design')).toBe('June 3 to June 5, 3 days')
      harness.timeScale.value = timeScale
      await flushPromises()
      expect(datesText('Design')).toBe('June 1 to June 3, 3 days')
      await release(pointerId, 2)
      expect(harness.requests).toEqual([])
      expect(status()).toBe('')
      expect(document.activeElement).toBe(row('Design'))
    },
  )

  it('opens no editor while a gesture is active', async () => {
    const harness = mountForGestures()
    const pointerId = await startDrag(timelineElement('Design'), 1)
    await press(row('Design'), 'Enter')
    await press(row('Design'), 'F2')
    expect(dialog()).toBeNull()
    await release(pointerId, 1)
    expect(harness.requests).toHaveLength(1)
  })

  it.each([
    ['a window blur', () => window.dispatchEvent(new Event('blur'))],
    [
      'a later hover with no button held',
      () =>
        pointer('pointermove', window, {
          pointerId: 95,
          clientX: 100 + 2 * DAY,
          buttons: 0,
        }),
    ],
  ])('never activates a pending press after %s', async (_name, interrupt) => {
    const harness = mountForGestures()
    const design = timelineElement('Design')
    pointer('pointerdown', design, { pointerId: 95, clientX: 100 })
    interrupt()
    pointer('pointermove', window, { pointerId: 95, clientX: 100 + 2 * DAY })
    await frame()
    await flushPromises()
    expect(design.hasAttribute('data-state')).toBe(false)
    // Nothing is left blocking the next drag or the editor.
    const pointerId = await startDrag(timelineElement('Build'), 1)
    await release(pointerId, 1)
    expect(harness.requests).toHaveLength(1)
    await openEditor('Design')
  })

  it('replaces a pending press whose release was lost', async () => {
    const harness = mountForGestures()
    // The first press's release happened outside the window.
    pointer('pointerdown', timelineElement('Design'), {
      pointerId: 90,
      clientX: 100,
    })
    await openEditor('Design')
    await press(document.activeElement as HTMLElement, 'Escape')
    expect(dialog()).toBeNull()
    const pointerId = await startDrag(timelineElement('Build'), 1)
    await release(pointerId, 1)
    expect(harness.requests).toEqual([
      {
        taskId: 'build',
        intent: 'move',
        proposed: { kind: 'span', start: june(5), finish: june(7) },
      },
    ])
  })

  it('activates a touch gesture after a 500 ms hold and abandons it on an early swipe', async () => {
    const harness = mountForGestures()
    const design = timelineElement('Design')
    // A swipe before the hold scrolls and emits nothing.
    const swipe = pointer('pointerdown', design, {
      pointerId: 80,
      pointerType: 'touch',
      clientX: 100,
      clientY: 10,
    })
    expect(swipe.defaultPrevented).toBe(false)
    pointer('pointermove', window, {
      pointerId: 80,
      pointerType: 'touch',
      clientX: 100,
      clientY: 18,
    })
    await new Promise((resolve) => setTimeout(resolve, 520))
    expect(design.hasAttribute('data-state')).toBe(false)
    pointer('pointerup', window, { pointerId: 80, pointerType: 'touch' })
    await flushPromises()
    expect(harness.requests).toEqual([])

    // Press and hold, then drag the finish edge.
    const finish = design.querySelector<HTMLElement>(
      '[data-part="finish-edge"]',
    )
    if (!finish) throw new Error('No finish edge')
    pointer('pointerdown', finish, {
      pointerId: 81,
      pointerType: 'touch',
      clientX: 100,
      clientY: 10,
    })
    pointer('pointermove', window, {
      pointerId: 81,
      pointerType: 'touch',
      clientX: 103,
      clientY: 12,
    })
    const callout = new Event('contextmenu', {
      bubbles: true,
      cancelable: true,
    })
    finish.dispatchEvent(callout)
    expect(callout.defaultPrevented).toBe(true)
    expect(design.hasAttribute('data-state')).toBe(false)
    await new Promise((resolve) => setTimeout(resolve, 520))
    await flushPromises()
    expect(design.getAttribute('data-state')).toBe('previewing')
    expect(document.activeElement).toBe(row('Design'))
    const scroll = new TouchEvent('touchmove', {
      bubbles: true,
      cancelable: true,
    })
    design.dispatchEvent(scroll)
    expect(scroll.defaultPrevented).toBe(true)
    pointer('pointermove', window, {
      pointerId: 81,
      pointerType: 'touch',
      clientX: 100 + 2 * DAY,
    })
    await frame()
    pointer('pointerup', window, {
      pointerId: 81,
      pointerType: 'touch',
      clientX: 100 + 2 * DAY,
    })
    await flushPromises()
    expect(harness.requests).toEqual([
      {
        taskId: 'design',
        intent: 'change-finish',
        proposed: { kind: 'span', start: june(1), finish: june(5) },
      },
    ])
  })

  describe('drawing the dates of a task without any', () => {
    /* `startDrag` presses 100 px into the timeline: in June 4. */
    const drawn = (start: number, finish: number) => ({
      taskId: 'docs',
      intent: 'schedule',
      proposed: { kind: 'span', start: june(start), finish: june(finish) },
    })
    const emptyLane = (title = 'Docs') => timelineElement(title, 'lane')
    const docsBar = () =>
      lane('Docs').querySelector<HTMLElement>('[data-part="bar"]')

    it('previews the span and emits the request of Edit dates on release', async () => {
      const harness = mountForGestures()
      const pointerId = await startDrag(emptyLane(), 2)
      expect(document.activeElement).toBe(row('Docs'))
      expect(docsBar()?.dataset['state']).toBe('previewing')
      expect(docsBar()?.style.getPropertyValue('--ghost-gantt-offset')).toBe(
        '3',
      )
      expect(docsBar()?.style.getPropertyValue('--ghost-gantt-days')).toBe('3')
      expect(datesText('Docs')).toBe('June 4 to June 6, 3 days')
      await release(pointerId, 2)
      // Without an answer from the app the task still has no dates.
      expect(docsBar()).toBeNull()
      expect(datesText('Docs')).toBe('Not scheduled')
      expect(harness.requests).toEqual([drawn(4, 6)])
      expect(harness.focusAtEmit).toEqual([row('Docs')])

      await openEditor('Docs')
      await typeDate('Start', '2027-06-04')
      await typeDate('Finish', '2027-06-06')
      button('Save').click()
      await flushPromises()
      expect(harness.requests[1]).toEqual(harness.requests[0])
    })

    it.each([
      ['backward', -2, 'ltr', drawn(2, 4)],
      ['past the start of the range', -9, 'ltr', drawn(1, 4)],
      ['past the end of the range', 60, 'ltr', drawn(4, 30)],
      // 100 px from the left is 740 px from the right: June 27.
      ['in RTL', 2, 'rtl', drawn(25, 27)],
    ] as const)(
      'draws %s with the start before the finish',
      async (_name, days, dir, request) => {
        const harness = mountForGestures({ dir })
        const pointerId = await startDrag(emptyLane(), days)
        await release(pointerId, days)
        expect(harness.requests).toEqual([request])
      },
    )

    // The left edge belongs to the last day, not to the day after the range.
    it.each([
      ['stays in its day', 5, drawn(30, 30)],
      ['goes back by two days', 2 * DAY, drawn(28, 30)],
    ])(
      'draws from the last day in RTL when a press on the left edge %s',
      async (_name, moved, request) => {
        const harness = mountForGestures({ dir: 'rtl' })
        pointer('pointerdown', emptyLane(), { pointerId: 98, clientX: 0 })
        pointer('pointermove', window, { pointerId: 98, clientX: moved })
        await frame()
        expect(docsBar()).not.toBeNull()
        pointer('pointerup', window, { pointerId: 98, clientX: moved })
        await flushPromises()
        expect(harness.requests).toEqual([request])
      },
    )

    it('ends without a request when other days come into view', async () => {
      const harness = mountForGestures()
      const pointerId = await startDrag(emptyLane(), 2)
      harness.range.value = { start: june(10), finish: june(30) }
      await nextTick()
      expect(docsBar()).toBeNull()
      expect(datesText('Docs')).toBe('Not scheduled')
      await release(pointerId, 2)
      expect(harness.requests).toEqual([])
    })

    it('goes on when the application passes the same dates in a new range', async () => {
      const harness = mountForGestures()
      const pointerId = await startDrag(emptyLane(), 2)
      harness.range.value = { start: june(1), finish: june(30) }
      await nextTick()
      await release(pointerId, 2)
      expect(harness.requests).toEqual([drawn(4, 6)])
    })

    it('draws one day when the pointer stays in the day of the press', async () => {
      const harness = mountForGestures()
      const pointerId = await startDrag(emptyLane(), 0.3)
      expect(datesText('Docs')).toBe('June 4, 1 day')
      await release(pointerId, 0.3)
      expect(harness.requests).toEqual([drawn(4, 4)])
    })

    it('does nothing on a click', async () => {
      const harness = mountForGestures()
      pointer('pointerdown', emptyLane(), { pointerId: 90, clientX: 100 })
      pointer('pointermove', window, { pointerId: 90, clientX: 103 })
      pointer('pointerup', window, { pointerId: 90, clientX: 103 })
      await flushPromises()
      expect(harness.requests).toEqual([])
      expect(docsBar()).toBeNull()
    })

    it.each([
      ['a read-only task', { ...DOCS, editable: false }, 'day'],
      ['a scale with narrow days', DOCS, 'month'],
      ['a task with dates', { ...DOCS, schedule: span(20, 21) }, 'day'],
    ] as const)(
      'has nothing to draw on for %s',
      async (_name, docs, timeScale) => {
        const harness = mountForGestures({
          tasks: [...TASKS.slice(0, -1), docs],
          timeScale,
        })
        expect(emptyLane().hasAttribute('style')).toBe(false)
        const pointerId = await startDrag(emptyLane(), 2)
        await release(pointerId, 2)
        expect(harness.requests).toEqual([])
      },
    )

    it('is drawn in the week scale, and only an empty row blocks scrolling', async () => {
      const harness = mountForGestures({ timeScale: 'week' })
      expect(emptyLane().style.userSelect).toBe('none')
      expect(emptyLane('Design').hasAttribute('style')).toBe(false)
      const pointerId = await startDrag(emptyLane(), 1)
      await release(pointerId, 1)
      expect(harness.requests).toEqual([drawn(4, 5)])
    })

    it('leaves the task without dates on Escape', async () => {
      const harness = mountForGestures()
      const pointerId = await startDrag(emptyLane(), 2)
      await press(row('Docs'), 'Escape')
      expect(docsBar()).toBeNull()
      expect(datesText('Docs')).toBe('Not scheduled')
      await release(pointerId, 2)
      expect(harness.requests).toEqual([])
      expect(status()).toBe('')
    })

    it('cancels like a move when the task gets dates or is removed', async () => {
      const harness = mountForGestures()
      let pointerId = await startDrag(emptyLane(), 2)
      harness.tasks.value = [
        ...TASKS.slice(0, -1),
        { ...DOCS, schedule: span(20, 21) },
      ]
      await flushPromises()
      expect(status()).toBe(
        'Docs changed to June 20 to June 21. Move canceled.',
      )
      expect(docsBar()?.hasAttribute('data-state')).toBe(false)
      await release(pointerId, 2)

      harness.tasks.value = TASKS
      await flushPromises()
      pointerId = await startDrag(emptyLane(), 2)
      harness.tasks.value = TASKS.slice(0, -1)
      await flushPromises()
      expect(status()).toBe('Docs is no longer shown.')
      await release(pointerId, 2)
      expect(harness.requests).toEqual([])
    })

    it('draws after a touch hold, and not on a swipe', async () => {
      const harness = mountForGestures()
      vi.useFakeTimers()
      try {
        const touch = { pointerId: 95, pointerType: 'touch' }
        pointer('pointerdown', emptyLane(), { ...touch, clientX: 100 })
        pointer('pointermove', window, { ...touch, clientX: 100, clientY: 20 })
        vi.advanceTimersByTime(600)
        expect(docsBar()).toBeNull()

        touch.pointerId = 96
        const down = pointer('pointerdown', emptyLane(), {
          ...touch,
          clientX: 100,
        })
        expect(down.defaultPrevented).toBe(false)
        vi.advanceTimersByTime(500)
        await nextTick()
        expect(datesText('Docs')).toBe('June 4, 1 day')
        pointer('pointerup', window, { ...touch, clientX: 100 + DAY })
      } finally {
        vi.useRealTimers()
      }
      await flushPromises()
      expect(harness.requests).toEqual([drawn(4, 5)])
    })
  })

  describe('drawing links', () => {
    const ROW = 40
    /* Rows are ROW pixels high from the top of the page, in display order. */
    function mountWithLinks(options: Parameters<typeof mountGantt>[0] = {}) {
      const links: GanttDependencyDraft[] = []
      const harness = mountForGestures({
        ...options,
        attrs: {
          startDependency: (link: GanttDependencyDraft) => links.push(link),
          ...options.attrs,
        },
      })
      // On top of the layout of the timeline, which has no rows.
      const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      const measure = spy.getMockImplementation()
      spy.mockImplementation(function (this: HTMLElement) {
        const index = Math.max(rows().indexOf(this), lanes().indexOf(this))
        const box = measure?.call(this) ?? new DOMRect()
        return index === -1
          ? box
          : new DOMRect(box.left, index * ROW, box.width, ROW)
      })
      Object.assign(document, {
        elementsFromPoint: (_x: number, y: number) => {
          const hit = rows()[Math.floor(y / ROW)]
          return hit ? [hit.firstElementChild, hit] : []
        },
      })
      return { ...harness, links }
    }
    afterEach(() => {
      Reflect.deleteProperty(document, 'elementsFromPoint')
    })

    const handles = (title: string) =>
      [
        ...lane(title).querySelectorAll<HTMLElement>(
          '[data-part="link-start"], [data-part="link-finish"]',
        ),
      ].map((element) => element.dataset['part'])
    /* A place in June: the middle of the day, and of a task's row. */
    const at = (title: string, day: number) => ({
      clientX: (day - 0.5) * DAY,
      clientY: (rows().indexOf(row(title)) + 0.5) * ROW,
    })
    const targets = () =>
      rows().flatMap((element) =>
        element.dataset['linkTarget'] === undefined
          ? []
          : [
              [
                element.querySelector('[role="rowheader"]')?.textContent.trim(),
                element.dataset['linkTarget'],
              ],
            ],
      )
    const line = () =>
      document.querySelector<HTMLElement>('[data-part="link-preview"]')

    async function drag(
      title: string,
      edge: 'start' | 'finish',
      to: PointerEventInit,
    ): Promise<number> {
      nextPointerId += 1
      const pointerId = nextPointerId
      const from = at(title, 15)
      pointer('pointerdown', timelineElement(title, `link-${edge}`), {
        pointerId,
        ...from,
      })
      pointer('pointermove', window, { pointerId, ...to })
      await frame()
      await flushPromises()
      return pointerId
    }
    async function drop(pointerId: number, to: PointerEventInit) {
      pointer('pointerup', window, { pointerId, ...to })
      await flushPromises()
    }

    it('has handles only with the prop, on each end that is in view', () => {
      mountForGestures()
      expect(document.querySelector('[data-part^="link-"]')).toBeNull()
      mounted?.unmount()
      const clipped: GanttTask = {
        id: 'clipped',
        title: 'Clipped',
        schedule: {
          kind: 'span',
          start: june(1).add({ days: -4 }),
          finish: june(2),
        },
      }
      const outsideRange: GanttTask = {
        id: 'later',
        title: 'Later',
        schedule: { kind: 'milestone', date: june(30).add({ days: 1 }) },
      }
      mountWithLinks({ tasks: [...TASKS, clipped, outsideRange] })
      // Also from a read-only task: a link moves no dates.
      expect(handles('Release')).toEqual(['link-start', 'link-finish'])
      expect(handles('Design')).toEqual(['link-start', 'link-finish'])
      expect(handles('Launch')).toEqual(['link-start', 'link-finish'])
      expect(handles('Clipped')).toEqual(['link-finish'])
      expect(handles('Later')).toEqual([])
      expect(handles('Docs')).toEqual([])
    })

    it('goes on when the application passes the same dates in a new range', async () => {
      const range = shallowRef({ start: june(1), finish: june(30) })
      const links: GanttDependencyDraft[] = []
      mountWithLinks()
      mounted?.unmount()
      mounted = mount(
        () =>
          h(GhostGantt, {
            tasks: TASKS,
            range: range.value,
            startDependency: (link: GanttDependencyDraft) => links.push(link),
            'aria-label': 'Release plan',
          }),
        { attachTo: document.body },
      )
      await drag('Design', 'finish', at('Build', 4))
      range.value = { ...range.value }
      await flushPromises()
      expect(line()).not.toBeNull()
      range.value = { start: june(1), finish: june(29) }
      await flushPromises()
      expect(line()).toBeNull()
      expect(links).toEqual([])
    })

    it.each(['week', 'month', 'quarter'] as const)(
      'has handles in the %s scale',
      (timeScale) => {
        mountWithLinks({ timeScale })
        expect(handles('Build')).toEqual(['link-start', 'link-finish'])
      },
    )

    // Build is June 4 to 6: June 4 is nearer to its start, and June 6 to its finish.
    it.each([
      ['finish', 4, 'finish-to-start'],
      ['finish', 6, 'finish-to-finish'],
      ['start', 4, 'start-to-start'],
      ['start', 6, 'start-to-finish'],
    ] as const)(
      'draws from the %s to June %i as %s',
      async (edge, day, type) => {
        const { links, requests } = mountWithLinks()
        const to = at('Build', day)
        const pointerId = await drag('Design', edge, to)
        expect(document.activeElement).toBe(row('Design'))
        expect(targets()).toEqual([['Build', type.split('-to-')[1]]])
        await drop(pointerId, to)
        expect(links).toEqual([
          { predecessorId: 'design', successorId: 'build', type },
        ])
        expect(requests).toEqual([])
        expect(targets()).toEqual([])
        expect(line()).toBeNull()
        expect(status()).toBe('')
        expect(document.activeElement).toBe(row('Design'))
      },
    )

    it('mirrors the ends in RTL', async () => {
      const { links } = mountWithLinks({ dir: 'rtl' })
      const place = at('Build', 4)
      const to = { ...place, clientX: 30 * DAY - place.clientX }
      await drop(await drag('Design', 'finish', to), to)
      expect(links[0]?.type).toBe('finish-to-start')
    })

    it('joins a milestone at its start, wherever the pointer is', async () => {
      const { links } = mountWithLinks()
      for (const day of [3, 20]) {
        const to = at('Launch', day)
        await drop(await drag('Build', 'finish', to), to)
      }
      expect(links.map(({ type }) => type)).toEqual([
        'finish-to-start',
        'finish-to-start',
      ])
    })

    it('draws a line from the handle to the pointer and keeps it on the chart', async () => {
      mountWithLinks()
      const read = (name: string) =>
        Number(line()?.style.getPropertyValue(`--ghost-gantt-${name}`))
      const pointerId = await drag('Design', 'finish', at('Launch', 12))
      expect([read('from-day'), read('from-row')]).toEqual([3, 1])
      expect([read('to-day'), read('to-row')]).toEqual([11.5, 4])
      pointer('pointermove', window, {
        pointerId,
        clientX: 9000,
        clientY: 9000,
      })
      await frame()
      await flushPromises()
      // The end of June, and the end of the last row.
      expect([read('to-day'), read('to-row')]).toEqual([30, 5.5])
    })

    it.each([
      ['its own row', 'Design'],
      ['a task without dates', 'Docs'],
    ])('does nothing on %s', async (_name, title) => {
      const { links } = mountWithLinks()
      const to = at(title, 20)
      const pointerId = await drag('Design', 'finish', to)
      expect(line()).not.toBeNull()
      expect(targets()).toEqual([])
      await drop(pointerId, to)
      expect(links).toEqual([])
      expect(status()).toBe('')
    })

    it('does nothing beside the rows, or on a click', async () => {
      const { links } = mountWithLinks()
      const to = { clientX: 300, clientY: 5000 }
      await drop(await drag('Design', 'finish', to), to)
      pointer('pointerdown', timelineElement('Build', 'link-start'), {
        pointerId: 97,
        ...at('Build', 3),
      })
      await drop(97, at('Build', 3))
      expect(links).toEqual([])
      expect(document.activeElement).toBe(row('Build'))
    })

    it('leaves nothing behind on Escape', async () => {
      const { links } = mountWithLinks()
      const to = at('Build', 4)
      const pointerId = await drag('Design', 'finish', to)
      await press(row('Design'), 'Escape')
      expect(line()).toBeNull()
      expect(targets()).toEqual([])
      await drop(pointerId, to)
      expect(links).toEqual([])
    })

    const without = (id: string) => TASKS.filter((task) => task.id !== id)
    const undated = (id: string) =>
      TASKS.map((task) =>
        task.id === id
          ? { ...task, schedule: { kind: 'unscheduled' as const } }
          : task,
      )
    it.each([
      ['the pressed task is removed', without('design')],
      ['the target is removed', without('build')],
      ['the pressed task loses its dates', undated('design')],
      ['the target loses its dates', undated('build')],
    ])('ends when %s', async (_name, tasks) => {
      const harness = mountWithLinks()
      const pointerId = await drag('Design', 'finish', at('Build', 4))
      outside().focus()
      harness.tasks.value = tasks
      await flushPromises()
      expect(line()).toBeNull()
      expect(targets()).toEqual([])
      expect(status()).toBe('')
      await drop(pointerId, at('Launch', 9))
      expect(harness.links).toEqual([])
    })

    it('ends when a row is hidden, or the scale or range changes', async () => {
      const harness = mountWithLinks({
        expanded: ['release'],
        timeScale: 'day',
      })
      const to = at('Build', 4)
      await drag('Design', 'finish', to)
      harness.expanded.value = []
      await flushPromises()
      expect(line()).toBeNull()

      harness.expanded.value = ['release']
      await flushPromises()
      await drag('Design', 'finish', to)
      expect(line()).not.toBeNull()
      harness.timeScale.value = 'week'
      await flushPromises()
      expect(line()).toBeNull()
      expect(harness.links).toEqual([])
      expect(status()).toBe('')
    })

    it('goes on when other things change', async () => {
      const harness = mountWithLinks()
      const pointerId = await drag('Design', 'finish', at('Build', 4))
      harness.tasks.value = TASKS.filter((task) => task.id !== 'review').map(
        (task) =>
          task.id === 'design'
            ? {
                ...task,
                title: 'Design work',
                schedule: span(1, 5),
                editable: false,
              }
            : { ...task },
      )
      await flushPromises()
      expect(line()?.style.getPropertyValue('--ghost-gantt-from-day')).toBe('5')
      // The end that the pointer moved stays with the line.
      expect(line()?.style.getPropertyValue('--ghost-gantt-to-day')).toBe('3.5')
      await drop(pointerId, at('Launch', 9))
      expect(harness.links).toEqual([
        {
          predecessorId: 'design',
          successorId: 'launch',
          type: 'finish-to-start',
        },
      ])
    })

    it('opens no editor and starts no other gesture meanwhile', async () => {
      const harness = mountWithLinks()
      const to = at('Build', 4)
      const pointerId = await drag('Design', 'finish', to)
      await press(row('Design'), 'Enter')
      expect(dialog()).toBeNull()
      pointer('pointerdown', timelineElement('Build'), {
        pointerId: 98,
        clientX: 100,
      })
      await drop(pointerId, to)
      expect(harness.links).toHaveLength(1)
      expect(harness.requests).toEqual([])
    })
  })

  it('removes its listeners when the chart unmounts mid-gesture', async () => {
    const harness = mountForGestures()
    const removed = vi.spyOn(window, 'removeEventListener')
    const removedFromView = vi.spyOn(view(), 'removeEventListener')
    const pointerId = await startDrag(timelineElement('Design'), 2)
    harness.wrapper.unmount()
    mounted = undefined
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
    const viewTypes = new Set(removedFromView.mock.calls.map(([type]) => type))
    for (const type of ['scroll', 'lostpointercapture']) {
      expect(viewTypes.has(type)).toBe(true)
    }
    await release(pointerId, 2)
    expect(harness.requests).toEqual([])
  })
})

describe('GhostGantt timeScale', () => {
  const labels = (hook: 'data-gantt-month' | 'data-gantt-day') =>
    [...document.querySelectorAll<HTMLElement>(`[${hook}]`)].map((element) => [
      element.textContent.trim(),
      element.style.getPropertyValue('--ghost-gantt-offset'),
      element.style.getPropertyValue('--ghost-gantt-days'),
    ])
  const lines = () =>
    [
      ...document.querySelectorAll<HTMLElement>(
        '[data-part="grid"] > [data-part="unit-line"]',
      ),
    ].map((element) => element.style.getPropertyValue('--ghost-gantt-offset'))
  const scaleOf = () =>
    document.querySelector<HTMLElement>('[data-ghost-gantt]')?.dataset[
      'timeScale'
    ]

  it('counts days by default, without an element for each line', () => {
    mountGantt()
    expect(scaleOf()).toBe('day')
    expect(labels('data-gantt-month')).toEqual([['June 2027', '0', '30']])
    expect(labels('data-gantt-day')).toHaveLength(30)
    expect(lines()).toEqual([])
  })

  it('counts weeks and draws a line for each', () => {
    mountGantt({ timeScale: 'week' })
    expect(scaleOf()).toBe('week')
    expect(labels('data-gantt-month')).toEqual([['June 2027', '0', '30']])
    expect(labels('data-gantt-day')).toEqual([
      ['1', '0', '5'],
      ['6', '5', '7'],
      ['13', '12', '7'],
      ['20', '19', '7'],
      ['27', '26', '4'],
    ])
    expect(lines()).toEqual(['0', '5', '12', '19', '26'])
  })

  it('names quarters through messages and keeps dates, text and bars in days', () => {
    const harness = mountGantt({ timeScale: 'quarter' })
    expect(labels('data-gantt-month')).toEqual([['2027', '0', '30']])
    expect(labels('data-gantt-day')).toEqual([['Q2', '0', '30']])
    const bar = lane('Build').querySelector<HTMLElement>('[data-part="bar"]')
    expect(bar?.style.getPropertyValue('--ghost-gantt-offset')).toBe('3')
    expect(bar?.style.getPropertyValue('--ghost-gantt-days')).toBe('3')
    expect(row('Build').textContent).toContain('June 4 to June 6, 3 days')
    harness.wrapper.unmount()
    mountGantt({
      timeScale: 'quarter',
      messages: { quarter: (value) => `Quarter ${String(value)}` },
    })
    expect(labels('data-gantt-day')[0]?.[0]).toBe('Quarter 2')
  })

  it('keeps focus, selection, expansion and an open draft, and announces nothing', async () => {
    const harness = mountGantt({ selected: ['design'] })
    await openEditor('Build')
    await typeDate('Finish', '2027-06-09')
    harness.timeScale.value = 'month'
    await flushPromises()
    expect(field('Finish').value).toBe('2027-06-09')
    expect(harness.selected.value).toEqual(['design'])
    expect(titles()).toHaveLength(6)
    button('Save').click()
    await flushPromises()
    expect(harness.requests).toHaveLength(1)
    expect(document.activeElement).toBe(row('Build'))
    harness.timeScale.value = 'week'
    await flushPromises()
    expect(document.activeElement).toBe(row('Build'))
    expect(status()).toBe('')
  })
})

describe('GhostGantt messages and diagnostics', () => {
  it('uses every rendered message override', async () => {
    const messages: Partial<GanttMessages> = {
      columnTask: 'Tâche',
      columnDates: 'Dates prévues',
      columnDependencies: 'Dépendances',
      editDates: (task) => `Modifier : ${task.title}`,
      editDatesButton: (task) => `Modifier ${task.title}`,
      editDatesButtonLabel: 'Modifier',
      fieldStart: 'Début',
      fieldFinish: 'Fin',
      fieldDate: 'Jour',
      save: 'Enregistrer',
      cancel: 'Annuler',
      dateRequired: () => 'Date requise.',
      finishBeforeStart: 'Fin avant début.',
      dates: () => 'dates',
      dependencyAfter: () => 'après',
      dependencyBefore: () => 'avant',
      noLongerShown: (title) => `${title} masqué.`,
    }
    const harness = mountGantt({ messages })
    expect(document.body.textContent).toContain('Dates prévues')
    expect(document.body.textContent).toContain('Dépendances')
    expect(row('Build').textContent).toContain('après')
    expect(row('Build').textContent).toContain('avant')
    const edit = row('Build').querySelector('[data-part="edit-button"]')
    expect(edit?.textContent.trim()).toBe('Modifier')
    expect(edit?.getAttribute('aria-label')).toBe('Modifier Build')
    await openEditor('Build')
    expect(dialog()?.textContent).toContain('Modifier : Build')
    await typeDate('Fin', '')
    button('Enregistrer').click()
    await flushPromises()
    expect(dialog()?.textContent).toContain('Date requise.')
    button('Annuler').click()
    await flushPromises()
    await focusRow('Build')
    harness.tasks.value = TASKS.filter((task) => task.id !== 'build')
    await flushPromises()
    expect(status()).toBe('Build masqué.')
  })

  it('keeps an editDatesButton-only override as the Edit dates accessible name', () => {
    // Apps written before editDatesButtonLabel existed override only the
    // name; it still names the button, beside the default short label.
    mountGantt({
      messages: {
        editDatesButton: (task) => `Edit dates for ${task.title} task`,
      },
    })
    const edit = row('Design').querySelector('[data-part="edit-button"]')
    expect(edit?.textContent.trim()).toBe('Edit dates')
    expect(edit?.getAttribute('aria-label')).toBe('Edit dates for Design task')
  })

  it('shows a link of any type, and leaves out an unknown one with a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountGantt({
      attrs: {
        dependencies: [
          {
            ...link('ss', 'design', 'build'),
            type: 'start-to-start',
            lagDays: 2,
          },
          { ...link('half', 'build', 'review'), lagDays: 0.5 },
          JSON.parse(
            '{"id":"odd","type":"blocks","predecessorId":"review","successorId":"launch"}',
          ) as GanttDependency,
        ],
      },
    })
    const connectors = document.querySelectorAll('[data-part="connector"]')
    expect(
      [...connectors].map((element) => element.getAttribute('data-type')),
    ).toEqual(['start-to-start', 'finish-to-start'])
    const text = (title: string) =>
      row(title).querySelector('[data-part="dependencies"]')?.textContent.trim()
    expect(text('Design')).toBe(
      'Before Build starts (start-to-start, 2 days lag)',
    )
    expect(text('Build')).toBe(
      'After Design starts (start-to-start, 2 days lag) Before Review starts (finish-to-start)',
    )
    expect(text('Launch')).toBe('')
    harness.tasks.value = [...TASKS]
    const messages = warn.mock.calls.map((call) => String(call[0]))
    expect(messages).toEqual([
      expect.stringMatching(/GHOST079.*"odd" has the type "blocks"/),
      expect.stringMatching(/GHOST080.*"half" has lagDays 0.5/),
    ])
  })

  it('warns once for a missing name, bad data, and a missing empty slot', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const tasks: GanttTask[] = [
      DESIGN,
      { ...DESIGN },
      { id: 'loop', parentId: 'loop', title: 'Loop', schedule: span(1, 1) },
      { id: 'bad', title: 'Bad', schedule: span(5, 1) },
    ]
    mountGantt({ tasks, attrs: { 'aria-label': undefined } })
    const codes = warn.mock.calls.map(
      (call) => /GHOST\d+/.exec(String(call[0]))?.[0],
    )
    expect(codes).toEqual(
      expect.arrayContaining(['GHOST045', 'GHOST046', 'GHOST047', 'GHOST048']),
    )
    mounted?.unmount()
    warn.mockClear()
    mountGantt({ tasks: [] })
    expect(warn.mock.calls.map((call) => String(call[0]))).toEqual([
      expect.stringContaining('GHOST050'),
    ])
  })
})

describe('GhostGantt working days, progress and baseline', () => {
  /** Weekends and the holiday on June 7, 2027, as in the specification's trace. */
  const isNonWorkingDay = (date: CalendarDate) =>
    isWeekend(date, 'en-US') || date.compare(june(7)) === 0
  const PLAN: readonly GanttTask[] = TASKS.map((task) =>
    task.id === 'design'
      ? { ...task, progress: 40 }
      : task.id === 'build'
        ? { ...task, baseline: span(3, 4) }
        : task,
  )
  const descriptionOf = (title: string) =>
    (row(title).getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent.trim())
      .join(' ')
  const part = (title: string, name: string) =>
    [row(title), lane(title)]
      .map((side) => side.querySelector<HTMLElement>(`[data-part="${name}"]`))
      .find((element) => element !== null) ?? null
  const layout = (element: HTMLElement | null) =>
    ['--ghost-gantt-offset', '--ghost-gantt-days'].map((name) =>
      element?.style.getPropertyValue(name),
    )
  const shading = () =>
    [
      ...document.querySelectorAll<HTMLElement>('[data-part="non-working"]'),
    ].map(layout)

  it('describes a row by its working days, progress and baseline first', () => {
    mountGantt({ tasks: PLAN, attrs: { isNonWorkingDay } })
    expect(descriptionOf('Design')).toBe(
      '3 working days. 40% complete. Before Build starts (finish-to-start)',
    )
    expect(descriptionOf('Build')).toBe(
      '1 working day. Baseline June 3 to June 4, 2 days. After Design finishes (finish-to-start) Before Review starts (finish-to-start)',
    )
    // Not part of the name, and nothing for a task that has none of them.
    const nameIds = row('Build').getAttribute('aria-labelledby') ?? ''
    expect(nameIds).not.toContain('details')
    expect(part('Docs', 'details')).toBeNull()
    expect(row('Docs').getAttribute('aria-describedby')).not.toContain(
      'details',
    )
  })

  it('does not ask an own taskDetails about a task that has none of them', () => {
    const taskDetails = vi.fn(() => 'Own details.')
    mountGantt({ tasks: PLAN, attrs: { messages: { taskDetails } } })
    expect(part('Build', 'details')?.textContent.trim()).toBe('Own details.')
    expect(part('Docs', 'details')).toBeNull()
  })

  it('draws the progress in the bar and the baseline beside it, neither as a target', () => {
    mountGantt({ tasks: PLAN })
    const progress = part('Design', 'progress')
    expect(progress?.parentElement?.dataset['part']).toBe('bar')
    expect(
      Number(progress?.style.getPropertyValue('--ghost-gantt-progress')),
    ).toBeCloseTo(0.4)
    const baseline = part('Build', 'baseline')
    expect(baseline?.parentElement?.dataset['part']).toBe('lane')
    expect(baseline?.dataset['kind']).toBe('span')
    expect(layout(baseline)).toEqual(['2', '2'])
    for (const element of [progress, baseline]) {
      expect(element?.closest('[aria-hidden="true"]')).not.toBeNull()
      expect(element?.style.pointerEvents).toBe('none')
    }
    expect(part('Design', 'baseline')).toBeNull()
    expect(part('Build', 'progress')).toBeNull()
  })

  it('draws a baseline for a task without dates, and progress only for a span', () => {
    mountGantt({
      tasks: TASKS.map((task) => ({
        ...task,
        progress: 50,
        baseline: { kind: 'milestone', date: june(9) } as const,
      })),
    })
    expect(layout(part('Docs', 'baseline'))).toEqual(['8', ''])
    expect(part('Docs', 'baseline')?.dataset['kind']).toBe('milestone')
    expect(part('Docs', 'bar')).toBeNull()
    expect(part('Launch', 'milestone')).not.toBeNull()
    expect(part('Launch', 'progress')).toBeNull()
    expect(descriptionOf('Docs')).toContain('50% complete. Baseline June 9.')
  })

  it('shades the days that are not worked, by days and by weeks only', async () => {
    const harness = mountGantt({ attrs: { isNonWorkingDay } })
    expect(shading().slice(0, 2)).toEqual([
      ['4', '3'],
      ['11', '2'],
    ])
    harness.timeScale.value = 'week'
    await nextTick()
    expect(shading()).toHaveLength(4)
    for (const scale of ['month', 'quarter'] as const) {
      harness.timeScale.value = scale
      await nextTick()
      expect(shading()).toEqual([])
      expect(descriptionOf('Build')).toContain('1 working day.')
    }
  })

  it('asks for each date once, and again when holidays load later', async () => {
    const holidays = shallowRef<readonly string[]>([])
    const ask = vi.fn(
      (date: CalendarDate) =>
        isWeekend(date, 'en-US') || holidays.value.includes(date.toString()),
    )
    const harness = mountGantt({ attrs: { isNonWorkingDay: ask } })
    expect(ask).toHaveBeenCalledTimes(30)
    expect(descriptionOf('Review')).toContain('1 working day.')

    // Neither a scale nor an error asks again.
    harness.timeScale.value = 'week'
    harness.taskErrors.value = [{ taskId: 'build', message: 'No.' }]
    await nextTick()
    expect(ask).toHaveBeenCalledTimes(30)

    holidays.value = ['2027-06-07']
    await nextTick()
    expect(ask).toHaveBeenCalledTimes(60)
    expect(descriptionOf('Review')).toContain('0 working days.')
  })

  it('warns once for a question that throws, a bad progress and a bad baseline', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountGantt({
      tasks: [
        { ...DESIGN, progress: Number.NaN },
        { ...BUILD, baseline: span(4, 3) },
      ],
      attrs: {
        isNonWorkingDay: () => {
          throw new Error('No calendar')
        },
      },
    })
    harness.tasks.value = [...harness.tasks.value]
    await nextTick()
    const messages = warn.mock.calls
      .map((call) => String(call[0]))
      .filter((message) => /GHOST08[1-3]/.test(message))
    expect(messages.sort()).toEqual([
      expect.stringMatching(/GHOST081.*No calendar/),
      expect.stringMatching(/GHOST082.*"design" has the progress NaN/),
      expect.stringMatching(/GHOST083.*"build"/),
    ])
    expect(shading()).toEqual([])
    expect(descriptionOf('Design')).toContain('3 working days.')
    expect(descriptionOf('Design')).not.toContain('complete')
  })

  it('replaces the details text, and leaves the element out for an empty one', () => {
    mountGantt({
      tasks: PLAN,
      messages: {
        taskDetails: ({ progress }) =>
          progress === undefined ? '' : `Done: ${String(progress)}`,
      },
    })
    expect(part('Design', 'details')?.textContent).toBe('Done: 40')
    expect(part('Build', 'details')).toBeNull()
  })
})

describe('GhostGantt portalTo', () => {
  const parts = () => ({
    overlay: must('[data-ghost-gantt-editor-overlay]'),
    dialog: must('[data-ghost-gantt-editor]'),
    calendar: must('[role="grid"]'),
  })
  const must = (selector: string) => {
    const element = document.querySelector<HTMLElement>(selector)
    if (!element) throw new Error(`No ${selector}`)
    return element
  }
  async function openCalendar() {
    await openEditor('Design')
    must('[data-gantt-field="start"] button').click()
    await flushPromises()
  }

  it('opens the editor, its overlay and its calendars in the target', async () => {
    const target = document.createElement('section')
    document.body.append(target)
    mountGantt({ attrs: { portalTo: target } })
    await openCalendar()
    for (const [name, element] of Object.entries(parts())) {
      expect(target.contains(element), name).toBe(true)
    }
    // The dialog behaves as before: Escape closes the calendar, then the
    // editor, and focus returns to the row.
    await press(document.activeElement as HTMLElement, 'Escape')
    expect(dialog()).not.toBeNull()
    await press(document.activeElement as HTMLElement, 'Escape')
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(row('Design'))
  })

  it('uses the target of the nearest provider', async () => {
    const target = document.createElement('section')
    document.body.append(target)
    mountGantt({ provided: { portalTo: target } })
    await openCalendar()
    for (const [name, element] of Object.entries(parts())) {
      expect(target.contains(element), name).toBe(true)
    }
  })

  it('uses the body without a target', async () => {
    mountGantt()
    await openCalendar()
    const { overlay, dialog: content } = parts()
    expect(overlay.parentElement).toBe(document.body)
    expect(content.parentElement).toBe(document.body)
  })
})

describe('GhostGantt defaultSelected', () => {
  function mountUncontrolled(
    defaultSelected: readonly string[],
    selectionMode: 'single' | 'multiple' = 'single',
  ) {
    const updates: string[][] = []
    const harness = mountGantt({
      selectionMode,
      attrs: {
        selected: undefined,
        defaultSelected,
        'onUpdate:selected': (next: string[]) => updates.push(next),
      },
    })
    return { harness, updates }
  }
  const selectedTitles = () =>
    rows()
      .filter((element) => element.getAttribute('aria-selected') === 'true')
      .map((element) =>
        element.querySelector('[role="rowheader"]')?.textContent.trim(),
      )

  it('starts with the given rows and keeps the selection itself', async () => {
    const { updates } = mountUncontrolled(['design'])
    expect(selectedTitles()).toEqual(['Design'])
    await focusRow('Build')
    await press(row('Build'), ' ')
    expect(selectedTitles()).toEqual(['Build'])
    expect(row('Build').hasAttribute('data-selected')).toBe(true)
    expect(updates).toEqual([['build']])
    // Selecting the selected row again changes nothing.
    await press(row('Build'), ' ')
    expect(updates).toEqual([['build']])
  })

  it('turns selection on with an empty array', async () => {
    const { updates } = mountUncontrolled([], 'multiple')
    expect(treegrid()?.getAttribute('aria-multiselectable')).toBe('true')
    expect(row('Design').getAttribute('aria-selected')).toBe('false')
    await focusRow('Design')
    await press(row('Design'), ' ')
    await press(row('Design'), 'ArrowDown')
    await press(row('Build'), ' ')
    expect(selectedTitles()).toEqual(['Design', 'Build'])
    expect(updates).toEqual([['design'], ['design', 'build']])
  })

  it('has no effect while selected is bound', async () => {
    const harness = mountGantt({
      selected: ['design'],
      attrs: { defaultSelected: ['build'] },
    })
    expect(selectedTitles()).toEqual(['Design'])
    harness.selected.value = ['review']
    await flushPromises()
    expect(selectedTitles()).toEqual(['Review'])
  })

  it('keeps the ID of a removed task', async () => {
    const { harness, updates } = mountUncontrolled(['design'], 'multiple')
    harness.tasks.value = TASKS.filter((task) => task.id !== 'design')
    await flushPromises()
    expect(updates).toEqual([])
    await focusRow('Build')
    await press(row('Build'), ' ')
    expect(updates).toEqual([['design', 'build']])
    harness.tasks.value = TASKS
    await flushPromises()
    expect(selectedTitles()).toEqual(['Design', 'Build'])
  })
})

describe('GhostGantt taskAttrs', () => {
  it('puts a class and data attributes on each row', async () => {
    const critical = reactive(new Set(['build']))
    mountGantt({
      attrs: {
        taskAttrs: (task: GanttTask) =>
          critical.has(task.id)
            ? {
                class: ['critical', 'late'],
                'data-slack': 0,
                'data-risk': true,
              }
            : undefined,
      },
    })
    expect(row('Build').className).toBe('critical late')
    expect(row('Build').dataset).toMatchObject({ slack: '0', risk: '' })
    expect(row('Design').hasAttribute('class')).toBe(false)
    expect(row('Design').hasAttribute('data-slack')).toBe(false)
    critical.add('design')
    await nextTick()
    expect(row('Design').dataset['slack']).toBe('0')
  })

  it('drops every protected name with one warning each and keeps its own values', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const markup = () => treegrid()?.outerHTML.replace(/v-\d+(-\d+)*/g, '')
    mountGantt({ selected: ['design'] })
    const expected = markup()
    mounted?.unmount()
    const onClick = vi.fn()
    const attributes: Record<string, unknown> = {
      id: 'mine',
      role: 'button',
      tabindex: 5,
      style: 'color: red',
      'aria-label': 'Mine',
      onClick,
      'data-part': 'mine',
      'data-level': 9,
      'data-kind': 'mine',
      'data-expanded': true,
      'data-selected': true,
      'data-editable': true,
      'data-invalid': true,
      'data-state': 'previewing',
      'data-clipped-start': true,
      'data-clipped-finish': true,
      'data-dangling': true,
      'data-ghost-gantt': true,
      'data-gantt-day': true,
      'data-Selected': true,
    }
    mountGantt({
      selected: ['design'],
      attrs: { taskAttrs: () => attributes },
    })
    expect(markup()).toBe(expected)
    row('Design').click()
    expect(onClick).not.toHaveBeenCalled()
    expect(
      warn.mock.calls.map(
        ([message]) =>
          /GHOST077.*returned "([^"]+)"/.exec(String(message))?.[1],
      ),
    ).toEqual(Object.keys(attributes).slice(0, -1))
  })

  it('renders a row whose attributes throw without them, and logs one error', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGantt({
      attrs: {
        taskAttrs: (task: GanttTask) => {
          if (task.id !== 'docs') throw new Error('No status')
          return { 'data-status': 'draft' }
        },
      },
    })
    expect(rows().map((element) => element.dataset['status'])).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      'draft',
    ])
    expect(warn.mock.calls.flat()).toEqual([
      expect.stringMatching(/GHOST078.*task "release" \(No status\)/),
    ])
  })

  it('leaves the row of an empty chart alone', () => {
    const taskAttrs = vi.fn(() => ({ 'data-status': 'draft' }))
    mountGantt({ tasks: [], empty: true, attrs: { taskAttrs } })
    expect(taskAttrs).not.toHaveBeenCalled()
  })
})

describe('GhostGantt columns', () => {
  const OWNERS: Readonly<Record<string, string>> = {
    design: 'Design team',
    build: 'Web team',
  }
  const OWNER: GanttColumn = {
    id: 'owner',
    header: 'Owner',
    text: (task) => OWNERS[task.id] ?? '',
  }
  const KIND: GanttColumn = {
    id: 'kind',
    header: 'Kind',
    text: (task) => task.schedule.kind,
  }

  const headers = () =>
    [...document.querySelectorAll('[role="columnheader"]')].map((element) =>
      element.textContent.trim(),
    )
  const cells = (title: string) =>
    [
      ...row(title).querySelectorAll<HTMLElement>(
        '[data-part="dates"] ~ [role="gridcell"]',
      ),
    ].map(
      (element) => element.dataset['columnId'] ?? element.dataset['part'] ?? '',
    )
  const cell = (title: string, id: string) =>
    row(title).querySelector<HTMLElement>(`[data-column-id="${id}"]`)
  const described = (title: string) =>
    (row(title).getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent.trim())
      .join(' ')
  const chartVariable = (name: string) =>
    treegrid()?.style.getPropertyValue(name)
  const markup = () => {
    const html = document.body.innerHTML.replace(/ghost-[\w-]*?\d+/g, 'id')
    mounted?.unmount()
    return html
  }

  it('changes nothing without the prop', () => {
    mountGantt()
    expect(headers()).toEqual(['Task', 'Dates', 'Dependencies'])
    expect(chartVariable('--ghost-gantt-columns')).toBe('')
    expect(chartVariable('--ghost-gantt-dependencies')).toBe('')
    const plain = markup()
    expect(plain).not.toMatch(/data-column-id|data-part="cell"/)
    mountGantt({ attrs: { columns: ['dependencies'] } })
    expect(markup()).toBe(plain)
  })

  it('shows the columns after Task and Dates in their order', () => {
    mountGantt({ attrs: { columns: [OWNER, 'dependencies', KIND] } })
    expect(headers()).toEqual([
      'Task',
      'Dates',
      'Owner',
      'Dependencies',
      'Kind',
    ])
    expect(cells('Build')).toEqual(['owner', 'dependencies', 'kind'])
    expect(cell('Build', 'owner')?.textContent).toBe('Web team')
    expect(cell('Launch', 'kind')?.textContent).toBe('milestone')
    expect(chartVariable('--ghost-gantt-columns')).toBe('2')
    expect(chartVariable('--ghost-gantt-dependencies')).toBe('')
  })

  it('renders an empty text as an empty cell', () => {
    mountGantt({ attrs: { columns: [OWNER] } })
    expect(cell('Docs', 'owner')?.textContent).toBe('')
    expect(cells('Docs')).toEqual(['owner', 'dependencies'])
  })

  it('keeps application columns out of the row name and description', () => {
    mountGantt({ attrs: { columns: [OWNER] } })
    const build = row('Build')
    const names = (build.getAttribute('aria-labelledby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent.trim())
      .join(' ')
    expect(names).toContain('Build')
    expect(`${names} ${described('Build')}`).not.toContain('Web team')
  })

  it.each([
    ['no column', []],
    ['only application columns', [OWNER]],
  ] as const)(
    'still describes rows by their dependencies with %s',
    (_name, columns) => {
      mountGantt({ attrs: { columns } })
      const hidden = [
        ...document.querySelectorAll<HTMLElement>('[data-part="dependencies"]'),
      ]
      // The header and every row: last, out of sight, and not `display: none`.
      expect(hidden).toHaveLength(1 + TASKS.length)
      for (const element of hidden) {
        expect(element.style.position).toBe('absolute')
        expect(element.style.inlineSize || element.style.width).toBe('1px')
        expect(element.closest('[hidden], [aria-hidden="true"]')).toBeNull()
      }
      expect(cells('Build').at(-1)).toBe('dependencies')
      expect(described('Build')).toContain('After Design finishes')
      expect(chartVariable('--ghost-gantt-dependencies')).toBe('0')
      expect(chartVariable('--ghost-gantt-columns')).toBe(
        columns.length ? String(columns.length) : '',
      )
    },
  )

  it('gives the cell slot the task, its state and the column', () => {
    const seen: GanttCellSlotProps[] = []
    mountGantt({
      selected: ['build'],
      attrs: { columns: [OWNER, KIND] },
      slots: {
        cell: (props: GanttCellSlotProps) => {
          seen.push(props)
          return h('b', `${props.column.id}: ${props.column.text(props.task)}`)
        },
      },
    })
    expect(cell('Build', 'owner')?.innerHTML).toBe('<b>owner: Web team</b>')
    const build = seen.filter(({ task }) => task.id === 'build')
    expect(build.map(({ column }) => column.id)).toEqual(['owner', 'kind'])
    expect(build[0]?.task).toBe(BUILD)
    expect(build[0]).toMatchObject({ level: 2, selected: true })
  })

  it('leaves out a repeated ID and `dependencies` as an ID, with one warning each', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { tasks } = mountGantt({
      attrs: {
        columns: [
          OWNER,
          { ...KIND, id: 'owner' },
          { ...KIND, id: 'dependencies' },
          'dependencies',
        ],
      },
    })
    expect(headers()).toEqual(['Task', 'Dates', 'Owner', 'Dependencies'])
    expect(cells('Build')).toEqual(['owner', 'dependencies'])
    tasks.value = [...TASKS]
    await nextTick()
    expect(
      warn.mock.calls.map(
        ([message]) => /GHOST084.*ID "([^"]+)"/.exec(String(message))?.[1],
      ),
    ).toEqual(['owner', 'dependencies'])
  })

  it('does not let taskAttrs set the ID of a column', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGantt({
      attrs: {
        columns: [OWNER],
        taskAttrs: () => ({ 'data-column-id': 'mine' }),
      },
    })
    expect(row('Build').dataset['columnId']).toBeUndefined()
    expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST077')
  })
})

/*
 * jsdom has no layout, so the chart mounts every row after the first render.
 * Scrolling, keys and focus with real rows are in tests/e2e/gantt-long-chart.spec.ts.
 */
describe('GhostGantt row window', () => {
  const plan = (count: number): GanttTask[] =>
    Array.from({ length: count }, (_, at) => ({
      id: `task-${String(at + 1)}`,
      title: `Task ${String(at + 1)}`,
      schedule: span(1, 3),
    }))

  it('adds nothing to a chart without one', () => {
    mountGantt()
    expect(treegrid()?.hasAttribute('aria-rowcount')).toBe(false)
    expect(treegrid()?.hasAttribute('tabindex')).toBe(false)
    expect(document.querySelector('[aria-rowindex]')).toBeNull()
    expect(document.querySelector('[data-virtual-spacer]')).toBeNull()
  })

  it('numbers the rows, counts the header, and mounts all without a layout', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGantt({
      tasks: plan(300),
      attrs: { rowWindow: useGhostGanttRowWindow() },
    })
    await nextTick()
    expect(rows()).toHaveLength(300)
    expect(treegrid()?.getAttribute('aria-rowcount')).toBe('301')
    expect(row('Task 1').getAttribute('aria-rowindex')).toBe('2')
    expect(row('Task 300').getAttribute('aria-rowindex')).toBe('301')
    expect(row('Task 300').getAttribute('aria-posinset')).toBe('300')
    for (const spacer of document.querySelectorAll<HTMLElement>(
      '[data-virtual-spacer]',
    ))
      expect(spacer.style.blockSize).toBe('0px')
    expect(warn).not.toHaveBeenCalled()
  })

  it('puts rows and lanes in elements that assistive technology does not see', async () => {
    mountGantt({
      tasks: plan(40),
      attrs: { rowWindow: useGhostGanttRowWindow() },
    })
    await nextTick()
    for (const [holder, part] of [
      ['treegrid', 'row'],
      ['bars', 'lane'],
    ] as const) {
      const element = document.querySelector(`[data-part="${holder}"]`)
      const items = element?.querySelectorAll(`[data-part="${part}"]`)
      expect(items).toHaveLength(40)
      const blocks = new Set<Element | null | undefined>()
      for (const item of items ?? []) {
        const wrapper = item.parentElement
        expect(wrapper?.children).toHaveLength(1)
        expect(wrapper?.attributes).toHaveLength(0)
        blocks.add(wrapper?.parentElement)
      }
      expect(blocks.size).toBe(3)
      for (const block of blocks) {
        expect(block?.attributes).toHaveLength(0)
        expect(block?.parentElement).toBe(element)
      }
    }
  })

  it('keeps the elements of the rows that stay when others are added before them', async () => {
    const { tasks } = mountGantt({
      tasks: plan(40),
      attrs: { rowWindow: useGhostGanttRowWindow() },
    })
    await nextTick()
    const element = row('Task 20')
    const lanes = () => document.querySelectorAll('[data-part="lane"]')
    const lane = lanes()[19]
    tasks.value = [
      ...plan(18),
      { id: 'new', title: 'New task', schedule: span(1, 3) },
      ...plan(40).slice(18),
    ]
    await nextTick()
    expect(rows()).toHaveLength(41)
    expect(row('New task').getAttribute('aria-rowindex')).toBe('20')
    expect(row('Task 20')).toBe(element)
    expect(element.getAttribute('aria-rowindex')).toBe('22')
    expect(lanes()[20]).toBe(lane)
  })

  it('counts only the rows that are not collapsed', async () => {
    const { expanded } = mountGantt({
      expanded: ['release'],
      attrs: { rowWindow: useGhostGanttRowWindow() },
    })
    await nextTick()
    expect(treegrid()?.getAttribute('aria-rowcount')).toBe('7')
    expect(row('Docs').getAttribute('aria-rowindex')).toBe('7')
    expanded.value = []
    await nextTick()
    expect(treegrid()?.getAttribute('aria-rowcount')).toBe('3')
    expect(row('Docs').getAttribute('aria-rowindex')).toBe('3')
  })

  it('warns once when nothing limits the height of a long chart', async () => {
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(
      800,
    )
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.useFakeTimers()
    try {
      const { tasks } = mountGantt({
        tasks: plan(250),
        attrs: { rowWindow: useGhostGanttRowWindow() },
      })
      await nextTick()
      // The stylesheet may still be on its way.
      expect(warn).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1000)
      tasks.value = plan(260)
      await nextTick()
      vi.advanceTimersByTime(1000)
    } finally {
      vi.useRealTimers()
    }
    expect(warn).toHaveBeenCalledOnce()
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/GHOST085.*250 rows/)
  })

  it('warns about a window that comes later, and works on without one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const rowWindow = shallowRef<ReturnType<typeof useGhostGanttRowWindow>>()
    mounted = mount(
      () =>
        h(GhostGantt, {
          'aria-label': 'Release plan',
          tasks: TASKS,
          range: RANGE,
          rowWindow: rowWindow.value,
        }),
      { attachTo: document.body },
    )
    rowWindow.value = useGhostGanttRowWindow()
    await nextTick()
    expect(warn).toHaveBeenCalledOnce()
    expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST086')
    expect(rows()).toHaveLength(TASKS.length)
    expect(treegrid()?.hasAttribute('aria-rowcount')).toBe(false)
  })

  it('mounts every row, unnumbered, when the window is taken away', async () => {
    const rowWindow = shallowRef<
      ReturnType<typeof useGhostGanttRowWindow> | undefined
    >(useGhostGanttRowWindow({ initialRowCount: 2 }))
    mounted = mount(
      () =>
        h(GhostGantt, {
          'aria-label': 'Release plan',
          tasks: TASKS,
          range: RANGE,
          rowWindow: rowWindow.value,
        }),
      { attachTo: document.body },
    )
    rowWindow.value = undefined
    await nextTick()
    expect(rows()).toHaveLength(TASKS.length)
    expect(treegrid()?.hasAttribute('aria-rowcount')).toBe(false)
    expect(document.querySelector('[aria-rowindex]')).toBeNull()
  })

  it('keeps the element of a row whose ID looks like the space of others', async () => {
    const rowWindow = shallowRef<
      ReturnType<typeof useGhostGanttRowWindow> | undefined
    >(useGhostGanttRowWindow())
    // The space at the top of the rows has the key `space:start`.
    const tasks = plan(3).map((task, at) =>
      at === 0 ? { ...task, id: 'space:start' } : task,
    )
    mounted = mount(
      () =>
        h(GhostGantt, {
          'aria-label': 'Release plan',
          tasks,
          range: RANGE,
          rowWindow: rowWindow.value,
        }),
      { attachTo: document.body },
    )
    await nextTick()
    const element = row('Task 1')
    rowWindow.value = undefined
    await nextTick()
    expect(row('Task 1')).toBe(element)
  })
})
