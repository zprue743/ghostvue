/** @vitest-environment node */

import {
  layoutSegments,
  stackPoints,
  type BarChartFrameOptions,
  indexChart,
  createBarChartFrame,
} from '@ghostvue/core/chart-parts'
import { describe, expect, it } from 'vitest'

import {
  DEFAULT_COMBO_GEOMETRY,
  comboExtent,
  comboScales,
  createComboRegion,
  inspectComboAt,
  layoutComboMarks,
  readComboChartGeometry,
  resolveComboPress,
} from './combo-chart-model'

/* docs/components/combo-chart-spec.md, "Test plan", model unit tests. */

type Values = readonly (number | undefined)[]
type Domain = readonly [number, number]

/**
 * A chart of rows `[series][point]`. Without a second axis the region is
 * 600 × 252 pixels at (40, 40).
 */
function chart(
  bars: readonly Values[],
  lines: readonly Values[],
  options: {
    layout?: 'stacked' | 'grouped'
    dir?: 'ltr' | 'rtl'
    ownAxis?: boolean
    width?: number
  } = {},
) {
  const { layout = 'stacked', dir = 'ltr', ownAxis = false } = options
  const points = (bars[0] ?? lines[0] ?? []).map((_, i) => ({
    key: `p${String(i)}`,
    label: `P${String(i)}`,
  }))
  const index = indexChart(
    bars.map((row, s) => ({
      key: `b${String(s)}`,
      label: `B${String(s)}`,
      values: row.flatMap((value, i) =>
        value === undefined ? [] : [{ pointKey: `p${String(i)}`, value }],
      ),
    })),
    points,
  )
  const frameOptions: BarChartFrameOptions = {
    width: options.width ?? 640,
    height: 320,
    geometry: DEFAULT_COMBO_GEOMETRY,
    pointTitleSize: 0,
    valueTitleSize: 0,
    dir,
    orientation: 'vertical',
    pointCount: points.length,
    slots: layout === 'grouped' ? Math.max(1, bars.length) : 1,
  }
  const stacks = stackPoints(index, 'vertical', layout)
  const region = createComboRegion(frameOptions, ownAxis ? 40 : 0)
  const scales = comboScales(
    ownAxis
      ? [
          { extent: comboExtent(stacks, bars, []), domain: undefined },
          { extent: comboExtent([], [], lines), domain: undefined },
        ]
      : [{ extent: comboExtent(stacks, bars, lines), domain: undefined }],
    region.height,
  )
  const [scale, lineScale = scale] = scales
  if (!scale || !lineScale) throw new Error('No axis')
  const frame = createBarChartFrame(frameOptions, region, scale.domain)
  const lineFrame = createBarChartFrame(
    { ...frameOptions, slots: 1 },
    region,
    lineScale.domain,
  )
  const segments = layoutSegments(frame, stacks)
  const marks = layoutComboMarks(frame, segments, bars.length, lineFrame, lines)
  const boxOf = (seriesIndex: number, pointIndex: number) => {
    const mark = marks[seriesIndex]?.[pointIndex]
    if (!mark) throw new Error('Missing')
    return frame.place(mark.drawn)
  }
  /** The middle of what is drawn for a value, in pixels of the plot. */
  const center = (seriesIndex: number, pointIndex: number) => {
    const { left, top, width, height } = boxOf(seriesIndex, pointIndex)
    return { x: left + width / 2, y: top + height / 2 }
  }
  return { region, frame, lineFrame, scale, lineScale, marks, boxOf, center }
}

describe('positions', () => {
  const widths = [340, 640, 925]
  for (const width of widths) {
    it(`puts markers in the middle of the column at ${String(width)}px`, () => {
      for (const ownAxis of [false, true]) {
        const one = chart([[3, 5, 8]], [[1, 2, 3]], { width, ownAxis })
        for (const point of [0, 1, 2])
          expect(one.center(1, point).x).toBeCloseTo(one.center(0, point).x, 6)
      }
    })
    it(`puts them in the middle of three columns at ${String(width)}px`, () => {
      const three = chart(
        [
          [3, 5, 8],
          [4, 4, 4],
          [1, 2, 3],
        ],
        [[1, 2, 3]],
        { width, layout: 'grouped' },
      )
      for (const point of [0, 1, 2]) {
        const middle = three.center(1, point).x
        expect(three.center(3, point).x).toBeCloseTo(middle, 6)
        expect(three.center(0, point).x).toBeLessThan(middle - 5)
        expect(three.center(2, point).x).toBeGreaterThan(middle + 5)
      }
    })
  }

  it('takes the room of a second axis from the end side', () => {
    const { region } = chart([[1]], [[1]], { ownAxis: true })
    expect(region).toMatchObject({ left: 40, width: 560 })
    const rtl = chart([[1]], [[1]], { ownAxis: true, dir: 'rtl' }).region
    expect(rtl).toMatchObject({ left: 40, width: 560 })
    // Right to left, the first point is on the right.
    const { center } = chart([[1, 1]], [[1, 1]], { ownAxis: true, dir: 'rtl' })
    expect(center(1, 0).x).toBeGreaterThan(center(1, 1).x)
  })

  it('uses one scale without a second axis', () => {
    const { boxOf, center } = chart([[10, 4, 6]], [[4, 6, 10]])
    // A marker is at the end of a bar with the same value.
    expect(center(1, 0).y).toBeCloseTo(boxOf(0, 1).top, 6)
    expect(center(1, 1).y).toBeCloseTo(boxOf(0, 2).top, 6)
  })

  it('keeps a marker past a fixed domain at the edge', () => {
    const base = chart([[10]], [[10]])
    const low = createBarChartFrame(
      {
        width: 640,
        height: 320,
        geometry: DEFAULT_COMBO_GEOMETRY,
        pointTitleSize: 0,
        valueTitleSize: 0,
        dir: 'ltr',
        orientation: 'vertical',
        pointCount: 1,
      },
      base.region,
      [0, 5],
    )
    const [[mark] = []] = layoutComboMarks(base.frame, [], 0, low, [[10]])
    expect(mark?.clipped).toBe(true)
    expect(mark?.cell.valueStart).toBe(base.region.height - 24)
  })
})

describe('two axes', () => {
  const HEIGHT = 252
  const scales = (
    [barLow, barHigh]: Domain,
    [lineLow, lineHigh]: Domain,
    barDomain?: Domain,
    lineDomain?: Domain,
  ) =>
    comboScales(
      [
        {
          extent: { min: barLow, max: barHigh, integers: true },
          domain: barDomain,
        },
        {
          extent: { min: lineLow, max: lineHigh, integers: true },
          domain: lineDomain,
        },
      ],
      HEIGHT,
    )
  const domains = (...args: Parameters<typeof scales>) =>
    scales(...args).map(({ domain }) => domain.map((end) => +end.toFixed(9)))
  const zeroOf = ([low = 0, high = 0]: readonly number[]) => -low / (high - low)

  it('takes more room and fewer ticks for larger labels', () => {
    expect(readComboChartGeometry(() => '', 2, 32)).toEqual({
      ...DEFAULT_COMBO_GEOMETRY,
      pointAxisSize: 56,
      valueAxisSize: 80,
      lineAxisSize: 80,
      tickSpacing: 112,
      readoutBandHeight: 80,
      textScale: 2,
    })
    const axis = {
      extent: { min: 0, max: 100, integers: true },
      domain: undefined,
    }
    const counts = (textScale: number) =>
      comboScales([axis, axis], HEIGHT, textScale).map(
        ({ ticks }) => ticks.length,
      )
    const [before = 0] = counts(1)
    for (const count of counts(2)) expect(count).toBeLessThan(before)
  })

  // The table of the spec.
  it.each([
    [
      [0, 100],
      [0, 10],
      [0, 100],
      [0, 10],
    ],
    [
      [-20, 100],
      [0, 10],
      [-20, 100],
      [-2, 10],
    ],
    [
      [0, 100],
      [-10, 10],
      [-100, 100],
      [-10, 10],
    ],
    [
      [-100, 0],
      [0, 10],
      [-100, 100],
      [-10, 10],
    ],
  ] satisfies [Domain, Domain, Domain, Domain][])(
    'lines %j and %j up as %j and %j',
    (bars, lines, barAxis, lineAxis) => {
      const got = domains(bars, lines, bars, lines)
      expect(got).toEqual([barAxis, lineAxis])
      expect(zeroOf(got[0] ?? [])).toBeCloseTo(zeroOf(got[1] ?? []), 9)
    },
  )

  it('has a tick at 0 on both, and no tick outside', () => {
    for (const lineLow of [-3, -7, -41, -0.013]) {
      for (const { ticks, domain } of scales([-13, 170], [lineLow, 9])) {
        expect(ticks).toContain(0)
        expect(Math.min(...ticks)).toBeGreaterThanOrEqual(domain[0])
        expect(Math.max(...ticks)).toBeLessThanOrEqual(domain[1])
        expect(ticks.length).toBeGreaterThan(2)
      }
    }
  })

  it('has two ticks at least on both axes of a plot too short for a step', () => {
    const axis = (min: number, max: number, domain?: [number, number]) => ({
      extent: { min, max, integers: true },
      domain,
    })
    for (const [bars, lines] of [
      [axis(0, 42), axis(-7, 9)],
      [axis(-42, 0), axis(0, 9)],
      [axis(-13, 170), axis(-3, 9)],
      // Nothing to show on the second axis, which follows the first.
      [axis(-9, 1, [-10, 2]), axis(0, 0)],
      [axis(-1, 9, [-2, 10]), axis(0, 0)],
    ] as const) {
      for (const { ticks, domain } of comboScales([bars, lines], 100, 2)) {
        expect(ticks).toContain(0)
        expect(ticks.length).toBeGreaterThan(1)
        expect(Math.min(...ticks)).toBeGreaterThanOrEqual(domain[0])
        expect(Math.max(...ticks)).toBeLessThanOrEqual(domain[1])
      }
    }
  })

  it('says when it extends a fixed domain, and only then', () => {
    const flags = (...args: Parameters<typeof scales>) =>
      scales(...args).map(({ extended }) => extended)
    expect(flags([0, 80], [-5, 9], [0, 100])).toEqual([true, false])
    expect(flags([0, 80], [-5, 9], undefined, [-10, 10])).toEqual([
      false,
      false,
    ])
    expect(flags([0, 80], [-5, 9], [0, 100], [-10, 10])).toEqual([true, false])
    // The same shares: both stay as they are, to the last digit.
    const same = scales([0, 1], [0, 1], [-30, 70], [-3, 7])
    expect(same.map(({ domain }) => domain)).toEqual([
      [-30, 70],
      [-3, 7],
    ])
    expect(same.some(({ extended }) => extended)).toBe(false)
  })

  it('ignores a domain without 0', () => {
    expect(domains([0, 80], [0, 9], [20, 100])).toEqual(
      domains([0, 80], [0, 9]),
    )
  })

  it('lets an axis without values follow the other one', () => {
    // Also what is left when one axis or both have only hidden series.
    expect(domains([0, 0], [-10, 10], undefined, [-10, 10])).toEqual([
      [-1, 1],
      [-10, 10],
    ])
    expect(domains([-20, 100], [0, 0], [-20, 100])).toEqual([
      [-20, 100],
      [-0.2, 1],
    ])
    expect(domains([0, 0], [0, 0])).toEqual([
      [0, 1],
      [0, 1],
    ])
  })
})

describe('pointer', () => {
  const at = chart(
    [
      [10, 0, undefined],
      [6, 4, undefined],
    ],
    [[8, 2, undefined]],
  )
  const inspect = (x: number, y: number) =>
    inspectComboAt(at.frame, at.marks, x, y)

  it('takes a marker before the bar under it', () => {
    const marker = at.center(2, 0)
    expect(inspect(marker.x, marker.y).seriesIndex).toBe(2)
    expect(inspect(marker.x + 11, marker.y - 11).seriesIndex).toBe(2)
    expect(inspect(marker.x + 14, marker.y).seriesIndex).not.toBe(2)
  })

  it('takes the bar under the pointer, or else the nearest of both', () => {
    const second = at.boxOf(1, 0)
    expect(inspect(second.left + 1, second.top + 1).seriesIndex).toBe(1)
    // High above the short second column.
    const column = at.center(2, 1)
    expect(inspect(column.x, 45)).toEqual({ seriesIndex: 1, pointIndex: 1 })
  })

  it('activates inside a box, and keeps a focused missing value', () => {
    const press = (x: number, y: number, focused?: [number, number]) =>
      resolveComboPress(
        at.frame,
        at.marks,
        x,
        y,
        focused && { seriesIndex: focused[0], pointIndex: focused[1] },
        false,
      )
    const marker = at.center(2, 0)
    expect(press(marker.x + 5, marker.y)).toMatchObject({
      seriesIndex: 2,
      inside: true,
      onFocused: false,
    })
    expect(press(marker.x, marker.y, [2, 0]).onFocused).toBe(true)
    expect(press(marker.x, 45)).toMatchObject({ inside: false })
    const gap = 40 + 500
    expect(press(gap, 100, [2, 2])).toEqual({
      seriesIndex: 2,
      pointIndex: 2,
      inside: false,
      onFocused: true,
    })
  })

  it('lets a tap reach a bar shorter than a target, but a marker first', () => {
    const thin = chart(
      [
        [100, 100],
        [1, 1],
      ],
      [[50, 0]],
    )
    const tap = (x: number, y: number) =>
      resolveComboPress(thin.frame, thin.marks, x, y, undefined, true)
    const small = thin.center(1, 0)
    expect(tap(small.x, small.y - 6)).toMatchObject({
      seriesIndex: 1,
      inside: true,
    })
    const marker = thin.center(2, 1)
    expect(tap(marker.x, marker.y)).toMatchObject({ seriesIndex: 2 })
  })
})
