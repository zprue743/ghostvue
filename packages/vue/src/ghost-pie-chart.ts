import type { BarChartPattern } from './ghost-bar-chart'

/**
 * One part of the whole. Application records may extend this type; the chart
 * reads it by reference and never clones or changes it.
 */
export interface GhostPieChartSlice {
  readonly key: string
  readonly label: string
  /** `undefined` or `null` is missing: "No data". 0 is a value. */
  readonly value: number | null | undefined
  /** Overrides the fill pattern assigned by position. */
  readonly pattern?: BarChartPattern
}

/** `donut` is a ring with room for the total, `pie` a full circle. */
export type GhostPieChartShape = 'donut' | 'pie'

/** The sum of the measured slices. */
export interface GhostPieChartTotal {
  /** `undefined` when no slice is measured. */
  readonly value: number | undefined
  /** At least one slice has no value. */
  readonly incomplete: boolean
  /** Ready to show: "1,740", "1,740, incomplete" or "No data". */
  readonly text: string
}

/** Every text the chart composes. */
export interface GhostPieChartMessages {
  /** "No data" */
  noData: string
  /** Share cell when there is none to state. "No share" */
  noShare: string
  /** Header of the first column. "Part" */
  partColumn: string
  /** Header of the second column. "Value" */
  valueColumn: string
  /** Header of the third column. "Share" */
  shareColumn: string
  /** Name of the last row. "Total" */
  total: string
  /** "1,740, incomplete" */
  incompleteTotal: (valueText: string) => string
  /** "No data to chart" */
  empty: string
}

/** Props for {@link GhostPieChart}. */
export interface GhostPieChartProps {
  /** The title. Rendered as the table's caption. */
  label: string
  /** The parts, clockwise from the top, and top to bottom in the table. */
  slices: readonly GhostPieChartSlice[]
  /**
   * `donut` is a ring with room for the total, `pie` a full circle.
   * @default 'donut'
   */
  shape?: GhostPieChartShape
  /**
   * Text for the values and the total. When omitted, `Intl.NumberFormat` with
   * `locale`.
   */
  formatValue?: ((value: number) => string) | undefined
  /**
   * Locale of the default formatter and of the shares.
   * When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /** Text overrides, merged over the English defaults. */
  messages?: Partial<GhostPieChartMessages> | undefined
}

/** Slots of {@link GhostPieChart}. */
export interface GhostPieChartSlots {
  /**
   * Text inside the ring, by default the total. Hidden from assistive
   * technology, so it must not hold controls. Not used by the `pie` shape.
   */
  center?: (props: {
    /** The sum of the slices: `value`, `incomplete` and the ready `text`. */
    total: GhostPieChartTotal
  }) => unknown
  /** Replaces the text shown when there are no slices. */
  empty?: () => unknown
}
