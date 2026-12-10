import type {
  LineChartDash,
  LineChartDirection,
  LineChartMarker,
  LineChartMessages,
  LineChartObservation,
  LineChartPoint,
  LineChartPointKey,
  LineChartSeries,
  LineChartSeriesKey,
} from './ghost-line-chart'

/*
 * Framework-neutral GhostLineChart model (docs/components/line-chart-spec.md).
 * Everything here is O(series × points) per data or size change and runs
 * outside the per-frame and per-keypress paths: pointer inspection reads the
 * precomputed marker positions, and keys only move the Tab stop.
 */

/**
 * Indexed read for positions the caller has already bounded. A miss is a
 * programming error in this module, never a data problem.
 */
function at<T>(list: readonly T[], index: number): T {
  const value = list[index]
  if (value === undefined) throw new RangeError(`No entry at ${String(index)}`)
  return value
}

// ---- Constants -----------------------------------------------------------------------

/** Side of the square target box centered on each measured marker (WCAG 2.5.8). */
export const MARKER_BOX = 24
const HALF_BOX = MARKER_BOX / 2

/**
 * Inset of the data area inside the plotting region, so a marker on the
 * first or last point, or on the top tick or the baseline, keeps its whole
 * target box inside the grid layer.
 */
export const DATA_INSET = HALF_BOX

/** Vertical distance between direct labels. One line of the default text size. */
export const DIRECT_LABEL_LINE_HEIGHT = 16

/** The spec's "about one y tick per 40 pixels of height". */
export const Y_TICK_PIXELS = 40

/** Press tolerance: pointer down and up within this many CSS pixels. */
export const PRESS_SLOP = 4

export const MARKER_ORDER: readonly LineChartMarker[] = [
  'circle',
  'square',
  'triangle',
  'diamond',
  'cross',
  'ring',
]

export const DASH_ORDER: readonly LineChartDash[] = [
  'solid',
  'dashed',
  'dotted',
  'dash-dot',
]

/** `stroke-dasharray` for each dash pattern; `undefined` draws a solid line. */
export const DASH_ARRAY: Readonly<Record<LineChartDash, string | undefined>> = {
  solid: undefined,
  dashed: '6 4',
  dotted: '1.5 3',
  'dash-dot': '6 3 1.5 3',
}

/** Geometry custom properties, read once per measurement. */
export interface LineChartGeometry {
  readonly yAxisWidth: number
  readonly xAxisHeight: number
  readonly directLabelWidth: number
  readonly tickSpacing: number
  readonly readoutBandHeight: number
}

export const DEFAULT_GEOMETRY: LineChartGeometry = {
  yAxisWidth: 40,
  xAxisHeight: 28,
  directLabelWidth: 96,
  tickSpacing: 56,
  readoutBandHeight: 40,
}

export const GEOMETRY_PROPERTIES: Readonly<
  Record<keyof LineChartGeometry, string>
> = {
  yAxisWidth: '--ghost-line-chart-y-axis-width',
  xAxisHeight: '--ghost-line-chart-x-axis-height',
  directLabelWidth: '--ghost-line-chart-direct-label-width',
  tickSpacing: '--ghost-line-chart-tick-spacing',
  readoutBandHeight: '--ghost-line-chart-readout-band-height',
}

/**
 * Reads geometry from computed style values. A missing or unparseable value
 * keeps its default, so a page without the variables lays out exactly as the
 * server did. Only plain pixel lengths are read.
 */
export function readGeometry(
  read: (property: string) => string,
): LineChartGeometry {
  const length = (name: keyof LineChartGeometry): number => {
    const raw = read(GEOMETRY_PROPERTIES[name]).trim()
    const match = /^(\d+(?:\.\d+)?)(?:px)?$/.exec(raw)
    return match ? Number(match[1]) : DEFAULT_GEOMETRY[name]
  }
  return {
    yAxisWidth: length('yAxisWidth'),
    xAxisHeight: length('xAxisHeight'),
    directLabelWidth: length('directLabelWidth'),
    tickSpacing: length('tickSpacing'),
    readoutBandHeight: length('readoutBandHeight'),
  }
}

// ---- Indexing --------------------------------------------------------------------------

/** A dropped input, reported once per data change as a development warning. */
export type LineChartInputIssue =
  | { readonly kind: 'duplicate-series'; readonly key: LineChartSeriesKey }
  | { readonly kind: 'duplicate-point'; readonly key: LineChartPointKey }
  | {
      readonly kind: 'duplicate-value'
      readonly seriesKey: LineChartSeriesKey
      readonly pointKey: LineChartPointKey
    }
  | {
      readonly kind: 'unknown-point'
      readonly seriesKey: LineChartSeriesKey
      readonly pointKey: LineChartPointKey
    }
  | {
      readonly kind: 'non-finite'
      readonly seriesKey: LineChartSeriesKey
      readonly pointKey: LineChartPointKey
      readonly value: unknown
    }

/** One internal index per data change. Original records, never copies. */
export interface LineChartIndex<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  readonly series: readonly TSeries[]
  readonly points: readonly TPoint[]
  readonly seriesPosition: ReadonlyMap<LineChartSeriesKey, number>
  readonly pointPosition: ReadonlyMap<LineChartPointKey, number>
  /** Dense series × point table; `undefined` is a missing observation. */
  readonly values: readonly (readonly (number | undefined)[])[]
  readonly issues: readonly LineChartInputIssue[]
}

/**
 * Builds the dense value table. Duplicate series keys, point keys and values
 * are dropped first-wins; values whose point is unknown or whose value is not
 * finite are dropped and leave the slot missing.
 */
export function indexLineChart<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
>(
  seriesInput: readonly TSeries[],
  pointsInput: readonly TPoint[],
): LineChartIndex<TSeries, TPoint> {
  const issues: LineChartInputIssue[] = []
  const points: TPoint[] = []
  const pointPosition = new Map<LineChartPointKey, number>()
  for (const point of pointsInput) {
    if (pointPosition.has(point.key)) {
      issues.push({ kind: 'duplicate-point', key: point.key })
      continue
    }
    pointPosition.set(point.key, points.length)
    points.push(point)
  }

  const series: TSeries[] = []
  const seriesPosition = new Map<LineChartSeriesKey, number>()
  const values: (number | undefined)[][] = []
  for (const entry of seriesInput) {
    if (seriesPosition.has(entry.key)) {
      issues.push({ kind: 'duplicate-series', key: entry.key })
      continue
    }
    seriesPosition.set(entry.key, series.length)
    series.push(entry)
    const row = new Array<number | undefined>(points.length).fill(undefined)
    const seen = new Set<LineChartPointKey>()
    for (const measured of entry.values) {
      const position = pointPosition.get(measured.pointKey)
      if (position === undefined) {
        issues.push({
          kind: 'unknown-point',
          seriesKey: entry.key,
          pointKey: measured.pointKey,
        })
        continue
      }
      if (
        typeof measured.value !== 'number' ||
        !Number.isFinite(measured.value)
      ) {
        issues.push({
          kind: 'non-finite',
          seriesKey: entry.key,
          pointKey: measured.pointKey,
          value: measured.value,
        })
        continue
      }
      if (seen.has(measured.pointKey)) {
        issues.push({
          kind: 'duplicate-value',
          seriesKey: entry.key,
          pointKey: measured.pointKey,
        })
        continue
      }
      seen.add(measured.pointKey)
      row[position] = measured.value
    }
    values.push(row)
  }

  return { series, points, seriesPosition, pointPosition, values, issues }
}

/** Builds the observation record for one slot of the index. */
export function observationAt<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
>(
  index: LineChartIndex<TSeries, TPoint>,
  seriesIndex: number,
  pointIndex: number,
): LineChartObservation<TSeries, TPoint> {
  const series = at(index.series, seriesIndex)
  const point = at(index.points, pointIndex)
  return {
    seriesKey: series.key,
    pointKey: point.key,
    series,
    point,
    value: index.values[seriesIndex]?.[pointIndex],
    seriesIndex,
    pointIndex,
  }
}

/** Series marker and dash: the series' own, or by index, cycling independently. */
export function seriesCues(
  series: LineChartSeries,
  seriesIndex: number,
): { readonly marker: LineChartMarker; readonly dash: LineChartDash } {
  return {
    marker:
      series.marker ?? at(MARKER_ORDER, seriesIndex % MARKER_ORDER.length),
    dash: series.dash ?? at(DASH_ORDER, seriesIndex % DASH_ORDER.length),
  }
}

// ---- Y scale ---------------------------------------------------------------------------

export interface LineChartYScale {
  readonly domain: readonly [number, number]
  readonly ticks: readonly number[]
  /** Whether a fixed domain was given and used. */
  readonly fixed: boolean
}

/** Whether a fixed domain can be used: finite, with its bottom below its top. */
export function isValidDomain(
  domain: readonly [number, number] | undefined,
): domain is readonly [number, number] {
  return (
    domain !== undefined &&
    Number.isFinite(domain[0]) &&
    Number.isFinite(domain[1]) &&
    domain[0] < domain[1]
  )
}

/** Smallest step of 1, 2 or 5 times a power of ten that is at least `raw`. */
export function niceStep(raw: number, integerOnly: boolean): number {
  if (!(raw > 0) || !Number.isFinite(raw)) return 1
  const power = 10 ** Math.floor(Math.log10(raw))
  let step = 10 * power
  for (const multiple of [1, 2, 5]) {
    // Tolerate floating-point noise such as 0.30000000000000004.
    if (multiple * power >= raw * (1 - 1e-9)) {
      step = multiple * power
      break
    }
  }
  return integerOnly ? Math.max(1, step) : step
}

/*
 * Decimals that keep a multiple of `step` exact, relative to the step rather
 * than a fixed cap, so tiny finite measurements keep distinct ticks.
 * `toFixed` accepts at most 100.
 */
function decimalsOf(step: number): number {
  if (Number.isInteger(step)) return 0
  return Math.min(100, Math.max(0, -Math.floor(Math.log10(step)) + 1))
}

/* More ticks than any plot height asks for; bounds the loop below. */
const MAX_TICKS = 100

function roundTo(value: number, decimals: number): number {
  const rounded = Number(value.toFixed(decimals))
  return Object.is(rounded, -0) ? 0 : rounded
}

/**
 * Y domain and ticks. Automatic: from `min(0, smallest)` to the first tick at
 * or above the largest value, so zero is always on the scale (spec L11);
 * no values, or only zeros, give `[0, 1]`. Ticks use steps of 1, 2 or 5 times
 * a power of ten, about one per 40 pixels of `height`, and are never
 * fractional when every value and the domain are integers.
 */
export function computeYScale(
  values: readonly (readonly (number | undefined)[])[],
  fixedDomain: readonly [number, number] | undefined,
  height: number,
): LineChartYScale {
  let min = Infinity
  let max = -Infinity
  let integers = true
  for (const row of values) {
    for (const value of row) {
      if (value === undefined) continue
      if (value < min) min = value
      if (value > max) max = value
      if (!Number.isInteger(value)) integers = false
    }
  }
  const intervals = Math.max(1, Math.floor(Math.max(0, height) / Y_TICK_PIXELS))
  const fixed = isValidDomain(fixedDomain)

  let low: number
  let high: number
  if (fixed) {
    low = fixedDomain[0]
    high = fixedDomain[1]
    if (!Number.isInteger(low) || !Number.isInteger(high)) integers = false
  } else {
    low = Math.min(0, min === Infinity ? 0 : min)
    high = Math.max(0, max === -Infinity ? 0 : max)
    if (high === low) high = low + 1
  }

  const step = niceStep((high - low) / intervals, integers)
  const decimals = decimalsOf(step)
  if (!fixed) {
    low = roundTo(Math.floor(low / step + 1e-9) * step, decimals)
    high = roundTo(Math.ceil(high / step - 1e-9) * step, decimals)
    if (high <= low) high = roundTo(low + step, decimals)
    // Rounding can still collapse a domain at the floating-point limit.
    if (high <= low) high = low + Math.max(step, Math.abs(low) * 1e-9, 1e-300)
  }
  /*
   * The tick count is bounded and every tick must be above the previous one.
   * Near the limits of floating point (a domain such as [1, 1 + EPSILON], or
   * an index beyond the safe integers) a step can stop moving the value, and
   * an unbounded loop would hang render or SSR.
   */
  const ticks: number[] = []
  const first = Math.ceil(low / step - 1e-9)
  for (let i = 0; i < MAX_TICKS; i++) {
    const tick = roundTo((first + i) * step, decimals)
    if (tick > high + step * 1e-9) break
    const previous = ticks[ticks.length - 1]
    if (previous !== undefined && tick <= previous) break
    ticks.push(tick)
  }
  return { domain: [low, high], ticks, fixed }
}

// ---- Frame -----------------------------------------------------------------------------

export interface LineChartRect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** Pixel layout of one measured plot size. Every x is physical (left to right). */
export interface LineChartFrame {
  readonly width: number
  readonly height: number
  readonly dir: LineChartDirection
  /** Plotting region, the grid layer's box, in frame pixels. */
  readonly region: LineChartRect
  /** Distance between adjacent points. `0` with fewer than two points. */
  readonly step: number
  readonly pointCount: number
  readonly domain: readonly [number, number]
  /** Physical x of a point. */
  x(pointIndex: number): number
  /** y of a value, clamped to the data area, and whether it was clamped. */
  y(value: number): { readonly y: number; readonly clipped: boolean }
  /** Nearest point to a physical x. */
  nearestPoint(x: number): number
}

export interface LineChartFrameOptions {
  readonly width: number
  readonly height: number
  readonly geometry: LineChartGeometry
  readonly dir: LineChartDirection
  readonly directLabels: boolean
  readonly pointCount: number
  readonly domain: readonly [number, number]
}

/**
 * Lays out the plotting region inside the plot frame: the readout band on
 * top (reserved whether or not the readout shows, spec L17), the x axis
 * below, the y axis at the start side and direct labels at the end side.
 * RTL mirrors every x.
 */
export function createFrame(options: LineChartFrameOptions): LineChartFrame {
  const { geometry, dir, pointCount, domain } = options
  const width = Math.max(0, options.width)
  const height = Math.max(0, options.height)
  const endReserve = options.directLabels ? geometry.directLabelWidth : 0
  const logicalLeft = Math.min(width, geometry.yAxisWidth)
  const regionWidth = Math.max(0, width - logicalLeft - endReserve)
  const top = Math.min(height, geometry.readoutBandHeight)
  const regionHeight = Math.max(0, height - top - geometry.xAxisHeight)
  const physicalLeft =
    dir === 'rtl' ? width - logicalLeft - regionWidth : logicalLeft
  const region = {
    left: physicalLeft,
    top,
    width: regionWidth,
    height: regionHeight,
  }

  const span = Math.max(0, regionWidth - 2 * DATA_INSET)
  const step = pointCount > 1 ? span / (pointCount - 1) : 0
  const logicalX = (index: number) =>
    logicalLeft + DATA_INSET + (pointCount > 1 ? index * step : span / 2)
  const toPhysical = (x: number) => (dir === 'rtl' ? width - x : x)

  const dataTop = top + DATA_INSET
  const dataBottom = Math.max(dataTop, top + regionHeight - DATA_INSET)
  const [low, high] = domain

  return {
    width,
    height,
    dir,
    region,
    step,
    pointCount,
    domain,
    x: (index) => toPhysical(logicalX(index)),
    y: (value) => {
      const ratio = high === low ? 0 : (value - low) / (high - low)
      const raw = dataBottom - ratio * (dataBottom - dataTop)
      if (raw < dataTop) return { y: dataTop, clipped: true }
      if (raw > dataBottom) return { y: dataBottom, clipped: true }
      return { y: raw, clipped: false }
    },
    nearestPoint: (x) => {
      if (pointCount <= 1) return 0
      const logical = toPhysical(x)
      const raw = step > 0 ? (logical - logicalLeft - DATA_INSET) / step : 0
      return Math.min(pointCount - 1, Math.max(0, Math.round(raw)))
    },
  }
}

/**
 * Indices of x ticks: every k-th point so that labels are at least
 * `minSpacing` apart, always including the first point.
 */
export function xTickIndices(
  pointCount: number,
  step: number,
  minSpacing: number,
): number[] {
  if (pointCount <= 0) return []
  if (pointCount === 1) return [0]
  const every =
    step > 0 ? Math.max(1, Math.ceil(minSpacing / step - 1e-9)) : pointCount
  const indices: number[] = []
  for (let index = 0; index < pointCount; index += every) indices.push(index)
  return indices
}

// ---- Lines and markers -----------------------------------------------------------------

/** Runs of consecutive measured points. A run of one draws no segment. */
export function seriesRuns(row: readonly (number | undefined)[]): number[][] {
  const runs: number[][] = []
  let current: number[] = []
  row.forEach((value, index) => {
    if (value === undefined) {
      if (current.length > 0) runs.push(current)
      current = []
    } else {
      current.push(index)
    }
  })
  if (current.length > 0) runs.push(current)
  return runs
}

/** Rounds a coordinate for compact, stable markup. */
export function px(value: number): number {
  return Math.round(value * 100) / 100
}

/** Joins path commands, rounding numbers. */
export function pathData(...parts: readonly (string | number)[]): string {
  return parts
    .map((part) => (typeof part === 'number' ? String(px(part)) : part))
    .join(' ')
}

/** SVG path of a marker centered on (x, y). Filled shapes and open shapes alike use `d`. */
export function markerPath(
  marker: LineChartMarker,
  x: number,
  y: number,
): string {
  const r = 4
  switch (marker) {
    case 'circle':
    case 'ring':
      // Two arcs: a full circle as one closed path.
      return pathData(
        'M',
        x - r,
        y,
        'a',
        r,
        r,
        0,
        1,
        0,
        2 * r,
        0,
        'a',
        r,
        r,
        0,
        1,
        0,
        -2 * r,
        0,
        'Z',
      )
    case 'square':
      return pathData(
        'M',
        x - r,
        y - r,
        'h',
        2 * r,
        'v',
        2 * r,
        'h',
        -2 * r,
        'Z',
      )
    case 'triangle':
      return pathData(
        'M',
        x,
        y - r - 1,
        'L',
        x + r + 1,
        y + r,
        'L',
        x - r - 1,
        y + r,
        'Z',
      )
    case 'diamond':
      return pathData(
        'M',
        x,
        y - r - 1,
        'L',
        x + r + 1,
        y,
        'L',
        x,
        y + r + 1,
        'L',
        x - r - 1,
        y,
        'Z',
      )
    case 'cross':
      return pathData(
        'M',
        x - r,
        y - r,
        'L',
        x + r,
        y + r,
        'M',
        x + r,
        y - r,
        'L',
        x - r,
        y + r,
      )
  }
}

/** Whether a marker is drawn as an outline rather than filled. */
export function isOpenMarker(marker: LineChartMarker): boolean {
  return marker === 'cross' || marker === 'ring'
}

export interface DirectLabelInput {
  readonly seriesIndex: number
  readonly y: number
}

/**
 * Pushes direct labels apart so no two are closer than `lineHeight`. Labels
 * keep the vertical order of their values; labels at the same height keep
 * series order. Labels stay within `[minY, maxY]` when there is room.
 */
export function placeDirectLabels(
  labels: readonly DirectLabelInput[],
  lineHeight: number,
  minY: number,
  maxY: number,
): Map<number, number> {
  const sorted = [...labels].sort(
    (a, b) => a.y - b.y || a.seriesIndex - b.seriesIndex,
  )
  const ys = sorted.map((label) => label.y)
  // Downward pass: each label at least one line below the one above it.
  for (let i = 1; i < ys.length; i++) {
    ys[i] = Math.max(at(ys, i), at(ys, i - 1) + lineHeight)
  }
  const lastIndex = ys.length - 1
  if (lastIndex >= 0 && at(ys, lastIndex) > maxY) {
    // Upward pass from the bottom edge.
    ys[lastIndex] = maxY
    for (let i = lastIndex - 1; i >= 0; i--) {
      ys[i] = Math.min(at(ys, i), at(ys, i + 1) - lineHeight)
    }
  }
  if (ys.length > 0 && at(ys, 0) < minY) {
    // Not enough room: keep the spacing and let the bottom overflow.
    ys[0] = minY
    for (let i = 1; i < ys.length; i++) {
      ys[i] = Math.max(at(ys, i), at(ys, i - 1) + lineHeight)
    }
  }
  const placed = new Map<number, number>()
  sorted.forEach((label, i) => placed.set(label.seriesIndex, at(ys, i)))
  return placed
}

// ---- Pointer resolution ----------------------------------------------------------------

/** A slot by position in the rendered index. */
export interface LineChartSlot {
  readonly seriesIndex: number
  readonly pointIndex: number
}

/** Marker centers of measured slots, `[series][point]`; `undefined` when missing. */
export type LineChartMarkerCenters = readonly (readonly (
  { readonly x: number; readonly y: number } | undefined
)[])[]

/** Whether (x, y) is inside the 24×24 box centered on a measured slot's marker. */
export function insideMarkerBox(
  centers: LineChartMarkerCenters,
  slot: LineChartSlot,
  x: number,
  y: number,
): boolean {
  const center = centers[slot.seriesIndex]?.[slot.pointIndex]
  if (!center) return false
  return (
    Math.abs(x - center.x) <= HALF_BOX && Math.abs(y - center.y) <= HALF_BOX
  )
}

/**
 * Inspection rule: the nearest point by x; among series measured there, the
 * one whose marker is nearest vertically, ties to the earlier series; the
 * first series when nothing is measured there.
 */
export function inspectAt(
  frame: LineChartFrame,
  centers: LineChartMarkerCenters,
  x: number,
  y: number,
): LineChartSlot {
  const pointIndex = frame.nearestPoint(x)
  let best = 0
  let bestDistance = Infinity
  centers.forEach((row, seriesIndex) => {
    const center = row[pointIndex]
    if (!center) return
    const distance = Math.abs(center.y - y)
    if (distance < bestDistance) {
      bestDistance = distance
      best = seriesIndex
    }
  })
  return { seriesIndex: best, pointIndex }
}

export interface LineChartPressResolution extends LineChartSlot {
  /** Which rule resolved the press (spec "Press resolution"). */
  readonly rule: 1 | 2 | 3
}

/**
 * Press resolution (spec L15): the focused measured observation keeps a
 * press inside its marker box; a focused missing observation keeps a press
 * at its own point when no series is measured there; otherwise inspection
 * decides.
 */
export function resolvePress(
  frame: LineChartFrame,
  centers: LineChartMarkerCenters,
  x: number,
  y: number,
  focused: LineChartSlot | undefined,
): LineChartPressResolution {
  if (focused) {
    const center = centers[focused.seriesIndex]?.[focused.pointIndex]
    if (center) {
      if (insideMarkerBox(centers, focused, x, y))
        return { ...focused, rule: 1 }
    } else if (focused.seriesIndex < centers.length) {
      const pointIndex = frame.nearestPoint(x)
      if (
        pointIndex === focused.pointIndex &&
        centers.every((row) => row[pointIndex] === undefined)
      ) {
        return { ...focused, rule: 2 }
      }
    }
  }
  return { ...inspectAt(frame, centers, x, y), rule: 3 }
}

// ---- Tab stop --------------------------------------------------------------------------

/** The Tab stop, tracked by keys, with the positions it had when last seen. */
export interface LineChartTabStop {
  readonly seriesKey: LineChartSeriesKey
  readonly pointKey: LineChartPointKey
  readonly seriesIndex: number
  readonly pointIndex: number
}

/**
 * Repairs the Tab stop against a new index (spec "Data changes"): a removed
 * series moves to the series now at the same index, clamped; a removed point
 * to the point now at the same index, clamped. `undefined` when nothing is
 * charted.
 */
export function repairTabStop(
  stop: LineChartTabStop | undefined,
  index: Pick<
    LineChartIndex,
    'series' | 'points' | 'seriesPosition' | 'pointPosition'
  >,
): LineChartTabStop | undefined {
  if (index.series.length === 0 || index.points.length === 0) return undefined
  if (!stop) return slotStop(index, 0, 0)
  const seriesIndex =
    index.seriesPosition.get(stop.seriesKey) ??
    Math.min(stop.seriesIndex, index.series.length - 1)
  const pointIndex =
    index.pointPosition.get(stop.pointKey) ??
    Math.min(stop.pointIndex, index.points.length - 1)
  return slotStop(index, seriesIndex, pointIndex)
}

export function slotStop(
  index: Pick<LineChartIndex, 'series' | 'points'>,
  seriesIndex: number,
  pointIndex: number,
): LineChartTabStop {
  return {
    seriesKey: at(index.series, seriesIndex).key,
    pointKey: at(index.points, pointIndex).key,
    seriesIndex,
    pointIndex,
  }
}

export type LineChartMove =
  | 'next-point'
  | 'previous-point'
  | 'next-series'
  | 'previous-series'
  | 'first-point'
  | 'last-point'
  | 'first-slot'
  | 'last-slot'

/** Logical move for a key, or `undefined` when the key is not handled. */
export function moveForKey(
  key: string,
  ctrlKey: boolean,
  dir: LineChartDirection,
): LineChartMove | undefined {
  switch (key) {
    case 'ArrowRight':
      return dir === 'rtl' ? 'previous-point' : 'next-point'
    case 'ArrowLeft':
      return dir === 'rtl' ? 'next-point' : 'previous-point'
    case 'ArrowDown':
      return 'next-series'
    case 'ArrowUp':
      return 'previous-series'
    case 'Home':
      return ctrlKey ? 'first-slot' : 'first-point'
    case 'End':
      return ctrlKey ? 'last-slot' : 'last-point'
    default:
      return undefined
  }
}

/** Applies a move; stops at edges. */
export function applyMove(
  slot: LineChartSlot,
  move: LineChartMove,
  seriesCount: number,
  pointCount: number,
): LineChartSlot {
  const lastSeries = seriesCount - 1
  const lastPoint = pointCount - 1
  switch (move) {
    case 'next-point':
      return { ...slot, pointIndex: Math.min(lastPoint, slot.pointIndex + 1) }
    case 'previous-point':
      return { ...slot, pointIndex: Math.max(0, slot.pointIndex - 1) }
    case 'next-series':
      return {
        ...slot,
        seriesIndex: Math.min(lastSeries, slot.seriesIndex + 1),
      }
    case 'previous-series':
      return { ...slot, seriesIndex: Math.max(0, slot.seriesIndex - 1) }
    case 'first-point':
      return { ...slot, pointIndex: 0 }
    case 'last-point':
      return { ...slot, pointIndex: lastPoint }
    case 'first-slot':
      return { seriesIndex: 0, pointIndex: 0 }
    case 'last-slot':
      return { seriesIndex: lastSeries, pointIndex: lastPoint }
  }
}

// ---- Messages --------------------------------------------------------------------------

function pointText(point: LineChartPoint): string {
  return point.description
    ? `${point.label}, ${point.description}`
    : point.label
}

export const defaultLineChartMessages: LineChartMessages = {
  noData: 'No data',
  cellName: (observation, valueText) =>
    `${observation.series.label}, ${pointText(observation.point)}: ${valueText}`,
  summary: ({ series, points }) => {
    const names = series.map((entry) => entry.label).join(', ')
    const first = points[0]
    const last = points[points.length - 1]
    const range =
      points.length === 1 && first
        ? `1 point: ${first.label}.`
        : first && last
          ? `${String(points.length)} points from ${first.label} to ${last.label}.`
          : '0 points.'
    return `Line chart, ${String(series.length)} series: ${names}. ${range} Use the arrow keys to inspect values.`
  },
  activateHint: 'Press Enter to open a value.',
  noDataToOpen: (observation) =>
    `No data for ${observation.series.label}, ${observation.point.label}. There is nothing to open.`,
  notOpenable: (observation) =>
    `${observation.series.label}, ${observation.point.label} cannot be opened.`,
  showTable: 'Show exact values',
  hideTable: 'Hide exact values',
  tableCaption: (label) => `${label}, exact values`,
  pointColumn: 'Point',
  tableButtonContext: (observation) =>
    `, ${observation.series.label}, ${observation.point.label}`,
  legendLabel: 'Series',
  empty: 'No data to chart',
}

/** Merges overrides over the English defaults; `undefined` members keep the default. */
export function resolveLineChartMessages(
  overrides: Partial<LineChartMessages> | undefined,
): LineChartMessages {
  // exactOptionalPropertyTypes keeps explicit `undefined` members out.
  return overrides
    ? { ...defaultLineChartMessages, ...overrides }
    : defaultLineChartMessages
}
