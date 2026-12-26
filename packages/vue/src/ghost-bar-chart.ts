import type {
  LineChartActivation,
  LineChartDirection,
  LineChartExposed,
  LineChartFocusOptions,
  LineChartMeasuredObservation,
  LineChartObservation,
  LineChartPoint,
  LineChartPointKey,
  LineChartPointRef,
  LineChartReferenceBand,
  LineChartReferenceBandText,
  LineChartReferenceLine,
  LineChartReferenceLineText,
  LineChartSeriesKey,
  LineChartSize,
  LineChartValue,
} from './ghost-line-chart'

/*
 * Public GhostBarChart contracts (docs/components/bar-chart-spec.md, "Types
 * (exact contracts)"). Points, values and references are the line chart's own
 * types, so one dataset fits both charts without casts.
 */

/** Stable series identity supplied by the application. Never an array index. */
export type BarChartSeriesKey = LineChartSeriesKey

/** Stable point identity supplied by the application. Never an array index. */
export type BarChartPointKey = LineChartPointKey

/** One column or row: `key`, `label` and an optional `description`. */
export type BarChartPoint = LineChartPoint

/** One measured value of a series. A value of 0 is a measurement. */
export type BarChartValue = LineChartValue

/** Identifies one slot: a series at a point. */
export type BarChartPointRef = LineChartPointRef

/**
 * A line across the bars at one value, such as a target. It is not data: it is
 * named in the summary and the table caption only.
 */
export type BarChartReferenceLine = LineChartReferenceLine

/** One reference line and its formatted value. */
export type BarChartReferenceLineText = LineChartReferenceLineText

/** A band between two values, such as a normal range. Not data either. */
export type BarChartReferenceBand = LineChartReferenceBand

/** One reference band and its formatted ends. */
export type BarChartReferenceBandText = LineChartReferenceBandText

/** Plot and arrow-key direction. */
export type BarChartDirection = LineChartDirection

/** Layout size before the plot is measured. */
export type BarChartSize = LineChartSize

/** Options for `focusPoint`. */
export type BarChartFocusOptions = LineChartFocusOptions

/** Template ref contract of {@link GhostBarChart}: `focusPoint` and `focusPlot`. */
export type BarChartExposed = LineChartExposed

/** `vertical` draws columns; `horizontal` draws rows. */
export type BarChartOrientation = 'vertical' | 'horizontal'

/**
 * `stacked` draws one bar for each point, `grouped` one for each series side by
 * side, and `percent` one full bar of shares.
 */
export type BarChartLayout = 'stacked' | 'grouped' | 'percent'

/** Fill pattern of a series. Drawn in the series' own color. */
export type BarChartPattern =
  'solid' | 'diagonal' | 'dots' | 'crosshatch' | 'reverse-diagonal' | 'stripes'

/**
 * One app-owned series. Application records may extend this type; the chart
 * reads it by reference and never clones or mutates it.
 */
export interface BarChartSeries {
  readonly key: BarChartSeriesKey
  /** Plain text. Legend, readout, table column header and cell names. */
  readonly label: string
  /**
   * Sparse measurements, in any order. A point with no entry here is missing
   * for this series: "No data", and an incomplete total.
   */
  readonly values: readonly BarChartValue[]
  /** Overrides the fill pattern assigned by series index. */
  readonly pattern?: BarChartPattern
}

/** One slot, measured or missing. */
export type BarChartObservation<
  TSeries extends BarChartSeries = BarChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> = LineChartObservation<TSeries, TPoint>

/** A slot that has a value. Passed to `activatable` and `formatValue`. */
export type BarChartMeasuredObservation<
  TSeries extends BarChartSeries = BarChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> = LineChartMeasuredObservation<TSeries, TPoint>

/** Emitted once per activation of a measured, activatable value. */
export type BarChartActivation<
  TSeries extends BarChartSeries = BarChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> = LineChartActivation<TSeries, TPoint>

/** The sum of the measured values at one point. */
export interface BarChartTotal {
  /** `undefined` when no series is measured at the point. */
  readonly value: number | undefined
  /** At least one series has no value at the point. */
  readonly incomplete: boolean
  /** Ready to show: "18", "12, incomplete" or "No data". */
  readonly text: string
}

/** One row of the readout: every series at the inspected point. */
export interface BarChartReadoutRow<
  TSeries extends BarChartSeries = BarChartSeries,
> {
  readonly series: TSeries
  /** Position in the full `series` list, also while others are hidden. */
  readonly seriesIndex: number
  readonly value: number | undefined
  /**
   * `formatValue` output, or `messages.noData` for a missing value. In the
   * `percent` layout with the share: "6 (33%)".
   */
  readonly text: string
  /** 0 to 1 in the `percent` layout. `undefined` otherwise, or without a share. */
  readonly share: number | undefined
  readonly pattern: BarChartPattern
}

/** Props of the `readout` slot. */
export interface BarChartReadoutSlotProps<
  TSeries extends BarChartSeries = BarChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /** The category of the focused or pointer-inspected value. */
  readonly point: TPoint
  /** In `series` order. */
  readonly rows: readonly BarChartReadoutRow<TSeries>[]
  /** `undefined` when totals are not shown. */
  readonly total: BarChartTotal | undefined
  /** The series of the focused or pointer-inspected value. */
  readonly activeSeriesKey: BarChartSeriesKey
}

/**
 * Localizable text. Every member has an English default. Every string the
 * chart renders or announces itself comes from one of these members, from
 * `formatValue`, or from application labels.
 */
export interface BarChartMessages {
  /** Missing value text in cells, the readout and the table. "No data" */
  noData: string
  /**
   * Cell name. "High, Scan 4, Dec 18: 6, total 18"; without a shown total
   * "High, Scan 4, Dec 18: 6"; for a missing value "High, Scan 3: No data,
   * total 12, incomplete".
   */
  cellName: (
    observation: BarChartObservation,
    valueText: string,
    total: BarChartTotal | undefined,
  ) => string
  /**
   * Plot summary, rendered as visually hidden text and referenced by
   * `aria-describedby` on the grid. "Stacked bar chart, 3 series: Critical,
   * High, Medium. 8 points from Scan 1 to Scan 8. Use the arrow keys to
   * inspect values." It starts with "Grouped bar chart" or "Percent bar chart"
   * in those layouts, and with "Bar chart" for one series.
   */
  summary: (context: {
    readonly series: readonly BarChartSeries[]
    readonly points: readonly BarChartPoint[]
    /** Always set by the chart. */
    readonly layout?: BarChartLayout
  }) => string
  /** Appended to `summary` when any value is activatable. "Press Enter to open a value." */
  activateHint: string
  /** Announced when a missing value is activated. "No data for High, Scan 3. There is nothing to open." */
  noDataToOpen: (observation: BarChartObservation) => string
  /** Announced when a value that is not activatable is activated. "High, Scan 4 cannot be opened." */
  notOpenable: (observation: BarChartObservation) => string
  /** Table disclosure text while the table is closed. "Show exact values" */
  showTable: string
  /** Table disclosure text while the table is open. "Hide exact values" */
  hideTable: string
  /** Table caption. "Findings by status, exact values" */
  tableCaption: (label: string) => string
  /**
   * Text for the reference lines, in the summary and the table caption.
   * "Reference line: Target at 10."
   */
  referenceLineSummary: (lines: readonly BarChartReferenceLineText[]) => string
  /** The same for the reference bands. "Reference band: Normal from 2 to 6." */
  referenceBandSummary: (bands: readonly BarChartReferenceBandText[]) => string
  /** First column header when `pointLabel` is not set. "Point" */
  pointColumn: string
  /** Visually hidden text after a table button's value. ", High, Scan 4" */
  tableButtonContext: (observation: BarChartObservation) => string
  /** Total row in the readout and total column in the table. "Total" */
  total: string
  /** Total text when a series is missing at the point. "12, incomplete" */
  incompleteTotal: (valueText: string) => string
  /** Value text in the `percent` layout. "6 (33%)" */
  valueWithShare: (valueText: string, shareText: string) => string
  /** Value text in `percent` when the point has no shares. "0, no share" */
  valueWithoutShare: (valueText: string) => string
  /** Legend name. "Series" */
  legendLabel: string
  /** Default empty-state text. "No data to chart" */
  empty: string
  /** Added to the summary while series are hidden. "Hidden: Design." */
  hiddenSummary: (hidden: readonly BarChartSeries[]) => string
  /** Shown in the plot when every series is hidden. "No series shown" */
  allHidden: string
}

/** Props for {@link GhostBarChart}. */
export interface GhostBarChartProps<
  TSeries extends BarChartSeries = BarChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /** Accessible name of the grid and the base of the table caption. Use the visible chart title. */
  label: string
  /** Ordered columns (start to end) or rows (top to bottom), shared by every series. */
  points: readonly TPoint[]
  /**
   * App-owned series. Order is stack, legend, readout and table column order:
   * the first series is at the top of a column or the start of a row.
   */
  series: readonly TSeries[]
  /**
   * `vertical` draws columns; `horizontal` draws rows.
   * @default 'vertical'
   */
  orientation?: BarChartOrientation
  /**
   * `stacked` draws one bar for each point, `grouped` one for each series side
   * by side, and `percent` one full bar of each series' share. The arrow keys
   * are the same in all of them.
   * @default 'stacked'
   */
  layout?: BarChartLayout
  /** Visible title of the point axis and the table's first column header (`messages.pointColumn` when unset). */
  pointLabel?: string | undefined
  /** Visible title of the value axis. Not part of cell names; put units in `formatValue`. */
  valueLabel?: string | undefined
  /**
   * Fixed value range, such as `[0, 100]`, or one range shared by two charts.
   * Must include 0. Automatic when omitted, and ignored in the `percent` layout.
   */
  valueDomain?: readonly [number, number] | undefined
  /**
   * Shows the total at each point in cell names, the readout and the table.
   * No effect with one series. Turn it off when a sum has no meaning. On by
   * default, except in the `grouped` layout.
   */
  totals?: boolean | undefined
  /**
   * Prints the value past the end of each bar, or the total of a stack. All
   * of them are left out when one would touch a bar or another label, or leave
   * the plot. No effect in the `percent` layout. The names, the readout and
   * the table state the values either way.
   * @default false
   */
  valueLabels?: boolean
  /**
   * Lines across the bars, such as a target. Drawn over the bars, and named in
   * the summary and the table caption. The automatic range covers them. Shares
   * from 0 to 1 in the `percent` layout.
   * @default []
   */
  referenceLines?: readonly BarChartReferenceLine[]
  /**
   * Bands between two values, such as a normal range. Drawn behind the bars and
   * named in the same places. A fixed range cuts a band to the part inside it.
   * @default []
   */
  referenceBands?: readonly BarChartReferenceBand[]
  /**
   * Text for cells, readout, table, totals and value ticks. `observation` is
   * `undefined` for totals and ticks. Defaults to `Intl.NumberFormat(locale)`.
   */
  formatValue?:
    | ((
        value: number,
        observation?: BarChartMeasuredObservation<TSeries, TPoint>,
      ) => string)
    | undefined
  /**
   * Locale of the default formatter. A fixed default keeps server and client text equal.
   * When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /**
   * Plot and arrow direction. When omitted, read from the root's computed
   * `direction` in the browser; server markup is LTR.
   */
  dir?: BarChartDirection | undefined
  /**
   * Which measured values can be activated. Missing values never are. Called
   * during render: keep it synchronous and side-effect free.
   * @default false
   */
  activatable?:
    | boolean
    | ((observation: BarChartMeasuredObservation<TSeries, TPoint>) => boolean)
  /**
   * The value whose records the application is showing. Marks its cell and
   * table button with `aria-current="true"` and `data-opened`. Unknown refs
   * are ignored.
   */
  openedPoint?: BarChartPointRef | undefined
  /**
   * `toggle` renders a disclosure button for the values table; `visible`
   * always renders the table and no button.
   * @default 'toggle'
   */
  valuesTable?: 'toggle' | 'visible'
  /**
   * Open state of the values table in `toggle` mode (`v-model:valuesTableOpen`).
   * Omit for uncontrolled, starting closed. Ignored in `visible` mode.
   * @default undefined
   */
  valuesTableOpen?: boolean | undefined
  /**
   * Layout size for server rendering and the first client render, before the
   * plot is measured.
   * @default { width: 640, height: 320 }
   */
  initialSize?: BarChartSize
  /**
   * Turns the legend into a toolbar with a toggle button for each series.
   * @default false
   */
  interactiveLegend?: boolean
  /**
   * Keys of the series that are not shown (`v-model:hiddenSeries`). A hidden
   * series leaves everything but the legend. Unknown keys are kept and ignored.
   */
  hiddenSeries?: readonly BarChartSeriesKey[] | undefined
  /**
   * Hidden series to start with when `hiddenSeries` is not bound.
   * @default []
   */
  defaultHiddenSeries?: readonly BarChartSeriesKey[]
  /**
   * The point inspected in another chart. Shows its guide and readout here, and
   * moves no focus. Set it from the other chart's `inspect`.
   */
  linkedPoint?: BarChartPointKey | undefined
  /** Overrides for labels and announcements, merged over the English defaults. */
  messages?: Partial<BarChartMessages> | undefined
}

/** Events emitted by {@link GhostBarChart}. */
export interface GhostBarChartEmits<
  TSeries extends BarChartSeries = BarChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /**
   * Once per activation of a measured, activatable value, after focus is on
   * the activated cell or table button.
   */
  activate: [activation: BarChartActivation<TSeries, TPoint>]
  /** The disclosure button was pressed. The chart never opens or closes the table by itself. */
  'update:valuesTableOpen': [open: boolean]
  /** A legend button was pressed. Always a new array. */
  'update:hiddenSeries': [hidden: BarChartSeriesKey[]]
  /**
   * The user inspected another observation in this chart by pointer or focus, or
   * stopped (`undefined`). Never emitted for `linkedPoint`.
   */
  inspect: [ref: BarChartPointRef | undefined]
}

/** Slots of {@link GhostBarChart}. */
export interface GhostBarChartSlots<
  TSeries extends BarChartSeries = BarChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /** Replaces the readout content. Must be non-interactive; the readout is `aria-hidden`. */
  readout?: (props: BarChartReadoutSlotProps<TSeries, TPoint>) => unknown
  /** Replaces the empty-state content (`messages.empty` by default). */
  empty?: () => unknown
}
