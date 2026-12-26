import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef, type PropType } from 'vue'

import {
  scans,
  severitySeries,
  type ScanPoint,
  type SeveritySeries,
} from '../test-fixtures/bar-chart-findings'
import { teamSeries, weeks } from '../test-fixtures/line-chart-weekly-closures'
import type {
  BarChartActivation,
  BarChartExposed,
  BarChartMeasuredObservation,
  BarChartReadoutSlotProps,
} from './ghost-bar-chart'
import GhostBarChart from './GhostBarChart.vue'

/*
 * GhostBarChart behavior (docs/components/bar-chart-spec.md, "Test plan", Vue
 * tests). jsdom has no layout, so the chart keeps its `initialSize` layout
 * (640 × 320). Then column centers are 115, 265, 415 and 565 and a finding is
 * 12.6 pixels; rows are 63 pixels and a finding is 26.6 pixels.
 */

const LABEL = 'Findings by severity'

interface HostProps {
  series?: SeveritySeries[]
  points?: readonly ScanPoint[]
  [key: string]: unknown
}

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function setup(options: HostProps = {}, slots: Record<string, unknown> = {}) {
  const chart = shallowRef<BarChartExposed | null>(null)
  const activations: BarChartActivation<SeveritySeries, ScanPoint>[] = []
  const Host = defineComponent({
    props: {
      series: { type: Array as PropType<SeveritySeries[]>, required: true },
      points: { type: Array as PropType<readonly ScanPoint[]>, required: true },
      extra: {
        type: Object as PropType<Record<string, unknown>>,
        default: () => ({}),
      },
    },
    setup(props) {
      return () =>
        h(
          GhostBarChart<SeveritySeries, ScanPoint>,
          {
            ref: chart,
            label: LABEL,
            series: props.series,
            points: props.points,
            activatable: true,
            onActivate: (
              activation: BarChartActivation<SeveritySeries, ScanPoint>,
            ) => {
              activations.push(activation)
            },
            ...props.extra,
          },
          slots,
        )
    },
  })
  const { series = severitySeries(), points = scans, ...extra } = options
  const wrapper = mount(Host, {
    props: { series, points, extra },
    attachTo: document.body,
  })
  mounted = wrapper
  return { wrapper, chart, activations }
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

const status = (wrapper: VueWrapper) =>
  wrapper.get('[data-part="status"]').text()

const focusedName = () => document.activeElement?.getAttribute('aria-label')

async function press(
  key: string,
  init: KeyboardEventInit = {},
): Promise<KeyboardEvent> {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  document.activeElement?.dispatchEvent(event)
  await nextTick()
  return event
}

function pointer(
  target: Element,
  type: string,
  init: PointerEventInit & { pointerType?: string },
): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      button: 0,
      pointerId: 1,
      pointerType: 'mouse',
      ...init,
    }),
  )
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

/** Moves the mouse over the grid. Moves are read once per frame. */
async function hover(
  wrapper: VueWrapper,
  at: { x: number; y: number },
): Promise<void> {
  pointer(grid(wrapper), 'pointermove', { clientX: at.x, clientY: at.y })
  await new Promise((resolve) => requestAnimationFrame(resolve))
  await nextTick()
}

/** Frame coordinates of a value in a scan's column. */
const inColumn = (scan: number, value: number) => ({
  x: 115 + (scan - 1) * 150,
  y: 292 - value * 12.6,
})

const HIGH_2 = 'High, Scan 2, Dec 2: 6, total 18'
const CRITICAL_2 = 'Critical, Scan 2, Dec 2: 1, total 18'
const MISSING = 'Critical, Scan 3, Dec 3: No data, total 12, incomplete'

describe('GhostBarChart rendering', () => {
  it('has one grid row per series in a column chart', () => {
    const { wrapper } = setup()
    const summary = wrapper.get('[data-part="summary"]')
    expect(summary.text()).toBe(
      'Stacked bar chart, 3 series: Critical, High, Medium. 4 points from Scan 1 to Scan 4. Use the arrow keys to inspect values. Press Enter to open a value.',
    )
    expect(wrapper.attributes('data-orientation')).toBe('vertical')
    expect(wrapper.get('[role="grid"]').attributes()).toMatchObject({
      'aria-label': LABEL,
      'aria-readonly': 'true',
      'aria-rowcount': '3',
      'aria-colcount': '4',
      'aria-describedby': summary.attributes('id'),
    })
    const rows = wrapper.findAll('[role="row"]')
    expect(rows.map((row) => row.attributes('aria-label'))).toEqual([
      'Critical',
      'High',
      'Medium',
    ])
    expect(rows.map((row) => row.attributes('aria-rowindex'))).toEqual([
      '1',
      '2',
      '3',
    ])
    const cells = wrapper.findAll('[role="gridcell"]')
    expect(cells).toHaveLength(12)
    expect(cells[1]?.attributes()).toMatchObject({
      'aria-label': CRITICAL_2,
      'aria-colindex': '2',
    })
    expect(
      cells.filter((entry) => entry.attributes('tabindex') === '0'),
    ).toHaveLength(1)
    expect(cells[0]?.attributes('tabindex')).toBe('0')
  })

  it('has one grid row per point in a row chart', () => {
    const { wrapper } = setup({ orientation: 'horizontal' })
    expect(wrapper.attributes('data-orientation')).toBe('horizontal')
    expect(wrapper.get('[role="grid"]').attributes()).toMatchObject({
      'aria-rowcount': '4',
      'aria-colcount': '3',
    })
    const rows = wrapper.findAll('[role="row"]')
    expect(rows.map((row) => row.attributes('aria-label'))).toEqual([
      'Scan 1',
      'Scan 2',
      'Scan 3',
      'Scan 4',
    ])
    expect(
      rows[1]
        ?.findAll('[role="gridcell"]')
        .map((entry) => entry.attributes('aria-label')),
    ).toEqual([CRITICAL_2, HIGH_2, 'Medium, Scan 2, Dec 2: 11, total 18'])
    expect(cell(wrapper, HIGH_2).getAttribute('aria-colindex')).toBe('2')
  })

  it('names and marks zero and missing values', () => {
    const { wrapper } = setup()
    const missing = cell(wrapper, MISSING)
    expect(missing.hasAttribute('data-missing')).toBe(true)
    expect(missing.hasAttribute('data-activatable')).toBe(false)
    expect(missing.style.height).toBe('100%')
    expect(missing.style.width).toBe('25%')
    const zero = cell(wrapper, 'High, Scan 4, Dec 4: 0, total 0')
    expect(zero.hasAttribute('data-missing')).toBe(false)
    expect(zero.hasAttribute('data-activatable')).toBe(true)
    expect(wrapper.findAll('[data-part="zero-mark"]')).toHaveLength(1)
    expect(wrapper.findAll('[data-part="incomplete-mark"]')).toHaveLength(1)
  })

  it('shows a negated zero as 0', async () => {
    const { wrapper, activations } = setup({
      series: severitySeries().map((entry) => ({
        ...entry,
        values: [{ pointKey: 'scan-1', value: -0 }],
      })),
    })
    cell(wrapper, 'High, Scan 1, Dec 1: 0, total 0').focus()
    await press('Enter')
    expect(activations.map(({ value }) => value)).toEqual([0])
  })

  it('draws a patterned bar for every value with length', () => {
    const { wrapper } = setup()
    const series = wrapper.findAll('[data-part="series"]')
    expect(series.map((entry) => entry.attributes('data-pattern'))).toEqual([
      'solid',
      'diagonal',
      'dots',
    ])
    expect(
      series.map((entry) => entry.findAll('[data-part="bar"]').length),
    ).toEqual([2, 3, 3])
    expect(series[0]?.get('[data-part="bar"]').attributes('fill')).toBe(
      'currentColor',
    )
    const id = series[1]?.get('pattern').attributes('id') ?? ''
    expect(series[1]?.get('[data-part="bar"]').attributes('fill')).toBe(
      `url(#${id})`,
    )
    expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1)
  })

  it('takes a pattern from the series', () => {
    const { wrapper } = setup({
      series: severitySeries().map((entry) => ({
        ...entry,
        pattern: 'solid' as const,
      })),
    })
    expect(wrapper.find('pattern').exists()).toBe(false)
    expect(
      wrapper
        .findAll('[data-part="legend-item"]')
        .map((item) => item.attributes('data-pattern')),
    ).toEqual(['solid', 'solid', 'solid'])
  })

  it('shows a legend only with two or more series', async () => {
    const { wrapper } = setup()
    const legend = wrapper.get('[data-part="legend"]')
    expect(legend.attributes('aria-label')).toBe('Series')
    expect(
      legend.findAll('[data-part="legend-item"]').map((item) => item.text()),
    ).toEqual(['Critical', 'High', 'Medium'])
    await wrapper.setProps({ series: severitySeries().slice(1, 2) })
    expect(wrapper.find('[data-part="legend"]').exists()).toBe(false)
  })

  it('leaves totals out for one series and when they are off', async () => {
    const { wrapper } = setup({ series: severitySeries().slice(1, 2) })
    expect(cell(wrapper, 'High, Scan 2, Dec 2: 6')).toBeTruthy()
    await wrapper.setProps({
      series: severitySeries(),
      extra: { totals: false, valuesTable: 'visible' },
    })
    expect(cell(wrapper, 'High, Scan 2, Dec 2: 6')).toBeTruthy()
    expect(wrapper.findAll('thead th').map((entry) => entry.text())).toEqual([
      'Point',
      'Critical',
      'High',
      'Medium',
    ])
    // The missing value is still marked in the drawing.
    expect(wrapper.find('[data-part="incomplete-mark"]').exists()).toBe(true)
  })

  it('uses formatValue, locale, axis titles and messages', async () => {
    const seen: (string | undefined)[] = []
    const { wrapper } = setup({
      pointLabel: 'Scan',
      valueLabel: 'Findings',
      formatValue: (
        value: number,
        observation?: BarChartMeasuredObservation<SeveritySeries, ScanPoint>,
      ) => {
        seen.push(observation?.series.severity)
        return `${String(value)} found`
      },
      messages: {
        noData: 'Not scanned',
        incompleteTotal: (value: string) => `at least ${value}`,
      },
    })
    expect(
      cell(wrapper, 'High, Scan 2, Dec 2: 6 found, total 18 found'),
    ).toBeTruthy()
    expect(
      cell(
        wrapper,
        'Critical, Scan 3, Dec 3: Not scanned, total at least 12 found',
      ),
    ).toBeTruthy()
    expect(seen).toContain('medium')
    expect(seen).toContain(undefined)
    expect(
      wrapper
        .findAll('[data-part="axis-title"]')
        .map((title) => title.text())
        .sort(),
    ).toEqual(['Findings', 'Scan'])
    await wrapper.setProps({
      extra: { locale: 'de-DE' },
      series: severitySeries().map((entry) => ({
        ...entry,
        values: entry.values.map((value) => ({
          ...value,
          value: value.value * 1000,
        })),
      })),
    })
    expect(
      cell(wrapper, 'High, Scan 2, Dec 2: 6.000, total 18.000'),
    ).toBeTruthy()
  })

  it('mirrors the plot in RTL', () => {
    const { wrapper } = setup({ dir: 'rtl' })
    expect(wrapper.attributes('data-dir')).toBe('rtl')
    // Physical left offsets, with the first point at the right.
    const first = cell(wrapper, 'Medium, Scan 1, Dec 1: 9, total 14')
    const second = cell(wrapper, 'Medium, Scan 2, Dec 2: 11, total 18')
    expect(parseFloat(first.style.left)).toBeGreaterThan(
      parseFloat(second.style.left),
    )
  })

  it('follows a direction change of the page, and back, without a `dir` prop', async () => {
    const first = 'Medium, Scan 1, Dec 1: 9, total 14'
    const second = 'Medium, Scan 2, Dec 2: 11, total 18'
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
          .get('[data-part="axis-value"] [data-part="tick"]')
          .attributes('text-anchor'),
      ).toBe(dir === 'ltr' ? 'end' : 'start')
      cell(wrapper, first).focus()
      await press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft')
      expect(focusedName()).toBe(second)
    }
    await expectDirection('ltr')
    document.body.setAttribute('dir', 'rtl')
    await expectDirection('rtl')
    document.body.removeAttribute('dir')
    await expectDirection('ltr')
  })

  it('marks the opened value in the plot and the table', async () => {
    const { wrapper } = setup({
      openedPoint: { seriesKey: 'high', pointKey: 'scan-2' },
      valuesTable: 'visible',
    })
    expect(cell(wrapper, HIGH_2).getAttribute('aria-current')).toBe('true')
    expect(wrapper.findAll('[data-opened]')).toHaveLength(2)
    await wrapper.setProps({
      extra: { openedPoint: { seriesKey: 'high', pointKey: 'gone' } },
    })
    expect(wrapper.find('[data-opened]').exists()).toBe(false)
  })

  it('accepts line chart series unchanged', () => {
    const { wrapper } = setup({
      // Typed as the fixture's series only for this file's host component.
      series: teamSeries() as unknown as SeveritySeries[],
      points: weeks as unknown as readonly ScanPoint[],
    })
    expect(
      cell(wrapper, 'Platform, Week 4, Jan 25 to Jan 31: 6, total 6'),
    ).toBeTruthy()
  })
})

describe('GhostBarChart keyboard', () => {
  it('follows the columns and stops at the edges', async () => {
    const { wrapper } = setup()
    cell(wrapper, 'Critical, Scan 1, Dec 1: 2, total 14').focus()
    await press('ArrowRight')
    expect(focusedName()).toBe(CRITICAL_2)
    await press('ArrowDown')
    expect(focusedName()).toBe(HIGH_2)
    await press('Home')
    expect(focusedName()).toBe('High, Scan 1, Dec 1: 3, total 14')
    await press('ArrowLeft')
    expect(focusedName()).toBe('High, Scan 1, Dec 1: 3, total 14')
    await press('End')
    expect(focusedName()).toBe('High, Scan 4, Dec 4: 0, total 0')
    await press('Home', { ctrlKey: true })
    expect(focusedName()).toBe('Critical, Scan 1, Dec 1: 2, total 14')
    await press('ArrowUp')
    expect(focusedName()).toBe('Critical, Scan 1, Dec 1: 2, total 14')
    await press('End', { ctrlKey: true })
    expect(focusedName()).toBe('Medium, Scan 4, Dec 4: 0, total 0')
  })

  it('follows the rows in a row chart', async () => {
    const { wrapper } = setup({ orientation: 'horizontal' })
    cell(wrapper, 'Critical, Scan 1, Dec 1: 2, total 14').focus()
    await press('ArrowRight')
    expect(focusedName()).toBe('High, Scan 1, Dec 1: 3, total 14')
    await press('ArrowDown')
    expect(focusedName()).toBe(HIGH_2)
    await press('Home')
    expect(focusedName()).toBe(CRITICAL_2)
    await press('ArrowLeft')
    expect(focusedName()).toBe(CRITICAL_2)
    await press('End')
    expect(focusedName()).toBe('Medium, Scan 2, Dec 2: 11, total 18')
    await press('Home', { ctrlKey: true })
    expect(focusedName()).toBe('Critical, Scan 1, Dec 1: 2, total 14')
    await press('End', { ctrlKey: true })
    expect(focusedName()).toBe('Medium, Scan 4, Dec 4: 0, total 0')
  })

  it.each(['vertical', 'horizontal'] as const)(
    'swaps Left and Right in RTL (%s)',
    async (orientation) => {
      const { wrapper } = setup({ orientation, dir: 'rtl' })
      cell(wrapper, 'Critical, Scan 1, Dec 1: 2, total 14').focus()
      await press('ArrowLeft')
      expect(focusedName()).toBe(
        orientation === 'vertical'
          ? CRITICAL_2
          : 'High, Scan 1, Dec 1: 3, total 14',
      )
      await press('ArrowRight')
      expect(focusedName()).toBe('Critical, Scan 1, Dec 1: 2, total 14')
    },
  )

  it('activates with Enter and says why a value cannot open', async () => {
    const { wrapper, activations } = setup({
      activatable: ({
        value,
      }: BarChartMeasuredObservation<SeveritySeries, ScanPoint>) => value > 0,
    })
    cell(wrapper, HIGH_2).focus()
    await press('Enter')
    expect(activations).toHaveLength(1)
    expect(activations[0]).toMatchObject({
      seriesKey: 'high',
      pointKey: 'scan-2',
      value: 6,
      origin: 'plot',
      series: { severity: 'high' },
      point: { scanId: 2 },
    })
    expect(status(wrapper)).toBe('')
    cell(wrapper, MISSING).focus()
    await press('Enter')
    expect(status(wrapper)).toContain(
      'No data for Critical, Scan 3. There is nothing to open.',
    )
    cell(wrapper, 'High, Scan 4, Dec 4: 0, total 0').focus()
    await press('Enter')
    expect(status(wrapper)).toContain('High, Scan 4 cannot be opened.')
    expect(activations).toHaveLength(1)
  })
})

describe('GhostBarChart pointer', () => {
  it('activates the segment under a mouse press', async () => {
    const { wrapper, activations } = setup()
    // Inside the thin Critical segment's cell box, but on High.
    await pointerPress(wrapper, inColumn(2, 16.8))
    expect(focusedName()).toBe(HIGH_2)
    await pointerPress(wrapper, inColumn(2, 17.5))
    expect(activations.map(({ seriesKey }) => seriesKey)).toEqual([
      'high',
      'critical',
    ])
  })

  it('only focuses beside or above the bar', async () => {
    const { wrapper, activations } = setup()
    await pointerPress(wrapper, { x: 45, y: 290 })
    expect(focusedName()).toBe('Medium, Scan 1, Dec 1: 9, total 14')
    expect(activations).toHaveLength(0)
  })

  it('focuses on the first tap and activates on the second', async () => {
    const { wrapper, activations } = setup()
    await pointerPress(wrapper, inColumn(2, 16.8), 'touch')
    expect(focusedName()).toBe(CRITICAL_2)
    expect(activations).toHaveLength(0)
    await pointerPress(wrapper, inColumn(2, 16.8), 'touch')
    expect(activations.map(({ seriesKey }) => seriesKey)).toEqual(['critical'])
  })

  it('acts exactly on a bare click of a cell', async () => {
    const { wrapper, activations } = setup()
    cell(wrapper, CRITICAL_2).click()
    await nextTick()
    expect(activations).toHaveLength(1)
    expect(activations[0]).toMatchObject({
      seriesKey: 'critical',
      pointKey: 'scan-2',
    })
  })

  it('keeps the readout until the pointer leaves the plot frame', async () => {
    const { wrapper } = setup({ orientation: 'horizontal' })
    const plot = wrapper.get('[data-part="plot"]').element
    const heading = () => {
      const readout = wrapper.find('[data-part="readout-heading"]')
      return readout.exists() ? readout.text() : undefined
    }
    await hover(wrapper, { x: 150, y: 130 })
    expect(heading()).toBe('Scan 2')
    // Sideways off the rows, into the label area.
    pointer(grid(wrapper), 'pointerleave', {
      clientX: 40,
      clientY: 130,
      relatedTarget: plot,
    })
    await nextTick()
    expect(heading()).toBe('Scan 2')
    pointer(plot, 'pointerleave', {
      clientX: 40,
      clientY: 400,
      relatedTarget: document.body,
    })
    await nextTick()
    expect(heading()).toBeUndefined()
  })
})

describe('GhostBarChart readout', () => {
  it('lists every series and the total, and hides on Escape', async () => {
    const { wrapper } = setup()
    cell(wrapper, 'Medium, Scan 3, Dec 3: 4, total 12, incomplete').focus()
    await nextTick()
    const readout = wrapper.get('[data-part="readout"]')
    expect(readout.attributes('aria-hidden')).toBe('true')
    expect(
      Array.from(readout.element.children, (part) => part.textContent.trim()),
    ).toEqual([
      'Scan 3',
      'Critical No data',
      'High 8',
      'Medium 4',
      'Total 12, incomplete',
    ])
    expect(
      readout.get('[data-part="readout-total"]').attributes('data-incomplete'),
    ).toBe('')
    expect(
      wrapper.get('[data-part="bar"][data-inspected]').attributes(),
    ).toMatchObject({ 'data-point-index': '2' })
    expect(wrapper.find('[data-part="guide"]').exists()).toBe(true)
    await press('Escape')
    expect(wrapper.find('[data-part="readout"]').exists()).toBe(false)
    expect((await press('Escape')).defaultPrevented).toBe(false)
  })

  it('passes records, patterns and the total to the slot', async () => {
    const seen: BarChartReadoutSlotProps<SeveritySeries, ScanPoint>[] = []
    const { wrapper } = setup(
      {},
      {
        readout: (
          slot: BarChartReadoutSlotProps<SeveritySeries, ScanPoint>,
        ) => {
          seen.push(slot)
          return h('p', { class: 'custom' }, slot.point.label)
        },
      },
    )
    cell(wrapper, HIGH_2).focus()
    await nextTick()
    expect(wrapper.get('.custom').text()).toBe('Scan 2')
    const last = seen.at(-1)
    expect(last?.activeSeriesKey).toBe('high')
    expect(last?.point.scanId).toBe(2)
    expect(last?.total).toEqual({ value: 18, incomplete: false, text: '18' })
    expect(
      last?.rows.map(({ series, value, pattern }) => [
        series.severity,
        value,
        pattern,
      ]),
    ).toEqual([
      ['critical', 1, 'solid'],
      ['high', 6, 'diagonal'],
      ['medium', 11, 'dots'],
    ])
  })
})

describe('GhostBarChart values table', () => {
  it('has a row per point and a total column in both orientations', async () => {
    const { wrapper } = setup({ pointLabel: 'Scan' })
    const toggle = wrapper.get('[data-part="table-toggle"]')
    expect(toggle.text()).toBe('Show exact values')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    const text = () =>
      wrapper
        .findAll('tr')
        .map((row) =>
          row.findAll('th, td').map((entry) => entry.element.textContent),
        )
    const table = text()
    expect(table[0]?.map((entry) => entry.trim())).toEqual([
      'Scan',
      'Critical',
      'High',
      'Medium',
      'Total',
    ])
    expect(table).toHaveLength(5)
    expect(table[3]?.[0]?.trim()).toBe('Scan 3, Dec 3')
    expect(table[3]?.[1]?.trim()).toBe('No data')
    expect(table[3]?.[2]?.replace(/\s+/g, ' ').trim()).toBe('8, High, Scan 3')
    expect(table[3]?.[4]?.trim()).toBe('12, incomplete')
    expect(wrapper.get('caption').text()).toBe(
      'Findings by severity, exact values',
    )
    await wrapper.setProps({
      extra: { orientation: 'horizontal', pointLabel: 'Scan' },
    })
    expect(text()).toEqual(table)
  })

  it('activates from a table button and keeps focus on it', async () => {
    const { wrapper, activations } = setup({ valuesTable: 'visible' })
    const button = wrapper.findAll('[data-part="table-button"]')[0]
    await button?.trigger('click')
    expect(activations[0]).toMatchObject({
      seriesKey: 'critical',
      pointKey: 'scan-1',
      origin: 'table',
    })
    expect(document.activeElement).toBe(button?.element)
  })

  it('emits the open state and follows a controlled one', async () => {
    const onUpdate = vi.fn()
    const { wrapper } = setup({
      valuesTableOpen: false,
      'onUpdate:valuesTableOpen': onUpdate,
    })
    await wrapper.get('[data-part="table-toggle"]').trigger('click')
    expect(onUpdate).toHaveBeenCalledWith(true)
    expect(wrapper.find('table').exists()).toBe(false)
  })
})

describe('GhostBarChart focus and data changes', () => {
  it('focuses a plot cell or a table button on request', async () => {
    const { wrapper, chart } = setup({ valuesTable: 'visible' })
    const ref = { seriesKey: 'high', pointKey: 'scan-2' }
    expect(chart.value?.focusPoint(ref)).toBe(true)
    await nextTick()
    expect(focusedName()).toBe(HIGH_2)
    expect(cell(wrapper, HIGH_2).tabIndex).toBe(0)
    expect(chart.value?.focusPoint(ref, { origin: 'table' })).toBe(true)
    expect(document.activeElement?.getAttribute('data-part')).toBe(
      'table-button',
    )
    expect(chart.value?.focusPlot()).toBe(true)
    expect(focusedName()).toBe(HIGH_2)
    expect(
      chart.value?.focusPoint({ seriesKey: 'high', pointKey: 'gone' }),
    ).toBe(false)
    expect(focusedName()).toBe(HIGH_2)
  })

  it('keeps focus on the same value when the orientation changes', async () => {
    const { wrapper } = setup()
    cell(wrapper, HIGH_2).focus()
    await wrapper.setProps({ extra: { orientation: 'horizontal' } })
    await nextTick()
    expect(focusedName()).toBe(HIGH_2)
    expect(document.activeElement).toBe(cell(wrapper, HIGH_2))
    expect(cell(wrapper, HIGH_2).tabIndex).toBe(0)
    await press('ArrowRight')
    expect(focusedName()).toBe('Medium, Scan 2, Dec 2: 11, total 18')
  })

  it('reads the axis sizes again when the orientation changes', async () => {
    const style = document.createElement('style')
    style.textContent =
      '[data-orientation="horizontal"] { --ghost-bar-chart-point-axis-size: 180px }'
    document.head.append(style)
    // The plot keeps its size, so no resize is reported.
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640)
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(320)
    const { wrapper } = setup()
    await wrapper.setProps({ extra: { orientation: 'horizontal' } })
    await nextTick()
    expect(parseFloat(grid(wrapper).style.left)).toBeCloseTo((180 / 640) * 100)
    style.remove()
  })

  it('keeps cells across a data change and moves focus from a removed one', async () => {
    const { wrapper } = setup()
    const medium = cell(wrapper, 'Medium, Scan 2, Dec 2: 11, total 18')
    cell(wrapper, HIGH_2).focus()
    await wrapper.setProps({
      series: severitySeries().filter(({ key }) => key !== 'high'),
    })
    await nextTick()
    expect(focusedName()).toBe('Medium, Scan 2, Dec 2: 11, total 12')
    expect(document.activeElement).toBe(medium)
  })

  describe('with focus on a table button', () => {
    const ref = { seriesKey: 'high', pointKey: 'scan-2' }
    function setupTable() {
      const result = setup({ valuesTable: 'visible' })
      result.chart.value?.focusPoint(ref, { origin: 'table' })
      expect(buttonText()).toBe('6, High, Scan 2')
      return result
    }
    const buttonText = () =>
      document.activeElement?.getAttribute('data-part') === 'table-button'
        ? document.activeElement.textContent.replace(/\s+/g, ' ').trim()
        : undefined

    it('keeps it on the same button when the points are reordered', async () => {
      const { wrapper } = setupTable()
      await wrapper.setProps({ points: [...scans].reverse() })
      expect(buttonText()).toBe('6, High, Scan 2')
    })

    it('moves it to the button that takes the place of a removed one', async () => {
      const { wrapper } = setupTable()
      await wrapper.setProps({
        series: severitySeries().filter(({ key }) => key !== 'high'),
      })
      expect(buttonText()).toBe('11, Medium, Scan 2')
    })

    it('moves it to the plot when the value cannot be opened any more', async () => {
      const { wrapper } = setupTable()
      await wrapper.setProps({
        extra: { valuesTable: 'visible', activatable: false },
      })
      expect(focusedName()).toBe(HIGH_2)
      expect(cell(wrapper, HIGH_2).tabIndex).toBe(0)
    })

    it('moves it to the empty state when nothing is charted', async () => {
      const { wrapper } = setupTable()
      await wrapper.setProps({ points: [] })
      expect(document.activeElement?.getAttribute('data-part')).toBe('empty')
      expect(status(wrapper)).toBe('No data to chart')
    })
  })

  it('leaves focus outside the chart alone when the data changes', async () => {
    const { wrapper } = setup({ valuesTable: 'visible' })
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    await wrapper.setProps({ points: [...scans].reverse() })
    expect(document.activeElement).toBe(outside)
  })

  it('keeps inspecting under a resting pointer when the data refreshes', async () => {
    const { wrapper } = setup()
    await hover(wrapper, inColumn(2, 9))
    const heading = () => wrapper.find('[data-part="readout-heading"]')
    expect(heading().text()).toBe('Scan 2')
    await wrapper.setProps({ series: severitySeries() })
    expect(heading().text()).toBe('Scan 2')
    expect(grid(wrapper).hasAttribute('data-press-activates')).toBe(true)
    // The pointer has not moved, so it now rests on another scan's column.
    await wrapper.setProps({ points: [...scans].reverse() })
    expect(heading().text()).toBe('Scan 3')
    // A readout that Escape hid stays hidden until the value changes.
    await press('Escape')
    expect(heading().exists()).toBe(false)
    await wrapper.setProps({ series: severitySeries() })
    expect(heading().exists()).toBe(false)
  })

  it('acts on the pressed value when the data changes during a press', async () => {
    const { wrapper, activations } = setup({
      series: severitySeries().map((entry) => ({ ...entry, values: [] })),
    })
    // The last series, at a point where nothing is measured.
    const names = wrapper
      .findAll('[role="gridcell"]')
      .map((entry) => entry.attributes('aria-label') ?? '')
    const last = names.filter((name) => name.includes('Scan 2')).at(-1)
    cell(wrapper, last ?? '').focus()
    const at = { clientX: 265, clientY: 200 }
    pointer(grid(wrapper), 'pointerdown', at)
    await wrapper.setProps({
      series: severitySeries()
        .slice(0, 1)
        .map((entry) => ({ ...entry, values: [] })),
    })
    const errors: unknown[] = []
    wrapper.vm.$.appContext.config.errorHandler = (error) => {
      errors.push(error)
    }
    pointer(grid(wrapper), 'pointerup', at)
    await nextTick()
    expect(errors).toEqual([])
    expect(focusedName()).toBe('Critical, Scan 2, Dec 2: No data')

    // A tap that began on the focused value never opens the one that a
    // reorder put in its place.
    await wrapper.setProps({ series: severitySeries() })
    cell(wrapper, HIGH_2).focus()
    // Inside High at scan 2 now, and at scan 3 after the reorder.
    const { x, y } = inColumn(2, 11.5)
    const init = { clientX: x, clientY: y, pointerType: 'touch' }
    pointer(grid(wrapper), 'pointerdown', init)
    await wrapper.setProps({ points: [...scans].reverse() })
    pointer(grid(wrapper), 'pointerup', init)
    await nextTick()
    expect(activations).toEqual([])
  })

  it('shows the empty state for no points or no series', async () => {
    const { wrapper, chart } = setup({ points: [] })
    expect(wrapper.get('[data-part="empty"]').text()).toBe('No data to chart')
    expect(wrapper.find('[role="grid"]').exists()).toBe(false)
    expect(chart.value?.focusPlot()).toBe(false)
    await wrapper.setProps({ points: scans, series: [] })
    expect(wrapper.find('[data-part="empty"]').exists()).toBe(true)
    await wrapper.setProps({ series: severitySeries() })
    expect(wrapper.find('[role="grid"]').exists()).toBe(true)
  })

  it('charts "No data" when nothing is measured', () => {
    const { wrapper } = setup({
      series: severitySeries().map((entry) => ({ ...entry, values: [] })),
    })
    expect(cell(wrapper, 'High, Scan 2, Dec 2: No data')).toBeTruthy()
    expect(wrapper.findAll('[data-part="incomplete-mark"]')).toHaveLength(4)
    expect(wrapper.find('[data-part="bar"]').exists()).toBe(false)
  })
})

describe('GhostBarChart development warnings', () => {
  function codes(run: () => void) {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    run()
    return warn.mock.calls.map(
      (call) => /GHOST\d+/.exec(String(call[0]))?.[0] ?? '',
    )
  }

  it('warns about dropped input and a domain without zero', () => {
    const seen = codes(() => {
      const [critical, high] = severitySeries()
      if (!critical || !high) throw new Error('missing fixture')
      setup({
        series: [
          {
            ...critical,
            values: [
              { pointKey: 'scan-1', value: 1 },
              { pointKey: 'scan-1', value: 2 },
              { pointKey: 'nowhere', value: 3 },
              { pointKey: 'scan-2', value: Number.NaN },
            ],
          },
          { ...high, key: 'critical' },
        ],
        valueDomain: [5, 10],
      })
    })
    expect(new Set(seen)).toEqual(
      new Set(['GHOST150', 'GHOST151', 'GHOST152', 'GHOST154']),
    )
  })

  it('cuts a segment off at a fixed domain and warns once', () => {
    let wrapper: VueWrapper | undefined
    const seen = codes(() => {
      wrapper = setup({ valueDomain: [0, 10] }).wrapper
    })
    expect(seen.filter((code) => code === 'GHOST153')).toHaveLength(1)
    expect(
      wrapper?.findAll('[data-part="bar"][data-clipped]').length,
    ).toBeGreaterThan(0)
    // The cell still states the value.
    expect(wrapper && cell(wrapper, HIGH_2)).toBeTruthy()
  })

  it('does not call a bar cut off when it ends on the fixed domain', () => {
    // More digits than a rounded sum keeps, as in measured data.
    const largest = 7.483920193847561
    let wrapper: VueWrapper | undefined
    const seen = codes(() => {
      wrapper = setup({
        series: severitySeries()
          .slice(0, 1)
          .map((entry) => ({
            ...entry,
            values: [{ pointKey: 'scan-1', value: largest }],
          })),
        valueDomain: [0, largest],
      }).wrapper
    })
    expect(seen).toEqual([])
    expect(wrapper?.find('[data-clipped]').exists()).toBe(false)
  })

  it('warns when patterns repeat', () => {
    const series = Array.from({ length: 7 }, (_, i) => ({
      key: `s${String(i)}`,
      label: `S${String(i)}`,
      severity: 'high' as const,
      values: [{ pointKey: 'scan-1', value: 1 }],
    }))
    expect(
      codes(() => {
        setup({ series })
      }),
    ).toEqual(['GHOST155'])
    mounted?.unmount()
    vi.restoreAllMocks()
    expect(
      codes(() => {
        setup({
          series: series.map((entry, i) =>
            i === 6 ? { ...entry, pattern: 'solid' as const } : entry,
          ),
        })
      }),
    ).toEqual([])
  })
})

describe('GhostBarChart DOM size', () => {
  it.each(['vertical', 'horizontal'] as const)(
    'stays within the element budgets (%s)',
    async (orientation) => {
      const points = Array.from({ length: 26 }, (_, i) => ({
        key: `p${String(i)}`,
        label: `P${String(i)}`,
        scanId: i,
      }))
      const { wrapper } = setup({
        orientation,
        points,
        series: Array.from({ length: 4 }, (_, s) => ({
          key: `s${String(s)}`,
          label: `S${String(s)}`,
          severity: 'high' as const,
          values: points.map((point, i) => ({
            pointKey: point.key,
            value: ((s + i) % 7) + 1,
          })),
        })),
      })
      const root = wrapper.element as HTMLElement
      const count = () => root.querySelectorAll('*').length
      expect(count()).toBeLessThanOrEqual(600)
      await wrapper.get('[data-part="table-toggle"]').trigger('click')
      expect(count()).toBeLessThanOrEqual(1400)
    },
  )
})

describe('GhostBarChart hydration', () => {
  it('hydrates two charts without mismatches or shared pattern ids', async () => {
    const { createSSRApp } = await import('vue')
    const { renderToString } = await import('vue/server-renderer')
    const app = () =>
      createSSRApp({
        render: () =>
          (['vertical', 'horizontal'] as const).map((orientation) =>
            h(GhostBarChart, {
              label: orientation,
              series: severitySeries(),
              points: scans,
              orientation,
              activatable: true,
              pointLabel: 'Scan',
            }),
          ),
      })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(app())
    document.body.append(container)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const instance = app()
    instance.mount(container)
    await nextTick()
    const logged = [...warn.mock.calls, ...error.mock.calls].map((call) =>
      String(call[0]),
    )
    expect(logged).toEqual([])
    const ids = Array.from(
      container.querySelectorAll('[id]'),
      (element) => element.id,
    )
    expect(new Set(ids).size).toBe(ids.length)
    expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(24)
    instance.unmount()
  })
})
