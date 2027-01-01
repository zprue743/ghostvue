import { at, indexChart, pathData, px, type ChartIndex } from './chart-model.js'
import type {
  LineChartDash,
  LineChartDirection,
  LineChartMarker,
  LineChartPoint,
  LineChartReferenceBand,
  LineChartReferenceLine,
  LineChartReferencePoint,
  LineChartSeries,
  LineChartSize,
} from './chart-types.js'
import {
  DASH_ARRAY,
  DIRECT_LABEL_LINE_HEIGHT,
  REFERENCE_LABEL_GAP,
  computeYScale,
  createLineChartFrame,
  defaultLineChartGeometry,
  isOpenMarker,
  keepReferenceBands,
  keepReferenceLines,
  layoutReferenceLines,
  layoutReferencePoints,
  linePath,
  markerPath,
  placeDirectLabels,
  pointRatios,
  seriesCues,
  seriesRuns,
  xTickIndices,
  type DirectLabelInput,
  type LineChartFrame,
  type LineChartGeometry,
  type LineChartMarkLayout,
  type LineChartMarkerCenters,
  type LineChartRect,
  type LineChartReferenceLayout,
} from './line-chart-model.js'

/* Room for the axis titles, added to the axis areas when a title is set. */
const TITLE_SIZE = 16

/**
 * The options that {@link drawLineChart} takes as the app sets them. It reads
 * nothing else from the object, so reactive props stay free to change.
 */
export interface LineChartDrawingOptions {
  readonly xLabel?: string | undefined
  readonly yLabel?: string | undefined
  readonly yDomain?: readonly [number, number] | undefined
  readonly curve?: 'linear' | 'step' | undefined
  readonly area?: boolean | undefined
}

/** What else {@link drawLineChart} reads. Positions count in `index`. */
export interface LineChartDrawingInput extends LineChartSize {
  readonly index: ChartIndex
  readonly geometry: LineChartGeometry
  readonly dir: LineChartDirection
  /** From `pointRatios`. */
  readonly ratios?: readonly number[] | undefined
  readonly directLabels: boolean
  /** From `keepReferenceLines` and `keepReferenceBands`. */
  readonly referenceLines: readonly LineChartReferenceLine[]
  readonly referenceBands: readonly LineChartReferenceBand[]
  readonly marks: readonly {
    readonly label: string
    readonly pointIndex: number
  }[]
  readonly markWidths: readonly number[]
  /** Widths of the x tick labels that are known, by the key of the point. */
  readonly tickWidths?: ReadonlyMap<string, number> | undefined
  readonly formatValue: (value: number) => string
}

/** One series, as its paths. */
export interface LineChartSeriesDrawing {
  readonly key: string
  /** Position in the full series list, which decides the marker and dash. */
  readonly seriesIndex: number
  readonly marker: LineChartMarker
  readonly dash: LineChartDash
  /** For `stroke-dasharray`; `undefined` for a solid line. */
  readonly dashArray: string | undefined
  /** The marker is an outline and has no fill. */
  readonly open: boolean
  /** One path for each stretch without a missing value. */
  readonly lines: readonly string[]
  /** The same stretches down to zero, with `area`. */
  readonly areas: readonly string[]
  readonly points: readonly {
    readonly key: string
    readonly pointIndex: number
    /** Path of the marker. */
    readonly d: string
    /** No line reaches this value. */
    readonly isolated: boolean
    /** The value is outside a fixed domain and drawn at its edge. */
    readonly clipped: boolean
  }[]
}

/** The name of a series at the end of its line. */
export interface LineChartDirectLabel extends Pick<
  LineChartSeriesDrawing,
  'key' | 'seriesIndex' | 'marker' | 'dash'
> {
  readonly label: string
  readonly x: number
  readonly y: number
}

/** Positions and paths of a line chart, in pixels of its `width` and `height`. */
export interface LineChartDrawing extends LineChartSize {
  readonly dir: LineChartDirection
  /** For the `viewBox` of the SVG. */
  readonly viewBox: string
  /** The plotting region. Text around it is outside. */
  readonly region: LineChartRect
  readonly regionRight: number
  readonly regionBottom: number
  readonly domain: readonly [number, number]
  /** `x` of every y tick label, and its `text-anchor`. */
  readonly yTickX: number
  readonly yTickAnchor: 'start' | 'end'
  readonly yTicks: readonly {
    readonly key: string
    readonly y: number
    readonly text: string
  }[]
  /** Baseline of every x tick label. They are centered on `x`. */
  readonly xTickY: number
  readonly xTicks: readonly {
    readonly key: string
    readonly x: number
    readonly text: string
  }[]
  /** At zero, or at the bottom when the domain leaves zero out. */
  readonly baselineY: number
  readonly yTitle:
    | { readonly x: number; readonly y: number; readonly rotate: number }
    | undefined
  readonly xTitle: { readonly x: number; readonly y: number } | undefined
  /** `text-anchor` of the direct labels and the reference labels. */
  readonly labelAnchor: 'start' | 'end'
  readonly referenceLabelX: number
  readonly references: readonly LineChartReferenceLayout[]
  readonly bands: readonly (LineChartReferenceLayout &
    NonNullable<LineChartReferenceLayout['band']>)[]
  readonly marks: readonly LineChartMarkLayout[]
  readonly series: readonly LineChartSeriesDrawing[]
  readonly directLabels: readonly LineChartDirectLabel[]
}

/**
 * The whole layout of `GhostLineChart`, with the parts that its pointer rules
 * need besides the drawing.
 */
export function drawLineChart(
  { xLabel, yLabel, yDomain, curve, area }: LineChartDrawingOptions,
  {
    index,
    geometry,
    referenceLines,
    referenceBands,
    formatValue,
    ...input
  }: LineChartDrawingInput,
): {
  readonly drawing: LineChartDrawing
  readonly frame: LineChartFrame
  readonly centers: LineChartMarkerCenters
} {
  const { textScale } = geometry
  const { series, points, values } = index
  const titleSize = TITLE_SIZE * textScale
  const xAxisHeight = geometry.xAxisHeight + (xLabel ? titleSize : 0)
  const scale = computeYScale(
    values,
    yDomain,
    input.height - geometry.readoutBandHeight - xAxisHeight,
    [
      ...referenceLines,
      ...referenceBands.flatMap(({ from, to }) => [
        { value: from },
        { value: to },
      ]),
    ],
    textScale,
  )
  const frame = createLineChartFrame({
    ...input,
    geometry: {
      ...geometry,
      yAxisWidth: geometry.yAxisWidth + (yLabel ? titleSize : 0),
      xAxisHeight,
    },
    pointCount: points.length,
    domain: scale.domain,
    tickWidth: input.tickWidths
      ? (pointIndex) => input.tickWidths?.get(at(points, pointIndex).key) ?? 0
      : undefined,
  })
  const { region, width, height, dir } = frame
  const centers = values.map((row) =>
    row.map((value, pointIndex) =>
      value === undefined
        ? undefined
        : { x: frame.x(pointIndex), ...frame.y(value) },
    ),
  )

  const lineHeight = DIRECT_LABEL_LINE_HEIGHT * textScale
  const titleInset = 10 * textScale
  const rtl = dir === 'rtl'
  const regionRight = region.left + region.width
  const regionBottom = region.top + region.height
  const [low, high] = scale.domain
  const hasZero = low <= 0 && high >= 0
  const baselineY = px(frame.y(hasZero ? 0 : low).y)

  const labels: (LineChartDirectLabel & DirectLabelInput)[] = []
  const drawn = series.map((entry, row): LineChartSeriesDrawing => {
    const { key, label } = entry
    const seriesIndex = index.positions?.[row] ?? row
    const cues = seriesCues(entry, seriesIndex)
    const lines: string[] = []
    const areas: string[] = []
    const isolated = new Set<number | undefined>()
    for (const run of seriesRuns(values[row] ?? [])) {
      const ends = run.flatMap((pointIndex) => centers[row]?.[pointIndex] ?? [])
      const [first, second] = ends
      if (!first || !second) {
        isolated.add(run[0])
        continue
      }
      const line = linePath(ends, curve === 'step')
      lines.push(line)
      // The line already ends at the last point: down to zero, and back.
      if (area && hasZero)
        areas.push(`${line} ${pathData('V', baselineY, 'H', first.x, 'Z')}`)
    }
    let last: { readonly x: number; readonly y: number } | undefined
    const markers = points.flatMap((point, pointIndex) => {
      const center = centers[row]?.[pointIndex]
      if (!center) return []
      last = center
      return [
        {
          key: point.key,
          pointIndex,
          d: markerPath(cues.marker, center.x, center.y),
          isolated: isolated.has(pointIndex),
          clipped: center.clipped,
        },
      ]
    })
    if (last && input.directLabels)
      labels.push({
        key,
        seriesIndex,
        ...cues,
        label,
        x: px(last.x + (rtl ? -8 : 8)),
        y: last.y,
      })
    return {
      key,
      seriesIndex,
      ...cues,
      dashArray: DASH_ARRAY[cues.dash],
      open: isOpenMarker(cues.marker),
      lines,
      areas,
      points: markers,
    }
  })
  placeDirectLabels(labels, lineHeight, region.top, regionBottom)
  const references = layoutReferenceLines(
    referenceLines,
    scale,
    frame,
    referenceBands,
    lineHeight,
  )

  const drawing: LineChartDrawing = {
    width,
    height,
    dir,
    viewBox: pathData(0, 0, width, height),
    region,
    regionRight,
    regionBottom,
    domain: scale.domain,
    yTickX: px(rtl ? regionRight + 6 : region.left - 6),
    yTickAnchor: rtl ? 'start' : 'end',
    yTicks: scale.ticks.map((value) => ({
      key: String(value),
      y: px(frame.y(value).y),
      text: formatValue(value),
    })),
    xTickY: px(regionBottom + lineHeight),
    xTicks: xTickIndices(frame, points.length, geometry.tickSpacing).map(
      (pointIndex) => {
        const { key, label } = at(points, pointIndex)
        return { key, x: px(frame.x(pointIndex)), text: label }
      },
    ),
    baselineY,
    yTitle: yLabel
      ? {
          x: px(rtl ? width - titleInset : titleInset),
          y: px(region.top + region.height / 2),
          rotate: rtl ? 90 : -90,
        }
      : undefined,
    xTitle: xLabel
      ? {
          x: px(region.left + region.width / 2),
          y: px(regionBottom + lineHeight + titleSize),
        }
      : undefined,
    labelAnchor: rtl ? 'end' : 'start',
    referenceLabelX: px(
      rtl
        ? regionRight - REFERENCE_LABEL_GAP
        : region.left + REFERENCE_LABEL_GAP,
    ),
    references: references.filter((entry) => !entry.band),
    bands: references.flatMap((entry) =>
      entry.band ? [{ ...entry, ...entry.band }] : [],
    ),
    marks: layoutReferencePoints(
      input.marks,
      input.markWidths,
      frame,
      lineHeight,
    ),
    series: drawn,
    directLabels: labels,
  }
  return { drawing, frame, centers }
}

/** Marks whose point exists and that have text in their label. */
export function keepReferencePoints<TPoint extends LineChartPoint>(
  marks: readonly LineChartReferencePoint[],
  { points, pointPosition }: ChartIndex<LineChartSeries, TPoint>,
): {
  readonly mark: LineChartReferencePoint
  readonly label: string
  readonly point: TPoint
  readonly pointIndex: number
}[] {
  return marks.flatMap((mark) => {
    const pointIndex = pointPosition.get(mark.pointKey) ?? -1
    const point = points[pointIndex]
    return point && mark.label.trim()
      ? [{ mark, label: mark.label, point, pointIndex }]
      : []
  })
}

/** Options of {@link layoutLineChart}. The names are the props of `GhostLineChart`. */
export interface LineChartLayoutOptions<
  TPoint extends LineChartPoint = LineChartPoint,
> extends LineChartSize {
  readonly points: readonly TPoint[]
  readonly series: readonly LineChartSeries[]
  /**
   * Text of the y ticks. Required, so that a server never uses its own
   * language: `new Intl.NumberFormat('en-US').format`.
   */
  readonly formatValue: (value: number) => string
  /** @default 'ltr' */
  readonly dir?: LineChartDirection | undefined
  /** Makes room for a title. The layout has its position. */
  readonly xLabel?: string | undefined
  readonly yLabel?: string | undefined
  readonly yDomain?: readonly [number, number] | undefined
  readonly pointPosition?: ((point: TPoint) => number) | undefined
  /** @default 'linear' */
  readonly curve?: 'linear' | 'step' | undefined
  /** @default false */
  readonly area?: boolean | undefined
  /**
   * Writes each series name at the end of its line. From 480 pixels wide by
   * default, as `auto` in the component.
   */
  readonly directLabels?: boolean | undefined
  readonly referenceLines?: readonly LineChartReferenceLine[] | undefined
  readonly referenceBands?: readonly LineChartReferenceBand[] | undefined
  readonly referencePoints?: readonly LineChartReferencePoint[] | undefined
  /**
   * Sizes that a stylesheet sets on a page, such as `yAxisWidth`. That one stays
   * 40 pixels without it, because a server cannot measure long labels.
   */
  readonly geometry?: Partial<LineChartGeometry> | undefined
  /**
   * Width of the label of a marked point. Without it these labels do not make
   * room for each other, because a server cannot measure text.
   */
  readonly measureText?: ((text: string) => number) | undefined
}

/**
 * Positions and paths of a line chart, as `GhostLineChart` draws them. Plain
 * data in and out: it needs no page and keeps nothing.
 */
export function layoutLineChart<TPoint extends LineChartPoint>(
  options: LineChartLayoutOptions<TPoint>,
): LineChartDrawing {
  const index = indexChart(options.series, options.points)
  const { pointPosition, geometry, measureText } = options
  const marks = keepReferencePoints(options.referencePoints ?? [], index)
  return drawLineChart(options, {
    ...options,
    index,
    geometry: {
      ...defaultLineChartGeometry(geometry?.textScale ?? 1),
      ...geometry,
    },
    dir: options.dir ?? 'ltr',
    ratios: pointPosition && pointRatios(index.points, pointPosition).ratios,
    directLabels: options.directLabels ?? options.width >= 480,
    referenceLines: keepReferenceLines(options.referenceLines ?? []),
    referenceBands: keepReferenceBands(options.referenceBands ?? []),
    marks,
    markWidths: measureText ? marks.map(({ label }) => measureText(label)) : [],
  }).drawing
}
