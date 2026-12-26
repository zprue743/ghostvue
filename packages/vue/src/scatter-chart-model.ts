import {
  at,
  computeScale,
  isValidDomain,
  niceStep,
  slotKey,
  type ChartIndex,
  type ChartScale,
  type ChartSlot,
  MARKER_BOX,
  MARKER_ORDER,
  Y_TICK_PIXELS,
} from '@ghostvue/core/chart-parts'
import {
  applyMove,
  extendSharedMessages,
  readLengths,
  slotStop,
  type ChartMove,
  type ChartTabStop,
} from './chart-model'
import type {
  LineChartDirection,
  LineChartMarker,
  LineChartPoint,
  LineChartSeries,
  LineChartSize,
} from './ghost-line-chart'
import type {
  GhostScatterChartMessages,
  GhostScatterChartObservation,
  GhostScatterChartSeries,
} from './ghost-scatter-chart'

/*
 * Framework-neutral GhostScatterChart model
 * (docs/components/scatter-chart-spec.md).
 *
 * The shared chart code reads a `ChartIndex`, a table of series and points.
 * Here each series has points of its own, so the index lists the points of
 * every row one after the other, and a slot always pairs a point with its own
 * series. Point keys are unique within a series only, so the index uses the
 * keys of both.
 */

// ---- Index -----------------------------------------------------------------------------

/** One charted point. `key` is unique in the whole chart. */
export interface ScatterPoint<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> extends LineChartPoint {
  readonly observation: GhostScatterChartObservation<TSeries>
  readonly x: number
  readonly y: number
  /** `undefined` for a missing or an unusable size. */
  readonly size: number | undefined
  /** Position in the reading order of its series. */
  readonly place: number
}

/** One series as a row of the grid. */
export interface ScatterRow<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> extends LineChartSeries {
  readonly source: TSeries
  /** Position in the full list, which decides the marker and the color. */
  readonly seriesIndex: number
  readonly marker: LineChartMarker
  /** In reading order: from the lowest x to the highest, then by y. */
  readonly points: readonly ScatterPoint<TSeries>[]
}

export type ScatterIndex<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> = ChartIndex<ScatterRow<TSeries>, ScatterPoint<TSeries>>

/** Input that a chart leaves out or changes, for development warnings. */
export interface ScatterIssue {
  readonly kind: 'series' | 'point' | 'number' | 'size'
  readonly series: string
  readonly point?: string
  readonly value?: unknown
}

/** One row for each series, without duplicate keys and unusable numbers. */
export function scatterRows<TSeries extends GhostScatterChartSeries>(
  input: readonly TSeries[],
  report?: (issue: ScatterIssue) => void,
): ScatterRow<TSeries>[] {
  const rows: ScatterRow<TSeries>[] = []
  const seriesKeys = new Set<string>()
  for (const series of input) {
    const { key, label } = series
    if (seriesKeys.has(key)) {
      report?.({ kind: 'series', series: key })
      continue
    }
    seriesKeys.add(key)
    const seriesIndex = rows.length
    const pointKeys = new Set<string>()
    const points: Omit<ScatterPoint<TSeries>, 'place'>[] = []
    for (const point of series.points) {
      const { x, y, size } = point
      const issue = { series: key, point: point.key }
      if (pointKeys.has(point.key)) {
        report?.({ kind: 'point', ...issue })
        continue
      }
      pointKeys.add(point.key)
      // Also false for a value that is not a number, such as untyped text.
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        report?.({
          kind: 'number',
          ...issue,
          value: Number.isFinite(x) ? y : x,
        })
        continue
      }
      const usable = Number.isFinite(size) && Number(size) >= 0
      if (!usable && size != null)
        report?.({ kind: 'size', ...issue, value: size })
      points.push({
        key: slotKey(key, point.key),
        label: point.label,
        observation: {
          seriesKey: key,
          pointKey: point.key,
          series,
          point,
          seriesIndex,
        },
        // Adding 0 turns -0 into 0.
        x: x + 0,
        y: y + 0,
        size: usable ? Number(size) + 0 : undefined,
      })
    }
    rows.push({
      key,
      label,
      values: [],
      source: series,
      seriesIndex,
      marker:
        series.marker ?? at(MARKER_ORDER, seriesIndex % MARKER_ORDER.length),
      // Sorting is stable, so equal points keep the given order.
      points: points
        .sort((a, b) => a.x - b.x || a.y - b.y)
        .map((point, place) => ({ ...point, place })),
    })
  }
  return rows
}

/** The index over some rows. */
export function scatterIndex<TSeries extends GhostScatterChartSeries>(
  rows: readonly ScatterRow<TSeries>[],
): ScatterIndex<TSeries> {
  const points = rows.flatMap((row) => row.points)
  // A slot pairs a point with its own series, so every series can share this.
  const values = points.map(({ y }) => y)
  return {
    series: rows,
    points,
    seriesPosition: new Map(rows.map(({ key }, i) => [key, i])),
    pointPosition: new Map(points.map(({ key }, i) => [key, i])),
    values: rows.map(() => values),
    issues: [],
  }
}

// ---- Tab stop and moves ----------------------------------------------------------------

/** The slot of the point at a place of a row, or at its last place. */
function slotAt(
  index: ScatterIndex,
  seriesIndex: number,
  place: number,
): ChartSlot {
  const { points } = at(index.series, seriesIndex)
  const { key } = at(points, Math.min(place, points.length - 1))
  return { seriesIndex, pointIndex: index.pointPosition.get(key) ?? 0 }
}

/**
 * The Tab stop in new data. A point that is gone passes it to the point now at
 * its place in the series; a series that is gone, to the next one that is
 * still shown, or else to the one before.
 */
export function repairScatterStop(
  stop: ChartTabStop | undefined,
  index: ScatterIndex,
  previous: ScatterIndex,
): ChartTabStop | undefined {
  if (index.points.length === 0) return undefined
  if (!stop) return slotStop(index, 0, 0)
  const { seriesPosition } = index
  let seriesIndex = seriesPosition.get(stop.seriesKey)
  const kept = index.pointPosition.get(stop.pointKey)
  if (seriesIndex !== undefined && kept !== undefined)
    return slotStop(index, seriesIndex, kept)
  if (seriesIndex === undefined) {
    const { series } = previous
    const next = [
      ...series.slice(stop.seriesIndex + 1),
      ...series.slice(0, stop.seriesIndex).reverse(),
    ].find(({ key }) => seriesPosition.has(key))
    seriesIndex = (next && seriesPosition.get(next.key)) ?? 0
  }
  const place = previous.points[stop.pointIndex]?.place ?? 0
  const slot = slotAt(index, seriesIndex, place)
  return slotStop(index, slot.seriesIndex, slot.pointIndex)
}

/**
 * The moves of the arrow keys, Home and End. Up and Down go to the point
 * nearest in x to the last one that was reached in any other way, so going
 * back always ends where it started.
 */
export function createScatterMoves(): {
  move: (index: ScatterIndex, slot: ChartSlot, move: ChartMove) => ChartSlot
  /** The Tab stop was reached in another way than by a move. */
  reset: () => void
} {
  /* Where Up and Down measure from, and the point that they went to last. */
  let anchor: string | undefined
  let reached: string | undefined
  const reset = () => {
    reached = undefined
  }
  return {
    reset,
    move: (index, slot, move) => {
      const current = at(index.points, slot.pointIndex)
      const next = applyMove(
        { seriesIndex: slot.seriesIndex, pointIndex: current.place },
        move,
        index.series.length,
        Infinity,
      )
      if (move[1] !== 0) {
        reset()
        return slotAt(index, next.seriesIndex, next.pointIndex)
      }
      if (next.seriesIndex === slot.seriesIndex) return slot
      if (reached !== current.key) anchor = current.key
      const from =
        index.points[index.pointPosition.get(anchor ?? '') ?? -1] ?? current
      const { points } = at(index.series, next.seriesIndex)
      let nearest = at(points, 0)
      for (const point of points) {
        // The earlier of two equally near points stays.
        if (Math.abs(point.x - from.x) < Math.abs(nearest.x - from.x))
          nearest = point
      }
      if (points.includes(from)) nearest = from
      reached = nearest.key
      return slotAt(index, next.seriesIndex, nearest.place)
    },
  }
}

// ---- Layout ----------------------------------------------------------------------------

/** Geometry custom properties, read once per measurement. */
const defaultGeometry = (textScale: number) => ({
  yAxisWidth: 40 * textScale,
  xAxisHeight: 28 * textScale,
  tickSpacing: 56 * textScale,
  readoutBandHeight: 40 * textScale,
  sizeMax: 40,
  /** Tick label size over `LABEL_SIZE`, at least 1. Scales what labels need. */
  textScale,
})
export const SCATTER_GEOMETRY = /* @__PURE__ */ defaultGeometry(1)
export type ScatterGeometry = Readonly<typeof SCATTER_GEOMETRY>

export function readScatterGeometry(
  read: (property: string) => string,
  textScale: number,
  rem: number,
): ScatterGeometry {
  return readLengths(
    {
      yAxisWidth: '--ghost-scatter-chart-y-axis-width',
      xAxisHeight: '--ghost-scatter-chart-x-axis-height',
      tickSpacing: '--ghost-scatter-chart-tick-spacing',
      readoutBandHeight: '--ghost-scatter-chart-readout-band-height',
      sizeMax: '--ghost-scatter-chart-size-max',
    },
    defaultGeometry(textScale),
    read,
    rem,
  )
}

/**
 * The scale of one axis. Automatic: fits the values, with round ends. When all
 * values are equal it is a range around that value, so the marks are in the
 * middle.
 */
export function fitScale(
  values: readonly number[],
  fixedDomain: readonly [number, number] | undefined,
  length: number,
  tickPixels: number,
): ChartScale {
  let min = Infinity
  let max = -Infinity
  for (const value of values) {
    min = Math.min(min, value)
    max = Math.max(max, value)
  }
  // Nothing to fit, which no drawing shows.
  if (values.length === 0) min = max = 0
  const integers = values.every(Number.isInteger)
  if (min === max && !isValidDomain(fixedDomain)) {
    const step = niceStep(Math.abs(min) / 10, integers)
    // Twelve digits leave out what floating point adds, as in 0.1 + 0.2.
    const ticks = [min - step, min, min + step].map((tick) =>
      Number(tick.toPrecision(12)),
    )
    return { domain: [at(ticks, 0), at(ticks, 2)], ticks, fixed: false }
  }
  return computeScale(
    { min, max, integers },
    fixedDomain,
    length,
    tickPixels,
    min,
  )
}

/** One drawn mark, in frame pixels. */
export interface ScatterMark {
  readonly x: number
  readonly y: number
  /** Half its width. */
  readonly r: number
  /** Outside a fixed domain, and drawn at its edge. */
  readonly clipped: boolean
}

export interface ScatterLayout extends LineChartSize {
  /** Plotting region, the grid layer's box, in frame pixels. */
  readonly region: {
    readonly left: number
    readonly top: number
    readonly width: number
    readonly height: number
  }
  readonly xTicks: readonly { readonly value: number; readonly at: number }[]
  readonly yTicks: readonly { readonly value: number; readonly at: number }[]
  /** In the order of the points. */
  readonly marks: readonly ScatterMark[]
}

const PLAIN_RADIUS = 4
const SMALLEST_RADIUS = 3

/** Area grows with the size, so the radius grows with its square root. */
export function markRadius(
  size: number | undefined,
  largest: number,
  sizeMax: number,
): number {
  return size && largest > 0
    ? Math.max(SMALLEST_RADIUS, (sizeMax / 2) * Math.sqrt(size / largest))
    : SMALLEST_RADIUS
}

/** The largest measured size, or `undefined` without one. */
export function largestSize(
  points: readonly Pick<ScatterPoint, 'size'>[],
): number | undefined {
  return points.reduce<number | undefined>(
    (largest, { size }) =>
      size === undefined || (largest !== undefined && largest >= size)
        ? largest
        : size,
    undefined,
  )
}

/** Lays out the plot: the readout band on top, the axes, and every mark. */
export function layoutScatter(options: {
  readonly points: readonly Pick<ScatterPoint, 'x' | 'y' | 'size'>[]
  readonly size: LineChartSize
  readonly geometry: ScatterGeometry
  readonly dir: LineChartDirection
  /** Whether marks are bubbles. */
  readonly sized: boolean
  readonly xDomain: readonly [number, number] | undefined
  readonly yDomain: readonly [number, number] | undefined
}): ScatterLayout {
  const { points, geometry, sized } = options
  const { width, height } = options.size
  const rtl = options.dir === 'rtl'
  const top = Math.min(height, geometry.readoutBandHeight)
  const axis = Math.min(width, geometry.yAxisWidth)
  const region = {
    left: rtl ? 0 : axis,
    top,
    width: width - axis,
    height: Math.max(0, height - top - geometry.xAxisHeight),
  }
  // Half the largest mark stays free at each side, and half a cell at least.
  const inset = Math.max(MARKER_BOX, sized ? geometry.sizeMax : 0) / 2
  // Half of the last tick label also fits.
  const endInset = Math.max(inset, 16 * geometry.textScale)
  const xLength = Math.max(0, region.width - inset - endInset)
  const yLength = Math.max(0, region.height - 2 * inset)
  const xScale = fitScale(
    points.map(({ x }) => x),
    options.xDomain,
    xLength,
    geometry.tickSpacing,
  )
  const yScale = fitScale(
    points.map(({ y }) => y),
    options.yDomain,
    yLength,
    Y_TICK_PIXELS * geometry.textScale,
  )
  /* Fraction of the way along a scale, kept inside it. */
  const ratio = ({ domain: [low, high] }: ChartScale, value: number) =>
    Math.min(1, Math.max(0, (value - low) / (high - low)))
  const placeX = (value: number) => {
    const along = ratio(xScale, value)
    return (
      region.left +
      (rtl ? endInset : inset) +
      (rtl ? 1 - along : along) * xLength
    )
  }
  const placeY = (value: number) =>
    region.top + inset + (1 - ratio(yScale, value)) * yLength
  const outside = ({ domain: [low, high], fixed }: ChartScale, value: number) =>
    fixed && (value < low || value > high)
  const largest = largestSize(points) ?? 0
  return {
    width,
    height,
    region,
    xTicks: xScale.ticks.map((value) => ({ value, at: placeX(value) })),
    yTicks: yScale.ticks.map((value) => ({ value, at: placeY(value) })),
    marks: points.map(({ x, y, size }) => ({
      x: placeX(x),
      y: placeY(y),
      r: sized ? markRadius(size, largest, geometry.sizeMax) : PLAIN_RADIUS,
      clipped: outside(xScale, x) || outside(yScale, y),
    })),
  }
}

/** Half the side of a mark's cell. */
export function cellRadius({ r }: Pick<ScatterMark, 'r'>): number {
  return Math.max(MARKER_BOX / 2, r)
}

// ---- Pointer ---------------------------------------------------------------------------

/** How far from a mark a pointer still inspects it. */
const REACH = 24

/**
 * Position of the mark that a pointer inspects: the smallest one it is inside
 * of, or else the nearest within reach.
 */
export function markAt(
  marks: readonly ScatterMark[],
  x: number,
  y: number,
): number | undefined {
  let best: number | undefined
  let bestRank: readonly number[] = [REACH, Infinity]
  marks.forEach((mark, position) => {
    const distance = Math.hypot(mark.x - x, mark.y - y)
    // Inside, the size decides and then the center. Outside, the edge does.
    const rank =
      distance <= mark.r
        ? [mark.r - 1e6, distance]
        : [distance - mark.r, distance]
    const [edge = 0, center = 0] = rank
    const [bestEdge = 0, bestCenter = 0] = bestRank
    if (edge < bestEdge || (edge === bestEdge && center < bestCenter)) {
      best = position
      bestRank = rank
    }
  })
  return best
}

/** Whether a position is in the cell of a mark. */
export function insideCell(mark: ScatterMark, x: number, y: number): boolean {
  const half = cellRadius(mark)
  return Math.abs(mark.x - x) <= half && Math.abs(mark.y - y) <= half
}

/** Other marks with their center within 4 pixels of this one's. */
export function overlappingMarks(
  marks: readonly ScatterMark[],
  position: number,
): number {
  const { x, y } = at(marks, position)
  return (
    marks.filter((mark) => Math.hypot(mark.x - x, mark.y - y) <= 4).length - 1
  )
}

// ---- Messages --------------------------------------------------------------------------

export const defaultScatterChartMessages: GhostScatterChartMessages =
  /* @__PURE__ */ extendSharedMessages<
    Pick<
      GhostScatterChartMessages,
      'cellName' | 'summary' | 'overlapping' | 'sizeNote' | 'tableButtonContext'
    >
  >({
    cellName: ({ series, point }, measures) =>
      `${series.label}, ${point.label}: ${measures
        .map(({ label, text }) => `${label} ${text}`)
        .join(', ')}`,
    summary: ({ series, pointCount, ranges, dir }) =>
      `Scatter chart, ${String(series.length)} series: ${series
        .map(({ label }) => label)
        .join(', ')}. ${String(pointCount)} point${
        pointCount === 1 ? '' : 's'
      }. ${ranges
        .map(({ label, text, toText }) =>
          text === toText
            ? `${label} ${text}. `
            : `${label} from ${text} to ${toText}. `,
        )
        .join('')}Use the arrow keys to inspect points from ${
        dir === 'rtl' ? 'right to left' : 'left to right'
      }.`,
    overlapping: (count) =>
      `${String(count)} more point${count === 1 ? '' : 's'} here`,
    sizeNote: ({ label, text }) => `Size: ${label}, largest ${text}`,
    tableButtonContext: ({ series }) => `, ${series.label}`,
  })
