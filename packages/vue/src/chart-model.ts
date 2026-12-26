import type {
  LineChartDirection,
  LineChartMeasuredObservation,
  LineChartMessages,
  LineChartObservation,
  LineChartPoint,
  LineChartPointKey,
  LineChartPointRef,
  LineChartSeries,
  LineChartSeriesKey,
} from './ghost-line-chart'

/*
 * Framework-neutral model shared by GhostLineChart and GhostBarChart
 * (docs/components/bar-chart-spec.md, "Composition"). Internal: neither
 * chart exports it. The record types are the line chart's; the bar chart's
 * are aliases of them.
 */

/**
 * Indexed read for positions the caller has already bounded. A miss is a
 * programming error in this module, never a data problem.
 */
export function at<T>(list: readonly T[], index: number): T {
  const value = list[index]
  if (value === undefined) throw new RangeError(`No entry at ${String(index)}`)
  return value
}

// ---- Geometry --------------------------------------------------------------------------

/** Label font size, in pixels, that every default length is set for. */
export const LABEL_SIZE = 12

/**
 * Reads lengths from computed style values, in pixels, plain numbers or
 * `rem`. A missing or unparseable value keeps its default, so a page without
 * the variables lays out exactly as the server did.
 *
 * A custom property's computed value is the text the author wrote, so `rem` is
 * converted here, by `rem` pixels.
 */
export function readLengths<
  Name extends string,
  Lengths extends Readonly<Record<Name, number>>,
>(
  properties: Readonly<Record<Name, string>>,
  defaults: Lengths,
  read: (property: string) => string,
  rem: number,
): Lengths {
  const lengths: Record<string, number> = { ...defaults }
  for (const name of Object.keys(properties) as Name[]) {
    const match = /^(\d*\.?\d+)(px|rem)?$/.exec(read(properties[name]).trim())
    if (match) lengths[name] = Number(match[1]) * (match[2] === 'rem' ? rem : 1)
  }
  return lengths as Lengths
}

/** Press tolerance: pointer down and up within this many CSS pixels. */
export const PRESS_SLOP = 4

// ---- Indexing --------------------------------------------------------------------------

/** A dropped input, reported once per data change as a development warning. */
export type ChartInputIssue =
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
export interface ChartIndex<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  readonly series: readonly TSeries[]
  readonly points: readonly TPoint[]
  readonly seriesPosition: ReadonlyMap<LineChartSeriesKey, number>
  readonly pointPosition: ReadonlyMap<LineChartPointKey, number>
  /** Dense series × point table; `undefined` is a missing observation. */
  readonly values: readonly (readonly (number | undefined)[])[]
  readonly issues: readonly ChartInputIssue[]
  /**
   * Place of each series in the full list. Only set while some are hidden:
   * the app counts in the list it passed, and layout in the shown ones.
   */
  readonly positions?: readonly number[]
}

/**
 * Builds the dense value table. Duplicate series keys, point keys and values
 * are dropped first-wins; values whose point is unknown or whose value is not
 * finite are dropped and leave the slot missing.
 */
export function indexChart<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
>(
  seriesInput: readonly TSeries[],
  pointsInput: readonly TPoint[],
): ChartIndex<TSeries, TPoint> {
  const issues: ChartInputIssue[] = []
  // Issues only feed development warnings, so production bundles drop them.
  // Each is built in a function, or the property reads would stay behind.
  const report = (issue: () => ChartInputIssue) => {
    if (process.env.NODE_ENV !== 'production') issues.push(issue())
  }
  const points: TPoint[] = []
  const pointPosition = new Map<LineChartPointKey, number>()
  for (const point of pointsInput) {
    if (pointPosition.has(point.key)) {
      report(() => ({ kind: 'duplicate-point', key: point.key }))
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
      report(() => ({ kind: 'duplicate-series', key: entry.key }))
      continue
    }
    seriesPosition.set(entry.key, series.length)
    series.push(entry)
    const row = new Array<number | undefined>(points.length).fill(undefined)
    for (const measured of entry.values) {
      const position = pointPosition.get(measured.pointKey)
      if (position === undefined) {
        report(() => ({
          kind: 'unknown-point',
          seriesKey: entry.key,
          pointKey: measured.pointKey,
        }))
        continue
      }
      // Also false for a value that is not a number, such as untyped text.
      if (!Number.isFinite(measured.value)) {
        report(() => ({
          kind: 'non-finite',
          seriesKey: entry.key,
          pointKey: measured.pointKey,
          value: measured.value,
        }))
        continue
      }
      if (row[position] !== undefined) {
        report(() => ({
          kind: 'duplicate-value',
          seriesKey: entry.key,
          pointKey: measured.pointKey,
        }))
        continue
      }
      // Adding 0 turns -0, as in a negated count of 0, into 0.
      row[position] = measured.value + 0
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
  index: ChartIndex<TSeries, TPoint>,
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
    seriesIndex: index.positions?.[seriesIndex] ?? seriesIndex,
    pointIndex,
  }
}

/** The observation when it has a value. */
export function asMeasured<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
>(
  observation: LineChartObservation<TSeries, TPoint>,
): LineChartMeasuredObservation<TSeries, TPoint> | undefined {
  const { value } = observation
  return value === undefined ? undefined : { ...observation, value }
}

/** One string per slot. Joined as JSON, so no two key pairs collide. */
export function slotKey(seriesKey: string, pointKey: string): string {
  return JSON.stringify([seriesKey, pointKey])
}

/** {@link slotKey} of a reference, or `undefined` without one. */
export function refKey(ref: LineChartPointRef): string
export function refKey(ref: LineChartPointRef | undefined): string | undefined
export function refKey(ref: LineChartPointRef | undefined): string | undefined {
  return ref && slotKey(ref.seriesKey, ref.pointKey)
}

// ---- Value scale -----------------------------------------------------------------------

export interface ChartScale {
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

/** The values a scale has to cover. */
export interface ChartExtent {
  /** `Infinity` when there are no values. */
  readonly min: number
  /** `-Infinity` when there are no values. */
  readonly max: number
  /** Every value is an integer, so ticks are never fractional. */
  readonly integers: boolean
}

/**
 * The multiples of `step` from `low` to `high`. The count is bounded and every
 * tick must be above the previous one: near the limits of floating point (a
 * domain such as [1, 1 + EPSILON], or an index beyond the safe integers) a step
 * can stop moving the value, and an unbounded loop would hang render or SSR.
 */
export function ticksBetween(low: number, high: number, step: number) {
  const ticks: number[] = []
  const decimals = decimalsOf(step)
  const first = Math.ceil(low / step - 1e-9)
  for (let i = 0; i < MAX_TICKS; i++) {
    const tick = roundTo((first + i) * step, decimals)
    if (tick > high + step * 1e-9 || tick <= (ticks[i - 1] ?? -Infinity)) break
    ticks.push(tick)
  }
  return ticks
}

/** Intervals between ticks that fit into `length` pixels. */
export const intervalsIn = (length: number, tickPixels: number) =>
  Math.max(1, Math.floor(Math.max(0, length) / tickPixels))

/**
 * Value domain and ticks. Automatic: from `min(0, smallest)` to the first tick
 * at or above the largest value, so zero is always on the scale; no values, or
 * only zeros, give `[0, 1]`. Ticks use steps of 1, 2 or 5 times a power of
 * ten, about one per `tickPixels` of `length`, and are never fractional when
 * every value and the domain are integers. `include` replaces the zero; one of
 * the values makes the scale fit them.
 */
export function computeScale(
  extent: ChartExtent,
  fixedDomain: readonly [number, number] | undefined,
  length: number,
  tickPixels: number,
  include = 0,
): ChartScale {
  const { min, max } = extent
  let { integers } = extent
  const fixed = isValidDomain(fixedDomain)

  let low: number
  let high: number
  if (fixed) {
    low = fixedDomain[0]
    high = fixedDomain[1]
    if (!Number.isInteger(low) || !Number.isInteger(high)) integers = false
  } else {
    // With no values the extent is infinite the other way, which leaves 0.
    low = Math.min(include, min)
    high = Math.max(include, max)
    if (high === low) high = low + 1
  }

  const step = niceStep(
    (high - low) / intervalsIn(length, tickPixels),
    integers,
  )
  const decimals = decimalsOf(step)
  if (!fixed) {
    low = roundTo(Math.floor(low / step + 1e-9) * step, decimals)
    high = roundTo(Math.ceil(high / step - 1e-9) * step, decimals)
    if (high <= low) high = roundTo(low + step, decimals)
    // Rounding can still collapse a domain at the floating-point limit.
    if (high <= low) high = low + Math.max(step, Math.abs(low) * 1e-9, 1e-300)
  }
  return { domain: [low, high], ticks: ticksBetween(low, high, step), fixed }
}

/**
 * Indices of x ticks: every k-th point so that labels are at least
 * `minSpacing` apart, always including the first point.
 */
export function tickIndices(
  pointCount: number,
  step: number,
  minSpacing: number,
): number[] {
  // Without a step there is one point at most, and only the first gets a tick.
  const every =
    step > 0 ? Math.max(1, Math.ceil(minSpacing / step - 1e-9)) : pointCount
  const indices: number[] = []
  for (let index = 0; index < pointCount; index += every) indices.push(index)
  return indices
}

/** Rounds a coordinate for compact, stable markup. */
export function px(value: number): number {
  return Math.round(value * 100) / 100
}

/** A length as a percentage of the layout, for boxes that scale with it. */
export function percent(value: number, total: number): string {
  return total > 0 ? `${String(px((value / total) * 100))}%` : '0%'
}

/** Joins path commands, rounding numbers. */
export function pathData(...parts: readonly (string | number)[]): string {
  return parts
    .map((part) => (typeof part === 'number' ? String(px(part)) : part))
    .join(' ')
}

/** A slot by position in the rendered index. */
export interface ChartSlot {
  readonly seriesIndex: number
  readonly pointIndex: number
}

// ---- Tab stop --------------------------------------------------------------------------

/** The Tab stop, tracked by keys, with the positions it had when last seen. */
export interface ChartTabStop {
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
  stop: ChartTabStop | undefined,
  index: Pick<
    ChartIndex,
    'series' | 'points' | 'seriesPosition' | 'pointPosition'
  >,
): ChartTabStop | undefined {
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
  index: Pick<ChartIndex, 'series' | 'points'>,
  seriesIndex: number,
  pointIndex: number,
): ChartTabStop {
  return {
    seriesKey: at(index.series, seriesIndex).key,
    pointKey: at(index.points, pointIndex).key,
    seriesIndex,
    pointIndex,
  }
}

/**
 * Steps along the series and the point axis. Moves stop at the edges, so an
 * infinite step reaches the first or last position.
 */
export type ChartMove = readonly [seriesStep: number, pointStep: number]

/** Logical move for a key, or `undefined` when the key is not handled. */
export function moveForKey(
  key: string,
  ctrlKey: boolean,
  dir: LineChartDirection,
): ChartMove | undefined {
  const right = dir === 'rtl' ? -1 : 1
  switch (key) {
    case 'ArrowRight':
      return [0, right]
    case 'ArrowLeft':
      return [0, -right]
    case 'ArrowDown':
      return [1, 0]
    case 'ArrowUp':
      return [-1, 0]
    case 'Home':
      return [ctrlKey ? -Infinity : 0, -Infinity]
    case 'End':
      return [ctrlKey ? Infinity : 0, Infinity]
    default:
      return undefined
  }
}

/** Applies a move; stops at edges. */
export function applyMove(
  slot: ChartSlot,
  [seriesStep, pointStep]: ChartMove,
  seriesCount: number,
  pointCount: number,
): ChartSlot {
  const stop = (index: number, count: number) =>
    Math.max(0, Math.min(count - 1, index))
  return {
    seriesIndex: stop(slot.seriesIndex + seriesStep, seriesCount),
    pointIndex: stop(slot.pointIndex + pointStep, pointCount),
  }
}

// ---- Messages --------------------------------------------------------------------------

function pointText(point: LineChartPoint): string {
  return point.description
    ? `${point.label}, ${point.description}`
    : point.label
}

/** "2 series: Platform, Design." */
export const seriesText = (
  kind: string,
  series: readonly { readonly label: string }[],
) =>
  `${String(series.length)} ${kind}: ${series.map(({ label }) => label).join(', ')}.`

/** The range of points, and how to read them. */
export function pointsText(points: readonly LineChartPoint[]): string {
  const first = points[0]
  const last = points[points.length - 1]
  const range =
    points.length === 1 && first
      ? `1 point: ${first.label}.`
      : first && last
        ? `${String(points.length)} points from ${first.label} to ${last.label}.`
        : '0 points.'
  return `${range} Use the arrow keys to inspect values.`
}

/** Summary sentence: kind, series names and the range of points. */
export const summaryText = (
  kind: string,
  series: readonly LineChartSeries[],
  points: readonly LineChartPoint[],
) => `${kind}, ${seriesText('series', series)} ${pointsText(points)}`

/**
 * Each value as a share of the measured ones (docs/components/pie-chart-spec.md,
 * "Shares"). `undefined` when they have none: nothing adds up to more than 0, or
 * a value is negative.
 */
export function shareValues(
  values: readonly (number | undefined)[],
): (number | undefined)[] | undefined {
  let sum = 0
  for (const value of values) {
    if (value === undefined) continue
    if (value < 0) return undefined
    sum += value
  }
  return sum > 0 && Number.isFinite(sum)
    ? values.map((value) => value && value / sum)
    : undefined
}

/** A share as a whole percent that never reads as nothing or as all of it. */
export function shareText(
  share: number,
  format: (share: number) => string,
): string {
  const percents = Math.round(share * 100)
  if (percents === 0 && share > 0) return `<${format(0.01)}`
  if (percents === 100 && share < 1) return `>${format(0.99)}`
  return format(percents / 100)
}

/** "Reference lines: Capacity at 8, Minimum at 2." */
export const listText = (kind: string, entries: readonly string[]) =>
  `${kind}${entries.length > 1 ? 's' : ''}: ${entries.join(', ')}.`

/** English defaults about one value, the same in every chart. */
export const cellMessages = {
  noData: 'No data',
  cellName: (observation, valueText) =>
    `${observation.series.label}, ${pointText(observation.point)}: ${valueText}`,
  activateHint: 'Press Enter to open a value.',
  noDataToOpen: (observation) =>
    `No data for ${observation.series.label}, ${observation.point.label}. There is nothing to open.`,
  // Reads labels only, so a chart with other records can use it.
  notOpenable: (observation: {
    readonly series: { readonly label: string }
    readonly point: { readonly label: string }
  }) =>
    `${observation.series.label}, ${observation.point.label} cannot be opened.`,
  empty: 'No data to chart',
} satisfies Partial<LineChartMessages>

/** The other English defaults of the charts with a values table. */
const tableMessages = {
  showTable: 'Show exact values',
  hideTable: 'Hide exact values',
  tableCaption: (label) => `${label}, exact values`,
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
  pointColumn: 'Point',
  tableButtonContext: (observation) =>
    `, ${observation.series.label}, ${observation.point.label}`,
  legendLabel: 'Series',
  // Reads labels only, as `notOpenable`.
  hiddenSummary: (hidden: readonly { readonly label: string }[]) =>
    `Hidden: ${hidden.map(({ label }) => label).join(', ')}.`,
  allHidden: 'No series shown',
} satisfies Partial<LineChartMessages>

/**
 * One chart's defaults over the shared ones. Annotate module-level calls as
 * pure: bundlers keep a top-level object spread, and with it this module, in
 * every app that imports anything from the package.
 */
export function extendSharedMessages<Own extends object>(
  own: Own,
): Omit<typeof cellMessages & typeof tableMessages, keyof Own> & Own {
  return { ...cellMessages, ...tableMessages, ...own }
}
