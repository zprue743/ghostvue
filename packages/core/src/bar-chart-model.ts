import {
  at,
  computeScale,
  isValidDomain,
  pathData,
  shareValues,
  slotKey,
  tickIndices,
  type ChartIndex,
  type ChartScale,
} from './chart-model.js'
import type {
  LineChartDirection,
  BarChartLayout,
  BarChartOrientation,
  BarChartPattern,
  BarChartSeries,
} from './chart-types.js'

/*
 * Framework-neutral GhostBarChart model (docs/components/bar-chart-spec.md).
 * O(series × points) per data or size change; pointer inspection reads one
 * point's precomputed segments.
 *
 * Layout works along two axes instead of x and y. A position on the value
 * axis is an offset in pixels from the low end of the domain, and a position
 * on the point axis is an offset from the first point's edge. `place` turns a
 * box in those offsets into frame pixels for the orientation and direction.
 */

// ---- Constants -----------------------------------------------------------------------

/** Smallest side of a cell box (WCAG 2.5.8). */
export const CELL_BOX = 24
/** Share of the space per point that a bar takes. */
const BAR_SHARE = 0.75
/** Segments at least this long keep a gap to their neighbor. */
const GAP_MIN_LENGTH = 3
const SEGMENT_GAP = 1
export const ZERO_MARK_SIZE = 3
/** Distance of the incomplete mark's center from the end of the bar. */
export const INCOMPLETE_MARK_OFFSET = 3
/** Room for half of the last value label past the end of a horizontal axis. */
export const HORIZONTAL_END_INSET = 12

const TICK_PIXELS: Readonly<Record<BarChartOrientation, number>> = {
  vertical: 40,
  horizontal: 80,
}
/** Closest two row labels may be: about one line of the default text size. */
export const ROW_LABEL_SPACING = 16

export const PATTERN_ORDER: readonly BarChartPattern[] = [
  'solid',
  'diagonal',
  'dots',
  'crosshatch',
  'reverse-diagonal',
  'stripes',
]

/** One tile of a fill pattern. Holes show the surface behind the bar. */
export interface PatternTile {
  readonly size: number
  /** SVG attributes of the tile's path: a filled shape, or lines. */
  readonly path: Readonly<Record<string, string | number>>
}

const lines = (d: string): PatternTile => ({
  size: 8,
  path: { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 4 },
})
const shape = (size: number, d: string): PatternTile => ({
  size,
  path: { d, fill: 'currentColor', 'fill-rule': 'evenodd' },
})

/** A pattern's tile. Each keeps about two thirds or more of its area filled. */
export function patternTile(pattern: BarChartPattern): PatternTile | undefined {
  switch (pattern) {
    case 'solid':
      return undefined
    case 'diagonal':
      return lines('M-2 2 2 -2M-2 10 10 -2M6 10 10 6')
    case 'reverse-diagonal':
      return lines('M-2 6 2 10M-2 -2 10 10M6 -2 10 2')
    case 'dots':
      return shape(6, 'M0 0H6V6H0ZM3 1.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0 -3Z')
    case 'crosshatch':
      return shape(8, 'M0 0H8V8H0ZM4 0.8 0.8 4 4 7.2 7.2 4Z')
    case 'stripes':
      return shape(6, 'M0 0H6V4H0Z')
  }
}

/** The series' own pattern, or one by index. */
export function seriesPattern(
  series: Pick<BarChartSeries, 'key' | 'pattern'>,
  seriesIndex: number,
): BarChartPattern {
  return series.pattern ?? at(PATTERN_ORDER, seriesIndex % PATTERN_ORDER.length)
}

// ---- Geometry --------------------------------------------------------------------------

/** Geometry custom properties, read once per measurement. */
export interface BarChartGeometry {
  /** Negative until set: the axis defaults depend on the orientation. */
  readonly pointAxisSize: number
  readonly valueAxisSize: number
  readonly tickSpacing: number
  readonly barMaxSize: number
  readonly readoutBandHeight: number
  /** Room for the labels of reference lines beside a column chart. */
  readonly referenceLabelSize: number
  /** Tick label size over `LABEL_SIZE`, at least 1. Scales what labels need. */
  readonly textScale: number
}

/* A length that the stylesheet can never produce; `readLengths` drops signs. */
const UNSET = -1

export function defaultBarChartGeometry(textScale: number): BarChartGeometry {
  return {
    pointAxisSize: UNSET,
    valueAxisSize: UNSET,
    tickSpacing: 56 * textScale,
    barMaxSize: 48,
    readoutBandHeight: 40 * textScale,
    referenceLabelSize: 72 * textScale,
    textScale,
  }
}

export const BAR_CHART_GEOMETRY = /* @__PURE__ */ defaultBarChartGeometry(1)

const AXIS_DEFAULTS: Readonly<
  Record<
    BarChartOrientation,
    { readonly point: number; readonly value: number }
  >
> = {
  vertical: { point: 28, value: 40 },
  horizontal: { point: 96, value: 28 },
}

// ---- Totals and stacks -----------------------------------------------------------------

/**
 * Hides floating-point noise such as 0.1 + 0.2 before a sum is formatted. A
 * whole sum has none, and rounding would change the digits of a large one.
 */
export function roundSum(value: number): number {
  if (Number.isInteger(value)) return value
  const rounded = Number(value.toPrecision(12))
  return Object.is(rounded, -0) ? 0 : rounded
}

/** A segment in values: where it starts and ends in its stack. */
export interface BarChartStackSegment {
  readonly from: number
  readonly to: number
}

export interface BarChartStack {
  /** By series; `undefined` where the value is missing. */
  readonly segments: readonly (BarChartStackSegment | undefined)[]
  /** End of the positive stack, `0` without one. */
  readonly high: number
  /** End of the negative stack, `0` without one. */
  readonly low: number
  /** Sum of the measured values; `undefined` when nothing is measured. */
  readonly total: number | undefined
  readonly incomplete: boolean
  /** By series, in the `percent` layout. Not set when the point has no shares. */
  readonly shares?: readonly (number | undefined)[] | undefined
  /** `percent` cannot draw the point: a value is negative. */
  readonly negative?: boolean
}

/**
 * Stacks one point so that reading order is series order (spec B2). Positive
 * values grow away from the baseline: down a column the first series comes
 * first, so it is stacked last; along a row it starts at the baseline. The
 * negative side is the mirror case.
 */
export function stackPoint(
  values: readonly (number | undefined)[],
  orientation: BarChartOrientation,
): BarChartStack {
  const segments = new Array<BarChartStackSegment | undefined>(
    values.length,
  ).fill(undefined)
  let high = 0
  let low = 0
  let sum = 0
  let measured = 0
  const vertical = orientation === 'vertical'
  const last = values.length - 1
  for (let i = 0; i <= last; i++) {
    const positiveIndex = vertical ? last - i : i
    const positive = values[positiveIndex]
    if (positive !== undefined) {
      measured += 1
      sum += positive
      if (positive >= 0) {
        const to = roundSum(high + positive)
        segments[positiveIndex] = { from: high, to }
        high = to
      }
    }
    const negativeIndex = last - positiveIndex
    const negative = values[negativeIndex]
    if (negative !== undefined && negative < 0) {
      const to = roundSum(low + negative)
      segments[negativeIndex] = { from: low, to }
      low = to
    }
  }
  return {
    segments,
    high,
    low,
    total: measured > 0 ? roundSum(sum) : undefined,
    incomplete: measured < values.length,
  }
}

/** One stack per point. In `grouped` every segment starts at zero. */
export function stackPoints(
  index: Pick<ChartIndex, 'values' | 'points'>,
  orientation: BarChartOrientation,
  layout: BarChartLayout = 'stacked',
): BarChartStack[] {
  return index.points.map((_, pointIndex) => {
    const values = index.values.map((row) => row[pointIndex])
    const stack = stackPoint(values, orientation)
    if (layout === 'stacked') return stack
    const shares = layout === 'percent' ? shareValues(values) : undefined
    if (shares) {
      const { segments, high, low } = stackPoint(shares, orientation)
      return { ...stack, segments, high, low, shares }
    }
    // Side by side, or on the baseline: a point without shares has no bar.
    const ends = values.map(
      (value) => value && (layout === 'grouped' ? value : 0),
    )
    return {
      ...stack,
      segments: ends.map((to) =>
        to === undefined ? undefined : { from: 0, to },
      ),
      high: Math.max(0, ...ends.map((to) => to ?? 0)),
      low: Math.min(0, ...ends.map((to) => to ?? 0)),
      negative: layout === 'percent' && stack.low < 0,
    }
  })
}

/** Whether a fixed domain can be used: valid, and including the baseline (spec B3). */
export function isBarDomain(
  domain: readonly [number, number] | undefined,
): domain is readonly [number, number] {
  return isValidDomain(domain) && domain[0] <= 0 && domain[1] >= 0
}

/** The axis of the `percent` layout. Its ticks are fractions, whatever the values are. */
export const SHARE_DOMAIN: readonly [number, number] = [0, 1]

/**
 * Value domain and ticks over the stacks; see `computeScale`. An automatic domain
 * also covers `extra` values, which make ticks fractional only when no bar has
 * length and they alone set the size of the scale.
 */
export function computeValueScale(
  stacks: readonly BarChartStack[],
  values: ChartIndex['values'],
  fixedDomain: readonly [number, number] | undefined,
  length: number,
  orientation: BarChartOrientation,
  textScale = 1,
  extra: readonly number[] = [],
): ChartScale {
  let min = 0
  let max = 0
  for (const stack of stacks) {
    min = Math.min(min, stack.low)
    max = Math.max(max, stack.high)
  }
  const noLength = min === max
  return computeScale(
    {
      min: Math.min(min, ...extra),
      max: Math.max(max, ...extra),
      integers:
        (!noLength || extra.every(Number.isInteger)) &&
        fixedDomain !== SHARE_DOMAIN &&
        values.every((row) =>
          row.every((value) => value === undefined || Number.isInteger(value)),
        ),
    },
    isBarDomain(fixedDomain) ? fixedDomain : undefined,
    length,
    TICK_PIXELS[orientation] * textScale,
  )
}

// ---- Frame -----------------------------------------------------------------------------

/** A box in frame pixels. */
export interface BarChartRect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** A box in axis offsets. */
export interface BarChartSpan {
  /** Along the value axis, from the low end of the domain. */
  readonly valueStart: number
  readonly valueSize: number
  /** Along the point axis, from the first point's edge. */
  readonly pointStart: number
  readonly pointSize: number
}

export interface BarChartFrame {
  readonly width: number
  readonly height: number
  readonly dir: LineChartDirection
  readonly orientation: BarChartOrientation
  /** Plotting region, the grid layer's box, in frame pixels. */
  readonly region: BarChartRect
  readonly valueLength: number
  readonly pointCount: number
  /** Space per point along the point axis. */
  readonly space: number
  /** Bars beside each other at a point: one for each series in `grouped`. */
  readonly slots: number
  /** Space per slot, all of it bar except for a gap between neighbors. */
  readonly slotSize: number
  readonly thickness: number
  readonly domain: readonly [number, number]
  /** Offset of a value, clamped to the domain. */
  valueOffset: (value: number) => number
  /** Offset of a point's center. */
  pointCenter: (pointIndex: number) => number
  /** Offset of a bar's center: the point's, unless bars are side by side. */
  barCenter: (pointIndex: number, seriesIndex: number) => number
  /** Turns a box in axis offsets into frame pixels. */
  place: (span: BarChartSpan) => BarChartRect
  /** Turns a frame position into axis offsets. */
  locate: (
    x: number,
    y: number,
  ) => { readonly value: number; readonly point: number }
}

export interface BarChartFrameOptions {
  readonly width: number
  readonly height: number
  readonly geometry: BarChartGeometry
  /** Room for axis titles, added to an axis area when it has one. */
  readonly pointTitleSize: number
  readonly valueTitleSize: number
  readonly dir: LineChartDirection
  readonly orientation: BarChartOrientation
  readonly pointCount: number
  /** @default 1 */
  readonly slots?: number
  /**
   * Width of the label below the column of a point, 0 when it is not known. The
   * frame's region is narrower where a label would end outside the chart.
   */
  readonly tickWidth?: ((pointIndex: number) => number) | undefined
}

/** The plotting region, before the scale that depends on its length. */
export function createBarChartRegion(
  options: BarChartFrameOptions,
): BarChartRect {
  const { geometry, orientation } = options
  const vertical = orientation === 'vertical'
  const width = Math.max(0, options.width)
  const height = Math.max(0, options.height)
  const defaults = AXIS_DEFAULTS[orientation]
  // Row labels at a large text size would leave a narrow chart no room for bars.
  const pointAxis =
    (geometry.pointAxisSize === UNSET
      ? Math.min(
          defaults.point * geometry.textScale,
          vertical ? Infinity : width / 2,
        )
      : geometry.pointAxisSize) + options.pointTitleSize
  const valueAxis =
    (geometry.valueAxisSize === UNSET
      ? defaults.value * geometry.textScale
      : geometry.valueAxisSize) + options.valueTitleSize
  const start = Math.min(width, vertical ? valueAxis : pointAxis)
  const end = vertical ? 0 : HORIZONTAL_END_INSET * geometry.textScale
  const regionWidth = Math.max(0, width - start - end)
  const top = Math.min(height, geometry.readoutBandHeight)
  return {
    left: options.dir === 'rtl' ? width - start - regionWidth : start,
    top,
    width: regionWidth,
    height: Math.max(0, height - top - (vertical ? pointAxis : valueAxis)),
  }
}

/**
 * The region of a column chart, made narrower until the first and the last label
 * under it are inside the chart. They are centered on their points, and a long
 * one is wider than a narrow bar.
 */
function fitPointLabels(
  region: BarChartRect,
  { width, dir, pointCount, geometry }: BarChartFrameOptions,
  labelWidth: (pointIndex: number) => number,
): BarChartRect {
  const rtl = dir === 'rtl'
  const logicalLeft = rtl ? width - region.left - region.width : region.left
  // A label that needs more than this sticks out: the bars need the room.
  const most = region.width / 4
  let start = 0
  let end = 0
  /*
   * Less width can leave another label at the end, so this repeats until both
   * fit. The room only grows from the same start: equal widths always give the
   * same layout, and a layout never alternates with the next.
   */
  for (;;) {
    const size = region.width - start - end
    const space = size / pointCount
    const last = tickIndices(pointCount, space, geometry.tickSpacing).pop() ?? 0
    const first = logicalLeft + start + space / 2
    const before = Math.ceil(labelWidth(0) / 2 - first)
    const after = Math.ceil(first + last * space + labelWidth(last) / 2 - width)
    const nextStart = Math.min(most, start + Math.max(0, before))
    const nextEnd = Math.min(most, end + Math.max(0, after))
    if (nextStart === start && nextEnd === end)
      return start + end > 0
        ? { ...region, left: region.left + (rtl ? end : start), width: size }
        : region
    start = nextStart
    end = nextEnd
  }
}

export function createBarChartFrame(
  options: BarChartFrameOptions,
  available: BarChartRect,
  domain: readonly [number, number],
): BarChartFrame {
  const {
    orientation,
    dir,
    pointCount,
    geometry,
    slots = 1,
    tickWidth,
  } = options
  const vertical = orientation === 'vertical'
  const region =
    vertical && tickWidth && pointCount > 0
      ? fitPointLabels(available, options, tickWidth)
      : available
  const rtl = dir === 'rtl'
  const valueLength = vertical ? region.height : region.width
  const pointLength = vertical ? region.width : region.height
  const space = pointCount > 0 ? pointLength / pointCount : 0
  const right = region.left + region.width
  const bottom = region.top + region.height
  const [low, high] = domain
  const slotSize = Math.max(
    1,
    Math.min(geometry.barMaxSize, (space * BAR_SHARE) / slots),
  )
  const pointCenter = (pointIndex: number) => (pointIndex + 0.5) * space
  return {
    width: Math.max(0, options.width),
    height: Math.max(0, options.height),
    dir,
    orientation,
    region,
    valueLength,
    pointCount,
    space,
    slots,
    slotSize,
    thickness:
      slots > 1 && slotSize >= GAP_MIN_LENGTH
        ? slotSize - SEGMENT_GAP
        : slotSize,
    domain,
    valueOffset: (value) => {
      const ratio = high === low ? 0 : (value - low) / (high - low)
      return Math.min(1, Math.max(0, ratio)) * valueLength
    },
    pointCenter,
    barCenter: (pointIndex, seriesIndex) =>
      slots > 1
        ? pointCenter(pointIndex) + (seriesIndex - (slots - 1) / 2) * slotSize
        : pointCenter(pointIndex),
    place: ({ valueStart, valueSize, pointStart, pointSize }) =>
      vertical
        ? {
            left: rtl
              ? right - pointStart - pointSize
              : region.left + pointStart,
            top: bottom - valueStart - valueSize,
            width: pointSize,
            height: valueSize,
          }
        : {
            left: rtl
              ? right - valueStart - valueSize
              : region.left + valueStart,
            top: region.top + pointStart,
            width: valueSize,
            height: pointSize,
          },
    locate: (x, y) => {
      const inline = rtl ? right - x : x - region.left
      return vertical
        ? { value: bottom - y, point: inline }
        : { value: inline, point: y - region.top }
    },
  }
}

// ---- Segments and cells ----------------------------------------------------------------

/** One measured slot, in axis offsets. */
export interface BarChartSegment {
  /** Along the value axis, clamped to the domain. */
  readonly start: number
  readonly length: number
  /** Drawn extent: the segment without the gap to its neighbor. */
  readonly drawnStart: number
  readonly drawnLength: number
  /** Part or all of it is past the fixed domain. */
  readonly clipped: boolean
  /** The cell box. */
  readonly cell: BarChartSpan
}

/** `[point][series]`; `undefined` where the value is missing. */
export type BarChartSegments = readonly (readonly (
  BarChartSegment | undefined
)[])[]

/** Lays out every stack. */
export function layoutSegments(
  frame: BarChartFrame,
  stacks: readonly BarChartStack[],
): BarChartSegments {
  const [low, high] = frame.domain
  // A rounded stack end can sit a hair past the domain end it stands for. The
  // rounding is relative to that end, not to the width of the domain.
  const highest = high + Math.abs(high) * 1e-11
  const lowest = low - Math.abs(low) * 1e-11
  const cellThickness = Math.max(CELL_BOX, frame.thickness)
  return stacks.map((stack, pointIndex) => {
    const spans = stack.segments.map((segment) => {
      if (!segment) return undefined
      const from = frame.valueOffset(segment.from)
      const to = frame.valueOffset(segment.to)
      return { from, to, length: Math.abs(to - from) }
    })
    return stack.segments.map((segment, seriesIndex) => {
      const span = spans[seriesIndex]
      if (!segment || !span) return undefined
      const { from, to, length } = span
      const start = Math.min(from, to)
      /*
       * The gap comes off the side nearer the baseline, so the end of the bar
       * stays exactly on its value.
       */
      const hasGap =
        length >= GAP_MIN_LENGTH &&
        spans.some(
          (other) =>
            other !== undefined &&
            other !== span &&
            other.length >= GAP_MIN_LENGTH &&
            other.to === from &&
            Math.sign(other.to - other.from) === Math.sign(to - from),
        )
      const gap = hasGap ? SEGMENT_GAP : 0
      const size = Math.max(CELL_BOX, length)
      const center = start + length / 2
      return {
        start,
        length,
        drawnStart: to >= from ? start + gap : start,
        drawnLength: length - gap,
        clipped:
          segment.from !== segment.to &&
          (Math.max(segment.from, segment.to) > highest ||
            Math.min(segment.from, segment.to) < lowest),
        cell: {
          valueStart: Math.max(
            0,
            Math.min(frame.valueLength - size, center - size / 2),
          ),
          valueSize: size,
          pointStart:
            frame.barCenter(pointIndex, seriesIndex) - cellThickness / 2,
          pointSize: cellThickness,
        },
      }
    })
  })
}

/** The cell of a missing value: the whole band of its point, or its slot. */
export function missingCell(
  frame: BarChartFrame,
  pointIndex: number,
  seriesIndex = 0,
): BarChartSpan {
  const size = Math.max(
    CELL_BOX,
    frame.slots > 1 ? frame.slotSize : frame.space,
  )
  return {
    valueStart: 0,
    valueSize: frame.valueLength,
    pointStart: frame.barCenter(pointIndex, seriesIndex) - size / 2,
    pointSize: size,
  }
}

/** The drawn box of a bar, from `valueStart`. */
export function barSpan(
  frame: BarChartFrame,
  pointIndex: number,
  seriesIndex: number,
  valueStart: number,
  valueSize: number,
): BarChartSpan {
  return {
    valueStart,
    valueSize,
    pointStart: frame.barCenter(pointIndex, seriesIndex) - frame.thickness / 2,
    pointSize: frame.thickness,
  }
}

/** Closed path around a box. */
export function rectPath({ left, top, width, height }: BarChartRect): string {
  return pathData('M', left, top, 'h', width, 'v', height, 'h', -width, 'Z')
}

/** Path of a segment, inset so that its 1-pixel outline stays inside it. */
export function segmentPath(
  frame: BarChartFrame,
  pointIndex: number,
  segment: BarChartSegment,
  seriesIndex = 0,
): string {
  const box = frame.place(
    barSpan(
      frame,
      pointIndex,
      seriesIndex,
      segment.drawnStart,
      segment.drawnLength,
    ),
  )
  const insetX = Math.min(0.5, box.width / 2)
  const insetY = Math.min(0.5, box.height / 2)
  return rectPath({
    left: box.left + insetX,
    top: box.top + insetY,
    width: box.width - 2 * insetX,
    height: box.height - 2 * insetY,
  })
}

/** Path of the line that marks a bar whose values are all zero (spec B4). */
export function zeroMarkPath(
  frame: BarChartFrame,
  pointIndex: number,
  seriesIndex = 0,
): string {
  const start = Math.max(
    0,
    Math.min(
      frame.valueLength - ZERO_MARK_SIZE,
      frame.valueOffset(0) - ZERO_MARK_SIZE / 2,
    ),
  )
  return rectPath(
    frame.place(barSpan(frame, pointIndex, seriesIndex, start, ZERO_MARK_SIZE)),
  )
}

/**
 * Path of the dashed line that marks a point with a missing value (spec B4):
 * just past the positive stack, or resting on the baseline without one.
 */
export function incompleteMarkPath(
  frame: BarChartFrame,
  pointIndex: number,
  { high }: Pick<BarChartStack, 'high'>,
  seriesIndex = 0,
): string {
  const offset = frame.valueOffset(high) + INCOMPLETE_MARK_OFFSET
  const box = frame.place(barSpan(frame, pointIndex, seriesIndex, offset, 0))
  return frame.orientation === 'vertical'
    ? pathData('M', box.left, box.top, 'h', box.width)
    : pathData('M', box.left, box.top, 'v', box.height)
}

/** A mark for what is not drawn as a bar. */
export interface BarChartMark {
  readonly key: string
  readonly part: 'incomplete-mark' | 'zero-mark'
  readonly d: string
}

/** Marks of points without a bar, or with one that leaves something out. */
export function layoutMarks(
  frame: BarChartFrame,
  stacks: readonly BarChartStack[],
  { series, points, values }: ChartIndex,
  grouped: boolean,
): BarChartMark[] {
  return stacks.flatMap((stack, pointIndex): BarChartMark[] => {
    const { key } = at(points, pointIndex)
    const incomplete = (key: string, high: number, seriesIndex = 0) => ({
      key,
      part: 'incomplete-mark' as const,
      d: incompleteMarkPath(frame, pointIndex, { high }, seriesIndex),
    })
    const zero = (key: string, seriesIndex = 0) => ({
      key,
      part: 'zero-mark' as const,
      d: zeroMarkPath(frame, pointIndex, seriesIndex),
    })
    if (grouped)
      // Each series has its own slot, so each says for itself what is not a bar.
      return series.flatMap((entry, i) => {
        const value = values[i]?.[pointIndex]
        const slot = slotKey(entry.key, key)
        if (value === undefined) return incomplete(slot, 0, i)
        return value === 0 ? zero(slot, i) : []
      })
    if (stack.incomplete || stack.negative) return [incomplete(key, stack.high)]
    return stack.high === 0 && stack.low === 0 ? [zero(key)] : []
  })
}
