import {
  drawLineChart,
  indexChart as indexLineChart,
  LINE_CHART_GEOMETRY,
} from '@ghostvue/core/chart-parts'
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef, type PropType } from 'vue'

import {
  teamSeries,
  weeks,
  type TeamSeries,
  type WeekPoint,
} from '../test-fixtures/line-chart-weekly-closures'
import type {
  LineChartActivation,
  LineChartExposed,
  LineChartPointRef,
  LineChartReadoutSlotProps,
  LineChartReferenceBandText,
  LineChartReferenceLineText,
  LineChartReferencePointText,
} from './ghost-line-chart'
import GhostLineChart from './GhostLineChart.vue'

/*
 * GhostLineChart behavior (docs/components/line-chart-spec.md, "Test plan",
 * Vue component tests) on the spec's worked fixture. jsdom has no layout,
 * so the chart keeps its `initialSize` layout (640 × 320); pointer tests
 * compute marker centers with the same model functions.
 */

const LABEL = 'Weekly issue closures by team'

interface HostProps {
  series?: TeamSeries[]
  points?: readonly WeekPoint[]
  [key: string]: unknown
}

function mountChart(options: HostProps = {}) {
  const chart = shallowRef<LineChartExposed | null>(null)
  const activations: LineChartActivation<TeamSeries, WeekPoint>[] = []
  const Host = defineComponent({
    props: {
      series: { type: Array as PropType<TeamSeries[]>, required: true },
      points: { type: Array as PropType<readonly WeekPoint[]>, required: true },
      extra: {
        type: Object as PropType<Record<string, unknown>>,
        default: () => ({}),
      },
    },
    setup(props, { slots }) {
      return () =>
        h(
          GhostLineChart<TeamSeries, WeekPoint>,
          {
            ref: chart,
            label: LABEL,
            series: props.series,
            points: props.points,
            activatable: true,
            onActivate: (
              activation: LineChartActivation<TeamSeries, WeekPoint>,
            ) => {
              activations.push(activation)
            },
            ...props.extra,
          },
          slots,
        )
    },
  })
  const { series = teamSeries(), points = weeks, ...extra } = options
  const wrapper = mount(Host, {
    props: { series, points, extra },
    attachTo: document.body,
  })
  return { wrapper, chart, activations }
}

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function setup(options: HostProps = {}) {
  const result = mountChart(options)
  mounted = result.wrapper
  return result
}

function grid(wrapper: VueWrapper): HTMLElement {
  return wrapper.get('[role="grid"]').element as HTMLElement
}

function cell(wrapper: VueWrapper, name: string): HTMLElement {
  const match = wrapper
    .findAll('[role="gridcell"]')
    .find((entry) => entry.attributes('aria-label') === name)
  if (!match) throw new Error(`No cell named ${name}`)
  return match.element as HTMLElement
}

function status(wrapper: VueWrapper): string {
  return wrapper.get('[data-part="status"]').text()
}

async function press(
  wrapper: VueWrapper,
  key: string,
  init: KeyboardEventInit = {},
): Promise<KeyboardEvent> {
  const target = document.activeElement ?? grid(wrapper)
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  await nextTick()
  return event
}

const W4 = 'Platform, Week 4, Jan 25 to Jan 31: 6'

/* Marker centers at the initial 640 × 320 layout, as the chart computes them. */
function centerOf(seriesIndex: number, pointIndex: number) {
  const { centers } = drawLineChart(
    {},
    {
      index: indexLineChart(teamSeries(), weeks),
      width: 640,
      height: 320,
      geometry: LINE_CHART_GEOMETRY,
      dir: 'ltr',
      directLabels: true,
      referenceLines: [],
      referenceBands: [],
      marks: [],
      markWidths: [],
      formatValue: String,
    },
  )
  const center = centers[seriesIndex]?.[pointIndex]
  if (!center) throw new Error('missing value')
  return center
}

function pointer(
  target: Element,
  type: string,
  init: PointerEventInit & { pointerType?: string },
): PointerEvent {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    isPrimary: true,
    button: 0,
    pointerId: 1,
    pointerType: 'mouse',
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

/** A pointer press at frame coordinates, followed by the browser's click. */
async function pointerPress(
  wrapper: VueWrapper,
  at: { x: number; y: number },
  pointerType = 'mouse',
): Promise<void> {
  const target = grid(wrapper)
  const init = { clientX: at.x, clientY: at.y, pointerType }
  pointer(target, 'pointerdown', init)
  target.dispatchEvent(
    new MouseEvent('mousedown', { bubbles: true, cancelable: true }),
  )
  pointer(target, 'pointerup', init)
  pointer(target, 'click', init)
  await nextTick()
}

describe('GhostLineChart rendering', () => {
  it('renders the summary, a named grid, rows and cells', () => {
    const { wrapper } = setup()
    const summary = wrapper.get('[data-part="summary"]')
    expect(summary.text()).toBe(
      'Line chart, 2 series: Platform, Design. 52 points from Week 1 to Week 52. Use the arrow keys to inspect values. Press Enter to open a value.',
    )
    const gridEl = wrapper.get('[role="grid"]')
    expect(gridEl.attributes()).toMatchObject({
      'aria-label': LABEL,
      'aria-readonly': 'true',
      'aria-rowcount': '2',
      'aria-colcount': '52',
      'aria-describedby': summary.attributes('id'),
    })
    const rows = wrapper.findAll('[role="row"]')
    expect(rows.map((row) => row.attributes('aria-label'))).toEqual([
      'Platform',
      'Design',
    ])
    expect(rows.map((row) => row.attributes('aria-rowindex'))).toEqual([
      '1',
      '2',
    ])
    const cells = wrapper.findAll('[role="gridcell"]')
    expect(cells).toHaveLength(104)
    expect(cells[0]?.attributes()).toMatchObject({
      'aria-label': 'Platform, Week 1, Jan 4 to Jan 10: 4',
      'aria-colindex': '1',
      tabindex: '0',
    })
    expect(
      cells.filter((entry) => entry.attributes('tabindex') === '0'),
    ).toHaveLength(1)
    // Summary precedes the grid in reading order.
    expect(
      summary.element.compareDocumentPosition(gridEl.element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('names zero and missing observations and marks them', () => {
    const { wrapper } = setup()
    const missing = cell(wrapper, 'Platform, Week 3, Jan 18 to Jan 24: No data')
    expect(missing.hasAttribute('data-missing')).toBe(true)
    expect(missing.hasAttribute('data-activatable')).toBe(false)
    const zero = cell(wrapper, 'Design, Week 4, Jan 25 to Jan 31: 0')
    expect(zero.hasAttribute('data-missing')).toBe(false)
    expect(zero.hasAttribute('data-activatable')).toBe(true)
  })

  it('positions measured cells as 24-pixel boxes and missing cells as bands', () => {
    const { wrapper } = setup()
    const measured = cell(wrapper, W4)
    const missing = cell(wrapper, 'Platform, Week 3, Jan 18 to Jan 24: No data')
    expect(measured.style.position).toBe('absolute')
    expect(missing.style.top).toBe('0%')
    expect(missing.style.height).toBe('100%')
    expect(measured.style.height).not.toBe('100%')
  })

  it('draws the lines with a gap, isolated markers and a baseline', () => {
    const { wrapper } = setup()
    const series = wrapper.findAll('[data-part="series"]')
    expect(series).toHaveLength(2)
    expect(series[0]?.attributes()).toMatchObject({
      'data-series-index': '0',
      'data-marker': 'circle',
      'data-dash': 'solid',
    })
    expect(series[1]?.attributes()).toMatchObject({
      'data-marker': 'square',
      'data-dash': 'dashed',
    })
    // Platform's gap at week 3 splits its line into two runs.
    expect(series[0]?.findAll('[data-part="line"]')).toHaveLength(2)
    expect(series[0]?.findAll('[data-part="marker"]')).toHaveLength(51)
    expect(series[1]?.findAll('[data-part="marker"]')).toHaveLength(52)
    expect(wrapper.find('[data-part="baseline"]').exists()).toBe(true)
    expect(wrapper.get('[data-part="drawing"]').attributes('aria-hidden')).toBe(
      'true',
    )
  })

  it('marks an isolated value between gaps', () => {
    const { wrapper } = setup({
      series: [
        {
          key: 'solo',
          label: 'Solo',
          teamId: 'T-9',
          values: [{ pointKey: '2027-W02', value: 3 }],
        },
      ],
      points: weeks.slice(0, 3),
    })
    expect(wrapper.findAll('[data-part="line"]')).toHaveLength(0)
    expect(
      wrapper.get('[data-part="marker"]').attributes('data-isolated'),
    ).toBe('')
  })

  it('renders the legend with decorative samples', () => {
    const { wrapper } = setup()
    const legend = wrapper.get('[data-part="legend"]')
    expect(legend.element.tagName).toBe('UL')
    expect(legend.attributes('aria-label')).toBe('Series')
    const items = legend.findAll('[data-part="legend-item"]')
    expect(items.map((item) => item.text())).toEqual(['Platform', 'Design'])
    expect(
      items[0]?.get('[data-part="legend-sample"]').attributes('aria-hidden'),
    ).toBe('true')
  })

  it('draws direct labels when wide and hides them when narrow or never', async () => {
    const { wrapper } = setup()
    expect(wrapper.attributes('data-layout')).toBe('wide')
    expect(
      wrapper
        .findAll('[data-part="direct-label"]')
        .map((label) => label.text()),
    ).toEqual(['Platform', 'Design'])
    await wrapper.setProps({ extra: { narrowBelow: 800 } })
    expect(wrapper.attributes('data-layout')).toBe('narrow')
    expect(wrapper.findAll('[data-part="direct-label"]')).toHaveLength(0)
    await wrapper.setProps({
      extra: { directLabels: 'always', narrowBelow: 800 },
    })
    expect(wrapper.findAll('[data-part="direct-label"]')).toHaveLength(2)
    await wrapper.setProps({ extra: { directLabels: 'never' } })
    expect(wrapper.findAll('[data-part="direct-label"]')).toHaveLength(0)
    expect(wrapper.findAll('[data-part="legend-item"]')).toHaveLength(2)
  })

  it('mirrors the plot in RTL', () => {
    const { wrapper } = setup({ dir: 'rtl' })
    expect(wrapper.attributes('data-dir')).toBe('rtl')
    const first = cell(wrapper, 'Platform, Week 1, Jan 4 to Jan 10: 4')
    const last = wrapper.findAll('[role="gridcell"]')[51]
      ?.element as HTMLElement
    expect(Number.parseFloat(first.style.left)).toBeGreaterThan(
      Number.parseFloat(last.style.left),
    )
    expect(
      wrapper.get('[data-part="direct-label"]').attributes('text-anchor'),
    ).toBe('end')
  })

  it('follows a direction change of the page, and back, without a `dir` prop', async () => {
    const first = 'Platform, Week 1, Jan 4 to Jan 10: 4'
    const second = 'Platform, Week 2, Jan 11 to Jan 17: 5'
    const { wrapper } = setup()
    const order = () =>
      [first, second].map((name) => parseFloat(cell(wrapper, name).style.left))
    const expectDirection = async (dir: 'ltr' | 'rtl') => {
      await vi.waitFor(() => {
        expect(wrapper.attributes('data-dir')).toBe(dir)
      })
      const [from = 0, to = 0] = order()
      expect(from < to).toBe(dir === 'ltr')
      expect(
        wrapper
          .get('[data-part="axis-y"] [data-part="tick"]')
          .attributes('text-anchor'),
      ).toBe(dir === 'ltr' ? 'end' : 'start')
      cell(wrapper, first).focus()
      await press(wrapper, dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft')
      expect(document.activeElement).toBe(cell(wrapper, second))
    }
    await expectDirection('ltr')
    document.body.setAttribute('dir', 'rtl')
    await expectDirection('rtl')
    document.body.removeAttribute('dir')
    await expectDirection('ltr')
  })

  it('marks the opened point and ignores unknown refs', async () => {
    const { wrapper } = setup({
      openedPoint: { seriesKey: 'platform', pointKey: '2027-W04' },
    })
    const opened = cell(wrapper, W4)
    expect(opened.getAttribute('aria-current')).toBe('true')
    expect(opened.hasAttribute('data-opened')).toBe(true)
    expect(wrapper.findAll('[aria-current]')).toHaveLength(1)
    await wrapper.setProps({
      extra: { openedPoint: { seriesKey: 'ops', pointKey: '2027-W04' } },
    })
    expect(wrapper.findAll('[aria-current]')).toHaveLength(0)
  })

  it('uses formatValue, locale, axis labels and messages', () => {
    const formatValue = vi.fn(
      (value: number, observation?: { series: TeamSeries }) =>
        observation
          ? `${String(value)} (${observation.series.teamId})`
          : `${String(value)}!`,
    )
    const { wrapper } = setup({
      formatValue,
      xLabel: 'Week',
      yLabel: 'Issues closed',
      messages: { noData: 'Nothing', legendLabel: 'Teams' },
      valuesTable: 'visible',
    })
    expect(
      cell(wrapper, 'Platform, Week 4, Jan 25 to Jan 31: 6 (T-1)'),
    ).toBeTruthy()
    expect(
      cell(wrapper, 'Platform, Week 3, Jan 18 to Jan 24: Nothing'),
    ).toBeTruthy()
    expect(
      wrapper
        .findAll('[data-part="tick"]')
        .some((tick) => tick.text().endsWith('!')),
    ).toBe(true)
    expect(
      wrapper.findAll('[data-part="axis-title"]').map((t) => t.text()),
    ).toEqual(['Issues closed', 'Week'])
    expect(wrapper.get('[data-part="legend"]').attributes('aria-label')).toBe(
      'Teams',
    )
    expect(wrapper.get('thead th').text()).toBe('Week')

    const german = setup({
      locale: 'de-DE',
      series: [
        {
          key: 'a',
          label: 'A',
          teamId: 'T',
          values: [{ pointKey: '2027-W01', value: 1234.5 }],
        },
      ],
      points: weeks.slice(0, 1),
    })
    expect(
      cell(german.wrapper, 'A, Week 1, Jan 4 to Jan 10: 1.234,5'),
    ).toBeTruthy()
    german.wrapper.unmount()
  })
})

describe('GhostLineChart keyboard', () => {
  it('moves between points and series and stops at edges', async () => {
    const { wrapper, chart } = setup()
    expect(chart.value?.focusPlot()).toBe(true)
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Platform, Week 1, Jan 4 to Jan 10: 4',
    )
    const atEdge = await press(wrapper, 'ArrowLeft')
    expect(atEdge.defaultPrevented).toBe(true)
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Platform, Week 1, Jan 4 to Jan 10: 4',
    )
    await press(wrapper, 'End')
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(
      /^Platform, Week 52, Dec 27 to Jan 2: /,
    )
    await press(wrapper, 'Home')
    for (let i = 0; i < 3; i++) await press(wrapper, 'ArrowRight')
    expect(document.activeElement?.getAttribute('aria-label')).toBe(W4)
    await press(wrapper, 'ArrowDown')
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Design, Week 4, Jan 25 to Jan 31: 0',
    )
    expect((await press(wrapper, 'ArrowDown')).defaultPrevented).toBe(true)
    await press(wrapper, 'ArrowUp')
    await press(wrapper, 'ArrowLeft')
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Platform, Week 3, Jan 18 to Jan 24: No data',
    )
    await press(wrapper, 'End', { ctrlKey: true })
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(
      /^Design, Week 52/,
    )
    await press(wrapper, 'Home', { ctrlKey: true })
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Platform, Week 1, Jan 4 to Jan 10: 4',
    )
    // Exactly one Tab stop, following focus.
    expect(
      wrapper.findAll('[tabindex="0"]').map((e) => e.attributes('aria-label')),
    ).toEqual(['Platform, Week 1, Jan 4 to Jan 10: 4'])
  })

  it('leaves unlisted keys and Escape without a readout to the browser', async () => {
    const { wrapper, chart } = setup()
    chart.value?.focusPlot()
    expect((await press(wrapper, ' ')).defaultPrevented).toBe(false)
    expect((await press(wrapper, 'PageDown')).defaultPrevented).toBe(false)
  })

  it('swaps Left and Right in RTL', async () => {
    const { wrapper, chart } = setup({ dir: 'rtl' })
    chart.value?.focusPlot()
    await press(wrapper, 'ArrowLeft')
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Platform, Week 2, Jan 11 to Jan 17: 5',
    )
    await press(wrapper, 'ArrowRight')
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Platform, Week 1, Jan 4 to Jan 10: 4',
    )
  })

  it('activates with Enter, including zero', async () => {
    const { wrapper, chart, activations } = setup()
    chart.value?.focusPoint({ seriesKey: 'platform', pointKey: '2027-W04' })
    await press(wrapper, 'Enter')
    expect(activations).toHaveLength(1)
    const activation = activations[0]
    expect(activation).toMatchObject({
      seriesKey: 'platform',
      pointKey: '2027-W04',
      value: 6,
      origin: 'plot',
    })
    expect(activation?.series.teamId).toBe('T-1')
    expect(activation?.point.start).toBe('2027-01-25')
    await press(wrapper, 'ArrowDown')
    await press(wrapper, 'Enter')
    expect(activations[1]).toMatchObject({ seriesKey: 'design', value: 0 })
    // Repeated activations emit again.
    await press(wrapper, 'Enter')
    expect(activations).toHaveLength(3)
  })

  it('announces instead of activating missing and non-activatable values', async () => {
    const { wrapper, chart, activations } = setup({
      activatable: (observation: { seriesKey: string }) =>
        observation.seriesKey === 'design',
    })
    chart.value?.focusPoint({ seriesKey: 'platform', pointKey: '2027-W03' })
    await press(wrapper, 'Enter')
    expect(status(wrapper)).toBe(
      'No data for Platform, Week 3. There is nothing to open.',
    )
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Platform, Week 3, Jan 18 to Jan 24: No data',
    )
    await press(wrapper, 'ArrowRight')
    await press(wrapper, 'Enter')
    expect(status(wrapper)).toBe('Platform, Week 4 cannot be opened.')
    expect(activations).toHaveLength(0)
  })

  it('omits the activation hint and treats values as read-only by default', async () => {
    const { wrapper, chart, activations } = setup({ activatable: false })
    expect(wrapper.get('[data-part="summary"]').text()).not.toContain(
      'Press Enter',
    )
    expect(wrapper.find('[data-activatable]').exists()).toBe(false)
    chart.value?.focusPlot()
    await press(wrapper, 'Enter')
    expect(status(wrapper)).toBe('Platform, Week 1 cannot be opened.')
    expect(activations).toHaveLength(0)
  })

  it('passes typed measured observations to activatable', () => {
    const activatable = vi.fn(() => true)
    setup({ activatable })
    expect(activatable).toHaveBeenCalled()
    for (const [observation] of activatable.mock.calls as unknown as [
      { value: unknown; series: TeamSeries },
    ][]) {
      expect(typeof observation.value).toBe('number')
      expect(observation.series.teamId).toMatch(/^T-/)
    }
    // Called for measured observations only: 51 + 52 values.
    expect(activatable.mock.calls.length).toBeGreaterThanOrEqual(103)
  })
})

describe('GhostLineChart pointer and click activation', () => {
  it('activates on a mouse press inside the marker box', async () => {
    const { wrapper, activations } = setup()
    await pointerPress(wrapper, centerOf(0, 3))
    expect(document.activeElement?.getAttribute('aria-label')).toBe(W4)
    expect(activations).toEqual([
      expect.objectContaining({
        pointKey: '2027-W04',
        value: 6,
        origin: 'plot',
      }),
    ])
  })

  it('only focuses on a press far from any marker', async () => {
    const { wrapper, activations } = setup()
    const center = centerOf(0, 3)
    await pointerPress(wrapper, { x: center.x, y: center.y - 40 })
    expect(activations).toHaveLength(0)
    expect(document.activeElement?.getAttribute('role')).toBe('gridcell')
  })

  it('needs a second touch tap on the focused value', async () => {
    const { wrapper, activations } = setup()
    const center = centerOf(0, 3)
    await pointerPress(wrapper, center, 'touch')
    expect(activations).toHaveLength(0)
    expect(document.activeElement?.getAttribute('aria-label')).toBe(W4)
    await pointerPress(wrapper, { x: center.x + 3, y: center.y }, 'touch')
    expect(activations).toHaveLength(1)
  })

  it('does not treat a drag as a press or an assistive click', async () => {
    const { wrapper, activations } = setup()
    const center = centerOf(0, 3)
    const target = grid(wrapper)
    pointer(target, 'pointerdown', { clientX: center.x, clientY: center.y })
    pointer(target, 'pointermove', { clientX: center.x + 8, clientY: center.y })
    pointer(target, 'pointerup', { clientX: center.x + 8, clientY: center.y })
    pointer(target, 'click', { clientX: center.x + 8, clientY: center.y })
    await nextTick()
    expect(activations).toHaveLength(0)
  })

  it('acts exactly on a programmatic click of a cell', async () => {
    const { wrapper, activations } = setup()
    cell(wrapper, 'Design, Week 4, Jan 25 to Jan 31: 0').click()
    await nextTick()
    expect(activations).toEqual([
      expect.objectContaining({
        seriesKey: 'design',
        value: 0,
        origin: 'plot',
      }),
    ])
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Design, Week 4, Jan 25 to Jan 31: 0',
    )
    cell(wrapper, 'Platform, Week 3, Jan 18 to Jan 24: No data').click()
    await nextTick()
    expect(status(wrapper)).toBe(
      'No data for Platform, Week 3. There is nothing to open.',
    )
    expect(activations).toHaveLength(1)
  })

  it('treats a click after a right-click as exact', async () => {
    const { wrapper, activations } = setup()
    const target = grid(wrapper)
    pointer(target, 'pointerdown', { button: 2, clientX: 1, clientY: 1 })
    pointer(target, 'pointerup', { button: 2, clientX: 1, clientY: 1 })
    cell(wrapper, W4).dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    expect(activations).toHaveLength(1)
  })
})

describe('GhostLineChart values table', () => {
  it('toggles uncontrolled and renders an accessible table', async () => {
    const { wrapper } = setup()
    const toggle = wrapper.get('[data-part="table-toggle"]')
    expect(toggle.attributes()).toMatchObject({
      type: 'button',
      'aria-expanded': 'false',
    })
    expect(toggle.text()).toBe('Show exact values')
    expect(wrapper.find('table').exists()).toBe(false)
    await toggle.trigger('click')
    expect(
      wrapper.findComponent(GhostLineChart).emitted('update:valuesTableOpen'),
    ).toEqual([[true]])
    const table = wrapper.get('table')
    expect(toggle.attributes('aria-controls')).toBe(table.attributes('id'))
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(toggle.text()).toBe('Hide exact values')
    expect(table.get('caption').text()).toBe(`${LABEL}, exact values`)
    expect(
      table
        .findAll('thead th')
        .map((th) => [th.text(), th.attributes('scope')]),
    ).toEqual([
      ['Point', 'col'],
      ['Platform', 'col'],
      ['Design', 'col'],
    ])
    const rows = table.findAll('tbody tr')
    expect(rows).toHaveLength(52)
    expect(rows[2]?.get('th').attributes('scope')).toBe('row')
    expect(rows[2]?.get('th').text()).toBe('Week 3, Jan 18 to Jan 24')
    expect(rows[2]?.findAll('td')[0]?.text()).toBe('No data')
    const button = rows[3]?.findAll('td')[0]?.get('button')
    expect(button?.attributes('tabindex')).toBe('-1')
    expect(button?.text()).toBe('6, Platform, Week 4')
  })

  it('follows a controlled open state and never changes it by itself', async () => {
    const { wrapper } = setup({ valuesTableOpen: false })
    await wrapper.get('[data-part="table-toggle"]').trigger('click')
    expect(wrapper.find('table').exists()).toBe(false)
    expect(
      wrapper.findComponent(GhostLineChart).emitted('update:valuesTableOpen'),
    ).toEqual([[true]])
    await wrapper.setProps({ extra: { valuesTableOpen: true } })
    expect(wrapper.find('table').exists()).toBe(true)
  })

  it('always shows the table in visible mode, without a toggle', () => {
    const { wrapper } = setup({ valuesTable: 'visible' })
    expect(wrapper.find('[data-part="table-toggle"]').exists()).toBe(false)
    expect(wrapper.find('table').exists()).toBe(true)
  })

  it('shows plain text when nothing is activatable', () => {
    const { wrapper } = setup({ valuesTable: 'visible', activatable: false })
    expect(wrapper.find('[data-part="table-button"]').exists()).toBe(false)
    expect(wrapper.findAll('tbody tr')[3]?.findAll('td')[0]?.text()).toBe('6')
  })

  it('activates from a table button with focus on the button', async () => {
    const { wrapper, activations } = setup({
      valuesTable: 'visible',
      openedPoint: { seriesKey: 'design', pointKey: '2027-W04' },
    })
    const button = wrapper
      .findAll('tbody tr')[3]
      ?.findAll('td')[1]
      ?.get('button')
    expect(button?.attributes('aria-current')).toBe('true')
    await button?.trigger('click')
    expect(activations).toEqual([
      expect.objectContaining({
        seriesKey: 'design',
        value: 0,
        origin: 'table',
      }),
    ])
    expect(document.activeElement).toBe(button?.element)
  })
})

describe('GhostLineChart exposed methods', () => {
  it('focuses a plot cell or a table button and makes it the Tab stop', async () => {
    const { wrapper, chart } = setup()
    const ref: LineChartPointRef = { seriesKey: 'design', pointKey: '2027-W05' }
    expect(chart.value?.focusPoint(ref, { origin: 'table' })).toBe(true)
    // The table is closed: focus goes to the plot cell.
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Design, Week 5, Feb 1 to Feb 7: 3',
    )
    await wrapper.get('[data-part="table-toggle"]').trigger('click')
    expect(chart.value?.focusPoint(ref, { origin: 'table' })).toBe(true)
    expect(document.activeElement?.getAttribute('data-part')).toBe(
      'table-button',
    )
    expect(cell(wrapper, 'Design, Week 5, Feb 1 to Feb 7: 3').tabIndex).toBe(0)
    // A missing observation has no button; its cell is focused.
    expect(
      chart.value?.focusPoint(
        { seriesKey: 'platform', pointKey: '2027-W03' },
        { origin: 'table' },
      ),
    ).toBe(true)
    expect(document.activeElement?.getAttribute('role')).toBe('gridcell')
  })

  it('returns false for unknown keys and leaves focus alone', () => {
    const { chart } = setup()
    chart.value?.focusPlot()
    const before = document.activeElement
    expect(
      chart.value?.focusPoint({ seriesKey: 'ops', pointKey: '2027-W01' }),
    ).toBe(false)
    expect(
      chart.value?.focusPoint({ seriesKey: 'platform', pointKey: 'nope' }),
    ).toBe(false)
    expect(document.activeElement).toBe(before)
  })

  it('resolves against rendered data after a same-tick change', async () => {
    const { wrapper, chart } = setup()
    const ops: TeamSeries = {
      key: 'ops',
      label: 'Ops',
      teamId: 'T-3',
      values: [{ pointKey: '2027-W01', value: 1 }],
    }
    // Not awaited: the call below runs in the same tick as the change.
    void wrapper.setProps({ series: [...teamSeries(), ops] })
    expect(
      chart.value?.focusPoint({ seriesKey: 'ops', pointKey: '2027-W01' }),
    ).toBe(false)
    await nextTick()
    expect(
      chart.value?.focusPoint({ seriesKey: 'ops', pointKey: '2027-W01' }),
    ).toBe(true)
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Ops, Week 1, Jan 4 to Jan 10: 1',
    )
  })

  it('works again after unmount and remount', async () => {
    const first = setup()
    first.wrapper.unmount()
    mounted = undefined
    const second = setup()
    await nextTick()
    expect(
      second.chart.value?.focusPoint({
        seriesKey: 'platform',
        pointKey: '2027-W04',
      }),
    ).toBe(true)
  })

  it('returns false from focusPlot when nothing is charted', () => {
    const { chart } = setup({ series: [] })
    expect(chart.value?.focusPlot()).toBe(false)
  })
})

describe('GhostLineChart data changes', () => {
  it('keeps focus on the moved Tab stop when its series is removed', async () => {
    const { wrapper, chart } = setup()
    chart.value?.focusPoint({ seriesKey: 'design', pointKey: '2027-W52' })
    await wrapper.setProps({ series: teamSeries().slice(0, 1) })
    await nextTick()
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(
      /^Platform, Week 52, Dec 27 to Jan 2: /,
    )
    expect(
      chart.value?.focusPoint({ seriesKey: 'design', pointKey: '2027-W04' }),
    ).toBe(false)
  })

  it('keeps cell elements across data changes that keep their keys', async () => {
    const { wrapper } = setup()
    const before = cell(wrapper, W4)
    const changed = teamSeries().map((entry) =>
      entry.key === 'platform'
        ? {
            ...entry,
            values: entry.values.map((value) =>
              value.pointKey === '2027-W04' ? { ...value, value: 7 } : value,
            ),
          }
        : entry,
    )
    await wrapper.setProps({ series: changed })
    const after = cell(wrapper, 'Platform, Week 4, Jan 25 to Jan 31: 7')
    expect(after).toBe(before)
  })

  it('moves focus to the empty state and back', async () => {
    const { wrapper, chart } = setup()
    chart.value?.focusPlot()
    await wrapper.setProps({ series: [] })
    await nextTick()
    const empty = wrapper.get('[data-part="empty"]')
    expect(empty.text()).toBe('No data to chart')
    expect(empty.attributes('tabindex')).toBe('-1')
    expect(document.activeElement).toBe(empty.element)
    expect(status(wrapper)).toBe('No data to chart')
    expect(wrapper.find('[data-part="legend"]').exists()).toBe(false)
    expect(wrapper.find('[data-part="table-toggle"]').exists()).toBe(false)
    await wrapper.setProps({ series: teamSeries() })
    await nextTick()
    expect(document.activeElement?.getAttribute('role')).toBe('gridcell')
  })

  it('renders the empty slot', () => {
    const chart = mount(GhostLineChart, {
      props: { label: 'Empty', points: [], series: [] },
      slots: { empty: () => 'No closures yet' },
    })
    expect(chart.get('[data-part="empty"]').text()).toBe('No closures yet')
    expect(chart.find('[role="grid"]').exists()).toBe(false)
    chart.unmount()
  })

  it('renders a grid of "No data" when nothing is measured', () => {
    const { wrapper } = setup({
      series: teamSeries().map((entry) => ({ ...entry, values: [] })),
    })
    expect(wrapper.find('[data-part="empty"]').exists()).toBe(false)
    expect(
      wrapper
        .findAll('[role="gridcell"]')
        .every((entry) => entry.attributes('aria-label')?.endsWith('No data')),
    ).toBe(true)
  })
})

describe('GhostLineChart readout', () => {
  it('shows every series at the focused point and hides on Escape', async () => {
    const { wrapper, chart } = setup()
    chart.value?.focusPoint({ seriesKey: 'platform', pointKey: '2027-W03' })
    await nextTick()
    await nextTick()
    const readout = wrapper.get('[data-part="readout"]')
    expect(readout.attributes('aria-hidden')).toBe('true')
    expect(readout.get('[data-part="readout-heading"]').text()).toBe('Week 3')
    expect(
      readout.findAll('[data-part="readout-row"]').map((row) => row.text()),
    ).toEqual(['Platform No data', 'Design 3'])
    expect(wrapper.find('[data-part="guide"]').exists()).toBe(true)
    expect(
      cell(wrapper, 'Platform, Week 3, Jan 18 to Jan 24: No data').hasAttribute(
        'data-inspected',
      ),
    ).toBe(true)
    await press(wrapper, 'Escape')
    expect(wrapper.find('[data-part="readout"]').exists()).toBe(false)
    // The plot keeps focus; the chart itself never consumes Escape.
    expect((await press(wrapper, 'Escape')).defaultPrevented).toBe(false)
    expect(document.activeElement?.getAttribute('role')).toBe('gridcell')
    // Moving to another observation shows it again.
    await press(wrapper, 'ArrowRight')
    await nextTick()
    expect(wrapper.find('[data-part="readout"]').exists()).toBe(true)
  })

  it('passes typed rows to the readout slot', async () => {
    const readoutSlot = vi.fn<
      (props: LineChartReadoutSlotProps<TeamSeries, WeekPoint>) => string
    >(() => 'custom')
    const custom = mount(GhostLineChart<TeamSeries, WeekPoint>, {
      props: { label: LABEL, series: teamSeries(), points: weeks },
      slots: { readout: readoutSlot },
      attachTo: document.body,
    })
    mounted = custom
    const exposed = custom.vm as unknown as LineChartExposed
    exposed.focusPoint({ seriesKey: 'design', pointKey: '2027-W04' })
    await nextTick()
    expect(custom.get('[data-part="readout"]').text()).toBe('custom')
    const props = readoutSlot.mock.lastCall?.[0]
    expect(props?.activeSeriesKey).toBe('design')
    expect(props?.point.start).toBe('2027-01-25')
    expect(
      props?.rows.map((row) => [
        row.series.teamId,
        row.value,
        row.text,
        row.marker,
        row.dash,
      ]),
    ).toEqual([
      ['T-1', 6, '6', 'circle', 'solid'],
      ['T-2', 0, '0', 'square', 'dashed'],
    ])
  })
})

describe('GhostLineChart reference lines', () => {
  const CAPACITY = [{ value: 8, label: 'Capacity' }]
  const TEXT = 'Reference line: Capacity at 8.'
  const lines = (wrapper: VueWrapper) =>
    wrapper.findAll('[data-part="reference-line"]')
  const labels = (wrapper: VueWrapper) =>
    wrapper.findAll('[data-part="reference-label"]')
  const yTicks = (wrapper: VueWrapper) =>
    wrapper
      .findAll('[data-part="axis-y"] [data-part="tick"]')
      .map((tick) => tick.text())
  const occurrences = (text: string, part: string) =>
    text.split(part).length - 1

  it('draws one line and one label behind the series', () => {
    const { wrapper } = setup({ referenceLines: CAPACITY })
    expect(lines(wrapper)).toHaveLength(1)
    expect(labels(wrapper)).toHaveLength(1)
    const line = lines(wrapper)[0]
    const label = labels(wrapper)[0]
    expect(line?.attributes()).toMatchObject({
      'data-reference-index': '0',
      stroke: 'currentColor',
      'stroke-width': '1',
      'stroke-dasharray': '12 4',
      x1: '40',
      x2: '544',
    })
    expect(line?.attributes('y1')).toBe(line?.attributes('y2'))
    expect(label?.attributes()).toMatchObject({
      'data-reference-index': '0',
      fill: 'currentColor',
      'text-anchor': 'start',
      'dominant-baseline': 'middle',
      x: '44',
    })
    expect(label?.text()).toBe('Capacity')

    const order = [
      ...wrapper.get('[data-part="drawing"]').element.children,
    ].map((element) => element.getAttribute('data-part'))
    expect(order.slice(0, 6)).toEqual([
      'axis-y',
      'axis-x',
      'baseline',
      'reference-line',
      'series',
      'series',
    ])
    expect(order.indexOf('reference-label')).toBeGreaterThan(
      order.lastIndexOf('series'),
    )
  })

  it('ends the summary with the text once, after the activation hint', () => {
    const { wrapper } = setup({ referenceLines: CAPACITY })
    const summary = wrapper.get('[data-part="summary"]').text()
    expect(summary).toMatch(
      /inspect values\. Press Enter to open a value\. Reference line: Capacity at 8\.$/,
    )
    expect(occurrences(summary, TEXT)).toBe(1)
    mounted?.unmount()

    const readOnly = setup({ referenceLines: CAPACITY, activatable: false })
    expect(readOnly.wrapper.get('[data-part="summary"]').text()).toMatch(
      /inspect values\. Reference line: Capacity at 8\.$/,
    )
  })

  it('adds the text once to the caption, also with a tableCaption override', () => {
    const { wrapper } = setup({
      referenceLines: CAPACITY,
      valuesTable: 'visible',
    })
    const caption = wrapper.get('caption')
    expect(caption.text()).toBe(`${LABEL}, exact values ${TEXT}`)
    expect(caption.get('[data-part="caption-reference-lines"]').text()).toBe(
      TEXT,
    )
    mounted?.unmount()

    const custom = setup({
      referenceLines: CAPACITY,
      valuesTable: 'visible',
      messages: { tableCaption: () => 'Numbers' },
    })
    expect(custom.wrapper.get('caption').text()).toBe(`Numbers ${TEXT}`)
  })

  it('leaves the legend, labels, readout, grid and table as they are without it', async () => {
    async function dataSurfaces(options: HostProps) {
      const { wrapper } = setup({ valuesTable: 'visible', ...options })
      cell(wrapper, W4).focus()
      await nextTick()
      const texts = (selector: string) =>
        wrapper.findAll(selector).map((entry) => entry.text())
      const result = {
        legend: texts('[data-part="legend-item"]'),
        directLabels: texts('[data-part="direct-label"]'),
        readout: texts('[data-part="readout-row"]'),
        rowCount: grid(wrapper).getAttribute('aria-rowcount'),
        gridName: grid(wrapper).getAttribute('aria-label'),
        rows: wrapper
          .findAll('[role="row"]')
          .map((row) => row.attributes('aria-label')),
        cells: wrapper
          .findAll('[role="gridcell"]')
          .map((entry) => entry.attributes('aria-label')),
        header: texts('thead th'),
        rowHeaders: texts('tbody th'),
        tableCells: texts('tbody td'),
        status: status(wrapper),
      }
      wrapper.unmount()
      return result
    }
    const plain = await dataSurfaces({})
    expect(plain.readout).toEqual(['Platform 6', 'Design 0'])
    expect(await dataSurfaces({ referenceLines: CAPACITY })).toEqual(plain)
  })

  it('formats the value without an observation', () => {
    const formatValue = vi.fn(
      (value: number, observation?: { series: TeamSeries }) =>
        observation ? String(value) : `${String(value)} issues`,
    )
    // 8.5 is neither a tick nor a measured value.
    const { wrapper } = setup({
      formatValue,
      referenceLines: [{ value: 8.5, label: 'Capacity' }],
    })
    const calls = formatValue.mock.calls.filter(([value]) => value === 8.5)
    expect(calls.length).toBeGreaterThan(0)
    expect(calls.every((call) => call[1] === undefined)).toBe(true)
    expect(wrapper.get('[data-part="summary"]').text()).toContain(
      'Reference line: Capacity at 8.5 issues.',
    )
  })

  it('replaces both texts with a referenceLineSummary override', () => {
    const { wrapper } = setup({
      referenceLines: CAPACITY,
      valuesTable: 'visible',
      messages: {
        referenceLineSummary: (
          entries: readonly LineChartReferenceLineText[],
        ) =>
          entries
            .map(({ line, valueText }) => `${line.label}=${valueText}`)
            .join(),
      },
    })
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(/ Capacity=8$/)
    expect(wrapper.get('[data-part="caption-reference-lines"]').text()).toBe(
      'Capacity=8',
    )
    expect(wrapper.text()).not.toContain('Reference line')
  })

  it('raises the automatic top tick to a line above every value', () => {
    const top = (wrapper: VueWrapper) =>
      Math.max(...yTicks(wrapper).map(Number))
    const { wrapper } = setup()
    expect(top(wrapper)).toBe(15)
    mounted?.unmount()

    const limited = setup({
      referenceLines: [{ value: 20, label: 'Capacity' }],
    })
    expect(top(limited.wrapper)).toBe(20)
    const gridlines = limited.wrapper
      .findAll('[data-part="gridline"]')
      .map((entry) => entry.attributes('y1'))
    expect(lines(limited.wrapper)[0]?.attributes('y1')).toBe(
      gridlines[yTicks(limited.wrapper).indexOf('20')],
    )
  })

  it('does not change the ticks of a fixed yDomain', () => {
    const plain = yTicks(setup({ yDomain: [0, 30] }).wrapper)
    mounted?.unmount()
    const { wrapper } = setup({
      yDomain: [0, 30],
      referenceLines: [{ value: 20.5, label: 'Capacity' }],
    })
    expect(yTicks(wrapper)).toEqual(plain)
    expect(lines(wrapper)).toHaveLength(1)
  })

  it('keeps the label when narrow and mirrors it in RTL', () => {
    const narrow = setup({
      referenceLines: CAPACITY,
      initialSize: { width: 375, height: 300 },
    })
    expect(narrow.wrapper.attributes('data-layout')).toBe('narrow')
    expect(narrow.wrapper.find('[data-part="direct-label"]').exists()).toBe(
      false,
    )
    expect(labels(narrow.wrapper)[0]?.text()).toBe('Capacity')
    mounted?.unmount()

    // The y axis takes 40 pixels at the right; the label starts 4 from it.
    const rtl = setup({ referenceLines: CAPACITY, dir: 'rtl' })
    expect(labels(rtl.wrapper)[0]?.attributes()).toMatchObject({
      x: '596',
      'text-anchor': 'end',
    })
  })

  it('keeps focus and announces nothing when the lines change', async () => {
    const { wrapper } = setup({ referenceLines: CAPACITY })
    const target = cell(wrapper, W4)
    target.focus()
    await nextTick()
    await wrapper.setProps({
      extra: { referenceLines: [{ value: 20, label: 'New capacity' }] },
    })
    expect(labels(wrapper)[0]?.text()).toBe('New capacity')
    expect(wrapper.get('[data-part="summary"]').text()).toContain(
      'Reference line: New capacity at 20.',
    )
    expect(document.activeElement).toBe(target)
    expect(target.getAttribute('tabindex')).toBe('0')
    expect(status(wrapper)).toBe('')
  })

  it('drops invalid entries with a warning and counts only kept ones', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = setup({
      referenceLines: [
        { value: Number.NaN, label: 'Broken' },
        { value: 3, label: ' ' },
        ...CAPACITY,
      ],
    })
    const messages = warn.mock.calls.map((call) => String(call[0]))
    expect(messages).toHaveLength(2)
    expect(messages[0]).toMatch(/GHOST117.*referenceLines\[0\].*NaN/s)
    expect(messages[1]).toMatch(/GHOST117.*referenceLines\[1\].*empty label/s)
    expect(
      [...lines(wrapper), ...labels(wrapper)].map((entry) =>
        entry.attributes('data-reference-index'),
      ),
    ).toEqual(['0', '0'])
    expect(wrapper.get('[data-part="summary"]').text()).toContain(TEXT)
    expect(wrapper.get('[data-part="summary"]').text()).not.toContain('Broken')
  })

  it('does not draw a line outside a fixed yDomain, warns once and still names it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = setup({
      yDomain: [0, 15],
      referenceLines: [
        { value: 20, label: 'High' },
        { value: 15, label: 'Top' },
        { value: -1, label: 'Low' },
      ],
      valuesTable: 'visible',
    })
    const messages = warn.mock.calls.map((call) => String(call[0]))
    expect(messages).toHaveLength(1)
    expect(messages[0]).toMatch(/GHOST118.*"High" at 20.*\[0, 15\]/s)
    expect(labels(wrapper).map((entry) => entry.text())).toEqual(['Top'])
    expect(lines(wrapper)[0]?.attributes('data-reference-index')).toBe('1')
    const text = 'Reference lines: High at 20, Top at 15, Low at -1.'
    expect(wrapper.get('[data-part="summary"]').text()).toContain(text)
    expect(wrapper.get('caption').text()).toContain(text)
  })

  it('renders nothing for them in the empty state', () => {
    const { wrapper } = setup({ series: [], referenceLines: CAPACITY })
    expect(wrapper.find('[data-part="empty"]').exists()).toBe(true)
    expect(lines(wrapper)).toHaveLength(0)
    expect(labels(wrapper)).toHaveLength(0)
    expect(wrapper.text()).not.toContain('Reference line')
  })
})

describe('GhostLineChart point positions', () => {
  // Weeks 1 to 4, with week 3 and 4 close together and a long pause before.
  const days: Readonly<Record<string, number>> = {
    '2027-W01': 0,
    '2027-W02': 7,
    '2027-W03': 97,
    '2027-W04': 100,
  }
  const four = weeks.slice(0, 4)
  const dayOf = (point: WeekPoint) => days[point.key] ?? NaN
  const markerX = (wrapper: VueWrapper) =>
    wrapper
      .findAll('[data-series-index="1"] > [data-part="marker"]')
      .map((marker) => {
        const [x = NaN] = (marker.attributes('d') ?? '')
          .slice(1)
          .trim()
          .split(' ')
          .map(Number)
        return x
      })
  const short = () => ({
    points: four,
    series: teamSeries().map((entry) => ({
      ...entry,
      values: entry.values.filter(({ pointKey }) => pointKey in days),
    })),
  })

  it('spaces markers, guide and cells by position and nothing else', async () => {
    const even = setup(short())
    const names = (wrapper: VueWrapper) =>
      wrapper
        .findAll('[role="gridcell"]')
        .map((entry) => entry.attributes('aria-label'))
    const evenNames = names(even.wrapper)
    const evenSummary = even.wrapper.get('[data-part="summary"]').text()
    const evenX = markerX(even.wrapper)
    even.wrapper.unmount()

    const { wrapper, chart } = setup({ ...short(), pointPosition: dayOf })
    const x = markerX(wrapper)
    const [first = NaN, second = NaN, third = NaN, last = NaN] = x
    expect(first).toBe(evenX[0])
    expect(last).toBe(evenX[3])
    expect((second - first) / (last - first)).toBeCloseTo(0.07, 3)
    expect((third - first) / (last - first)).toBeCloseTo(0.97, 3)
    expect(names(wrapper)).toEqual(evenNames)
    expect(wrapper.get('[data-part="summary"]').text()).toBe(evenSummary)

    // The arrow keys still go from point to point.
    chart.value?.focusPoint({ seriesKey: 'design', pointKey: '2027-W02' })
    await press(wrapper, 'ArrowRight')
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(
      /^Design, Week 3,/,
    )
    const guide = Number(wrapper.get('[data-part="guide"]').attributes('x1'))
    // The marker is a shape around its center.
    expect(Math.abs(guide - third)).toBeLessThan(6)
    // Week 2 is too close to week 1 for a label, and week 4 to week 3.
    expect(
      wrapper
        .findAll('[data-part="axis-x"] > [data-part="tick"]')
        .map((tick) => tick.text()),
    ).toEqual(['Week 1', 'Week 3'])
  })

  it('follows new points and a position function that is added later', async () => {
    const { wrapper } = setup(short())
    const evenX = markerX(wrapper)
    await wrapper.setProps({ extra: { pointPosition: dayOf } })
    const [first = NaN, second = NaN] = markerX(wrapper)
    expect(second - first).toBeLessThan((evenX[1] ?? NaN) - first)
    await wrapper.setProps({ points: four.slice(0, 2) })
    const [start = NaN, end = NaN] = markerX(wrapper)
    expect(start).toBe(evenX[0])
    expect(end).toBe(evenX[3])
  })

  it('spaces every point evenly and warns once when one does not grow', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const even = setup(short())
    const evenX = markerX(even.wrapper)
    even.wrapper.unmount()
    expect(warn).not.toHaveBeenCalled()

    const { wrapper } = setup({
      ...short(),
      pointPosition: (point: WeekPoint) =>
        point.key === '2027-W03' ? 7 : dayOf(point),
    })
    expect(markerX(wrapper)).toEqual(evenX)
    await nextTick()
    const messages = warn.mock.calls.map((call) => String(call[0]))
    expect(messages).toHaveLength(1)
    expect(messages[0]).toMatch(/GHOST119.*"2027-W03"/s)
  })

  it('does not place duplicates, which are dropped before', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const [one, ...rest] = four
    if (!one) throw new Error('missing week')
    setup({ ...short(), points: [one, one, ...rest], pointPosition: dayOf })
    const messages = warn.mock.calls.map((call) => String(call[0])).join()
    expect(messages).toMatch(/GHOST112/)
    expect(messages).not.toMatch(/GHOST119/)
  })
})

describe('GhostLineChart area and step', () => {
  const paths = (wrapper: VueWrapper, part: string) =>
    wrapper
      .findAll(`[data-part="${part}"]`)
      .map((path) => path.attributes('d') ?? '')
  const baseline = (wrapper: VueWrapper) =>
    wrapper.get('[data-part="baseline"]').attributes('y1') ?? ''
  /** Everything but the drawing. */
  const outside = (wrapper: VueWrapper) =>
    ['legend', 'summary', 'grid', 'table'].map((part) =>
      wrapper.get(`[data-part="${part}"]`).html(),
    )
  const table = { valuesTable: 'visible' }

  it('fills each run down to zero, before every line, and changes nothing else', () => {
    const plain = setup(table)
    const lines = paths(plain.wrapper, 'line')
    const markers = paths(plain.wrapper, 'marker')
    const rest = outside(plain.wrapper)
    expect(paths(plain.wrapper, 'area')).toEqual([])
    plain.wrapper.unmount()

    const { wrapper } = setup({ ...table, area: true })
    expect(paths(wrapper, 'line')).toEqual(lines)
    expect(paths(wrapper, 'marker')).toEqual(markers)
    expect(outside(wrapper)).toEqual(rest)
    // One fill for each line: the gap in a series stays empty.
    const zero = baseline(wrapper)
    expect(paths(wrapper, 'area')).toEqual(
      lines.map((line) => {
        const start = line.split(' ')[1] ?? ''
        return `${line} V ${zero} H ${start} Z`
      }),
    )
    const drawn = wrapper
      .findAll('[data-part="drawing"] [data-part]')
      .map((part) => part.attributes('data-part') ?? '')
    expect(drawn.lastIndexOf('area')).toBeLessThan(drawn.indexOf('series'))
    const area = wrapper.get('[data-part="area"][data-series-index="1"]')
    expect(area.attributes('fill')).toBe('currentColor')
    expect(area.attributes('fill-opacity')).toBe('0.15')
  })

  it('fills between the line and zero on both sides of it', () => {
    const { wrapper } = setup({
      area: true,
      points: weeks.slice(0, 2),
      series: [
        {
          key: 'a',
          label: 'A',
          teamId: 'T',
          values: [
            { pointKey: '2027-W01', value: 5 },
            { pointKey: '2027-W02', value: -5 },
          ],
        },
      ],
    })
    const zero = Number(baseline(wrapper))
    const [area = ''] = paths(wrapper, 'area')
    const [, , y1, , , y2] = area.split(' ')
    expect(Number(y1)).toBeLessThan(zero)
    expect(Number(y2)).toBeGreaterThan(zero)
    expect(area).toContain(` V ${String(zero)} H `)
  })

  it('holds each value until the next point, also under the fill', () => {
    const straight = setup(table)
    const markers = paths(straight.wrapper, 'marker')
    const rest = outside(straight.wrapper)
    const lines = paths(straight.wrapper, 'line')
    straight.wrapper.unmount()

    const { wrapper } = setup({ ...table, curve: 'step', area: true })
    expect(outside(wrapper)).toEqual(rest)
    expect(paths(wrapper, 'marker')).toEqual(markers)
    const steps = lines.map((line) =>
      line.replace(/L (\S+) (\S+)/g, 'H $1 V $2'),
    )
    expect(paths(wrapper, 'line')).toEqual(steps)
    paths(wrapper, 'area').forEach((area, i) => {
      expect(area.startsWith(`${steps[i] ?? 'no line'} V `)).toBe(true)
    })
  })

  it('draws no fill without zero on the scale, and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = setup({ area: true, yDomain: [2, 20] })
    expect(paths(wrapper, 'line').length).toBeGreaterThan(0)
    expect(paths(wrapper, 'area')).toEqual([])
    const messages = () =>
      warn.mock.calls
        .map((call) => String(call[0]))
        .filter((message) => message.includes('GHOST120'))
    expect(messages()).toHaveLength(1)
    expect(messages()[0]).toContain('[2, 20]')

    await wrapper.setProps({ extra: { area: true, yDomain: [0, 20] } })
    expect(paths(wrapper, 'area').length).toBeGreaterThan(0)
    expect(messages()).toHaveLength(1)
  })
})

describe('GhostLineChart bands and marked points', () => {
  const NORMAL = [{ from: 2, to: 6, label: 'Normal' }]
  const OUTAGE = [{ pointKey: '2027-W04', label: 'Outage' }]
  const BAND_TEXT = 'Reference band: Normal from 2 to 6.'
  const MARK_TEXT = 'Marked point: Outage at Week 4.'
  const parts = (wrapper: VueWrapper, part: string) =>
    wrapper.findAll(`[data-part="${part}"]`)
  const summary = (wrapper: VueWrapper) =>
    wrapper.get('[data-part="summary"]').text()

  it('draws them behind the series and their labels over it, in order', async () => {
    const { wrapper, chart } = setup({
      referenceLines: [{ value: 8, label: 'Capacity' }],
      referenceBands: NORMAL,
      referencePoints: OUTAGE,
      area: true,
    })
    // For the guide line.
    chart.value?.focusPoint({ seriesKey: 'platform', pointKey: '2027-W01' })
    await nextTick()
    await nextTick()
    const order = [
      ...wrapper.get('[data-part="drawing"]').element.children,
    ].map((element) => element.getAttribute('data-part'))
    expect(order.filter((part, i) => part !== order[i - 1])).toEqual([
      'axis-y',
      'axis-x',
      'baseline',
      'reference-band',
      'area',
      'reference-line',
      'reference-point',
      'series',
      'reference-band-label',
      'reference-label',
      'reference-point-label',
      'guide',
      'direct-label',
    ])
    // Two, so that no label is between them.
    expect(order.filter((part) => part === 'series')).toHaveLength(2)
    for (const part of ['band-label', 'label', 'point-label'])
      expect(
        wrapper.get(`[data-part="reference-${part}"]`).attributes(),
      ).toMatchObject({
        fill: 'currentColor',
        stroke: 'Canvas',
        'stroke-width': '3',
        'paint-order': 'stroke',
      })

    const band = wrapper.get('[data-part="reference-band"]')
    expect(band.get('rect').attributes()).toMatchObject({
      x: '40',
      width: '504',
      fill: 'currentColor',
      'fill-opacity': '0.08',
    })
    expect(band.findAll('line')).toHaveLength(2)
    const mark = wrapper.get('[data-part="reference-point"]').attributes()
    expect(mark).toMatchObject({
      'data-reference-index': '0',
      'stroke-dasharray': '2 4',
      y1: '40',
      y2: '292',
    })
    expect(Number(mark['x1'])).toBeCloseTo(centerOf(0, 3).x, 1)
    expect(mark['x1']).toBe(mark['x2'])
  })

  it('states each text once in the summary and once in the caption, in order', () => {
    const { wrapper } = setup({
      valuesTable: 'visible',
      referencePoints: OUTAGE,
      referenceBands: NORMAL,
      referenceLines: [{ value: 8, label: 'Capacity' }],
    })
    const texts = `Reference line: Capacity at 8. ${BAND_TEXT} ${MARK_TEXT}`
    expect(summary(wrapper).endsWith(` ${texts}`)).toBe(true)
    expect(wrapper.get('caption').text()).toBe(
      `${LABEL}, exact values ${texts}`,
    )
    expect(wrapper.get('[data-part="caption-reference-bands"]').text()).toBe(
      BAND_TEXT,
    )
    expect(wrapper.get('[data-part="caption-reference-points"]').text()).toBe(
      MARK_TEXT,
    )
    // Nowhere else: no legend item, cell name, readout row or table cell.
    expect(wrapper.get('[data-part="legend"]').text()).not.toMatch(/Normal|Out/)
    expect(grid(wrapper).outerHTML).not.toMatch(/Normal|Outage/)
    expect(wrapper.get('tbody').text()).not.toMatch(/Normal|Outage/)
  })

  it('uses the plural and the message overrides', () => {
    const { wrapper } = setup({
      referenceBands: [...NORMAL, { from: 8, to: 9, label: 'High' }],
      referencePoints: [...OUTAGE, { pointKey: '2027-W05', label: 'Fix' }],
    })
    expect(summary(wrapper)).toMatch(
      / Reference bands: Normal from 2 to 6, High from 8 to 9\. Marked points: Outage at Week 4, Fix at Week 5\.$/,
    )
    wrapper.unmount()
    const custom = setup({
      referenceBands: NORMAL,
      referencePoints: OUTAGE,
      messages: {
        referenceBandSummary: (bands: readonly LineChartReferenceBandText[]) =>
          bands.map((entry) => `${entry.fromText}-${entry.toText}`).join(),
        referencePointSummary: (
          marks: readonly LineChartReferencePointText[],
        ) => marks.map((entry) => entry.point.key).join(),
      },
    })
    expect(summary(custom.wrapper)).toMatch(/ 2-6 2027-W04$/)
  })

  it('covers both ends of a band with the automatic axis', () => {
    const { wrapper } = setup({
      referenceBands: [{ from: -4, to: 40, label: 'Wide' }],
    })
    const ticks = wrapper
      .findAll('[data-part="axis-y"] [data-part="tick"]')
      .map((tick) => Number(tick.text().replace('\u2212', '-')))
    expect(Math.min(...ticks)).toBeLessThanOrEqual(-4)
    expect(Math.max(...ticks)).toBeGreaterThanOrEqual(40)
  })

  it('follows a mark when its point moves or goes away', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = setup({ referencePoints: OUTAGE })
    const x = () =>
      parts(wrapper, 'reference-point').map((mark) => mark.attributes('x1'))
    const [before] = x()
    await wrapper.setProps({ points: weeks.slice(0, 5) })
    expect(x()).toHaveLength(1)
    expect(x()[0]).not.toBe(before)
    await wrapper.setProps({ points: weeks.slice(0, 3) })
    expect(x()).toEqual([])
    expect(summary(wrapper)).not.toContain('Marked point')
    expect(warn.mock.calls.map((call) => String(call[0])).join()).toMatch(
      /GHOST121.*referencePoints\[0\] has the unknown point key "2027-W04"/s,
    )
  })

  it('drops entries that cannot be used, with a warning each', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = setup({
      referenceBands: [
        { from: 6, to: 2, label: 'Upside down' },
        { from: 1, to: Number.NaN, label: 'Broken' },
        { from: 1, to: 2, label: ' ' },
        ...NORMAL,
      ],
      referencePoints: [
        { pointKey: 'nope', label: 'Lost' },
        { pointKey: '2027-W04', label: '' },
        ...OUTAGE,
      ],
    })
    for (const part of ['reference-band', 'reference-point']) {
      expect(parts(wrapper, part)).toHaveLength(1)
      expect(parts(wrapper, part)[0]?.attributes('data-reference-index')).toBe(
        '0',
      )
    }
    expect(summary(wrapper).endsWith(`${BAND_TEXT} ${MARK_TEXT}`)).toBe(true)
    const messages = warn.mock.calls
      .map((call) => String(call[0]))
      .filter((message) => message.includes('GHOST121'))
    expect(messages).toHaveLength(5)
    expect(messages.join()).toMatch(
      /Bands\[0\] has ends .*from 6 to 2.*Bands\[1\] has ends .*NaN.*Bands\[2\] has an empty label.*Points\[0\] has the unknown .*"nope".*Points\[1\] has an empty label/s,
    )
  })

  it('renders nothing for them in the empty state', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = setup({
      series: [],
      referenceBands: NORMAL,
      referencePoints: OUTAGE,
    })
    expect(wrapper.find('[data-reference-index]').exists()).toBe(false)
    expect(wrapper.text()).not.toMatch(/Normal|Outage/)
  })
})

describe('GhostLineChart development warnings', () => {
  it('warns for each dropped input', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    setup({
      series: [
        {
          key: 'a',
          label: 'A',
          teamId: 'T',
          values: [
            { pointKey: '2027-W01', value: 1 },
            { pointKey: '2027-W01', value: 2 },
            { pointKey: 'nowhere', value: 3 },
            { pointKey: '2027-W02', value: Number.NaN },
          ],
        },
        { key: 'a', label: 'A again', teamId: 'T', values: [] },
      ],
      points: [...weeks.slice(0, 2), ...weeks.slice(0, 1)],
      yDomain: [5, 1],
    })
    const codes = warn.mock.calls.map(
      (call) => /GHOST\d+/.exec(String(call[0]))?.[0],
    )
    expect(codes).toEqual(
      expect.arrayContaining(['GHOST112', 'GHOST113', 'GHOST114', 'GHOST116']),
    )
    expect(codes.filter((code) => code === 'GHOST114')).toHaveLength(2)
    expect(codes.filter((code) => code === 'GHOST112')).toHaveLength(2)
  })

  it('clips values outside a fixed domain and warns once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { wrapper } = setup({ yDomain: [0, 5] })
    const clipped = wrapper.findAll('[data-part="marker"][data-clipped]')
    expect(clipped.length).toBeGreaterThan(1)
    expect(
      warn.mock.calls.filter((call) => String(call[0]).includes('GHOST115')),
    ).toHaveLength(1)
    // The cell still states the value.
    expect(cell(wrapper, W4)).toBeTruthy()
  })
})

describe('GhostLineChart DOM size', () => {
  it('stays within the element budgets at the budget fixture', async () => {
    const { wrapper } = setup()
    const root = wrapper.element as HTMLElement
    const count = () => root.querySelectorAll('*').length
    expect(count()).toBeLessThanOrEqual(600)
    await wrapper.get('[data-part="table-toggle"]').trigger('click')
    expect(count()).toBeLessThanOrEqual(1400)
  })
})

describe('GhostLineChart measurement', () => {
  it('lays out at the measured size without remounting cells', async () => {
    let callback: ResizeObserverCallback | undefined
    class FakeResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        callback = cb
      }
      observe(): void {
        /* The test calls the callback directly. */
      }
      disconnect(): void {
        callback = undefined
      }
      unobserve(): void {
        /* Not used by the chart. */
      }
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    try {
      const { wrapper, chart } = setup()
      // Before the first measurement the initial layout is in place.
      expect(
        chart.value?.focusPoint({
          seriesKey: 'platform',
          pointKey: '2027-W04',
        }),
      ).toBe(true)
      const before = cell(wrapper, W4)
      const leftBefore = before.style.left
      const plot = wrapper.get('[data-part="plot"]').element as HTMLElement
      Object.defineProperty(plot, 'clientWidth', {
        value: 375,
        configurable: true,
      })
      Object.defineProperty(plot, 'clientHeight', {
        value: 320,
        configurable: true,
      })
      callback?.([], {} as ResizeObserver)
      await new Promise((resolve) => requestAnimationFrame(resolve))
      await nextTick()
      expect(wrapper.attributes('data-layout')).toBe('narrow')
      expect(wrapper.get('[data-part="drawing"]').attributes('viewBox')).toBe(
        '0 0 375 320',
      )
      expect(cell(wrapper, W4)).toBe(before)
      expect(before.style.left).not.toBe(leftBefore)
      expect(document.activeElement).toBe(before)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('GhostLineChart text size', () => {
  it('uses a label size set for the narrow layout, without a resize', async () => {
    const style = document.createElement('style')
    style.textContent =
      '[data-layout="narrow"] [data-part="tick"] { font-size: 24px }'
    document.head.append(style)
    // The plot keeps its size, so no resize is reported.
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640)
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(320)
    const { wrapper } = setup()
    const start = () => parseFloat(grid(wrapper).style.left)
    expect(start()).toBeCloseTo((40 / 640) * 100)
    await wrapper.setProps({ extra: { narrowBelow: 1000 } })
    await nextTick()
    expect(wrapper.attributes('data-layout')).toBe('narrow')
    expect(start()).toBeCloseTo((80 / 640) * 100)
    style.remove()
  })
})

describe('GhostLineChart hydration', () => {
  it.each([
    ['without reference lines', []],
    ['with a reference line', [{ value: 8, label: 'Capacity' }]],
  ])('hydrates server markup %s', async (_name, referenceLines) => {
    const { createSSRApp } = await import('vue')
    const { renderToString } = await import('vue/server-renderer')
    const app = () =>
      createSSRApp({
        render: () =>
          h(GhostLineChart, {
            label: LABEL,
            series: teamSeries(),
            points: weeks,
            activatable: true,
            xLabel: 'Week',
            valuesTable: 'visible',
            referenceLines,
          }),
      })
    const html = await renderToString(app())
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.append(container)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const instance = app()
    instance.mount(container)
    await nextTick()
    const messages = [...warn.mock.calls, ...error.mock.calls].map((call) =>
      String(call[0]),
    )
    expect(messages.filter((message) => /hydration/i.test(message))).toEqual([])
    expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(104)
    expect(
      container.querySelectorAll('[data-part="reference-line"]'),
    ).toHaveLength(referenceLines.length)
    instance.unmount()
  })
})
