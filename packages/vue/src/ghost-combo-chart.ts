import type {
  BarChartActivation,
  BarChartMeasuredObservation,
  BarChartMessages,
  BarChartObservation,
  BarChartPattern,
  BarChartPoint,
  BarChartPointKey,
  BarChartPointRef,
  BarChartSeries,
  BarChartSeriesKey,
  BarChartTotal,
} from './ghost-bar-chart'
import type {
  LineChartActivation,
  LineChartDash,
  LineChartDirection,
  LineChartExposed,
  LineChartMarker,
  LineChartMeasuredObservation,
  LineChartObservation,
  LineChartSeries,
  LineChartSize,
} from './ghost-line-chart'

/*
 * Public GhostComboChart contracts (docs/components/combo-chart-spec.md). Series,
 * points and values are the types of the bar and line charts, so records made for
 * those fit here without casts.
 */

/** The list that a series is from. */
export type GhostComboChartKind = 'bar' | 'line'

/** `kind` tells which list the series is from, and narrows `series`. */
export type GhostComboChartObservation<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> =
  | ({ readonly kind: 'bar' } & BarChartObservation<TBar, TPoint>)
  | ({ readonly kind: 'line' } & LineChartObservation<TLine, TPoint>)

/** An observation with a value. Passed to `activatable` and `formatValue`. */
export type GhostComboChartMeasuredObservation<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> =
  | ({ readonly kind: 'bar' } & BarChartMeasuredObservation<TBar, TPoint>)
  | ({ readonly kind: 'line' } & LineChartMeasuredObservation<TLine, TPoint>)

/** Emitted once per activation: keys, records, `value` and `origin`. */
export type GhostComboChartActivation<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> =
  | ({ readonly kind: 'bar' } & BarChartActivation<TBar, TPoint>)
  | ({ readonly kind: 'line' } & LineChartActivation<TLine, TPoint>)

/** One value axis. */
export interface GhostComboChartAxis<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /** Visible axis title. With two axes both need one; `''` leaves it out on purpose. */
  readonly label?: string
  /** Fixed range. Must include 0. */
  readonly domain?: readonly [number, number]
  /**
   * Text for the values and ticks of this axis, with their unit. Without an
   * observation for ticks and totals. Default: `Intl.NumberFormat(locale)`.
   */
  readonly formatValue?: (
    value: number,
    observation?: GhostComboChartMeasuredObservation<TBar, TLine, TPoint>,
  ) => string
}

interface ComboChartReadoutRowBase {
  /** Position in `bars` and then `lines`, also while others are hidden. */
  readonly seriesIndex: number
  readonly value: number | undefined
  /** Formatted by the value's axis, or `messages.noData`. */
  readonly text: string
}

/** One row of the readout. `kind` narrows `series` and the cues. */
export type GhostComboChartReadoutRow<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
> =
  | (ComboChartReadoutRowBase & {
      readonly kind: 'bar'
      readonly series: TBar
      readonly pattern: BarChartPattern
    })
  | (ComboChartReadoutRowBase & {
      readonly kind: 'line'
      readonly series: TLine
      readonly marker: LineChartMarker
      readonly dash: LineChartDash
    })

/** Props of the `readout` slot. */
export interface GhostComboChartReadoutSlotProps<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /** The inspected point's record from `points`. */
  readonly point: TPoint
  /** The bars and then the lines, in the order of their lists. */
  readonly rows: readonly GhostComboChartReadoutRow<TBar, TLine>[]
  /** Of the bars. `undefined` when totals are not shown. */
  readonly total: BarChartTotal | undefined
  /** The series of the focused or pointer-inspected value. */
  readonly activeSeriesKey: BarChartSeriesKey
}

/** Every text the chart composes. Each has an English default. */
export interface GhostComboChartMessages extends Pick<
  BarChartMessages,
  | 'noData'
  | 'activateHint'
  | 'showTable'
  | 'hideTable'
  | 'tableCaption'
  | 'pointColumn'
  | 'total'
  | 'incompleteTotal'
  | 'legendLabel'
  | 'allHidden'
  | 'empty'
> {
  /** "Deployments, Week 4: 12". The total is of the bars; `undefined` for a line. */
  cellName: (
    observation: GhostComboChartObservation,
    valueText: string,
    total: BarChartTotal | undefined,
  ) => string
  /**
   * "Combined chart. 1 bar series: Deployments. 1 line series: Error rate. 12
   * points from Week 1 to Week 12. Use the arrow keys to inspect values."
   */
  summary: (context: {
    readonly bars: readonly BarChartSeries[]
    readonly lines: readonly LineChartSeries[]
    readonly points: readonly BarChartPoint[]
  }) => string
  /** Announced when a missing value is activated. "No data for Error rate, Week 3. There is nothing to open." */
  noDataToOpen: (observation: GhostComboChartObservation) => string
  /** Announced when a value that is not activatable is activated. "Error rate, Week 4 cannot be opened." */
  notOpenable: (observation: GhostComboChartObservation) => string
  /** Visually hidden text after a table button's value. ", Error rate, Week 4" */
  tableButtonContext: (observation: GhostComboChartObservation) => string
  /** Legend text when the lines have their own axis. "Error rate (Errors per 1,000 requests)" */
  legendItem: (seriesLabel: string, axisLabel: string) => string
  /** Added to the summary while series are hidden. "Hidden: Error rate." */
  hiddenSummary: (
    hidden: readonly (BarChartSeries | LineChartSeries)[],
  ) => string
}

/** Props for {@link GhostComboChart}. */
export interface GhostComboChartProps<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /** Accessible name of the grid and the base of the table caption. Use the visible chart title. */
  label: string
  /** Ordered columns, evenly spaced and shared by every series. */
  points: readonly TPoint[]
  /** Series drawn as columns, in stacking, legend and table order. */
  bars: readonly TBar[]
  /** Series drawn as lines over the columns. Keys are unique across `bars` and `lines`. */
  lines: readonly TLine[]
  /**
   * `stacked` draws one column for each point, and `grouped` one for each bar
   * series side by side.
   * @default 'stacked'
   */
  barLayout?: 'stacked' | 'grouped'
  /**
   * Axis at the start side. For the bars, and for the lines too unless
   * `lineAxis` is given.
   * @default {}
   */
  valueAxis?: GhostComboChartAxis<TBar, TLine, TPoint>
  /** Giving it, also as `{}`, puts the lines on their own axis at the end side. */
  lineAxis?: GhostComboChartAxis<TBar, TLine, TPoint> | undefined
  /**
   * Shows the total of the bars at each point in their cell names, the readout
   * and the table. No effect with one bar series. On by default, except in the
   * `grouped` layout.
   */
  totals?: boolean | undefined
  /** Visible title of the point axis and the table's first column header (`messages.pointColumn` when unset). */
  pointLabel?: string | undefined
  /**
   * Locale of the default formatters. A fixed default keeps server and client text equal.
   * When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /**
   * Plot and arrow direction. When omitted, read from the root's computed
   * `direction` in the browser; server markup is LTR.
   */
  dir?: LineChartDirection | undefined
  /**
   * Which measured values can be activated. Missing values never are. Called
   * during render: keep it synchronous and side-effect free.
   * @default false
   */
  activatable?:
    | boolean
    | ((
        observation: GhostComboChartMeasuredObservation<TBar, TLine, TPoint>,
      ) => boolean)
  /**
   * The address of a value. In the values table it is then a link, with the
   * name of its button. Called for activatable values only, while the table is
   * rendered; `undefined` or an empty string keeps the button. A link emits no
   * `activate`, and is a Tab stop. The plot does not change.
   * @default undefined
   */
  getValueHref?:
    | ((
        observation: GhostComboChartMeasuredObservation<TBar, TLine, TPoint>,
      ) => string | undefined)
    | undefined
  /**
   * The value whose records the application is showing. Marks its cell and
   * table button with `aria-current="true"` and `data-opened`. Unknown refs
   * are ignored.
   */
  openedPoint?: BarChartPointRef | undefined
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
  messages?: Partial<GhostComboChartMessages> | undefined
}

/** Events emitted by {@link GhostComboChart}. */
export interface GhostComboChartEmits<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /**
   * Once per activation of a measured, activatable value, after focus is on
   * the activated cell or table button.
   */
  activate: [activation: GhostComboChartActivation<TBar, TLine, TPoint>]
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

/** Slots of {@link GhostComboChart}. */
export interface GhostComboChartSlots<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /** Replaces the readout content. Must be non-interactive; the readout is `aria-hidden`. */
  readout?: (
    props: GhostComboChartReadoutSlotProps<TBar, TLine, TPoint>,
  ) => unknown
  /** Replaces the empty-state content (`messages.empty` by default). */
  empty?: () => unknown
}

/** Template ref contract of {@link GhostComboChart}: `focusPoint` and `focusPlot`. */
export type GhostComboChartExposed = LineChartExposed
