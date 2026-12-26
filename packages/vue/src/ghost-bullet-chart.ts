import type { BarChartPattern } from './ghost-bar-chart'

/** One part of the amount. */
export interface GhostBulletChartSegment {
  readonly key: string
  readonly label: string
  /** `undefined` or `null` is missing: "No data". 0 is a value. */
  readonly value: number | null | undefined
  /** Overrides the fill pattern assigned by position. */
  readonly pattern?: BarChartPattern
}

/** What the amount is compared with. */
export interface GhostBulletChartTarget {
  readonly value: number
  /** Such as "Goal". */
  readonly label: string
}

/** One shaded area behind the bar. */
export interface GhostBulletChartRange {
  /** Upper end. The range starts where the one before it ends, or at 0. */
  readonly to: number
  /** Such as "Good". */
  readonly label: string
}

/** Every text the chart composes. */
export interface GhostBulletChartMessages {
  /** "No data" */
  noData: string
  /** Header of the first column. "Part" */
  partColumn: string
  /** Header of the second column. "Value" */
  valueColumn: string
  /** Row name of the sum, shown with two or more segments. "Total" */
  total: string
  /** "27, incomplete" */
  incompleteTotal: (valueText: string) => string
  /** Row name of the comparison. "Compared with Goal" */
  comparison: (target: GhostBulletChartTarget) => string
  /** "13 remaining" */
  remaining: (valueText: string) => string
  /** "3 over" */
  over: (valueText: string) => string
  /** "Reached" */
  reached: string
  /** Value text of a range's row. "30 to 40", or "30 to 40, total is here" */
  rangeText: (from: string, to: string, holdsTotal: boolean) => string
  /** Total text when the bar is cut off. "55, beyond the scale of 50" */
  beyondScale: (valueText: string, maxText: string) => string
  /** "No data to chart" */
  empty: string
}

/** Props for {@link GhostBulletChart}. */
export interface GhostBulletChartProps {
  /** The title. Rendered as the table's caption. */
  label: string
  /**
   * The parts, from the start of the bar. One segment gives a plain bullet
   * chart.
   */
  segments: readonly GhostBulletChartSegment[]
  /** A mark across the bar, and a row that compares the total with it. */
  target?: GhostBulletChartTarget | undefined
  /**
   * Shaded areas behind the bar, each up to its `to`. Ascending, three at most.
   * @default []
   */
  ranges?: readonly GhostBulletChartRange[]
  /**
   * End of the scale, which starts at 0. It is not a limit and has no row: pass
   * a capacity as `target`. When omitted, the largest of the total, the target
   * and the last range, rounded up.
   */
  max?: number | undefined
  /**
   * `hidden` hides the table from view and keeps it for assistive technology.
   * Only for an app that shows the same numbers itself.
   * @default 'visible'
   */
  details?: 'visible' | 'hidden'
  /**
   * Text for every number. When omitted, `Intl.NumberFormat` with `locale`.
   */
  formatValue?: ((value: number) => string) | undefined
  /**
   * Locale of the default formatter.
   * When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /** Text overrides, merged over the English defaults. */
  messages?: Partial<GhostBulletChartMessages> | undefined
}

/** Slots of {@link GhostBulletChart}. */
export interface GhostBulletChartSlots {
  /** Replaces the text shown when there are no segments. */
  empty?: () => unknown
}
