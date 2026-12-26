/** @vitest-environment node */

import {
  drawBarChart,
  seriesPattern,
  stackPoints,
  indexChart,
  observationAt,
  BAR_CHART_GEOMETRY,
  createBarChartRegion,
} from '@ghostvue/core/chart-parts'
import { describe, expect, it } from 'vitest'

import { scans, severitySeries } from '../test-fixtures/bar-chart-findings'
import {
  defaultBarChartMessages,
  inspectBarAt,
  readBarChartGeometry,
  resolveBarChartMessages,
  resolveBarPress,
} from './bar-chart-model'
import type { BarChartDirection, BarChartOrientation } from './ghost-bar-chart'

/* docs/components/bar-chart-spec.md, "Test plan", model unit tests. */

type Values = readonly (number | undefined)[]

/**
 * A chart of `rows` (`[series][point]`). At the default geometry a vertical
 * region is 600 × 252 pixels at (40, 40) and a horizontal one 532 × 252 at
 * (96, 40).
 */
function chart(
  rows: readonly Values[],
  options: {
    orientation?: BarChartOrientation
    dir?: BarChartDirection
    width?: number
    height?: number
    domain?: readonly [number, number]
  } = {},
) {
  const { orientation = 'vertical', dir = 'ltr', domain } = options
  const points = (rows[0] ?? []).map((_, i) => ({
    key: `p${String(i)}`,
    label: `P${String(i)}`,
  }))
  const index = indexChart(
    rows.map((row, s) => ({
      key: `s${String(s)}`,
      label: `S${String(s)}`,
      values: row.flatMap((value, i) =>
        value === undefined ? [] : [{ pointKey: `p${String(i)}`, value }],
      ),
    })),
    points,
  )
  return drawBarChart(
    { orientation, layout: 'stacked', valueDomain: domain },
    {
      index,
      stacks: stackPoints(index, orientation),
      width: options.width ?? 640,
      height: options.height ?? 320,
      geometry: BAR_CHART_GEOMETRY,
      dir,
      referenceLines: [],
      referenceBands: [],
      valueLabels: [],
      textSize: () => undefined,
      formatAxis: String,
    },
  )
}

const findings = [
  [2, 1, undefined, 0],
  [3, 6, 8, 0],
  [9, 11, 4, 0],
] as const

describe('frame', () => {
  it('gives labels of twice the size twice the room, and not the bars', () => {
    const geometry = readBarChartGeometry(
      (property) =>
        property === '--ghost-bar-chart-value-axis-size' ? '3rem' : '',
      2,
      10,
    )
    expect(geometry).toMatchObject({
      valueAxisSize: 30,
      tickSpacing: 112,
      barMaxSize: BAR_CHART_GEOMETRY.barMaxSize,
      readoutBandHeight: 80,
    })
    const region = createBarChartRegion({
      width: 640,
      height: 320,
      geometry,
      pointTitleSize: 0,
      valueTitleSize: 0,
      dir: 'ltr',
      orientation: 'horizontal',
      pointCount: 4,
    })
    // 96 pixels for row labels and 12 past the last tick, doubled.
    expect(region).toEqual({ left: 192, top: 80, width: 424, height: 210 })
  })

  it.each([
    ['horizontal', 90],
    // Point labels stand below a column chart, where the width is no limit.
    ['vertical', 40],
  ] as const)(
    'leaves half of a narrow chart for the bars: %s',
    (orientation, left) => {
      const region = createBarChartRegion({
        width: 180,
        height: 320,
        geometry: readBarChartGeometry(() => '', 1, 16),
        pointTitleSize: 0,
        valueTitleSize: 0,
        dir: 'ltr',
        orientation,
        pointCount: 4,
      })
      expect(region.left).toBe(left)
    },
  )

  it('reads geometry properties over the orientation defaults', () => {
    const geometry = readBarChartGeometry(
      (property) =>
        property === '--ghost-bar-chart-point-axis-size' ? '150px' : '',
      1,
      16,
    )
    expect(geometry).toEqual({ ...BAR_CHART_GEOMETRY, pointAxisSize: 150 })
    const region = createBarChartRegion({
      width: 640,
      height: 320,
      geometry,
      pointTitleSize: 16,
      valueTitleSize: 0,
      dir: 'ltr',
      orientation: 'horizontal',
      pointCount: 1,
    })
    expect(region.left).toBe(166)
  })

  it('survives a plot without room', () => {
    const { frame, segments } = chart(findings, { width: 0, height: 0 })
    expect(frame.region.width).toBe(0)
    expect(frame.space).toBe(0)
    expect(inspectBarAt(frame, segments, 0, 0).pointIndex).toBe(0)
  })
})

describe('inspection', () => {
  /* Column centers are 115, 265, 415 and 565; 12.6 pixels per finding. */
  const at = (value: number) => 292 - value * 12.6

  it('takes the segment under the pointer, across the whole band', () => {
    const { frame, segments } = chart(findings)
    const inspect = (x: number, y: number) =>
      inspectBarAt(frame, segments, x, y)
    expect(inspect(115, at(1))).toEqual({ seriesIndex: 2, pointIndex: 0 })
    expect(inspect(115, at(10))).toEqual({ seriesIndex: 1, pointIndex: 0 })
    expect(inspect(45, at(13))).toEqual({ seriesIndex: 0, pointIndex: 0 })
    expect(inspect(265, at(17.5))).toEqual({ seriesIndex: 0, pointIndex: 1 })
  })

  it('takes the nearest segment beyond the stack and the nearest band', () => {
    const { frame, segments } = chart(findings)
    const inspect = (x: number, y: number) =>
      inspectBarAt(frame, segments, x, y)
    expect(inspect(115, 45)).toEqual({ seriesIndex: 0, pointIndex: 0 })
    // Critical is missing at scan 3.
    expect(inspect(415, 45)).toEqual({ seriesIndex: 1, pointIndex: 2 })
    expect(inspect(-50, at(1))).toEqual({ seriesIndex: 2, pointIndex: 0 })
    expect(inspect(5000, at(1)).pointIndex).toBe(3)
  })

  it('chooses a zero only when nothing there has length', () => {
    const { frame, segments } = chart(findings)
    expect(inspectBarAt(frame, segments, 565, 200)).toEqual({
      seriesIndex: 0,
      pointIndex: 3,
    })
    const zeroTop = chart([[0], [5]])
    expect(inspectBarAt(zeroTop.frame, zeroTop.segments, 340, 41)).toEqual({
      seriesIndex: 1,
      pointIndex: 0,
    })
    const missing = chart([[undefined], [undefined]])
    expect(inspectBarAt(missing.frame, missing.segments, 340, 100)).toEqual({
      seriesIndex: 0,
      pointIndex: 0,
    })
  })

  it('works along rows, in both directions', () => {
    for (const dir of ['ltr', 'rtl'] as const) {
      const { frame, segments } = chart(findings, {
        orientation: 'horizontal',
        dir,
      })
      // 26.6 pixels per finding from the baseline; rows are 63 pixels.
      const x = (value: number) =>
        dir === 'ltr' ? 96 + value * 26.6 : 544 - value * 26.6
      expect(inspectBarAt(frame, segments, x(1), 70)).toEqual({
        seriesIndex: 0,
        pointIndex: 0,
      })
      expect(inspectBarAt(frame, segments, x(8), 130)).toEqual({
        seriesIndex: 2,
        pointIndex: 1,
      })
    }
  })
})

describe('press resolution', () => {
  const { frame, segments } = chart(findings)
  const at = (value: number) => 292 - value * 12.6
  const thin = { seriesIndex: 0, pointIndex: 1 }
  const high = { seriesIndex: 1, pointIndex: 1 }

  it('takes the segment under a mouse, focused or not', () => {
    expect(
      resolveBarPress(frame, segments, 265, at(16.8), thin, false),
    ).toEqual({ ...high, inside: true, onFocused: false })
    expect(
      resolveBarPress(frame, segments, 265, at(17.5), thin, false),
    ).toEqual({ ...thin, inside: true, onFocused: true })
  })

  it('reaches a thin segment through its cell box on touch', () => {
    expect(
      resolveBarPress(frame, segments, 265, at(16.8), undefined, true),
    ).toEqual({ ...thin, inside: true, onFocused: false })
    expect(
      resolveBarPress(frame, segments, 265, at(14), undefined, true),
    ).toEqual({ ...high, inside: true, onFocused: false })
  })

  it('keeps the focused value on a second tap inside its cell', () => {
    expect(resolveBarPress(frame, segments, 265, at(16.8), high, true)).toEqual(
      { ...high, inside: true, onFocused: true },
    )
  })

  it('prefers the nearer of two thin segments', () => {
    const thinPair = chart([[1], [1], [40]], { domain: [0, 50] })
    // 5.04 pixels per unit; centers at 41.5 and 40.5.
    const y = (value: number) => 292 - value * 5.04
    const press = (value: number) =>
      resolveBarPress(
        thinPair.frame,
        thinPair.segments,
        340,
        y(value),
        undefined,
        true,
      ).seriesIndex
    expect(press(41.9)).toBe(0)
    expect(press(40.1)).toBe(1)
    expect(press(39.5)).toBe(1)
    expect(press(20)).toBe(2)
  })

  it('is outside when the press is beside the bar or above it', () => {
    expect(
      resolveBarPress(frame, segments, 45, at(5), undefined, false).inside,
    ).toBe(false)
    expect(resolveBarPress(frame, segments, 115, 45, undefined, false)).toEqual(
      { seriesIndex: 0, pointIndex: 0, inside: false, onFocused: false },
    )
  })

  it('keeps a focused missing value where nothing is measured', () => {
    const missing = chart([
      [undefined, 1],
      [undefined, 1],
    ])
    const press = (focused: { seriesIndex: number; pointIndex: number }) =>
      resolveBarPress(missing.frame, missing.segments, 100, 100, focused, false)
    expect(press({ seriesIndex: 1, pointIndex: 0 })).toEqual({
      seriesIndex: 1,
      pointIndex: 0,
      inside: false,
      onFocused: true,
    })
    expect(press({ seriesIndex: 1, pointIndex: 1 })).toEqual({
      seriesIndex: 0,
      pointIndex: 0,
      inside: false,
      onFocused: false,
    })
  })
})

describe('patterns and messages', () => {
  it('assigns patterns by index and accepts an override', () => {
    const series = { key: 'a', label: 'A', values: [] }
    expect(
      Array.from({ length: 7 }, (_, i) => seriesPattern(series, i)),
    ).toEqual([
      'solid',
      'diagonal',
      'dots',
      'crosshatch',
      'reverse-diagonal',
      'stripes',
      'solid',
    ])
    expect(seriesPattern({ ...series, pattern: 'solid' }, 1)).toBe('solid')
  })

  it('has the documented English defaults', () => {
    const messages = defaultBarChartMessages
    const index = indexChart(severitySeries(), scans)
    const high = observationAt(index, 1, 1)
    const total = { value: 18, incomplete: false, text: '18' }
    expect(messages.cellName(high, '6', total)).toBe(
      'High, Scan 2, Dec 2: 6, total 18',
    )
    expect(messages.cellName(high, '6', undefined)).toBe(
      'High, Scan 2, Dec 2: 6',
    )
    expect(
      messages.cellName(observationAt(index, 0, 2), 'No data', {
        value: 12,
        incomplete: true,
        text: messages.incompleteTotal('12'),
      }),
    ).toBe('Critical, Scan 3, Dec 3: No data, total 12, incomplete')
    expect(
      messages.cellName(high, 'No data', {
        value: undefined,
        incomplete: true,
        text: 'No data',
      }),
    ).toBe('High, Scan 2, Dec 2: No data')
    expect(messages.summary({ series: severitySeries(), points: scans })).toBe(
      'Stacked bar chart, 3 series: Critical, High, Medium. 4 points from Scan 1 to Scan 4. Use the arrow keys to inspect values.',
    )
    expect(
      messages.summary({
        series: severitySeries().slice(0, 1),
        points: scans,
      }),
    ).toMatch(/^Bar chart, 1 series: Critical\./)
    expect(messages.tableCaption('Findings')).toBe('Findings, exact values')
    expect(messages.noDataToOpen(high)).toBe(
      'No data for High, Scan 2. There is nothing to open.',
    )
    expect(messages.notOpenable(high)).toBe('High, Scan 2 cannot be opened.')
    expect(resolveBarChartMessages({ total: 'Sum' })).toMatchObject({
      total: 'Sum',
      noData: 'No data',
    })
  })
})
