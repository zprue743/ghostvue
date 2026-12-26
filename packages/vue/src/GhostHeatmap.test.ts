import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostHeatmapActivation,
  GhostHeatmapExposed,
  GhostHeatmapReadoutSlotProps,
} from './ghost-heatmap'
import type { LineChartPoint, LineChartSeries } from './ghost-line-chart'
import GhostHeatmap from './GhostHeatmap.vue'

/*
 * GhostHeatmap behavior (docs/components/heatmap-spec.md, "Test plan"). jsdom has
 * no layout, so `elementFromPoint` is replaced by the cell a test points at.
 */

const points: LineChartPoint[] = [
  { key: '9', label: '09:00' },
  { key: '10', label: '10:00', description: 'Stand-up' },
  { key: '11', label: '11:00' },
]
const row = (
  key: string,
  label: string,
  ...values: (number | undefined)[]
): LineChartSeries => ({
  key,
  label,
  values: values.flatMap((value, index) => {
    const pointKey = points[index]?.key ?? ''
    return value === undefined ? [] : [{ pointKey, value }]
  }),
})
const series = [
  row('mon', 'Monday', 42, 100, 310),
  row('tue', 'Tuesday', 0, undefined, 399),
]

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.restoreAllMocks()
  Reflect.deleteProperty(document, 'elementFromPoint')
})

function mountHeatmap(
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
) {
  const heatmap = shallowRef<GhostHeatmapExposed | null>(null)
  const activations: GhostHeatmapActivation[] = []
  const Host = defineComponent({
    props: { extra: { type: Object, default: () => ({}) } },
    setup: (host) => () =>
      h(
        GhostHeatmap,
        {
          ref: heatmap,
          label: 'Requests',
          points,
          series,
          activatable: true,
          onActivate: (activation: GhostHeatmapActivation) => {
            activations.push(activation)
          },
          ...host.extra,
        },
        slots,
      ),
  })
  const mounted = mount(Host, {
    props: { extra: props },
    attachTo: document.body,
  })
  wrapper = mounted
  const part = (name: string) => mounted.findAll(`[data-part="${name}"]`)
  const cell = (label: string) => {
    const found = part('cell').find((entry) =>
      entry.attributes('aria-label')?.startsWith(label),
    )
    if (!found) throw new Error(`No cell for ${label}`)
    return found
  }
  /** A pointer event at an element of the table. */
  const pointer = async (
    type: string,
    at: Element,
    init: Record<string, unknown> = {},
  ) => {
    Object.assign(document, { elementFromPoint: () => at })
    at.dispatchEvent(
      new PointerEvent(type, {
        bubbles: type !== 'pointerleave',
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        ...init,
      }),
    )
    await new Promise((resolve) => requestAnimationFrame(resolve))
    await nextTick()
  }
  return {
    activations,
    cell,
    exposed: () => {
      if (!heatmap.value) throw new Error('Not mounted')
      return heatmap.value
    },
    focused: () => document.activeElement?.getAttribute('aria-label') ?? '',
    part,
    pointer,
    press: async (key: string, options = {}) => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, ...options }),
      )
      await nextTick()
    },
    pressPointer: async (at: Element, pointerType = 'mouse') => {
      await pointer('pointerdown', at, { pointerType })
      await pointer('pointerup', at, { pointerType })
    },
    root: () => mounted.get('[data-part="root"]'),
    set: (extra: Record<string, unknown>) =>
      mounted.setProps({ extra: { ...props, ...extra } }),
    texts: (name: string) => part(name).map((entry) => entry.text()),
  }
}

describe('structure', () => {
  it('is a named grid that is a table, with row and column headers', () => {
    const { part, root, texts } = mountHeatmap({ seriesLabel: 'Weekday' })
    const grid = part('grid')[0]
    expect(grid?.element.tagName).toBe('TABLE')
    expect(grid?.attributes()).toMatchObject({
      role: 'grid',
      'aria-label': 'Requests',
      'aria-readonly': 'true',
      'aria-describedby': part('summary')[0]?.attributes('id'),
    })
    expect(part('scroller')[0]?.attributes()).toMatchObject({
      role: 'region',
      'aria-label': 'Requests',
    })
    expect(texts('column-header')).toEqual([
      'Weekday',
      '09:00',
      '10:00',
      '11:00',
    ])
    expect(texts('row-header')).toEqual(['Monday', 'Tuesday'])
    expect(
      part('column-header').map((entry) => entry.attributes('scope')),
    ).toEqual(['col', 'col', 'col', 'col'])
    expect(root().attributes('data-values')).toBe('shown')
    expect(texts('summary')).toEqual([
      'Heatmap, 2 rows: Monday to Tuesday. 3 columns: 09:00 to 11:00. Values from 0 to 399. Use the arrow keys to inspect values. Press Enter to open a value.',
    ])
  })

  it('has an empty corner without a series label, which is no header', () => {
    const { part } = mountHeatmap()
    expect(part('column-header')[0]?.element.tagName).toBe('TD')
    expect(part('column-header')[0]?.text()).toBe('')
  })

  it('names every cell with row, column and number, with values shown and hidden', async () => {
    const { cell, part, set, texts } = mountHeatmap()
    const names = () =>
      part('cell').map((entry) => entry.attributes('aria-label'))
    const expected = [
      'Monday, 09:00: 42',
      'Monday, 10:00, Stand-up: 100',
      'Monday, 11:00: 310',
      'Tuesday, 09:00: 0',
      'Tuesday, 10:00, Stand-up: No data',
      'Tuesday, 11:00: 399',
    ]
    expect(names()).toEqual(expected)
    expect(texts('value')).toEqual(['42', '100', '310', '0', '—', '399'])
    await set({ showValues: false })
    expect(names()).toEqual(expected)
    expect(part('value')).toHaveLength(0)
    expect(cell('Monday, 09:00').text()).toBe('')
  })

  it('marks the level of a cell, which is the one the legend describes', () => {
    const { part, root, texts } = mountHeatmap()
    expect(texts('legend-item')).toEqual([
      '0 to under 100',
      '100 to under 200',
      '200 to under 300',
      '300 to 400',
    ])
    expect(
      part('legend-item').map((entry) => entry.attributes('data-level')),
    ).toEqual(['0', '1', '2', '3'])
    expect(root().attributes('data-level-count')).toBe('4')
    expect(part('cell').map((entry) => entry.attributes('data-level'))).toEqual(
      ['0', '1', '3', '0', undefined, '3'],
    )
  })

  it('keeps a missing value apart from a 0', async () => {
    const readout = vi.fn((props: GhostHeatmapReadoutSlotProps) => props.text)
    const { cell, part } = mountHeatmap({ showValues: false }, { readout })
    const missing = cell('Tuesday, 10:00')
    expect(missing.attributes()).toHaveProperty('data-missing')
    expect(missing.attributes()).not.toHaveProperty('data-activatable')
    expect(cell('Tuesday, 09:00').attributes()).not.toHaveProperty(
      'data-missing',
    )
    ;(missing.element as HTMLElement).focus()
    await nextTick()
    expect(part('readout')[0]?.text()).toBe('No data')
    expect(readout.mock.lastCall?.[0]).toMatchObject({
      seriesKey: 'tue',
      pointKey: '10',
      value: undefined,
      level: undefined,
    })
    ;(cell('Tuesday, 09:00').element as HTMLElement).focus()
    await nextTick()
    expect(part('readout')[0]?.text()).toBe('0')
    expect(readout.mock.lastCall?.[0]).toMatchObject({
      value: 0,
      level: { index: 0, from: 0, to: 100, includesTo: false },
    })
  })

  it('shows cells and no legend without any value', () => {
    const { part, root, texts } = mountHeatmap({
      series: [row('mon', 'Monday')],
    })
    expect(part('legend')).toHaveLength(0)
    expect(root().attributes('data-level-count')).toBe('0')
    expect(texts('value')).toEqual(['—', '—', '—'])
    expect(texts('summary')[0]).not.toContain('Values')
  })

  it('shows only the empty state without points or series', async () => {
    const { part, set, texts } = mountHeatmap(
      { points: [] },
      { empty: () => 'Nothing yet' },
    )
    expect(texts('empty')).toEqual(['Nothing yet'])
    expect(part('grid')).toHaveLength(0)
    expect(part('legend')).toHaveLength(0)
    await set({ points, series: [] })
    expect(part('grid')).toHaveLength(0)
    await set({ points })
    expect(part('empty')).toHaveLength(0)
    expect(part('cell')).toHaveLength(6)
  })

  it('formats cells with their records, and the legend without', () => {
    const formatValue = vi.fn(
      (value: number, cell?: { series: LineChartSeries }) =>
        `${String(value)} ms${cell ? ` ${cell.series.key}` : ''}`,
    )
    const { texts } = mountHeatmap({ formatValue, thresholds: [100] })
    expect(texts('value')[0]).toBe('42 ms mon')
    expect(texts('legend-item')).toEqual(['Under 100 ms', '100 ms or more'])
    expect(texts('summary')[0]).toContain('Values from 0 ms to 399 ms.')
  })
})

describe('keys and focus', () => {
  it('has one Tab stop, and the arrow keys pass a missing value', async () => {
    const { cell, focused, part, press } = mountHeatmap()
    const stops = () =>
      part('cell')
        .filter((entry) => entry.attributes('tabindex') === '0')
        .map((entry) => entry.attributes('aria-label'))
    expect(stops()).toEqual(['Monday, 09:00: 42'])
    ;(cell('Monday, 09:00').element as HTMLElement).focus()
    await press('ArrowDown')
    await press('ArrowRight')
    expect(focused()).toBe('Tuesday, 10:00, Stand-up: No data')
    await press('ArrowRight')
    await press('ArrowRight')
    expect(focused()).toBe('Tuesday, 11:00: 399')
    await press('Home', { ctrlKey: true })
    expect(focused()).toBe('Monday, 09:00: 42')
    await press('End')
    expect(focused()).toBe('Monday, 11:00: 310')
    expect(stops()).toEqual(['Monday, 11:00: 310'])
  })

  it('goes the way of the screen in RTL', async () => {
    const { cell, focused, press, root } = mountHeatmap({ dir: 'rtl' })
    expect(root().attributes('dir')).toBe('rtl')
    ;(cell('Monday, 09:00').element as HTMLElement).focus()
    await press('ArrowLeft')
    expect(focused()).toContain('10:00')
    await press('ArrowRight')
    expect(focused()).toContain('09:00')
  })

  it('changes two cells for a key press, and calls no app function', async () => {
    const formatValue = vi.fn(String)
    const activatable = vi.fn(() => true)
    const { cell, part, press } = mountHeatmap({ formatValue, activatable })
    ;(cell('Monday, 09:00').element as HTMLElement).focus()
    await nextTick()
    formatValue.mockClear()
    activatable.mockClear()
    const changed = new Set<Node>()
    const observer = new MutationObserver((records) => {
      for (const { target } of records) changed.add(target)
    })
    const grid = part('grid')[0]?.element
    if (!grid) throw new Error('No grid')
    observer.observe(grid, { attributes: true, childList: true, subtree: true })
    await press('ArrowRight')
    await nextTick()
    expect(changed).toEqual(
      new Set([cell('Monday, 09:00').element, cell('Monday, 10:00').element]),
    )
    observer.disconnect()
    expect(formatValue).not.toHaveBeenCalled()
    expect(activatable).not.toHaveBeenCalled()
  })

  it('keeps focus in the same place when a row or a column goes away', async () => {
    const { cell, focused, set } = mountHeatmap()
    ;(cell('Tuesday, 11:00').element as HTMLElement).focus()
    await set({ series: series.slice(0, 1) })
    await nextTick()
    expect(focused()).toBe('Monday, 11:00: 310')
    await set({ series: series.slice(0, 1), points: points.slice(0, 2) })
    await nextTick()
    expect(focused()).toContain('Monday, 10:00')
  })

  it('follows a row that moves', async () => {
    const { cell, focused, press, set } = mountHeatmap()
    ;(cell('Monday, 10:00').element as HTMLElement).focus()
    await set({ series: [...series].reverse() })
    await nextTick()
    expect(focused()).toContain('Monday, 10:00')
    await press('ArrowUp')
    expect(focused()).toContain('Tuesday, 10:00')
  })

  it('exposes focusPoint and focusPlot', () => {
    const { exposed, focused } = mountHeatmap()
    expect(exposed().focusPoint({ seriesKey: 'tue', pointKey: '10' })).toBe(
      true,
    )
    expect(focused()).toBe('Tuesday, 10:00, Stand-up: No data')
    expect(exposed().focusPoint({ seriesKey: 'wed', pointKey: '10' })).toBe(
      false,
    )
    ;(document.activeElement as HTMLElement).blur()
    expect(exposed().focusPlot()).toBe(true)
    expect(focused()).toBe('Tuesday, 10:00, Stand-up: No data')
  })
})

describe('activation', () => {
  it('Enter hands back the records, or says why not', async () => {
    const { activations, cell, press, texts } = mountHeatmap({
      activatable: ({ value }: { value: number }) => value < 300,
    })
    ;(cell('Monday, 09:00').element as HTMLElement).focus()
    await press('Enter')
    expect(activations).toEqual([
      {
        seriesKey: 'mon',
        pointKey: '9',
        series: series[0],
        point: points[0],
        value: 42,
        origin: 'plot',
      },
    ])
    await press('End')
    await press('Enter')
    expect(texts('status')).toEqual(['Monday, 11:00 cannot be opened.'])
    ;(cell('Tuesday, 10:00').element as HTMLElement).focus()
    await press('Enter')
    expect(texts('status')).toEqual([
      'No data for Tuesday, 10:00. There is nothing to open.',
    ])
    expect(activations).toHaveLength(1)
  })

  it('a click focuses and activates, and a first tap only focuses', async () => {
    const { activations, cell, focused, pressPointer } = mountHeatmap({
      showValues: false,
    })
    await pressPointer(cell('Monday, 10:00').element)
    expect(focused()).toContain('Monday, 10:00')
    expect(activations).toHaveLength(1)
    await pressPointer(cell('Tuesday, 11:00').element, 'touch')
    expect(focused()).toContain('Tuesday, 11:00')
    expect(activations).toHaveLength(1)
    await pressPointer(cell('Tuesday, 11:00').element, 'touch')
    expect(activations).toHaveLength(2)
  })

  it('a press on a header or between cells does nothing', async () => {
    const { activations, cell, part, pointer, pressPointer } = mountHeatmap()
    await pointer('pointermove', cell('Monday, 10:00').element)
    for (const name of ['row-header', 'column-header', 'row', 'grid']) {
      const target = part(name)[0]?.element
      if (target) await pressPointer(target)
    }
    expect(activations).toHaveLength(0)
    expect(document.activeElement).toBe(document.body)
  })

  it('a click without a pointer, as from a screen reader, opens its cell', async () => {
    const { activations, cell } = mountHeatmap()
    await cell('Tuesday, 11:00').trigger('click')
    expect(activations).toMatchObject([{ seriesKey: 'tue', value: 399 }])
  })

  it('marks the opened cell', async () => {
    const { cell, part, set } = mountHeatmap({
      openedPoint: { seriesKey: 'mon', pointKey: '11' },
    })
    const opened = () =>
      part('cell').filter((entry) => 'data-opened' in entry.attributes())
    expect(opened()).toHaveLength(1)
    expect(cell('Monday, 11:00').attributes('aria-current')).toBe('true')
    await set({ openedPoint: undefined })
    expect(opened()).toHaveLength(0)
    expect(cell('Monday, 11:00').attributes()).not.toHaveProperty(
      'aria-current',
    )
  })
})

describe('readout', () => {
  it('has a band only with the numbers off, and shows the inspected cell', async () => {
    const { cell, part, pointer, press, set, texts } = mountHeatmap()
    ;(cell('Monday, 09:00').element as HTMLElement).focus()
    await nextTick()
    expect(part('readout-band')).toHaveLength(0)
    await set({ showValues: false })
    expect(part('readout-band')).toHaveLength(1)
    expect(texts('readout')).toEqual(['Monday, 09:00: 42'])
    expect(part('readout')[0]?.attributes('aria-hidden')).toBe('true')
    await pointer('pointermove', cell('Tuesday, 11:00').element)
    expect(texts('readout')).toEqual(['Tuesday, 11:00: 399'])
    expect(cell('Tuesday, 11:00').attributes()).toHaveProperty('data-inspected')
    await press('Escape')
    expect(part('readout')).toHaveLength(0)
  })

  it('stays over the column headers and the band, and ends over a row name', async () => {
    const { cell, part, pointer, texts } = mountHeatmap({ showValues: false })
    const get = (name: string) => {
      const element = part(name)[0]?.element
      if (!element) throw new Error(`No ${name}`)
      return element
    }
    await pointer('pointermove', cell('Monday, 10:00').element)
    await pointer('pointermove', get('column-header'))
    expect(texts('readout')).toEqual(['Monday, 10:00, Stand-up: 100'])
    await pointer('pointerleave', get('grid'), {
      relatedTarget: get('readout-band'),
    })
    expect(texts('readout')).toEqual(['Monday, 10:00, Stand-up: 100'])
    await pointer('pointerleave', get('readout-band'), {
      relatedTarget: document.body,
    })
    expect(part('readout')).toHaveLength(0)
    await pointer('pointermove', cell('Monday, 10:00').element)
    await pointer('pointermove', get('row-header'))
    expect(part('readout')).toHaveLength(0)
  })
})

describe('server rendering and warnings', () => {
  it('renders the whole table on the server, without a change on hydration', async () => {
    const warn = vi.spyOn(console, 'warn')
    const error = vi.spyOn(console, 'error')
    const render = () =>
      createSSRApp({
        render: () =>
          h(GhostHeatmap, { label: 'Requests', points, series, dir: 'rtl' }),
      })
    const html = await renderToString(render())
    expect(html).toContain('Tuesday, 11:00: 399')
    expect(html).toContain('300 to 400')
    const host = document.createElement('div')
    host.innerHTML = html
    document.body.append(host)
    const app = render()
    app.mount(host)
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
    host.remove()
  })

  it.each<[string, Record<string, unknown>]>([
    ['GHOST250', { points: [...points, { key: '9', label: 'Again' }] }],
    [
      'GHOST251',
      {
        series: [
          {
            key: 'mon',
            label: 'Monday',
            values: [
              { pointKey: '9', value: 1 },
              { pointKey: '9', value: 2 },
            ],
          },
        ],
      },
    ],
    ['GHOST252', { series: [row('mon', 'Monday', NaN)] }],
    ['GHOST253', { valueDomain: [5, 5] }],
    ['GHOST254', { thresholds: [3, 2] }],
    [
      'GHOST255',
      {
        points: Array.from({ length: 1001 }, (_, index) => ({
          key: String(index),
          label: String(index),
        })),
      },
    ],
  ])('warns with %s', (code, props) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountHeatmap(props)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.lastCall?.[0]).toContain(code)
  })

  it('does not warn about a value outside a fixed range, which opens a level', () => {
    const warn = vi.spyOn(console, 'warn')
    const { texts } = mountHeatmap({ valueDomain: [0, 300] })
    expect(texts('legend-item').at(-1)).toMatch(/or more$/)
    expect(warn).not.toHaveBeenCalled()
  })
})
