import {
  placeReferenceLabels,
  placeValueLabels,
  valueLabelExtent,
  visibleReferences,
  type BarChartLabelPosition,
  type BarChartReferenceLayout,
  type BarChartValueLabel,
} from './bar-chart-annotations.js'
import {
  ROW_LABEL_SPACING,
  SHARE_DOMAIN,
  computeValueScale,
  createBarChartFrame,
  createBarChartRegion,
  defaultBarChartGeometry,
  layoutMarks,
  layoutSegments,
  patternTile,
  rectPath,
  segmentPath,
  seriesPattern,
  stackPoints,
  type BarChartFrame,
  type BarChartFrameOptions,
  type BarChartGeometry,
  type BarChartMark,
  type BarChartRect,
  type BarChartSegments,
  type BarChartStack,
  type PatternTile,
} from './bar-chart-model.js'
import {
  asMeasured,
  at,
  indexChart,
  observationAt,
  pathData,
  px,
  slotKey,
  tickIndices,
  type ChartIndex,
  type ChartScale,
} from './chart-model.js'
import type {
  BarChartLayout,
  BarChartOrientation,
  BarChartPattern,
  BarChartSeries,
  LineChartDirection,
  LineChartMeasuredObservation,
  LineChartPoint,
  LineChartReferenceBand,
  LineChartReferenceLine,
  LineChartSeries,
  LineChartSize,
} from './chart-types.js'
import { keepReferenceBands, keepReferenceLines } from './line-chart-model.js'

/* Room for an axis title, added to its axis area when one is set. */
const TITLE_SIZE = 16

/** A text whose place depends on its size, by the part that draws it. */
export type BarChartSizedPart =
  'reference-label' | 'reference-band-label' | 'value-label'

/**
 * The options that {@link drawBarChart} takes as the app sets them. It reads
 * nothing else from the object, so reactive props stay free to change.
 */
export interface BarChartDrawingOptions {
  readonly orientation: BarChartOrientation
  readonly layout: BarChartLayout
  readonly pointLabel?: string | undefined
  readonly valueLabel?: string | undefined
  readonly valueDomain?: readonly [number, number] | undefined
}

/** What else {@link drawBarChart} reads. Positions count in `index`. */
export interface BarChartDrawingInput extends LineChartSize {
  readonly index: ChartIndex
  /** From `stackPoints`. */
  readonly stacks: readonly BarChartStack[]
  readonly geometry: BarChartGeometry
  readonly dir: LineChartDirection
  /** From `keepReferenceLines` and `keepReferenceBands`. */
  readonly referenceLines: readonly LineChartReferenceLine[]
  readonly referenceBands: readonly LineChartReferenceBand[]
  /** From `barValueLabels`. */
  readonly valueLabels: readonly BarChartValueLabel[]
  /** `undefined` for a text without a size yet. */
  readonly textSize: (
    part: BarChartSizedPart,
    text: string,
  ) => LineChartSize | undefined
  /** Widths of the labels below columns that are known, by the key of the point. */
  readonly tickWidths?: ReadonlyMap<string, number> | undefined
  /** Text of the value ticks. In `percent` the values are shares. */
  readonly formatAxis: (value: number) => string
}

/** A straight line, with the names of the SVG attributes. */
export interface BarChartLine {
  readonly x1: number
  readonly x2: number
  readonly y1: number
  readonly y2: number
}

/** SVG attributes of a text. */
export type BarChartTextAttributes = Readonly<
  Record<string, string | number | undefined>
>

/** One axis: its title, its ticks and the lines across the plot. */
export interface BarChartAxis {
  readonly part: 'axis-value' | 'axis-point'
  /** Attributes of every tick label, besides its own `at`. */
  readonly label: BarChartTextAttributes
  /** Attributes of the title. */
  readonly title: BarChartTextAttributes
  /** The title, when there is one. */
  readonly text: string | undefined
  readonly gridlines: readonly BarChartLine[]
  readonly ticks: readonly {
    readonly key: string
    readonly at: BarChartTextAttributes
    readonly text: string
  }[]
}

/** One reference line, or a band with its lines at the ends. */
export interface BarChartReference {
  /** Position among the kept entries. */
  readonly index: number
  readonly label: string
  /** Attributes of the label. */
  readonly text: BarChartTextAttributes
  readonly line: BarChartLine
  readonly band:
    { readonly d: string; readonly ends: readonly BarChartLine[] } | undefined
}

/** The bars of one series. */
export interface BarChartSeriesDrawing {
  readonly key: string
  /** Position in the full series list, which decides the pattern. */
  readonly seriesIndex: number
  readonly pattern: BarChartPattern
  /** Only values with a length. The others are in `marks`. */
  readonly bars: readonly {
    readonly key: string
    readonly pointIndex: number
    readonly d: string
    /** The value is outside a fixed domain and cut off at its edge. */
    readonly clipped: boolean
  }[]
}

/** Positions and paths of a bar chart, in pixels of its `width` and `height`. */
export interface BarChartDrawing extends LineChartSize {
  readonly dir: LineChartDirection
  /** For the `viewBox` of the SVG. */
  readonly viewBox: string
  /** The plotting region. Text around it is outside. */
  readonly region: BarChartRect
  readonly domain: readonly [number, number]
  readonly axes: readonly BarChartAxis[]
  readonly baseline: BarChartLine
  readonly lines: readonly BarChartReference[]
  readonly bands: readonly BarChartReference[]
  readonly series: readonly BarChartSeriesDrawing[]
  /** Points or slots without a bar: a zero, or a missing value. */
  readonly marks: readonly BarChartMark[]
  readonly valueLabels: readonly (BarChartValueLabel & BarChartLabelPosition)[]
}

/**
 * What stands past the end of each bar: its value, or the total of a stack. The
 * total of a point without values is `undefined`.
 */
export function barValueLabels<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
>(
  index: ChartIndex<TSeries, TPoint>,
  stacks: readonly BarChartStack[],
  layout: BarChartLayout,
  formatValue: (value: LineChartMeasuredObservation<TSeries, TPoint>) => string,
  totalText: (pointIndex: number) => string | undefined,
): BarChartValueLabel[] {
  const { series, points } = index
  if (layout === 'percent') return []
  if (layout === 'grouped' || series.length === 1)
    return series.flatMap(({ key }, rowIndex) =>
      points.flatMap((point, pointIndex) => {
        const measured = asMeasured(observationAt(index, rowIndex, pointIndex))
        return measured
          ? [
              {
                key: slotKey(key, point.key),
                pointIndex,
                rowIndex,
                seriesIndex: measured.seriesIndex,
                text: formatValue(measured),
                value: measured.value,
                incomplete: false,
              },
            ]
          : []
      }),
    )
  return stacks.flatMap(({ total, incomplete, high, low }, i) => {
    const text = totalText(i)
    return total === undefined || text === undefined
      ? []
      : [
          {
            key: at(points, i).key,
            pointIndex: i,
            rowIndex: 0,
            seriesIndex: undefined,
            text,
            value: high > 0 ? high : low,
            incomplete: incomplete && low === 0,
          },
        ]
  })
}

const endOf = ({ left, width }: BarChartRect, dir: LineChartDirection) =>
  dir === 'rtl' ? left : left + width

const referencePart = ({ band }: BarChartReferenceLayout) =>
  band ? 'reference-band-label' : 'reference-label'

/**
 * The whole layout of `GhostBarChart`, with the parts that its pointer rules
 * need besides the drawing.
 */
export function drawBarChart(
  {
    orientation,
    layout,
    pointLabel,
    valueLabel,
    valueDomain,
  }: BarChartDrawingOptions,
  {
    index,
    stacks,
    referenceLines,
    referenceBands,
    textSize,
    tickWidths,
    ...input
  }: BarChartDrawingInput,
): {
  readonly drawing: BarChartDrawing
  readonly frame: BarChartFrame
  readonly segments: BarChartSegments
  /** Height above the bars, before labels of references take some of it. */
  readonly readoutHeight: number
} {
  const { geometry, formatAxis, dir } = input
  const { series, points, values } = index
  const { textScale } = geometry
  const vertical = orientation === 'vertical'
  const titleSize = TITLE_SIZE * textScale
  const options: BarChartFrameOptions = {
    ...input,
    orientation,
    pointTitleSize: pointLabel ? titleSize : 0,
    valueTitleSize: valueLabel ? titleSize : 0,
    pointCount: points.length,
    slots: layout === 'grouped' ? Math.max(1, series.length) : 1,
    tickWidth: tickWidths && ((i) => tickWidths.get(at(points, i).key) ?? 0),
  }
  const bare = createBarChartRegion(options)
  const length = vertical ? bare.height : bare.width
  const scaleFor = (extra: readonly number[]) =>
    computeValueScale(
      stacks,
      values,
      layout === 'percent' ? SHARE_DOMAIN : valueDomain,
      length,
      orientation,
      textScale,
      extra,
    )
  const layoutWith = (scale: ChartScale) => {
    const visible = visibleReferences(referenceLines, referenceBands, scale)
    const { region, labels } = placeReferenceLabels(
      options,
      bare,
      scale,
      visible,
      visible.map(
        (entry) => textSize(referencePart(entry), entry.label)?.width ?? 0,
      ),
    )
    const frame = createBarChartFrame(options, region, scale.domain)
    // The labels of references beside columns follow the end of the region.
    const moved = endOf(frame.region, dir) - endOf(region, dir)
    return {
      frame,
      scale,
      segments: layoutSegments(frame, stacks),
      visible,
      labels: moved
        ? labels.map((label) => ({ ...label, x: label.x + moved }))
        : labels,
      valueLabels: [] as (BarChartValueLabel & BarChartLabelPosition)[],
    }
  }

  const covered = [
    ...referenceLines.map(({ value }) => value),
    ...referenceBands.flatMap(({ from, to }) => [from, to]),
  ]
  const plain = scaleFor(covered)
  const texts = input.valueLabels
  const sizes = texts.flatMap(({ text }) => textSize('value-label', text) ?? [])
  let plan: ReturnType<typeof layoutWith> | undefined
  // Without the sizes of all labels there are none yet.
  if (texts.length > 0 && sizes.length === texts.length) {
    let scale = plain
    // More room makes a unit shorter, so the second pass corrects the first.
    for (let pass = 0; pass < 3 && !scale.fixed; pass++)
      scale = scaleFor([
        ...covered,
        ...valueLabelExtent(texts, sizes, scale, length, vertical),
      ])
    const labeled = layoutWith(scale)
    const placed = placeValueLabels(
      labeled.frame,
      labeled.segments,
      texts,
      sizes,
    )
    if (placed)
      plan = {
        ...labeled,
        valueLabels: texts.map((label, i) => {
          const { x, y } = at(placed, i)
          return { ...label, x: px(x), y: px(y) }
        }),
      }
  }
  const { frame, scale, segments, visible, labels, valueLabels } =
    plan ?? layoutWith(plain)

  const { region, space, width, height } = frame
  const rtl = dir === 'rtl'
  const right = region.left + region.width
  const bottom = region.top + region.height
  const pointLength = space * frame.pointCount
  /* A line across the plotting region at a value. */
  const across = (value: number): BarChartLine => {
    const { left, top, width, height } = frame.place({
      valueStart: frame.valueOffset(value),
      valueSize: 0,
      pointStart: 0,
      pointSize: pointLength,
    })
    return {
      x1: px(left),
      x2: px(left + width),
      y1: px(top),
      y2: px(top + height),
    }
  }

  /*
   * One axis runs beside the region, with labels ending at its start edge and
   * a turned title; the other runs below it, with everything centered.
   */
  const titleInset = 10 * textScale
  const titleX = rtl ? width - titleInset : titleInset
  const middleY = px(region.top + region.height / 2)
  const beside = {
    label: {
      x: px(rtl ? right + 6 : region.left - 6),
      'text-anchor': rtl ? 'start' : 'end',
      'dominant-baseline': 'middle',
    },
    title: {
      x: titleX,
      y: middleY,
      'dominant-baseline': 'middle',
      transform: `rotate(${rtl ? '90' : '-90'} ${String(titleX)} ${String(middleY)})`,
    },
  }
  const below = {
    label: { y: px(bottom + 16 * textScale), 'text-anchor': 'middle' },
    title: {
      x: px(region.left + region.width / 2),
      y: px(bottom + (16 + TITLE_SIZE) * textScale),
    },
  }
  const gridlines = scale.ticks.map(across)
  const anchor = vertical ? (rtl ? 'end' : 'start') : 'middle'
  const references = visible.map((entry, i): BarChartReference => {
    const { x, y } = at(labels, i)
    const { band } = entry
    return {
      index: entry.index,
      label: entry.label,
      text: { x: px(x), y: px(y), 'text-anchor': anchor },
      line: across(entry.value),
      band: band && {
        d: rectPath(
          frame.place({
            valueStart: frame.valueOffset(band.from),
            valueSize:
              frame.valueOffset(band.to) - frame.valueOffset(band.from),
            pointStart: 0,
            pointSize: pointLength,
          }),
        ),
        ends: band.ends.map(across),
      },
    }
  })

  const drawing: BarChartDrawing = {
    width,
    height,
    dir,
    viewBox: pathData(0, 0, width, height),
    region,
    domain: scale.domain,
    axes: [
      {
        part: 'axis-value',
        ...(vertical ? beside : below),
        text: valueLabel,
        gridlines,
        ticks: scale.ticks.map((value, i) => ({
          key: String(value),
          at: vertical ? { y: gridlines[i]?.y1 } : { x: gridlines[i]?.x1 },
          text: formatAxis(value),
        })),
      },
      {
        part: 'axis-point',
        ...(vertical ? below : beside),
        text: pointLabel,
        gridlines: [],
        ticks: tickIndices(
          points.length,
          space,
          vertical ? geometry.tickSpacing : ROW_LABEL_SPACING * textScale,
        ).flatMap((pointIndex) => {
          const point = points[pointIndex]
          if (!point) return []
          const { left, top } = frame.place({
            valueStart: 0,
            valueSize: 0,
            pointStart: frame.pointCenter(pointIndex),
            pointSize: 0,
          })
          return [
            {
              key: point.key,
              at: vertical ? { x: px(left) } : { y: px(top) },
              text: point.label,
            },
          ]
        }),
      },
    ],
    baseline: across(0),
    lines: references.filter(({ band }) => !band),
    bands: references.filter(({ band }) => band),
    series: series.map((entry, row) => {
      const seriesIndex = index.positions?.[row] ?? row
      return {
        key: entry.key,
        seriesIndex,
        pattern: seriesPattern(entry, seriesIndex),
        bars: points.flatMap((point, pointIndex) => {
          const segment = segments[pointIndex]?.[row]
          return segment && segment.length > 0
            ? [
                {
                  key: slotKey(entry.key, point.key),
                  pointIndex,
                  d: segmentPath(frame, pointIndex, segment, row),
                  clipped: segment.clipped,
                },
              ]
            : []
        }),
      }
    }),
    marks: layoutMarks(frame, stacks, index, layout === 'grouped'),
    valueLabels,
  }
  return { drawing, frame, segments, readoutHeight: bare.top }
}

/** Options of {@link layoutBarChart}. The names are the props of `GhostBarChart`. */
export interface BarChartLayoutOptions extends LineChartSize {
  readonly points: readonly LineChartPoint[]
  readonly series: readonly BarChartSeries[]
  /**
   * Text of values and totals. Required, so that a server never uses its own
   * language: `new Intl.NumberFormat('en-US').format`.
   */
  readonly formatValue: (value: number) => string
  /**
   * Text of a share from 0 to 1, for the axis of the `percent` layout. Whole
   * percents by default: `50%`.
   */
  readonly formatShare?: ((share: number) => string) | undefined
  /** @default 'ltr' */
  readonly dir?: LineChartDirection | undefined
  /** @default 'vertical' */
  readonly orientation?: BarChartOrientation | undefined
  /** @default 'stacked' */
  readonly layout?: BarChartLayout | undefined
  /** Title of the point axis. */
  readonly pointLabel?: string | undefined
  /** Title of the value axis. */
  readonly valueLabel?: string | undefined
  readonly valueDomain?: readonly [number, number] | undefined
  readonly referenceLines?: readonly LineChartReferenceLine[] | undefined
  readonly referenceBands?: readonly LineChartReferenceBand[] | undefined
  /** Needs `measureText`. @default false */
  readonly valueLabels?: boolean | undefined
  /** Text of a total that leaves out a missing value. Adds ", incomplete" by default. */
  readonly incompleteTotal?: ((valueText: string) => string) | undefined
  /**
   * Sizes that a stylesheet sets on a page, such as `valueAxisSize`. In columns
   * that one stays 40 pixels without it, because a server cannot measure long
   * labels.
   */
  readonly geometry?: Partial<BarChartGeometry> | undefined
  /**
   * Size of a text, for value labels and for the labels of references beside
   * rows. A server cannot measure text, so there are none without it, and labels
   * beside rows do not make room for each other.
   */
  readonly measureText?:
    ((text: string, part: BarChartSizedPart) => LineChartSize) | undefined
}

/**
 * Positions and paths of a bar chart, as `GhostBarChart` draws them. Plain data
 * in and out: it needs no page and keeps nothing.
 */
export function layoutBarChart(
  options: BarChartLayoutOptions,
): BarChartDrawing & {
  /** The fill pattern of each used `pattern`, except for `solid`. */
  readonly patterns: Readonly<Partial<Record<BarChartPattern, PatternTile>>>
} {
  const index = indexChart(options.series, options.points)
  const {
    formatValue,
    formatShare = (share: number) => `${String(px(share * 100))}%`,
    orientation = 'vertical',
    layout = 'stacked',
    incompleteTotal = (valueText: string) => `${valueText}, incomplete`,
    geometry,
    measureText,
  } = options
  const stacks = stackPoints(index, orientation, layout)
  const { drawing } = drawBarChart(
    { ...options, orientation, layout },
    {
      ...options,
      index,
      stacks,
      geometry: {
        ...defaultBarChartGeometry(geometry?.textScale ?? 1),
        ...geometry,
      },
      dir: options.dir ?? 'ltr',
      referenceLines: keepReferenceLines(options.referenceLines ?? []),
      referenceBands: keepReferenceBands(options.referenceBands ?? []),
      valueLabels: options.valueLabels
        ? barValueLabels(
            index,
            stacks,
            layout,
            ({ value }) => formatValue(value),
            (i) => {
              const { total, incomplete } = at(stacks, i)
              if (total === undefined) return undefined
              const text = formatValue(total)
              return incomplete ? incompleteTotal(text) : text
            },
          )
        : [],
      textSize: (part, text) => measureText?.(text, part),
      formatAxis: layout === 'percent' ? formatShare : formatValue,
    },
  )
  const patterns: Partial<Record<BarChartPattern, PatternTile>> = {}
  for (const { pattern } of drawing.series) {
    const tile = patternTile(pattern)
    if (tile) patterns[pattern] = tile
  }
  return { ...drawing, patterns }
}
