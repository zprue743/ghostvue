import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'

import {
  CELL_BOX,
  DEFAULT_GEOMETRY,
  SHARE_DOMAIN,
  computeValueScale,
  createFrame,
  createRegion,
  inspectBarAt,
  layoutSegments,
  missingCell,
  resolveBarPress,
  stackPoints,
  zeroMarkPath,
  type BarChartFrameOptions,
} from './bar-chart-model'
import { indexChart, shareText, shareValues } from './chart-model'
import type {
  BarChartDirection,
  BarChartLayout,
  BarChartOrientation,
  BarChartReadoutSlotProps,
  BarChartSeries,
} from './ghost-bar-chart'
import GhostBarChart from './GhostBarChart.vue'
import GhostConfigProvider from './GhostConfigProvider.vue'

/*
 * The `grouped` and `percent` layouts (docs/components/bar-chart-spec.md,
 * "0.9.0 additions"). jsdom has no layout, so the chart keeps its 640 × 320 one:
 * a vertical region of 600 × 252 at (40, 40), a horizontal one of 532 × 252 at
 * (96, 40).
 */

type Values = readonly (number | undefined)[]

const pointsFor = (rows: readonly Values[]) =>
  (rows[0] ?? []).map((_, i) => ({
    key: `p${String(i)}`,
    label: `P${String(i)}`,
  }))
const seriesFor = (
  rows: readonly Values[],
  labels: readonly string[] = [],
): BarChartSeries[] =>
  rows.map((row, s) => ({
    key: `s${String(s)}`,
    label: labels[s] ?? `S${String(s)}`,
    values: row.flatMap((value, i) =>
      value === undefined ? [] : [{ pointKey: `p${String(i)}`, value }],
    ),
  }))

function model(
  rows: readonly Values[],
  layout: BarChartLayout,
  orientation: BarChartOrientation = 'vertical',
  dir: BarChartDirection = 'ltr',
  width = 640,
) {
  const index = indexChart(seriesFor(rows), pointsFor(rows))
  const options: BarChartFrameOptions = {
    width,
    height: 320,
    geometry: DEFAULT_GEOMETRY,
    pointTitleSize: 0,
    valueTitleSize: 0,
    dir,
    orientation,
    pointCount: index.points.length,
    slots: layout === 'grouped' ? rows.length : 1,
  }
  const stacks = stackPoints(index, orientation, layout)
  const region = createRegion(options)
  const scale = computeValueScale(
    stacks,
    index.values,
    layout === 'percent' ? SHARE_DOMAIN : undefined,
    orientation === 'vertical' ? region.height : region.width,
    orientation,
  )
  const frame = createFrame(options, region, scale.domain)
  return { stacks, scale, frame, segments: layoutSegments(frame, stacks) }
}

describe('grouped slots', () => {
  /* Two points of 300 pixels; three slots of 48 pixels around each center. */
  const rows = [
    [2, undefined],
    [-3, 6],
    [0, 4],
  ]

  it.each([
    ['vertical', 'ltr', [102, 150, 198]],
    ['vertical', 'rtl', [498, 450, 402]],
    ['horizontal', 'ltr', [31.5, 63, 94.5]],
    ['horizontal', 'rtl', [31.5, 63, 94.5]],
  ] as const)(
    'keeps a slot for each series at each point: %s, %s',
    (orientation, dir, centers) => {
      const { frame, segments } = model(rows, 'grouped', orientation, dir)
      const { region } = frame
      const along = (pointIndex: number, seriesIndex: number) => {
        const box = frame.place(
          segments[pointIndex]?.[seriesIndex]?.cell ??
            missingCell(frame, pointIndex, seriesIndex),
        )
        return orientation === 'vertical'
          ? box.left - region.left + box.width / 2
          : box.top - region.top + box.height / 2
      }
      expect([0, 1, 2].map((s) => along(0, s))).toEqual(centers)
      // A missing value leaves its slot empty and the others where they were.
      const step = along(1, 0) - along(0, 0)
      expect([0, 1, 2].map((s) => along(1, s))).toEqual(
        centers.map((center) => center + step),
      )
    },
  )

  it('starts every bar at zero and scales to single values', () => {
    const { stacks, scale, frame, segments } = model(rows, 'grouped')
    expect(stacks[0]?.segments).toEqual([
      { from: 0, to: 2 },
      { from: 0, to: -3 },
      { from: 0, to: 0 },
    ])
    expect(stacks[1]?.segments[0]).toBeUndefined()
    // The sum at the second point is 10.
    expect(scale.domain).toEqual([-4, 6])
    const perUnit = frame.valueLength / 10
    const lengths = segments.map((entries) =>
      entries.map((segment) => segment && Math.round(segment.length / perUnit)),
    )
    expect(lengths).toEqual([
      [2, 3, 0],
      [undefined, 6, 4],
    ])
  })

  it('takes three quarters of the space, at most 48 and at least 1 pixel a bar', () => {
    const wide = model(rows, 'grouped').frame
    expect([wide.slotSize, wide.thickness]).toEqual([48, 47])
    const narrow = model(rows, 'grouped', 'vertical', 'ltr', 80).frame
    expect(narrow.slotSize).toBeCloseTo((narrow.space * 0.75) / 3)
    const crowded = model(
      rows.map(() => Array.from({ length: 400 }, () => 1)),
      'grouped',
    ).frame
    expect([crowded.slotSize, crowded.thickness]).toEqual([1, 1])
  })

  it('draws a single series as the stacked layout does', () => {
    const one = [[2, undefined, 5]]
    const grouped = model(one, 'grouped')
    const stacked = model(one, 'stacked')
    expect(grouped.segments).toEqual(stacked.segments)
    expect(missingCell(grouped.frame, 1, 0)).toEqual(
      missingCell(stacked.frame, 1),
    )
  })

  it('marks a zero in its own slot', () => {
    const { frame } = model(rows, 'grouped')
    const start = (path: string) => Number(/[\d.]+/.exec(path)?.[0])
    expect(
      start(zeroMarkPath(frame, 0, 2)) - start(zeroMarkPath(frame, 0, 0)),
    ).toBe(96)
  })

  it.each(['ltr', 'rtl'] as const)(
    'inspects the slot under the pointer, also a missing one: %s',
    (dir) => {
      const { frame, segments } = model(rows, 'grouped', 'vertical', dir)
      const { left, width } = frame.region
      const x = (along: number) =>
        left + (dir === 'ltr' ? along : width - along)
      const at = (along: number) => inspectBarAt(frame, segments, x(along), 60)
      expect(at(5)).toEqual({ seriesIndex: 0, pointIndex: 0 })
      expect(at(150)).toEqual({ seriesIndex: 1, pointIndex: 0 })
      expect(at(295)).toEqual({ seriesIndex: 2, pointIndex: 0 })
      expect(at(420)).toEqual({ seriesIndex: 0, pointIndex: 1 })
    },
  )

  it('presses a value only inside its cell', () => {
    const { frame, segments } = model(rows, 'grouped')
    const press = (x: number, y: number, touch = false) =>
      resolveBarPress(frame, segments, x, y, undefined, touch)
    const baseline = 40 + 252 - frame.valueOffset(0)
    expect(press(158, baseline - 10)).toMatchObject({
      seriesIndex: 0,
      pointIndex: 0,
      inside: true,
    })
    expect(press(158, 45)).toMatchObject({ seriesIndex: 0, inside: false })
    // The missing value has nothing to open, but keeps a press in its slot.
    const missing = { seriesIndex: 0, pointIndex: 1 }
    for (const touch of [false, true]) {
      expect(
        resolveBarPress(frame, segments, 458, 100, missing, touch),
      ).toEqual({ ...missing, inside: false, onFocused: true })
    }
  })
})

describe('shares', () => {
  const format = (locale: string) => {
    const percent = new Intl.NumberFormat(locale, { style: 'percent' })
    return (share: number) => percent.format(share)
  }

  it.each([
    ['of the measured values', [2, 6, 0], [0.25, 0.75, 0]],
    ['without a missing value', [1, undefined, 3], [0.25, undefined, 0.75]],
    ['of one value', [7], [1]],
    ['not when everything is zero', [0, 0], undefined],
    ['not with a negative value', [4, -1], undefined],
    ['not when nothing is measured', [undefined], undefined],
    ['not when the sum is too large', [1e308, 1e308], undefined],
  ])('exist %s', (_, values, expected) => {
    expect(shareValues(values)).toEqual(expected)
  })

  it.each([
    [0, '0%', '0\u00a0%'],
    [0.003, '<1%', '<1\u00a0%'],
    [0.0051, '1%', '1\u00a0%'],
    [1 / 3, '33%', '33\u00a0%'],
    [0.9949, '99%', '99\u00a0%'],
    [0.997, '>99%', '>99\u00a0%'],
    [1, '100%', '100\u00a0%'],
  ])('reads %d as "%s"', (share, english, german) => {
    expect(shareText(share, format('en-US'))).toBe(english)
    expect(shareText(share, format('de-DE'))).toBe(german)
  })

  it('fills the bar exactly and never calls it cut off', () => {
    const thirds = Array.from({ length: 49 }, (_, i) => [i % 2 ? 0.1 : 0.7])
    const { frame, scale, stacks, segments } = model(thirds, 'percent')
    expect(scale.domain).toEqual([0, 1])
    expect(stacks[0]?.high).toBeCloseTo(1)
    const lengths = (segments[0] ?? []).map((segment) => segment?.length ?? 0)
    expect(lengths.reduce((sum, length) => sum + length)).toBeCloseTo(
      frame.valueLength,
    )
    expect(segments[0]?.some((segment) => segment?.clipped)).toBe(false)
  })

  it('keeps cells of a point without shares on the baseline', () => {
    const { stacks, segments } = model([[4], [-1]], 'percent')
    expect(stacks[0]).toMatchObject({ total: 3, high: 0, low: 0 })
    expect(segments[0]?.map((segment) => segment?.cell)).toEqual([
      expect.objectContaining({ valueStart: 0, valueSize: CELL_BOX }),
      expect.objectContaining({ valueStart: 0, valueSize: CELL_BOX }),
    ])
  })
})

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/* P0 is complete, P1 lacks Low, P2 is all zeros. */
const severities = [
  [2, 1, 0],
  [3, 6, 0],
  [1, undefined, 0],
]
const labels = ['High', 'Medium', 'Low']

function setup(
  props: Record<string, unknown> = {},
  rows: readonly Values[] = severities,
  slots: Record<string, unknown> = {},
) {
  mounted = mount(GhostBarChart, {
    props: {
      label: 'Findings',
      series: seriesFor(rows, labels),
      points: pointsFor(rows),
      ...props,
    },
    slots: slots,
    attachTo: document.body,
  })
  return mounted
}
const names = (wrapper: VueWrapper) =>
  wrapper
    .findAll('[role="gridcell"]')
    .map((cell) => cell.attributes('aria-label'))
const texts = (wrapper: VueWrapper, selector: string) =>
  wrapper.findAll(selector).map((found) => found.text())
const count = (wrapper: VueWrapper, part: string) =>
  wrapper.findAll(`[data-part="${part}"]`).length

describe('GhostBarChart layouts', () => {
  it('is stacked by default', () => {
    const wrapper = setup()
    const root = wrapper.get('[data-part="root"]')
    expect(root.attributes('data-bar-layout')).toBe('stacked')
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(/^Stacked/)
    expect(names(wrapper)[0]).toBe('High, P0: 2, total 6')
  })

  it('groups without totals unless asked', async () => {
    const wrapper = setup({ layout: 'grouped' })
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(
      /^Grouped bar chart, 3 series/,
    )
    expect(names(wrapper)).toEqual([
      'High, P0: 2',
      'High, P1: 1',
      'High, P2: 0',
      'Medium, P0: 3',
      'Medium, P1: 6',
      'Medium, P2: 0',
      'Low, P0: 1',
      'Low, P1: No data',
      'Low, P2: 0',
    ])
    expect(count(wrapper, 'bar')).toBe(5)
    // One mark for each zero and each missing value, in its own slot.
    expect(count(wrapper, 'zero-mark')).toBe(3)
    expect(count(wrapper, 'incomplete-mark')).toBe(1)
    await wrapper.setProps({ totals: true })
    expect(names(wrapper)[0]).toBe('High, P0: 2, total 6')
  })

  it('states values, shares and totals in percent', async () => {
    const wrapper = setup({ layout: 'percent', valuesTableOpen: true })
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(
      /^Percent bar chart/,
    )
    expect(names(wrapper)).toEqual([
      'High, P0: 2 (33%), total 6',
      'High, P1: 1 (14%), total 7, incomplete',
      'High, P2: 0, no share, total 0',
      'Medium, P0: 3 (50%), total 6',
      'Medium, P1: 6 (86%), total 7, incomplete',
      'Medium, P2: 0, no share, total 0',
      'Low, P0: 1 (17%), total 6',
      'Low, P1: No data, total 7, incomplete',
      'Low, P2: 0, no share, total 0',
    ])
    expect(
      texts(wrapper, '[data-part="axis-value"] [data-part="tick"]').sort(),
    ).toEqual(['0%', '100%', '20%', '40%', '60%', '80%'])
    expect(count(wrapper, 'bar')).toBe(5)
    expect(count(wrapper, 'zero-mark')).toBe(1)
    expect(count(wrapper, 'incomplete-mark')).toBe(1)
    const row = wrapper.findAll('table tbody tr')[1]
    expect(row?.findAll('th, td').map((found) => found.text())).toEqual([
      'P1',
      '1 (14%)',
      '6 (86%)',
      'No data',
      '7, incomplete',
    ])
    wrapper.get<HTMLElement>('[role="gridcell"][tabindex="0"]').element.focus()
    await nextTick()
    expect(wrapper.get('[data-part="readout"]').text()).toContain('2 (33%)')
  })

  it('writes the percents in the locale of a config provider', () => {
    const rows = [[1], [3]]
    const wrapper = mount(GhostConfigProvider, {
      props: { locale: 'de-DE' },
      slots: {
        default: () =>
          h(GhostBarChart, {
            label: 'Findings',
            layout: 'percent',
            series: seriesFor(rows),
            points: pointsFor(rows),
          }),
      },
    })
    expect(wrapper.text()).toContain('100\u00a0%')
  })

  it('passes shares to the readout slot in percent only', async () => {
    const seen: (number | undefined)[][] = []
    const readout = ({ rows }: BarChartReadoutSlotProps) => {
      seen.push(rows.map(({ share }) => share))
      return []
    }
    const wrapper = setup({ layout: 'percent' }, [[1], [3], [undefined]], {
      readout,
    })
    wrapper.get<HTMLElement>('[role="gridcell"][tabindex="0"]').element.focus()
    await nextTick()
    expect(seen.at(-1)).toEqual([0.25, 0.75, undefined])
    await wrapper.setProps({ layout: 'stacked' })
    expect(seen.at(-1)).toEqual([undefined, undefined, undefined])
  })

  it('uses the texts it is given', () => {
    const wrapper = setup({
      layout: 'percent',
      formatValue: (value: number) => `${String(value)} h`,
      messages: {
        valueWithShare: (value: string, share: string) => `${share} = ${value}`,
        valueWithoutShare: (value: string) => `${value} only`,
      },
    })
    expect(names(wrapper)[0]).toMatch(/^High, P0: 33% = 2 h, total/)
    expect(names(wrapper)[2]).toMatch(/^High, P2: 0 h only/)
  })

  it('keeps the cells, the Tab stop and focus when the layout changes', async () => {
    const wrapper = setup()
    const cells = wrapper.findAll<HTMLElement>('[role="gridcell"]')
    cells[4]?.element.focus()
    for (const layout of ['grouped', 'percent', 'stacked']) {
      await wrapper.setProps({ layout })
      expect(
        wrapper.findAll('[role="gridcell"]').map(({ element }) => element),
      ).toEqual(cells.map(({ element }) => element))
      expect(document.activeElement).toBe(cells[4]?.element)
      expect(cells[4]?.attributes('tabindex')).toBe('0')
    }
  })

  it('reads the sizes again when the layout changes', async () => {
    const style = document.createElement('style')
    style.textContent =
      '[data-bar-layout="percent"] { --ghost-bar-chart-readout-band-height: 90px }'
    document.head.append(style)
    // The plot keeps its size, so no resize is reported.
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640)
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(320)
    const wrapper = setup()
    const top = () =>
      wrapper.get<HTMLElement>('[data-part="grid"]').element.style.top
    const before = top()
    await wrapper.setProps({ layout: 'percent' })
    await nextTick()
    expect(parseFloat(top())).toBeGreaterThan(parseFloat(before))
    style.remove()
  })

  it.each([
    ['stacked', 'High, P0: 2, total 3', 'High, P0: 2, total 6'],
    ['grouped', 'High, P0: 2', 'High, P0: 2'],
    ['percent', 'High, P0: 2 (67%), total 3', 'High, P0: 2 (33%), total 6'],
  ])(
    'leaves a hidden series out of totals, shares and scale: %s',
    async (layout, without, all) => {
      const wrapper = setup({ layout, hiddenSeries: ['s1'] })
      expect(names(wrapper)).toHaveLength(6)
      expect(names(wrapper)[0]).toBe(without)
      const ticks = () =>
        texts(wrapper, '[data-part="axis-value"] [data-part="tick"]')
      expect(ticks()).not.toContain('6')
      await wrapper.setProps({ hiddenSeries: ['s0', 's1', 's2'] })
      expect(count(wrapper, 'all-hidden')).toBe(1)
      await wrapper.setProps({ hiddenSeries: [] })
      expect(names(wrapper)[0]).toBe(all)
      if (layout === 'grouped') expect(ticks()).toContain('6')
    },
  )

  it('warns about a domain and a negative value in percent', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const codes = () =>
      warn.mock.calls.map((call) => /GHOST\d+/.exec(call.join(' '))?.[0])
    const wrapper = setup({ layout: 'grouped', valueDomain: [-10, 10] }, [
      [4, 1],
      [2, -1],
    ])
    expect(codes()).toEqual([])
    await wrapper.setProps({ layout: 'percent' })
    expect(codes().sort()).toEqual(['GHOST156', 'GHOST157'])
    expect(warn.mock.calls.join(' ')).toContain('"p1"')
    expect(names(wrapper)[3]).toBe('Medium, P1: -1, no share, total 0')
    expect(count(wrapper, 'incomplete-mark')).toBe(1)
    expect(count(wrapper, 'bar')).toBe(2)
  })
})
