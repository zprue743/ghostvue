import type { LineChartDirection } from './ghost-line-chart'

/** What the summary of a sparkline is made from. */
export interface GhostSparklineSummary {
  readonly label: string
  /** Positions in `values`, measured and missing. */
  readonly count: number
  readonly missing: number
  /** Formatted. `undefined` when nothing is measured. */
  readonly first: string | undefined
  readonly last: string | undefined
  readonly lowest: string | undefined
  readonly highest: string | undefined
  /** The last position has no value, so `last` is older than the end. */
  readonly endsMissing: boolean
}

/** Every text the sparkline composes. */
export interface GhostSparklineMessages {
  /**
   * The accessible name, such as "Platform closures: from 4 to 6, lowest 4,
   * highest 6, 1 of 4 values missing."
   */
  summary: (summary: GhostSparklineSummary) => string
}

/** Props for {@link GhostSparkline}. */
export interface GhostSparklineProps {
  /** What the trend shows. Starts the accessible name. */
  label: string
  /**
   * The values in order, evenly spaced. `null` and `undefined` are missing
   * values, which leave a gap in the line.
   */
  values: readonly (number | null | undefined)[]
  /**
   * Bottom and top of the drawing. When omitted, the smallest and largest
   * value, extended to include 0. Pass it to compare several sparklines.
   */
  valueDomain?: readonly [number, number] | undefined
  /**
   * Text for the values in the summary. When omitted, `Intl.NumberFormat`
   * with `locale`.
   */
  formatValue?: ((value: number) => string) | undefined
  /**
   * Locale of the default formatter.
   * When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /**
   * The first value is on the left, or on the right in `rtl`. When omitted,
   * read from the computed `direction` once after mount.
   */
  dir?: LineChartDirection | undefined
  /** Text overrides, merged over the English defaults. */
  messages?: Partial<GhostSparklineMessages> | undefined
}
