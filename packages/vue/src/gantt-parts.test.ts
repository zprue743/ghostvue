import { CalendarDate } from '@internationalized/date'
import { mount, type VueWrapper } from '@vue/test-utils'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
  type Component,
} from 'vue'

import {
  GhostGantt,
  GhostGanttBars,
  GhostGanttDivider,
  GhostGanttEditor,
  GhostGanttGrid,
  GhostGanttLinks,
  GhostGanttRoot,
  GhostGanttTable,
  GhostGanttTimeline,
  GhostGanttView,
  useGhostGantt,
  useGhostGanttRowWindow,
  type GanttTask,
  type UseGhostGanttReturn,
} from './index'

/*
 * The parts of GhostGantt (docs/components/gantt-spec.md#gantt-0-12-parts) and the
 * divider (#gantt-0-12-divider). Sizes, pointers that snap and scrolling are in
 * tests/e2e/gantt-divider.spec.ts, because jsdom has no layout.
 */

const june = (day: number) => new CalendarDate(2027, 6, day)
const tasks: readonly GanttTask[] = [
  {
    id: 'release',
    title: 'Release',
    schedule: { kind: 'span', start: june(1), finish: june(9) },
  },
  {
    id: 'design',
    parentId: 'release',
    title: 'Design',
    schedule: { kind: 'span', start: june(1), finish: june(3) },
    editable: true,
    progress: 0.5,
    baseline: { kind: 'span', start: june(1), finish: june(2) },
  },
  {
    id: 'launch',
    parentId: 'release',
    title: 'Launch',
    schedule: { kind: 'milestone', date: june(9) },
    editable: true,
  },
  { id: 'docs', title: 'Docs', schedule: { kind: 'unscheduled' } },
]
const project = {
  tasks,
  dependencies: [
    {
      id: 'design-launch',
      type: 'finish-to-start',
      predecessorId: 'design',
      successorId: 'launch',
    },
  ],
  range: { start: june(1), finish: june(10) },
  today: june(4),
  isNonWorkingDay: (date: CalendarDate) => date.day === 5 || date.day === 6,
  locale: 'en-US',
  'aria-label': 'Release plan',
} as const

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

/** What GhostGantt is made of, from exported parts only. */
const arrange = (
  timeline: readonly Component[] = [
    GhostGanttGrid,
    GhostGanttLinks,
    GhostGanttBars,
  ],
  before: readonly Component[] = [],
) => [
  ...before.map((part) => h(part)),
  h(GhostGanttView, () => [
    h(GhostGanttTable),
    h(GhostGanttDivider),
    h(GhostGanttTimeline, () => timeline.map((part) => h(part))),
  ]),
  h(GhostGanttEditor),
]

describe('parts of GhostGantt', () => {
  it.each<[string, Record<string, unknown>]>([
    ['the release plan', {}],
    [
      'a selection, link handles and weeks',
      {
        defaultSelected: ['design'],
        startDependency: () => undefined,
        timeScale: 'week',
      },
    ],
    ['only the chart', { defaultSplit: 0 }],
    ['only the table', { defaultSplit: 100 }],
    ['no tasks', { tasks: [] }],
  ])('give the same markup in an own arrangement: %s', async (_name, props) => {
    const all = { ...project, ...props, id: 'plan' }
    const html = async (render: () => unknown) =>
      renderToString(createSSRApp({ render } as Component, {}))
    const own = await html(() => h(GhostGanttRoot, all, () => arrange()))
    expect(own).toContain('role="treegrid"')
    expect(own).toBe(await html(() => h(GhostGantt, all)))

    // And after mounting, where the chart has measured and marked itself.
    wrapper = mount(() => h(GhostGanttRoot, all, () => arrange()), {
      attachTo: document.body,
    })
    await nextTick()
    const mounted = wrapper.html()
    wrapper.unmount()
    wrapper = mount(() => h(GhostGantt, all), { attachTo: document.body })
    await nextTick()
    expect(mounted).toBe(wrapper.html())
  })

  it.each([
    ['GhostGanttView', GhostGanttView],
    ['GhostGanttTable', GhostGanttTable],
    ['GhostGanttDivider', GhostGanttDivider],
    ['GhostGanttTimeline', GhostGanttTimeline],
    ['GhostGanttGrid', GhostGanttGrid],
    ['GhostGanttLinks', GhostGanttLinks],
    ['GhostGanttBars', GhostGanttBars],
    ['GhostGanttEditor', GhostGanttEditor],
    [
      'useGhostGantt',
      defineComponent(() => {
        useGhostGantt()
        return () => null
      }),
    ],
  ])('say what is missing around %s', (name, part) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() => mount(part as Component)).toThrow(
      `${name} must be used inside GhostGanttRoot`,
    )
    warn.mockRestore()
  })

  it('warn about a chart without the table', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    wrapper = mount(() =>
      h(GhostGanttRoot, project, () =>
        h(GhostGanttView, () => h(GhostGanttTimeline, () => h(GhostGanttBars))),
      ),
    )
    await nextTick()
    expect(warn.mock.calls.flat().join(' ')).toContain('GHOST310')
    warn.mockRestore()
  })

  it('leave out what an arrangement leaves out', () => {
    wrapper = mount(() =>
      h(GhostGanttRoot, project, () =>
        h(GhostGanttView, () => [
          h(GhostGanttTable),
          h(GhostGanttTimeline, () => h(GhostGanttGrid)),
        ]),
      ),
    )
    expect(wrapper.findAll('[role="row"]')).toHaveLength(5)
    for (const part of ['divider', 'bars', 'links']) {
      expect(wrapper.find(`[data-part="${part}"]`).exists()).toBe(false)
    }
    expect(wrapper.find('[data-part="today"]').exists()).toBe(true)
  })

  it('tell an own part which rows there are, and take its focus and messages', async () => {
    let chart: UseGhostGanttReturn | undefined
    const Own = defineComponent(() => {
      chart = useGhostGantt()
      return () => null
    })
    const expanded = shallowRef<readonly string[]>(['release'])
    wrapper = mount(
      () =>
        h(
          GhostGanttRoot,
          {
            ...project,
            expanded: expanded.value,
            'onUpdate:expanded': (next: readonly string[]) => {
              expanded.value = next
            },
            defaultSelected: ['launch'],
          },
          () => arrange(undefined, [Own]),
        ),
      { attachTo: document.body },
    )
    await nextTick()
    const read = () =>
      chart?.rows.value.map(({ task, number, level, expanded: isOpen }) => [
        task.id,
        number,
        level,
        isOpen,
      ])
    expect(read()).toEqual([
      ['release', '1', 1, true],
      ['design', '1.1', 2, undefined],
      ['launch', '1.2', 2, undefined],
      ['docs', '2', 1, undefined],
    ])
    expect(chart?.mountedRows.value).toEqual(chart?.rows.value)
    expect(chart?.selected.value).toEqual(['launch'])

    expect(chart?.focusTask('design')).toBe(true)
    await nextTick()
    expect(document.activeElement?.getAttribute('aria-level')).toBe('2')
    chart?.announce('3 tasks left.')
    await vi.waitFor(() => {
      expect(wrapper?.get('[data-part="status"]').text()).toBe('3 tasks left.')
    })

    expanded.value = []
    await nextTick()
    expect(read()).toEqual([
      ['release', '1', 1, false],
      ['docs', '2', 1, undefined],
    ])
    expect(chart?.focusTask('design')).toBe(false)
  })

  describe('positions', () => {
    beforeEach(() => {
      // A plot of 10 days with 20px each, 100px from the left, and rows of 30px.
      vi.spyOn(
        HTMLElement.prototype,
        'getBoundingClientRect',
      ).mockImplementation(function (this: HTMLElement) {
        const part = this.dataset['part']
        return part === 'plot'
          ? new DOMRect(100, 0, 200, 90)
          : new DOMRect(0, 0, 0, part === 'row' ? 30 : 0)
      })
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(400)
    })
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it.each(['ltr', 'rtl'] as const)('of dates and rows in %s', async (dir) => {
      let chart: UseGhostGanttReturn | undefined
      const Own = defineComponent(() => {
        chart = useGhostGantt()
        return () => null
      })
      wrapper = mount(
        () =>
          h(GhostGanttRoot, { ...project, dir }, () =>
            arrange(undefined, [Own]),
          ),
        { attachTo: document.body },
      )
      await nextTick()
      const at = (x: number) => chart?.timeline.dateAtPoint(x).toString()
      // From the start side, in both directions.
      expect(chart?.timeline.xOf(june(1))).toBe(0)
      expect(chart?.timeline.xOf(june(4))).toBe(60)
      const isRtl = dir === 'rtl'
      expect(at(isRtl ? 299 : 101)).toBe('2027-06-01')
      expect(at(isRtl ? 235 : 165)).toBe('2027-06-04')
      // Before the range, and after it.
      expect(at(isRtl ? 301 : 99)).toBe('2027-05-31')
      expect(at(isRtl ? 99 : 301)).toBe('2027-06-11')
      expect(chart?.rows.value.map(({ top, height }) => [top, height])).toEqual(
        [
          [0, 30],
          [30, 30],
          [60, 30],
          [90, 30],
        ],
      )
    })

    it('of rows in a chart with a row window', async () => {
      let chart: UseGhostGanttReturn | undefined
      const Own = defineComponent(() => {
        chart = useGhostGantt()
        return () => null
      })
      const rowWindow = useGhostGanttRowWindow()
      wrapper = mount(
        () =>
          h(GhostGanttRoot, { ...project, rowWindow }, () =>
            arrange(undefined, [Own]),
          ),
        { attachTo: document.body },
      )
      await nextTick()
      expect(chart?.mountedRows.value.at(-1)).toMatchObject({
        top: 90,
        height: 30,
      })
    })
  })
})

describe('divider of GhostGantt', () => {
  const split = shallowRef<number | undefined>()
  const events: string[] = []
  const press = (key: string) =>
    wrapper?.get('[role="separator"]').trigger('keydown', { key })
  const now = () =>
    wrapper?.get('[role="separator"]').attributes('aria-valuenow')

  async function open(
    props: Record<string, unknown> = {},
    isControlled = true,
  ): Promise<void> {
    events.length = 0
    wrapper = mount(
      () =>
        h(GhostGantt, {
          ...project,
          ...(isControlled && { split: split.value }),
          'onUpdate:split': (next: number) => {
            events.push(`update ${String(next)}`)
            if (isControlled) split.value = next
          },
          onSplitEnd: (next: number) => {
            events.push(`end ${String(next)}`)
          },
          ...props,
        }),
      { attachTo: document.body },
    )
    await nextTick()
  }

  it('is a separator that names the table', async () => {
    split.value = 30.4
    await open({ id: 'plan' })
    const divider = wrapper?.get('[role="separator"]')
    expect(divider?.attributes()).toMatchObject({
      'aria-label': 'Table width',
      'aria-controls': 'plan',
      'aria-orientation': 'vertical',
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': '30',
      tabindex: '0',
    })
    expect(wrapper?.get('#plan').attributes('role')).toBe('treegrid')
    expect(wrapper?.get('[data-part="view"]').attributes('style')).toContain(
      '--ghost-gantt-split: 30.4',
    )
  })

  it('moves by keys with and without an application that keeps it', async () => {
    split.value = 50
    await open()
    await press('ArrowRight')
    expect(events).toEqual(['update 55', 'end 55'])
    expect(now()).toBe('55')
    wrapper?.unmount()

    await open({ defaultSplit: 20 }, false)
    await press('ArrowLeft')
    await press('Home')
    await press('Enter')
    expect(events.filter((event) => event.startsWith('end'))).toEqual([
      'end 15',
      'end 0',
      'end 15',
    ])
    expect(now()).toBe('15')
  })

  it('leaves keys with a modifier to the browser, and stops at the ends', async () => {
    split.value = 98
    await open()
    const divider = wrapper?.get('[role="separator"]')
    await divider?.trigger('keydown', { key: 'ArrowLeft', altKey: true })
    await divider?.trigger('keydown', { key: 'Home', ctrlKey: true })
    expect(events).toEqual([])
    await press('ArrowRight')
    expect(events).toEqual(['update 100', 'end 100'])
    expect(wrapper?.find('[data-part="timeline"]').exists()).toBe(false)
    expect(divider?.attributes('aria-valuetext')).toBe('Only the table')
    expect(wrapper?.get('[data-part="root"]').attributes()).toMatchObject({
      'data-gantt-split': 'table',
    })
  })

  it('reports the request of a key that the application ignores', async () => {
    split.value = 40
    await open({ 'onUpdate:split': undefined })
    await press('ArrowRight')
    expect(events).toEqual(['end 45'])
    expect(now()).toBe('40')
  })

  it('goes back to the first width when the number is taken away', async () => {
    split.value = undefined
    await open({ defaultSplit: 25 })
    await press('End')
    expect(split.value).toBe(100)
    split.value = undefined
    await nextTick()
    expect(now()).toBe('25')
  })

  it.each([
    [-20, '0', 'chart'],
    [140, '100', 'table'],
    [Number.NaN, '50', undefined],
  ])('takes %s as %s', async (given, value, only) => {
    split.value = given
    await open()
    expect(now()).toBe(value)
    expect(
      wrapper?.get('[data-part="root"]').attributes('data-gantt-split'),
    ).toBe(only)
  })

  it('takes its words from messages', async () => {
    split.value = 0
    await open({
      messages: { splitLabel: 'Width of the list', splitOnlyChart: 'No list' },
    })
    expect(wrapper?.get('[role="separator"]').attributes()).toMatchObject({
      'aria-label': 'Width of the list',
      'aria-valuetext': 'No list',
    })
  })
})
