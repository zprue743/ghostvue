import {
  at,
  computeScale,
  pathData,
  pointText,
  readLengths,
  type ChartScale,
  type ChartSlot,
} from './chart-model'
import type {
  LineChartDash,
  LineChartDirection,
  LineChartMarker,
  LineChartMessages,
  LineChartSeries,
} from './ghost-line-chart'

// The parts both charts use, under the names this chart reads them by.
export {
  PRESS_SLOP,
  applyMove,
  indexChart as indexLineChart,
  isValidDomain,
  moveForKey,
  niceStep,
  observationAt,
  pathData,
  px,
  repairTabStop,
  slotStop,
  tickIndices as xTickIndices,
} from './chart-model'

/*
 * Framework-neutral GhostLineChart model (docs/components/line-chart-spec.md).
 * Everything here is O(series × points) per data or size change and runs
 * outside the per-frame and per-keypress paths: pointer inspection reads the
 * precomputed marker positions, and keys only move the Tab stop.
 */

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

/** Reads the geometry properties; see `readLengths`. */
export function readGeometry(
  read: (property: string) => string,
): LineChartGeometry {
  return readLengths(GEOMETRY_PROPERTIES, DEFAULT_GEOMETRY, read)
}

// ---- Series cues -----------------------------------------------------------------------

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

/** Y domain and ticks over every measured value (spec L11); see `computeScale`. */
export function computeYScale(
  values: readonly (readonly (number | undefined)[])[],
  fixedDomain: readonly [number, number] | undefined,
  height: number,
): ChartScale {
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
  return computeScale(
    { min, max, integers },
    fixedDomain,
    height,
    Y_TICK_PIXELS,
  )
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

/** Marker centers of measured slots, `[series][point]`; `undefined` when missing. */
export type LineChartMarkerCenters = readonly (readonly (
  { readonly x: number; readonly y: number } | undefined
)[])[]

/** Whether (x, y) is inside the 24×24 box centered on a measured slot's marker. */
export function insideMarkerBox(
  centers: LineChartMarkerCenters,
  slot: ChartSlot,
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
): ChartSlot {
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

export interface LineChartPressResolution extends ChartSlot {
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
  focused: ChartSlot | undefined,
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

// ---- Messages --------------------------------------------------------------------------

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
