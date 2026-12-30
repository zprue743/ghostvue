import type {
  LineChartDirection,
  LineChartFocusOptions,
  LineChartMarker,
  LineChartSeriesKey,
  LineChartSize,
} from './ghost-line-chart'

/*
 * Public GhostScatterChart contracts (docs/components/scatter-chart-spec.md).
 * The chart reads application records by reference, never clones or changes
 * them, and hands the same records back in events, callbacks and slot props.
 */

/** One record. Application records may extend this type. */
export interface GhostScatterChartPoint {
  /** Unique within its series. */
  readonly key: string
  /** Plain text that names the record. "GV-1041" */
  readonly label: string
  readonly x: number
  readonly y: number
  /** Third number. Drawn as area. */
  readonly size?: number | null | undefined
}

/** One group of points. Application records may extend this type. */
export interface GhostScatterChartSeries<
  TPoint extends GhostScatterChartPoint = GhostScatterChartPoint,
> {
  readonly key: string
  /** Plain text. Legend, row and cell names, and the table. */
  readonly label: string
  readonly points: readonly TPoint[]
  /** Overrides the marker assigned by series index. */
  readonly marker?: LineChartMarker
}

/** Identifies one point. */
export interface GhostScatterChartRef {
  readonly seriesKey: string
  readonly pointKey: string
}

/** One point with the records it comes from. */
export interface GhostScatterChartObservation<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> extends GhostScatterChartRef {
  readonly series: TSeries
  readonly point: TSeries['points'][number]
  /** Position in the full `series` list, also while others are hidden. */
  readonly seriesIndex: number
}

/** Emitted once per activation of an activatable point. */
export interface GhostScatterChartActivation<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> extends GhostScatterChartObservation<TSeries> {
  /** Where activation happened. Pass it to `focusPoint` to return there. */
  readonly origin: 'plot' | 'table'
}

/** One number as text, with its axis name. */
export interface GhostScatterChartMeasure {
  readonly axis: 'x' | 'y' | 'size'
  readonly label: string
  /** Formatted, or `messages.noData` for a missing size. */
  readonly text: string
}

/** Props of the `readout` slot. */
export interface GhostScatterChartReadoutSlotProps<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> extends GhostScatterChartObservation<TSeries> {
  /** x, y and, with `sizeLabel`, size. */
  readonly measures: readonly GhostScatterChartMeasure[]
  /** The marker shape drawn for this point's series. */
  readonly marker: LineChartMarker
  /** Other shown points with their center within 4 pixels. */
  readonly overlapping: number
}

/** Every text the chart composes. */
export interface GhostScatterChartMessages {
  /** "Platform, GV-1041: Lines changed 120, Hours to review 3, Comments 8" */
  cellName: (
    observation: GhostScatterChartObservation,
    measures: readonly GhostScatterChartMeasure[],
  ) => string
  /**
   * "Scatter chart, 1 series: Platform. 42 points. Lines changed from 4 to
   * 900. Hours to review from 1 to 52. Use the arrow keys to inspect points
   * from left to right." In RTL, "from right to left".
   */
  summary: (context: {
    readonly series: readonly GhostScatterChartSeries[]
    readonly pointCount: number
    /** Lowest and highest shown x and y. */
    readonly ranges: readonly (GhostScatterChartMeasure & {
      readonly toText: string
    })[]
    readonly dir: LineChartDirection
  }) => string
  /** Added to `summary` when any point is activatable. "Press Enter to open a value." */
  activateHint: string
  /** Announced when a point that is not activatable is activated. "Platform, GV-1041 cannot be opened." */
  notOpenable: (observation: GhostScatterChartObservation) => string
  /** Readout line when marks cover each other. "2 more points here" */
  overlapping: (count: number) => string
  /** Next to the legend with `sizeLabel`. "Size: Comments, largest 31" */
  sizeNote: (measure: GhostScatterChartMeasure) => string
  /** Missing size. "No data" */
  noData: string
  /** Table disclosure text while the table is closed. "Show exact values" */
  showTable: string
  /** Table disclosure text while the table is open. "Hide exact values" */
  hideTable: string
  /** Table caption. "Review time by change size, exact values" */
  tableCaption: (label: string) => string
  /** Header of the table column with the point labels. "Point" */
  pointColumn: string
  /** Visually hidden text after a table button's label. ", Platform" */
  tableButtonContext: (observation: GhostScatterChartObservation) => string
  /** Legend name, and header of the table column with the series. "Series" */
  legendLabel: string
  /** Default empty-state text. "No data to chart" */
  empty: string
  /** Added to the summary while series are hidden. "Hidden: Design." */
  hiddenSummary: (hidden: readonly GhostScatterChartSeries[]) => string
  /** Shown in the plot when only hidden series have points. "No series shown" */
  allHidden: string
}

/** Props for {@link GhostScatterChart}. */
export interface GhostScatterChartProps<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> {
  /** Accessible name of the grid and the base of the table caption. Use the visible chart title. */
  label: string
  /** Groups of points, in legend and table order. */
  series: readonly TSeries[]
  /** Title of the x axis. Also in cell names, the readout and the table header. */
  xLabel: string
  /** Title of the y axis. Also in cell names, the readout and the table header. */
  yLabel: string
  /** What `size` means. Without it sizes are ignored and all marks are equal. */
  sizeLabel?: string | undefined
  /**
   * Fixed x range. Automatic when omitted: it fits the shown points, with
   * round ends, and need not include 0. A point outside a fixed range is
   * drawn at the edge.
   */
  xDomain?: readonly [number, number] | undefined
  /** Fixed y range, with the rules of `xDomain`. */
  yDomain?: readonly [number, number] | undefined
  /** Text of an x value. Without a point for ticks and ranges. Defaults to `Intl.NumberFormat(locale)`. */
  formatX?:
    ((value: number, point?: TSeries['points'][number]) => string) | undefined
  /** Text of a y value, with the rules of `formatX`. */
  formatY?:
    ((value: number, point?: TSeries['points'][number]) => string) | undefined
  /** Text of a size, with the rules of `formatX`. */
  formatSize?:
    ((value: number, point?: TSeries['points'][number]) => string) | undefined
  /**
   * Which points can be activated. Called during render: keep it synchronous
   * and side-effect free.
   * @default false
   */
  activatable?:
    boolean | ((observation: GhostScatterChartObservation<TSeries>) => boolean)
  /**
   * The address of a value. In the values table it is then a link, with the
   * name of its button. Called for activatable values only, while the table is
   * rendered; `undefined` or an empty string keeps the button. A link emits no
   * `activate`, and is a Tab stop. The plot does not change.
   * @default undefined
   */
  getValueHref?:
    | ((
        observation: GhostScatterChartObservation<TSeries>,
      ) => string | undefined)
    | undefined
  /**
   * The point whose record the application is showing. Marks its cell and
   * table button with `aria-current="true"` and `data-opened`. An unknown
   * point is ignored.
   */
  openedPoint?: GhostScatterChartRef | undefined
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
  /** Overrides for labels and announcements, merged over the English defaults. */
  messages?: Partial<GhostScatterChartMessages> | undefined
}

/** Events emitted by {@link GhostScatterChart}. */
export interface GhostScatterChartEmits<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> {
  /**
   * Once per activation of an activatable point, after focus is on its cell or
   * table button.
   */
  activate: [activation: GhostScatterChartActivation<TSeries>]
  /** The disclosure button was pressed. The chart never opens or closes the table by itself. */
  'update:valuesTableOpen': [open: boolean]
  /** A legend button was pressed. Always a new array. */
  'update:hiddenSeries': [hidden: LineChartSeriesKey[]]
}

/** Slots of {@link GhostScatterChart}. */
export interface GhostScatterChartSlots<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> {
  /** Replaces the readout content. Must be non-interactive; the readout is `aria-hidden`. */
  readout?: (props: GhostScatterChartReadoutSlotProps<TSeries>) => unknown
  /** Replaces the empty-state content (`messages.empty` by default). */
  empty?: () => unknown
}

/** Template ref contract of {@link GhostScatterChart}. */
export interface GhostScatterChartExposed {
  /**
   * Focuses the point and makes it the plot's Tab stop. Resolves against the
   * data the chart has rendered: after changing props, call it after
   * `nextTick()`. `false`, with focus unchanged, when the point is not shown.
   */
  focusPoint: (
    ref: GhostScatterChartRef,
    options?: LineChartFocusOptions,
  ) => boolean
  /** Focuses the plot's current Tab stop. `false` when nothing is charted. */
  focusPlot: () => boolean
}
