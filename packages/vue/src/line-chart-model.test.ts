/** @vitest-environment node */

import {
  type ChartIndex,
  drawLineChart,
  indexChart as indexLineChart,
  observationAt,
  seriesCues,
  LINE_CHART_GEOMETRY,
} from '@ghostvue/core/chart-parts'
import { describe, expect, it } from 'vitest'

import { teamSeries, weeks } from '../test-fixtures/line-chart-weekly-closures'
import { applyMove, moveForKey, repairTabStop, slotStop } from './chart-model'
import type { LineChartReferenceLine } from './ghost-line-chart'
import {
  defaultLineChartMessages,
  insideMarkerBox,
  inspectAt,
  readGeometry,
  resolveLineChartMessages,
  resolvePress,
} from './line-chart-model'

const points = weeks.slice(0, 6)
const sixWeekSeries = () =>
  teamSeries().map((entry) => ({
    ...entry,
    values: entry.values.filter((value) =>
      points.some((point) => point.key === value.pointKey),
    ),
  }))

/** What the chart lays out, so that presses resolve against the real frame. */
function layOut(index: ChartIndex, width: number, height: number) {
  return drawLineChart(
    {},
    {
      index,
      width,
      height,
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
}

function fixtureFrame(width = 960, height = 320, count = weeks.length) {
  const index = indexLineChart(teamSeries(), weeks.slice(0, count))
  return { index, ...layOut(index, width, height) }
}

describe('reference line summary', () => {
  const line = (value: number, label = 'Limit'): LineChartReferenceLine => ({
    value,
    label,
  })

  it('writes one and several lines in English', () => {
    const summarize = defaultLineChartMessages.referenceLineSummary
    const capacity = { line: line(8, 'Capacity'), valueText: '8' }
    const minimum = { line: line(2, 'Minimum'), valueText: '2' }
    expect(summarize([capacity])).toBe('Reference line: Capacity at 8.')
    expect(summarize([capacity, minimum])).toBe(
      'Reference lines: Capacity at 8, Minimum at 2.',
    )
  })
})

describe('press resolution', () => {
  it('resolves to the nearest point and the nearest measured series', () => {
    const { frame, centers } = fixtureFrame()
    const platformWeek4 = centers[0]?.[3]
    if (!platformWeek4) throw new Error('missing marker')
    expect(
      inspectAt(frame, centers, platformWeek4.x + 2, platformWeek4.y - 3),
    ).toEqual({ seriesIndex: 0, pointIndex: 3 })
    const designWeek4 = centers[1]?.[3]
    if (!designWeek4) throw new Error('missing marker')
    expect(inspectAt(frame, centers, designWeek4.x, designWeek4.y)).toEqual({
      seriesIndex: 1,
      pointIndex: 3,
    })
  })

  it('inspects the only measured series at a gap', () => {
    const { frame, centers } = fixtureFrame()
    // Week 3: only Design is measured, so a press anywhere there reaches it.
    expect(inspectAt(frame, centers, frame.x(2), 0)).toEqual({
      seriesIndex: 1,
      pointIndex: 2,
    })
  })

  it('inspects the first series where nothing is measured', () => {
    const index = indexLineChart(
      [
        { key: 'a', label: 'A', values: [{ pointKey: 'p2', value: 1 }] },
        { key: 'b', label: 'B', values: [] },
      ],
      [
        { key: 'p1', label: 'One' },
        { key: 'p2', label: 'Two' },
      ],
    )
    const { frame, centers } = layOut(index, 400, 200)
    expect(inspectAt(frame, centers, frame.x(0), 100)).toEqual({
      seriesIndex: 0,
      pointIndex: 0,
    })
  })

  it('sends exact ties to the earlier series', () => {
    const { frame, centers } = fixtureFrame()
    const tie = centers[0]?.[4]
    if (!tie) throw new Error('missing marker')
    expect(resolvePress(frame, centers, tie.x, tie.y, undefined)).toEqual({
      seriesIndex: 0,
      pointIndex: 4,
      rule: 3,
    })
  })

  it('keeps the focused series inside its box, as at the week 5 tie', () => {
    const { frame, centers } = fixtureFrame()
    const tie = centers[1]?.[4]
    if (!tie) throw new Error('missing marker')
    expect(
      resolvePress(frame, centers, tie.x, tie.y, {
        seriesIndex: 1,
        pointIndex: 4,
      }),
    ).toEqual({ seriesIndex: 1, pointIndex: 4, rule: 1 })
  })

  it('lets a second tap 3 pixels off at 5-pixel spacing land on the focused value', () => {
    const { frame, centers } = fixtureFrame(375)
    const step = frame.x(1) - frame.x(0)
    expect(step).toBeGreaterThan(4)
    expect(step).toBeLessThan(7)
    const focused = { seriesIndex: 0, pointIndex: 3 }
    const center = centers[0]?.[3]
    if (!center) throw new Error('missing marker')
    const press = resolvePress(frame, centers, center.x + 3, center.y, focused)
    expect(press).toEqual({ ...focused, rule: 1 })
    // Without focus the same press resolves by proximity to the neighbour.
    expect(
      resolvePress(frame, centers, center.x + 3, center.y, undefined)
        .pointIndex,
    ).not.toBe(3)
  })

  it('does not keep a focused missing slot where another series is measured', () => {
    const { frame, centers } = fixtureFrame()
    const design = centers[1]?.[2]
    if (!design) throw new Error('missing marker')
    // Platform, Week 3 is missing and focused; Design is measured at Week 3.
    expect(
      resolvePress(frame, centers, design.x, design.y, {
        seriesIndex: 0,
        pointIndex: 2,
      }),
    ).toEqual({ seriesIndex: 1, pointIndex: 2, rule: 3 })
  })

  it('keeps a focused missing slot at its own point when nothing is measured there', () => {
    const index = indexLineChart(
      [
        { key: 'a', label: 'A', values: [{ pointKey: 'p1', value: 1 }] },
        { key: 'b', label: 'B', values: [{ pointKey: 'p1', value: 2 }] },
      ],
      [
        { key: 'p1', label: 'One' },
        { key: 'p2', label: 'Two' },
      ],
    )
    const { frame, centers } = layOut(index, 400, 200)
    expect(
      resolvePress(frame, centers, frame.x(1), 60, {
        seriesIndex: 1,
        pointIndex: 1,
      }),
    ).toEqual({ seriesIndex: 1, pointIndex: 1, rule: 2 })
  })

  it('tests the 24×24 activation box', () => {
    const { centers } = fixtureFrame()
    const center = centers[0]?.[3]
    if (!center) throw new Error('missing marker')
    const slot = { seriesIndex: 0, pointIndex: 3 }
    expect(insideMarkerBox(centers, slot, center.x + 12, center.y - 12)).toBe(
      true,
    )
    expect(insideMarkerBox(centers, slot, center.x + 13, center.y)).toBe(false)
    expect(
      insideMarkerBox(centers, { seriesIndex: 0, pointIndex: 2 }, 0, 0),
    ).toBe(false)
  })
})

describe('Tab stop', () => {
  const series = sixWeekSeries()

  it('starts at the first series and first point', () => {
    const index = indexLineChart(series, points)
    expect(repairTabStop(undefined, index)).toEqual({
      seriesKey: 'platform',
      pointKey: '2027-W01',
      seriesIndex: 0,
      pointIndex: 0,
    })
  })

  it('follows keys through reorder', () => {
    const index = indexLineChart(series, points)
    const stop = slotStop(index, 1, 3)
    const reordered = indexLineChart(
      [...series].reverse(),
      [...points].reverse(),
    )
    expect(repairTabStop(stop, reordered)).toEqual({
      seriesKey: 'design',
      pointKey: '2027-W04',
      seriesIndex: 0,
      pointIndex: 2,
    })
  })

  it('moves to the series and point now at the same index, clamped', () => {
    const index = indexLineChart(series, points)
    const designWeek6 = slotStop(index, 1, 5)
    const withoutDesign = indexLineChart(series.slice(0, 1), points.slice(0, 4))
    expect(repairTabStop(designWeek6, withoutDesign)).toEqual({
      seriesKey: 'platform',
      pointKey: '2027-W04',
      seriesIndex: 0,
      pointIndex: 3,
    })
  })

  it('is undefined when nothing is charted', () => {
    const index = indexLineChart(series, points)
    expect(
      repairTabStop(slotStop(index, 0, 0), indexLineChart([], points)),
    ).toBeUndefined()
  })

  /** Where a key goes from a slot in 2 series × 52 points. */
  function keyFrom(
    slot: { seriesIndex: number; pointIndex: number },
    key: string,
    { ctrl = false, dir = 'ltr' }: { ctrl?: boolean; dir?: 'ltr' | 'rtl' } = {},
  ) {
    const move = moveForKey(key, ctrl, dir)
    return move && applyMove(slot, move, 2, 52)
  }

  it('maps keys to moves, swapping arrows in RTL', () => {
    const start = { seriesIndex: 1, pointIndex: 10 }
    const at = (seriesIndex: number, pointIndex: number) => ({
      seriesIndex,
      pointIndex,
    })
    expect(keyFrom(start, 'ArrowRight')).toEqual(at(1, 11))
    expect(keyFrom(start, 'ArrowLeft')).toEqual(at(1, 9))
    expect(keyFrom(start, 'ArrowRight', { dir: 'rtl' })).toEqual(at(1, 9))
    expect(keyFrom(start, 'ArrowLeft', { dir: 'rtl' })).toEqual(at(1, 11))
    expect(keyFrom(start, 'ArrowUp')).toEqual(at(0, 10))
    expect(keyFrom(at(0, 10), 'ArrowDown')).toEqual(at(1, 10))
    expect(keyFrom(start, 'Home')).toEqual(at(1, 0))
    expect(keyFrom(start, 'End', { dir: 'rtl' })).toEqual(at(1, 51))
    expect(keyFrom(start, 'Home', { ctrl: true, dir: 'rtl' })).toEqual(at(0, 0))
    expect(keyFrom(at(0, 10), 'End', { ctrl: true })).toEqual(at(1, 51))
    expect(moveForKey(' ', false, 'ltr')).toBeUndefined()
    expect(moveForKey('PageDown', false, 'ltr')).toBeUndefined()
  })

  it('stops at edges', () => {
    const start = { seriesIndex: 0, pointIndex: 0 }
    for (const key of ['ArrowLeft', 'ArrowUp', 'Home']) {
      expect(keyFrom(start, key)).toEqual(start)
    }
    const end = { seriesIndex: 1, pointIndex: 51 }
    for (const key of ['ArrowRight', 'ArrowDown', 'End']) {
      expect(keyFrom(end, key)).toEqual(end)
    }
  })
})

describe('messages and cues', () => {
  const index = indexLineChart(teamSeries(), weeks)
  const m = defaultLineChartMessages

  it('names cells with and without a point description', () => {
    expect(m.cellName(observationAt(index, 0, 3), '6')).toBe(
      'Platform, Week 4, Jan 25 to Jan 31: 6',
    )
    expect(m.cellName(observationAt(index, 0, 2), m.noData)).toBe(
      'Platform, Week 3, Jan 18 to Jan 24: No data',
    )
    expect(
      m.cellName(
        {
          ...observationAt(index, 0, 3),
          point: { key: '2027-W04', label: 'Week 4' },
        },
        '6',
      ),
    ).toBe('Platform, Week 4: 6')
  })

  it('summarizes the chart and announces activation outcomes', () => {
    expect(m.summary({ series: index.series, points: index.points })).toBe(
      'Line chart, 2 series: Platform, Design. 52 points from Week 1 to Week 52. Use the arrow keys to inspect values.',
    )
    expect(m.noDataToOpen(observationAt(index, 0, 2))).toBe(
      'No data for Platform, Week 3. There is nothing to open.',
    )
    expect(m.notOpenable(observationAt(index, 0, 3))).toBe(
      'Platform, Week 4 cannot be opened.',
    )
    expect(m.tableButtonContext(observationAt(index, 0, 3))).toBe(
      ', Platform, Week 4',
    )
    expect(m.tableCaption('Weekly issue closures by team')).toBe(
      'Weekly issue closures by team, exact values',
    )
    expect(weeks[51]?.description).toBe('Dec 27 to Jan 2')
  })

  it('merges message overrides over the defaults', () => {
    const merged = resolveLineChartMessages({ noData: 'Keine Daten' })
    expect(merged.noData).toBe('Keine Daten')
    expect(merged.showTable).toBe('Show exact values')
  })

  it('assigns markers and dashes by index, cycling independently', () => {
    const plain = { key: 'k', label: 'K', values: [] }
    expect(seriesCues(plain, 0)).toEqual({ marker: 'circle', dash: 'solid' })
    expect(seriesCues(plain, 4)).toEqual({ marker: 'cross', dash: 'solid' })
    expect(seriesCues(plain, 6)).toEqual({ marker: 'circle', dash: 'dotted' })
    expect(
      seriesCues({ ...plain, marker: 'ring', dash: 'dash-dot' }, 0),
    ).toEqual({ marker: 'ring', dash: 'dash-dot' })
  })

  it('reads geometry variables in px, plain numbers and rem, and keeps defaults otherwise', () => {
    const values: Record<string, string> = {
      '--ghost-line-chart-readout-band-height': ' 64px',
      '--ghost-line-chart-y-axis-width': '3rem',
      '--ghost-line-chart-x-axis-height': '.5rem',
      '--ghost-line-chart-direct-label-width': '80',
      '--ghost-line-chart-tick-spacing': '10em',
    }
    expect(readGeometry((name) => values[name] ?? '', 1, 20)).toEqual({
      ...LINE_CHART_GEOMETRY,
      readoutBandHeight: 64,
      yAxisWidth: 60,
      xAxisHeight: 10,
      directLabelWidth: 80,
    })
  })

  it('scales the defaults with the label size, but not a variable that is set', () => {
    const read = (name: string) =>
      name === '--ghost-line-chart-y-axis-width' ? '50px' : ''
    expect(readGeometry(read, 2, 16)).toEqual({
      yAxisWidth: 50,
      xAxisHeight: 56,
      directLabelWidth: 192,
      tickSpacing: 112,
      readoutBandHeight: 80,
      textScale: 2,
    })
  })
})
