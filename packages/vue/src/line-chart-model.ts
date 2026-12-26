import {
  at,
  computeScale,
  isValidDomain,
  pathData,
  px,
  readLengths,
  extendSharedMessages,
  summaryText,
  type ChartScale,
  type ChartSlot,
} from './chart-model'
import type {
  LineChartDash,
  LineChartDirection,
  LineChartMarker,
  LineChartMessages,
  LineChartReferenceBand,
  LineChartReferenceLine,
  LineChartSeries,
} from './ghost-line-chart'

// The parts both charts use, under the names this chart reads them by.
export {
  PRESS_SLOP,
  applyMove,
  indexChart as indexLineChart,
  moveForKey,
  niceStep,
  observationAt,
  repairTabStop,
  slotStop,
} from './chart-model'
export { isValidDomain, pathData, px }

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
  /** Tick label size over `LABEL_SIZE`, at least 1. Scales what labels need. */
  readonly textScale: number
}

function defaultGeometry(textScale: number): LineChartGeometry {
  return {
    yAxisWidth: 40 * textScale,
    xAxisHeight: 28 * textScale,
    directLabelWidth: 96 * textScale,
    tickSpacing: 56 * textScale,
    readoutBandHeight: 40 * textScale,
    textScale,
  }
}

export const DEFAULT_GEOMETRY = /* @__PURE__ */ defaultGeometry(1)

export const GEOMETRY_PROPERTIES: Readonly<
  Record<Exclude<keyof LineChartGeometry, 'textScale'>, string>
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
  textScale: number,
  rem: number,
): LineChartGeometry {
  return readLengths(GEOMETRY_PROPERTIES, defaultGeometry(textScale), read, rem)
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

/**
 * Y domain and ticks over every measured value (spec L11); see
 * `computeScale`. An automatic domain also covers the reference values, but
 * they do not make ticks fractional: the line falls between ticks instead.
 * Only when nothing but 0 is measured do they decide that too, because then
 * they alone set the size of the scale.
 */
export function computeYScale(
  values: readonly (readonly (number | undefined)[])[],
  fixedDomain: readonly [number, number] | undefined,
  height: number,
  references: readonly { readonly value: number }[] = [],
  textScale = 1,
): ChartScale {
  let min = Infinity
  let max = -Infinity
  let integers = true
  const cover = (value: number, decidesTicks: boolean) => {
    min = Math.min(min, value)
    max = Math.max(max, value)
    if (decidesTicks && !Number.isInteger(value)) integers = false
  }
  for (const row of values) {
    for (const value of row) if (value !== undefined) cover(value, true)
  }
  if (!isValidDomain(fixedDomain)) {
    // No values leave the infinities, which count as nothing but 0 as well.
    const onlyZeros = min >= 0 && max <= 0
    for (const { value } of references) cover(value, onlyZeros)
  }
  return computeScale(
    { min, max, integers },
    fixedDomain,
    height,
    Y_TICK_PIXELS * textScale,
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
  /** Physical x of a point. */
  x(pointIndex: number): number
  /** Column of a missing value: halfway to each neighbor, 24 pixels at least. */
  column(pointIndex: number): { readonly left: number; readonly width: number }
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
  /** From `pointRatios`. Even spacing without it. */
  readonly ratios?: readonly number[] | undefined
  readonly domain: readonly [number, number]
}

/**
 * Places points along the x axis by the app's own numbers, as fractions of
 * the way from the first point to the last. The numbers have to be finite and
 * grow from point to point; `invalid` is the first point where they do not,
 * and then there are no ratios and the chart is spaced evenly.
 */
export function pointRatios<TPoint>(
  points: readonly TPoint[],
  position: (point: TPoint) => number,
): { readonly ratios?: number[]; readonly invalid?: TPoint } {
  let first = 0
  let last = -1
  const distances: number[] = []
  for (const point of points) {
    const value = position(point)
    if (last < 0) first = value
    const distance = value - first
    // Also false for NaN, and for values too far apart to subtract.
    if (!(distance > last && distance < Infinity)) return { invalid: point }
    distances.push((last = distance))
  }
  return { ratios: distances.map((distance) => distance / last) }
}

/**
 * Lays out the plotting region inside the plot frame: the readout band on
 * top (reserved whether or not the readout shows, spec L17), the x axis
 * below, the y axis at the start side and direct labels at the end side.
 * RTL mirrors every x.
 */
export function createFrame(options: LineChartFrameOptions): LineChartFrame {
  const { geometry, dir, pointCount, ratios, domain } = options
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
    logicalLeft +
    DATA_INSET +
    (pointCount > 1
      ? ratios
        ? at(ratios, index) * span
        : index * step
      : span / 2)
  /* Half the way from a point to the next one. Past the ends there is no way. */
  const halfGap = (index: number) =>
    ratios
      ? index < 0 || index > pointCount - 2
        ? 0
        : (logicalX(index + 1) - logicalX(index)) / 2
      : step / 2
  const toPhysical = (x: number) => (dir === 'rtl' ? width - x : x)

  const dataTop = top + DATA_INSET
  const dataBottom = Math.max(dataTop, top + regionHeight - DATA_INSET)
  const [low, high] = domain

  return {
    width,
    height,
    dir,
    region,
    x: (index) => toPhysical(logicalX(index)),
    column: (index) => {
      const before = Math.max(HALF_BOX, halfGap(index - 1))
      const after = Math.max(HALF_BOX, halfGap(index))
      return {
        left: toPhysical(logicalX(index)) - (dir === 'rtl' ? after : before),
        width: before + after,
      }
    },
    y: (value) => {
      const ratio = high === low ? 0 : (value - low) / (high - low)
      const raw = dataBottom - ratio * (dataBottom - dataTop)
      if (raw < dataTop) return { y: dataTop, clipped: true }
      if (raw > dataBottom) return { y: dataBottom, clipped: true }
      return { y: raw, clipped: false }
    },
    nearestPoint: (x) => {
      if (span === 0) return 0
      const logical = toPhysical(x)
      let low = 0
      let high = pointCount - 1
      // Halving keeps a pointer move cheap with many points.
      while (low < high) {
        const middle = (low + high) >> 1
        if (logical < logicalX(middle) + halfGap(middle)) high = middle
        else low = middle + 1
      }
      return low
    },
  }
}

/**
 * Points whose labels are drawn as x ticks: the first, then each one at least
 * `minSpacing` from the last drawn. With even spacing that is every k-th point.
 */
export function xTickIndices(
  { x }: Pick<LineChartFrame, 'x'>,
  pointCount: number,
  minSpacing: number,
): number[] {
  const indices: number[] = []
  let last = Infinity
  for (let index = 0; index < pointCount; index++) {
    // Tolerates floating-point noise in evenly spaced positions.
    if (Math.abs(x(index) - last) < minSpacing - 1e-6) continue
    indices.push(index)
    last = x(index)
  }
  return indices
}

// ---- Lines and markers -----------------------------------------------------------------

/** Runs of consecutive measured points. A run of one draws no segment. */
export function seriesRuns(row: readonly (number | undefined)[]): number[][] {
  const runs: number[][] = []
  let current: number[] | undefined
  row.forEach((value, index) => {
    if (value === undefined) current = undefined
    else if (current) current.push(index)
    else runs.push((current = [index]))
  })
  return runs
}

/**
 * SVG path of one run of marker centers. A step keeps the height of a value
 * until the next one, and ends at the last: nothing is measured after it.
 */
export function linePath(
  run: readonly { readonly x: number; readonly y: number }[],
  step: boolean,
): string {
  return pathData(
    ...run.flatMap(({ x, y }, i) =>
      i === 0 ? ['M', x, y] : step ? ['H', x, 'V', y] : ['L', x, y],
    ),
  )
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
  // Each label at least one line below the one above it.
  const pushDown = (top: number) => {
    ys.forEach((y, i) => {
      ys[i] = Math.max(y, top)
      top = at(ys, i) + lineHeight
    })
  }
  pushDown(-Infinity)
  // Up from the bottom edge. Changes nothing when every label is above it.
  ys.reduceRight((bottom, y, i) => {
    ys[i] = Math.min(y, bottom)
    return at(ys, i) - lineHeight
  }, maxY)
  // Not enough room: keep the spacing and let the bottom overflow.
  pushDown(minY)
  const placed = new Map<number, number>()
  sorted.forEach((label, i) => placed.set(label.seriesIndex, at(ys, i)))
  return placed
}

// ---- Reference lines -------------------------------------------------------------------

/** Entries that can be used: a finite value and a label with text in it. */
export function keepReferenceLines(
  lines: readonly LineChartReferenceLine[],
): LineChartReferenceLine[] {
  return lines.filter(
    (line) => Number.isFinite(line.value) && line.label.trim() !== '',
  )
}

/** Bands that can be used: finite ends in order and a label with text in it. */
export function keepReferenceBands(
  bands: readonly LineChartReferenceBand[],
): LineChartReferenceBand[] {
  return bands.filter(
    ({ from, to, label }) => isValidDomain([from, to]) && label.trim() !== '',
  )
}

/** Space between a reference line and its label, and the region edge and the label. */
export const REFERENCE_LABEL_GAP = 4

/** One drawn reference line or band, in frame pixels. */
export interface LineChartReferenceLayout {
  /** Position among the kept entries; a line outside a fixed domain leaves a gap. */
  readonly index: number
  readonly label: string
  /** The line, or the upper end of what is drawn of a band. */
  readonly y: number
  /** Center of the label. */
  labelY: number
  /** Only for a band. */
  readonly band?: {
    readonly height: number
    /** Ends to draw a line at. An end that a fixed domain cuts off has none. */
    readonly ends: readonly number[]
  }
}

/**
 * Lays out the kept reference lines, in array order. A line outside a fixed
 * domain is left out: at the edge it would show a limit it does not have.
 * An automatic domain covers every line, so it is not compared; rounding can
 * put its top tick a hair under the value the tick was made from.
 *
 * From the top line down (lines at one position keep array order), a label
 * sits above its line. When it would leave the region top or not clear the
 * label before it, it sits below its line, as far down as needed. When that
 * would leave the region bottom, it sits above after all and pushes the
 * labels before it up. Every label ends up below the one before it, so labels
 * keep the order of their lines, which `placeDirectLabels` does not promise.
 *
 * The label of a band is placed as the label of a line at its upper end, so
 * the labels of both stay clear of each other. A fixed domain cuts a band to
 * the part inside it. Lines come first in the result, then bands.
 */
export function layoutReferenceLines(
  lines: readonly LineChartReferenceLine[],
  { fixed, domain: [low, high] }: ChartScale,
  { region, y }: Pick<LineChartFrame, 'region' | 'y'>,
  bands: readonly LineChartReferenceBand[] = [],
  lineHeight = DIRECT_LABEL_LINE_HEIGHT,
): LineChartReferenceLayout[] {
  const halfLabel = lineHeight / 2
  // From a line to the center of the label beside it.
  const offset = REFERENCE_LABEL_GAP + halfLabel
  const drawn: LineChartReferenceLayout[] = lines.flatMap(
    ({ value, label }, index) =>
      fixed && (value < low || value > high)
        ? []
        : [{ index, label, y: px(y(value).y), labelY: 0 }],
  )
  bands.forEach(({ from, to, label }, index) => {
    if (fixed && (to <= low || from >= high)) return
    // `y` clamps to the data area, which is where a fixed domain cuts.
    const top = px(y(to).y)
    const bottom = px(y(from).y)
    const ends: number[] = []
    if (!fixed || to <= high) ends.push(top)
    if (!fixed || from >= low) ends.push(bottom)
    drawn.push({
      index,
      label,
      y: top,
      labelY: 0,
      band: { height: px(bottom - top), ends },
    })
  })
  const sorted = [...drawn].sort((a, b) => a.y - b.y)
  // The highest center that clears the region top and the label before it.
  let highest = region.top + halfLabel
  sorted.forEach((line, rank) => {
    const above = line.y - offset
    line.labelY = above >= highest ? above : Math.max(line.y + offset, highest)
    if (line.labelY > region.top + region.height - halfLabel) {
      let limit = (line.labelY = above)
      for (const placed of sorted.slice(0, rank).reverse()) {
        limit -= lineHeight
        limit = placed.labelY = Math.min(placed.labelY, limit)
      }
    }
    highest = line.labelY + lineHeight
  })
  return drawn
}

/** One drawn marked point, in frame pixels. */
export interface LineChartMarkLayout {
  readonly label: string
  readonly x: number
  readonly labelX: number
  readonly labelY: number
  /** Physical: `start` puts the label to the right of its line. */
  readonly anchor: 'start' | 'end'
}

/**
 * Lays out the marked points, in array order. A label starts at the top of the
 * region on the side of its line toward the end, and changes side when it
 * would leave the region there and not on the other side. When it would touch
 * the label of an earlier mark it moves down, one line at a time. Labels
 * without a width yet stay on the end side in the first line.
 */
export function layoutReferencePoints(
  marks: readonly { readonly label: string; readonly pointIndex: number }[],
  widths: readonly number[],
  { region, dir, x }: Pick<LineChartFrame, 'region' | 'dir' | 'x'>,
  lineHeight = DIRECT_LABEL_LINE_HEIGHT,
): LineChartMarkLayout[] {
  const placed: { left: number; right: number; line: number }[] = []
  return marks.map(({ label, pointIndex }, index) => {
    const center = px(x(pointIndex))
    const width = widths[index] ?? 0
    const span = (onRight: boolean) => {
      const left =
        center + (onRight ? REFERENCE_LABEL_GAP : -REFERENCE_LABEL_GAP - width)
      return { left, right: left + width }
    }
    const fits = ({ left, right }: { left: number; right: number }) =>
      left >= region.left && right <= region.left + region.width
    let onRight = dir !== 'rtl'
    if (!fits(span(onRight)) && fits(span(!onRight))) onRight = !onRight
    const { left, right } = span(onRight)
    let line = 0
    const touches = (other: (typeof placed)[number]) =>
      other.line === line && left <= other.right && right >= other.left
    if (width > 0) {
      while (placed.some(touches)) line++
      placed.push({ left, right, line })
    }
    return {
      label,
      x: center,
      labelX: onRight ? left : right,
      labelY: px(region.top + (line + 0.5) * lineHeight),
      anchor: onRight ? 'start' : 'end',
    }
  })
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

/** "Reference lines: Capacity at 8, Minimum at 2." */
const listText = (kind: string, entries: readonly string[]) =>
  `${kind}${entries.length > 1 ? 's' : ''}: ${entries.join(', ')}.`

export const defaultLineChartMessages: LineChartMessages =
  /* @__PURE__ */ extendSharedMessages<
    Pick<
      LineChartMessages,
      | 'summary'
      | 'referenceLineSummary'
      | 'referenceBandSummary'
      | 'referencePointSummary'
    >
  >({
    summary: ({ series, points }) => summaryText('Line chart', series, points),
    referenceLineSummary: (lines) =>
      listText(
        'Reference line',
        lines.map(({ line, valueText }) => `${line.label} at ${valueText}`),
      ),
    referenceBandSummary: (bands) =>
      listText(
        'Reference band',
        bands.map(
          ({ band, fromText, toText }) =>
            `${band.label} from ${fromText} to ${toText}`,
        ),
      ),
    referencePointSummary: (marks) =>
      listText(
        'Marked point',
        marks.map(({ mark, point }) => `${mark.label} at ${point.label}`),
      ),
  })

/** Merges overrides over the English defaults; `undefined` members keep the default. */
export function resolveLineChartMessages(
  overrides: Partial<LineChartMessages> | undefined,
): LineChartMessages {
  // exactOptionalPropertyTypes keeps explicit `undefined` members out.
  return overrides
    ? { ...defaultLineChartMessages, ...overrides }
    : defaultLineChartMessages
}
