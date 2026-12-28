import type {
  LineChartSeriesKey,
  LineChartPointKey,
  LineChartPoint,
  LineChartMarker,
  LineChartDash,
  LineChartSeries,
  LineChartReferenceLine,
  LineChartReferenceBand,
  LineChartReferencePoint,
  LineChartPointRef,
  LineChartObservation,
  LineChartMeasuredObservation,
  LineChartDirection,
  LineChartSize,
} from '@ghostvue/core/chart'

/*
 * Public GhostLineChart contracts (docs/components/line-chart-spec.md, "Types
 * (exact contracts)"). The chart reads application records by reference,
 * never clones or mutates them, and hands the same records back in payloads,
 * callbacks and slot props.
 */

/** One reference line and its formatted value. */
export interface LineChartReferenceLineText {
  readonly line: LineChartReferenceLine
  /** `formatValue(line.value)`, called without an observation, as for y ticks. */
  readonly valueText: string
}

/** One reference band and its formatted ends. */
export interface LineChartReferenceBandText {
  readonly band: LineChartReferenceBand
  /** `formatValue(band.from)`, called without an observation. */
  readonly fromText: string
  /** `formatValue(band.to)`, called without an observation. */
  readonly toText: string
}

/** One reference point and the record it marks. */
export interface LineChartReferencePointText {
  readonly mark: LineChartReferencePoint
  readonly point: LineChartPoint
}

/** Emitted once per activation of a measured, activatable value. */
export interface LineChartActivation<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> extends LineChartPointRef {
  readonly series: TSeries
  readonly point: TPoint
  /** The value the chart showed when the user activated it. Never missing. */
  readonly value: number
  /** Where activation happened. Pass it to `focusPoint` to return there. */
  readonly origin: 'plot' | 'table'
}

/** One row of the readout: every series at the inspected point. */
export interface LineChartReadoutRow<
  TSeries extends LineChartSeries = LineChartSeries,
> {
  readonly series: TSeries
  /** Position in the full `series` list, also while others are hidden. */
  readonly seriesIndex: number
  readonly value: number | undefined
  /** `formatValue` output, or `messages.noData` for a missing observation. */
  readonly text: string
  readonly marker: LineChartMarker
  readonly dash: LineChartDash
}

/** Props of the `readout` slot. */
export interface LineChartReadoutSlotProps<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  /** The point of the focused or pointer-inspected observation. */
  readonly point: TPoint
  /** In `series` order. */
  readonly rows: readonly LineChartReadoutRow<TSeries>[]
  /** The series of the focused or pointer-inspected observation. */
  readonly activeSeriesKey: LineChartSeriesKey
}

/**
 * Localizable text. Every member has an English default. This is the only
 * label override path: every string the chart renders or announces itself
 * comes from one of these members, from `formatValue`, or from application
 * labels. Members receive the base record types; they read `label` and
 * `description` only.
 */
export interface LineChartMessages {
  /** Missing observation text in cells, the readout and the table. "No data" */
  noData: string
  /**
   * Cell name. "Platform, Week 4, Jan 25 to Jan 31: 6"; without a point
   * description "Platform, Week 4: 6"; for a missing observation
   * "Platform, Week 3, Jan 18 to Jan 24: No data".
   */
  cellName: (observation: LineChartObservation, valueText: string) => string
  /**
   * Plot summary, rendered as visually hidden text before the grid and
   * referenced by `aria-describedby` on the grid. "Line chart, 2 series:
   * Platform, Design. 52 points from Week 1 to Week 52. Use the arrow keys to
   * inspect values."
   */
  summary: (context: {
    readonly series: readonly LineChartSeries[]
    readonly points: readonly LineChartPoint[]
  }) => string
  /** Appended to `summary` when any value is activatable. "Press Enter to open a value." */
  activateHint: string
  /** Announced when a missing observation is activated. "No data for Platform, Week 3. There is nothing to open." */
  noDataToOpen: (observation: LineChartObservation) => string
  /** Announced when a measured value that is not activatable is activated. "Platform, Week 4 cannot be opened." */
  notOpenable: (observation: LineChartObservation) => string
  /** Table disclosure text while the table is closed. "Show exact values" */
  showTable: string
  /** Table disclosure text while the table is open. "Hide exact values" */
  hideTable: string
  /** Table caption. "Weekly issue closures by team, exact values" */
  tableCaption: (label: string) => string
  /**
   * Text for the reference lines, in `referenceLines` order. Rendered once
   * after `summary` and once in the table caption, and only when at least
   * one reference line is kept. "Reference line: Capacity at 8."; with two
   * lines "Reference lines: Capacity at 8, Minimum at 2."
   */
  referenceLineSummary: (lines: readonly LineChartReferenceLineText[]) => string
  /**
   * Text for the reference bands, placed after the reference lines in the
   * summary and the caption. "Reference band: Normal from 2 to 6."; with two
   * bands "Reference bands: …, …."
   */
  referenceBandSummary: (bands: readonly LineChartReferenceBandText[]) => string
  /**
   * Text for the marked points, placed after the bands. "Marked point: Outage
   * at Week 4."; with two marks "Marked points: …, …."
   */
  referencePointSummary: (
    marks: readonly LineChartReferencePointText[],
  ) => string
  /** First column header when `xLabel` is not set. "Point" */
  pointColumn: string
  /**
   * Visually hidden text after a table button's value. ", Platform, Week 4".
   * The point description is not repeated; the row header carries it.
   */
  tableButtonContext: (observation: LineChartObservation) => string
  /** Legend name. "Series" */
  legendLabel: string
  /** Default empty-state text. "No data to chart" */
  empty: string
  /** Added to the summary while series are hidden. "Hidden: Design." */
  hiddenSummary: (hidden: readonly LineChartSeries[]) => string
  /** Shown in the plot when every series is hidden. "No series shown" */
  allHidden: string
}

/** Options for {@link LineChartExposed.focusPoint}. */
export interface LineChartFocusOptions {
  /**
   * `table` focuses the observation's button in the open values table.
   * When the table is closed, or the observation has no button there, focus
   * goes to the plot cell instead. @default 'plot'
   */
  readonly origin?: 'plot' | 'table'
}

/** Template ref contract of {@link GhostLineChart}. */
export interface LineChartExposed {
  /**
   * Focuses the observation and makes it the plot's Tab stop. Missing
   * observations can be focused. Resolves against the data the chart has
   * rendered: after changing props, call it after `nextTick()`. Works before
   * the first size measurement. `false`, with focus unchanged, when the
   * series or the point is not rendered.
   */
  focusPoint: (
    ref: LineChartPointRef,
    options?: LineChartFocusOptions,
  ) => boolean
  /** Focuses the plot's current Tab stop. `false` when nothing is charted. */
  focusPlot: () => boolean
}

/** Props for {@link GhostLineChart}. */
export interface GhostLineChartProps<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  /** Accessible name of the grid and the base of the table caption. Use the visible chart title. */
  label: string
  /** Ordered x positions shared by every series. */
  points: readonly TPoint[]
  /** App-owned series. Order is legend, Up/Down, readout and table column order. */
  series: readonly TSeries[]
  /** Visible x-axis title and the table's first column header (`messages.pointColumn` when unset). */
  xLabel?: string | undefined
  /** Visible y-axis title. Not part of cell names; put units in `formatValue`. */
  yLabel?: string | undefined
  /**
   * Fixed y range. Automatic when omitted: from `min(0, smallest value)` to a
   * rounded top tick above the largest value, so zero is always on the scale.
   * The automatic range also covers every reference line.
   */
  yDomain?: readonly [number, number] | undefined
  /**
   * Where a point sits on the x axis, for points at irregular dates:
   * `(point) => point.date.getTime()`. Any unit works. The numbers must be
   * finite and grow from each point to the next; otherwise the points are
   * evenly spaced, as they are without it. Ticks stay the points' labels.
   */
  pointPosition?: ((point: TPoint) => number) | undefined
  /**
   * How a line goes from one measured point to the next. `step` holds each
   * value until the next point and then jumps, as a price or a quota does.
   */
  curve?: 'linear' | 'step' | undefined
  /**
   * Fills between each line and zero. Areas of several series overlap; they
   * do not add up. Not drawn when a fixed `yDomain` leaves zero out.
   */
  area?: boolean | undefined
  /**
   * Horizontal lines at y values, such as a limit, in array order. Drawn
   * behind the series and named in the summary and the table caption only;
   * they are not data. A line outside a fixed `yDomain` is not drawn.
   * @default []
   */
  referenceLines?: readonly LineChartReferenceLine[]
  /**
   * Horizontal bands between two y values, such as a normal range. Drawn
   * behind the reference lines and named in the same places. A fixed `yDomain`
   * cuts a band to the part inside it.
   * @default []
   */
  referenceBands?: readonly LineChartReferenceBand[]
  /**
   * Vertical lines at points, such as an incident, by point key. Drawn behind
   * the series and named in the summary and the table caption only.
   * @default []
   */
  referencePoints?: readonly LineChartReferencePoint[]
  /**
   * Text for cells, readout, table, y ticks and reference lines.
   * `observation` is `undefined` for ticks and reference lines. Defaults to
   * `Intl.NumberFormat(locale)`.
   */
  formatValue?:
    | ((
        value: number,
        observation?: LineChartMeasuredObservation<TSeries, TPoint>,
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
  dir?: LineChartDirection | undefined
  /**
   * Which measured values can be activated. Missing observations never are.
   * Called during render: keep it synchronous and side-effect free.
   * @default false
   */
  activatable?:
    | boolean
    | ((observation: LineChartMeasuredObservation<TSeries, TPoint>) => boolean)
  /**
   * The address of a value. In the values table it is then a link, with the
   * name of its button. Called for activatable values only, while the table is
   * rendered; `undefined` or an empty string keeps the button. A link emits no
   * `activate`, and is a Tab stop. The plot does not change.
   * @default undefined
   */
  getValueHref?:
    | ((
        observation: LineChartMeasuredObservation<TSeries, TPoint>,
      ) => string | undefined)
    | undefined
  /**
   * The observation whose records the application is showing. Marks its cell
   * and table button with `aria-current="true"` and `data-opened`. Unknown
   * refs are ignored.
   */
  openedPoint?: LineChartPointRef | undefined
  /**
   * `auto` draws series labels at the line ends when the plot is at least
   * `narrowBelow` wide.
   * @default 'auto'
   */
  directLabels?: 'auto' | 'always' | 'never'
  /**
   * CSS pixels. Below this plot width the root has `data-layout="narrow"` and
   * `auto` hides direct labels.
   * @default 480
   */
  narrowBelow?: number
  /**
   * `toggle` renders a disclosure button for the values table; `visible`
   * always renders the table and no button. `none` renders neither, only for a
   * page that shows the same values in its own table.
   * @default 'toggle'
   */
  valuesTable?: 'toggle' | 'visible' | 'none'
  /**
   * Open state of the values table in `toggle` mode (`v-model:valuesTableOpen`).
   * Omit for uncontrolled. Ignored in the other modes.
   * @default undefined
   */
  valuesTableOpen?: boolean | undefined
  /**
   * Whether the values table starts open when `valuesTableOpen` is not bound.
   * Read once, and only in `toggle` mode.
   * @default false
   */
  defaultValuesTableOpen?: boolean
  /**
   * Layout size for server rendering and the first client render, before the
   * plot is measured.
   * @default { width: 640, height: 320 }
   */
  initialSize?: LineChartSize
  /**
   * Turns the legend into a toolbar with a toggle button for each series.
   * @default false
   */
  interactiveLegend?: boolean
  /**
   * Keys of the series that are not shown (`v-model:hiddenSeries`). A hidden
   * series leaves everything but the legend. Unknown keys are kept and ignored.
   */
  hiddenSeries?: readonly LineChartSeriesKey[] | undefined
  /**
   * Hidden series to start with when `hiddenSeries` is not bound.
   * @default []
   */
  defaultHiddenSeries?: readonly LineChartSeriesKey[]
  /**
   * The point inspected in another chart. Shows its guide and readout here, and
   * moves no focus. Set it from the other chart's `inspect`.
   */
  linkedPoint?: LineChartPointKey | undefined
  /** Overrides for labels and announcements, merged over the English defaults. */
  messages?: Partial<LineChartMessages> | undefined
}

/** Events emitted by {@link GhostLineChart}. */
export interface GhostLineChartEmits<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  /**
   * Once per activation of a measured, activatable observation, after focus
   * is on the activated cell or table button.
   */
  activate: [activation: LineChartActivation<TSeries, TPoint>]
  /** The disclosure button was pressed. The chart never opens or closes the table by itself. */
  'update:valuesTableOpen': [open: boolean]
  /** A legend button was pressed. Always a new array. */
  'update:hiddenSeries': [hidden: LineChartSeriesKey[]]
  /**
   * The user inspected another observation in this chart by pointer or focus, or
   * stopped (`undefined`). Never emitted for `linkedPoint`.
   */
  inspect: [ref: LineChartPointRef | undefined]
}

/** Slots of {@link GhostLineChart}. */
export interface GhostLineChartSlots<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  /** Replaces the readout content. Must be non-interactive; the readout is `aria-hidden`. */
  readout?: (props: LineChartReadoutSlotProps<TSeries, TPoint>) => unknown
  /** Replaces the empty-state content (`messages.empty` by default). */
  empty?: () => unknown
}

export type {
  LineChartSeriesKey,
  LineChartPointKey,
  LineChartPoint,
  LineChartValue,
  LineChartMarker,
  LineChartDash,
  LineChartSeries,
  LineChartReferenceLine,
  LineChartReferenceBand,
  LineChartReferencePoint,
  LineChartPointRef,
  LineChartObservation,
  LineChartMeasuredObservation,
  LineChartDirection,
  LineChartSize,
} from '@ghostvue/core/chart'
