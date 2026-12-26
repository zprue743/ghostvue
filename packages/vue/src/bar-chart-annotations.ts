import {
  HORIZONTAL_END_INSET,
  INCOMPLETE_MARK_OFFSET,
  ZERO_MARK_SIZE,
  barSpan,
  createFrame,
  type BarChartFrame,
  type BarChartFrameOptions,
  type BarChartRect,
  type BarChartSegments,
  type BarChartSpan,
} from './bar-chart-model'
import type { ChartScale } from './chart-model'
import type {
  BarChartReferenceBand,
  BarChartReferenceLine,
  BarChartSize,
} from './ghost-bar-chart'
import {
  DIRECT_LABEL_LINE_HEIGHT,
  REFERENCE_LABEL_GAP,
  placeDirectLabels,
} from './line-chart-model'

/*
 * What GhostBarChart draws besides the bars (docs/components/bar-chart-spec.md,
 * "0.9.0 additions"): reference lines and bands, and value labels.
 */

// ---- Reference lines and bands ---------------------------------------------------------

/** One drawn line or band. */
export interface BarChartReferenceLayout {
  /** Position among the kept entries; one outside a fixed domain leaves a gap. */
  readonly index: number
  readonly label: string
  /** The line, or the upper end of what is drawn of a band. */
  readonly value: number
  /** Only for a band: what is drawn of it. */
  readonly band?: {
    readonly from: number
    readonly to: number
    /** Ends to draw a line at. An end that a fixed domain cuts off has none. */
    readonly ends: readonly number[]
  }
}

/** What a scale shows of the kept lines, then of the kept bands. */
export function visibleReferences(
  lines: readonly BarChartReferenceLine[],
  bands: readonly BarChartReferenceBand[],
  { fixed, domain: [low, high] }: ChartScale,
): BarChartReferenceLayout[] {
  return [
    ...lines.flatMap(({ value, label }, index) =>
      fixed && (value < low || value > high) ? [] : [{ index, label, value }],
    ),
    ...bands.flatMap(({ from, to, label }, index) => {
      if (fixed && (to <= low || from >= high)) return []
      const band = fixed
        ? {
            from: Math.max(from, low),
            to: Math.min(to, high),
            ends: [from, to].filter((end) => end >= low && end <= high),
          }
        : { from, to, ends: [from, to] }
      return [{ index, label, value: band.to, band }]
    }),
  ]
}

/** Center of a label's line, and where its text starts or is centered. */
export interface BarChartLabelPosition {
  readonly x: number
  readonly y: number
}

/**
 * Takes the room for the labels from the plotting region and places them in it,
 * outside the bars. A column chart has them at the end side, moved apart like the
 * line chart's direct labels. A row chart has them above the region: each in the
 * line nearest the bars where it touches no earlier one. The value axis keeps its
 * length, so `scale` stays right.
 */
export function placeReferenceLabels(
  options: BarChartFrameOptions,
  region: BarChartRect,
  scale: ChartScale,
  references: readonly BarChartReferenceLayout[],
  /** Measured label widths. `0` until they are known. */
  widths: readonly number[],
): {
  readonly region: BarChartRect
  readonly labels: readonly BarChartLabelPosition[]
} {
  if (references.length === 0) return { region, labels: [] }
  const { geometry, dir, orientation } = options
  const rtl = dir === 'rtl'
  const { valueOffset } = createFrame(options, region, scale.domain)
  const bottom = region.top + region.height
  const lineHeight = DIRECT_LABEL_LINE_HEIGHT * geometry.textScale
  if (orientation === 'vertical') {
    const size = Math.min(region.width / 2, geometry.referenceLabelSize)
    const left = rtl ? region.left + size : region.left
    const width = region.width - size
    const x = rtl
      ? left - REFERENCE_LABEL_GAP
      : left + width + REFERENCE_LABEL_GAP
    const placed = placeDirectLabels(
      references.map(({ value }, seriesIndex) => ({
        seriesIndex,
        y: bottom - valueOffset(value),
      })),
      lineHeight,
      region.top,
      bottom,
    )
    return {
      region: { ...region, left, width },
      labels: references.map((_, i) => ({ x, y: placed.get(i) ?? 0 })),
    }
  }
  const placed: { x: number; half: number; line: number }[] = []
  references.forEach(({ value }, i) => {
    const offset = valueOffset(value)
    const half = (widths[i] ?? 0) / 2
    const center = rtl
      ? region.left + region.width - offset
      : region.left + offset
    // Inside the plot, also when its line is near the edge.
    const x = Math.max(half, Math.min(options.width - half, center))
    let line = 0
    const touches = (other: (typeof placed)[number]) =>
      other.line === line &&
      Math.abs(other.x - x) < other.half + half + REFERENCE_LABEL_GAP
    if (half > 0) while (placed.some(touches)) line++
    placed.push({ x, half, line })
  })
  const reserved = Math.min(
    region.height,
    (Math.max(...placed.map(({ line }) => line)) + 1) * lineHeight,
  )
  const top = region.top + reserved
  return {
    region: { ...region, top, height: region.height - reserved },
    labels: placed.map(({ x, line }) => ({
      x,
      y: top - (line + 0.5) * lineHeight,
    })),
  }
}

// ---- Value labels ----------------------------------------------------------------------

/** One label past the end of a bar or stack. */
export interface BarChartValueLabel {
  readonly key: string
  readonly pointIndex: number
  /** Position among the shown series, which decides the slot. */
  readonly rowIndex: number
  /** Position in the full series list. Not set for the total of a stack. */
  readonly seriesIndex: number | undefined
  readonly text: string
  /** The end of the bar that it stands past. */
  readonly value: number
  /** The dashed mark of an incomplete stack is at that end. */
  readonly incomplete: boolean
}

/** Between the end of a bar, or the mark there, and its label. */
const VALUE_LABEL_GAP = 4
/** Between two labels. */
const LABEL_SPACING = 2

/** From the end of a bar to the far side of its label, and to the near one. */
function reach(
  { value, incomplete }: BarChartValueLabel,
  size: BarChartSize,
  vertical: boolean,
): { near: number; far: number } {
  const mark = incomplete
    ? INCOMPLETE_MARK_OFFSET
    : value === 0
      ? ZERO_MARK_SIZE / 2
      : 0
  const near = mark + VALUE_LABEL_GAP
  return { near, far: near + (vertical ? size.height : size.width) }
}

/**
 * Values that an automatic domain has to cover so that every label has room past
 * its bar, given the scale without them.
 */
export function valueLabelExtent(
  labels: readonly BarChartValueLabel[],
  sizes: readonly BarChartSize[],
  { domain: [low, high] }: ChartScale,
  length: number,
  vertical: boolean,
): number[] {
  let min = low
  let max = high
  if (length > 0)
    labels.forEach((label, i) => {
      const size = sizes[i]
      if (!size) return
      const room = (reach(label, size, vertical).far * (high - low)) / length
      if (label.value < 0) min = Math.min(min, label.value - room)
      else max = Math.max(max, label.value + room)
    })
  return [min, max]
}

/**
 * Centers of the labels in frame pixels, or `undefined` when one of them would
 * touch a bar or another label, or leave the plot: some labels without the rest
 * would look like missing data.
 */
export function placeValueLabels(
  frame: BarChartFrame,
  segments: BarChartSegments,
  labels: readonly BarChartValueLabel[],
  sizes: readonly BarChartSize[],
): BarChartLabelPosition[] | undefined {
  const vertical = frame.orientation === 'vertical'
  const pointLength = frame.space * frame.pointCount
  const valueEnd = frame.valueLength + (vertical ? 0 : HORIZONTAL_END_INSET)
  const bars = segments.flatMap((atPoint, pointIndex) =>
    atPoint.flatMap((segment, rowIndex) =>
      segment && segment.length > 0
        ? [barSpan(frame, pointIndex, rowIndex, segment.start, segment.length)]
        : [],
    ),
  )
  const placed: BarChartSpan[] = []
  for (const [i, label] of labels.entries()) {
    const size = sizes[i]
    if (!size) return undefined
    const { near, far } = reach(label, size, vertical)
    const end = frame.valueOffset(label.value)
    const pointSize = vertical ? size.width : size.height
    const span: BarChartSpan = {
      valueStart: label.value < 0 ? end - far : end + near,
      valueSize: far - near,
      pointStart:
        frame.barCenter(label.pointIndex, label.rowIndex) - pointSize / 2,
      pointSize,
    }
    if (
      // Half a pixel for rounding.
      span.valueStart < -0.5 ||
      span.valueStart + span.valueSize > valueEnd + 0.5 ||
      span.pointStart < -0.5 ||
      span.pointStart + pointSize > pointLength + 0.5 ||
      bars.some((bar) => overlap(bar, span, 0)) ||
      placed.some((other) => overlap(other, span, LABEL_SPACING))
    )
      return undefined
    placed.push(span)
  }
  return placed.map((span) => {
    const { left, top, width, height } = frame.place(span)
    return { x: left + width / 2, y: top + height / 2 }
  })
}

function overlap(a: BarChartSpan, b: BarChartSpan, spacing: number): boolean {
  return (
    a.valueStart < b.valueStart + b.valueSize + spacing &&
    b.valueStart < a.valueStart + a.valueSize + spacing &&
    a.pointStart < b.pointStart + b.pointSize + spacing &&
    b.pointStart < a.pointStart + a.pointSize + spacing
  )
}
