import type {
  LineChartDirection,
  LineChartMeasuredObservation,
  LineChartMessages,
  LineChartObservation,
  LineChartPoint,
  LineChartPointKey,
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

/**
 * Reads pixel lengths from computed style values. A missing or unparseable
 * value keeps its default, so a page without the variables lays out exactly
 * as the server did. Only plain pixel lengths are read.
 */
export function readLengths<Name extends string>(
  properties: Readonly<Record<Name, string>>,
  defaults: Readonly<Record<Name, number>>,
  read: (property: string) => string,
): Record<Name, number> {
  const lengths = { ...defaults } as Record<Name, number>
  for (const name of Object.keys(properties) as Name[]) {
    const match = /^(\d+(?:\.\d+)?)(?:px)?$/.exec(read(properties[name]).trim())
    if (match) lengths[name] = Number(match[1])
  }
  return lengths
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
    seriesIndex,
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
 * Value domain and ticks. Automatic: from `min(0, smallest)` to the first tick
 * at or above the largest value, so zero is always on the scale; no values, or
 * only zeros, give `[0, 1]`. Ticks use steps of 1, 2 or 5 times a power of
 * ten, about one per `tickPixels` of `length`, and are never fractional when
 * every value and the domain are integers.
 */
export function computeScale(
  extent: ChartExtent,
  fixedDomain: readonly [number, number] | undefined,
  length: number,
  tickPixels: number,
): ChartScale {
  const { min, max } = extent
  let { integers } = extent
  const intervals = Math.max(1, Math.floor(Math.max(0, length) / tickPixels))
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

/**
 * Indices of x ticks: every k-th point so that labels are at least
 * `minSpacing` apart, always including the first point.
 */
export function tickIndices(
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

export type ChartMove =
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
): ChartMove | undefined {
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
  slot: ChartSlot,
  move: ChartMove,
  seriesCount: number,
  pointCount: number,
): ChartSlot {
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

/** Summary sentence: kind, series names and the range of points. */
export function summaryText(
  kind: string,
  series: readonly LineChartSeries[],
  points: readonly LineChartPoint[],
): string {
  const names = series.map((entry) => entry.label).join(', ')
  const first = points[0]
  const last = points[points.length - 1]
  const range =
    points.length === 1 && first
      ? `1 point: ${first.label}.`
      : first && last
        ? `${String(points.length)} points from ${first.label} to ${last.label}.`
        : '0 points.'
  return `${kind}, ${String(series.length)} series: ${names}. ${range} Use the arrow keys to inspect values.`
}

/** English defaults that read the same in both charts. */
export const sharedChartMessages: Readonly<Omit<LineChartMessages, 'summary'>> =
  {
    noData: 'No data',
    cellName: (observation, valueText) =>
      `${observation.series.label}, ${pointText(observation.point)}: ${valueText}`,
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

/**
 * One chart's defaults over the shared ones. Annotate module-level calls as
 * pure: bundlers keep a top-level object spread, and with it this module, in
 * every app that imports anything from the package.
 */
export function extendSharedMessages<Own extends object>(
  own: Own,
): Omit<typeof sharedChartMessages, keyof Own> & Own {
  return { ...sharedChartMessages, ...own }
}
