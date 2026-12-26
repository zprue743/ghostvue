import type {
  LineChartActivation,
  LineChartDirection,
  LineChartMeasuredObservation,
  LineChartMessages,
  LineChartObservation,
  LineChartPoint,
  LineChartPointRef,
  LineChartSeries,
} from './ghost-line-chart'

/*
 * Public GhostHeatmap contracts (docs/components/heatmap-spec.md). The records
 * are the line chart's: `points` are the columns and `series` the rows. They are
 * read by reference, never cloned or changed.
 */

/** One shade and the numbers it stands for. */
export interface GhostHeatmapLevel {
  /** 0 for the lowest. */
  readonly index: number
  /** Included. `undefined` when the first level is open below. */
  readonly from: number | undefined
  /** `undefined` when the last level is open above. */
  readonly to: number | undefined
  /** The last level of a scale with an end includes it. */
  readonly includesTo: boolean
}

/**
 * Localizable text. Every member has an English default. Members receive the
 * base record types; they read `label` and `description` only.
 */
export interface GhostHeatmapMessages extends Pick<
  LineChartMessages,
  'noData' | 'activateHint' | 'noDataToOpen' | 'notOpenable' | 'empty'
> {
  /** "Monday, 09:00: 42", or "Monday, 09:00: No data" */
  cellName: (observation: LineChartObservation, valueText: string) => string
  /**
   * "Heatmap, 7 rows: Monday to Sunday. 24 columns: 00:00 to 23:00. Values
   * from 0 to 310. Use the arrow keys to inspect values."
   */
  summary: (context: {
    readonly series: readonly LineChartSeries[]
    readonly points: readonly LineChartPoint[]
    /** Formatted. `undefined` when nothing is measured. */
    readonly lowest: string | undefined
    readonly highest: string | undefined
  }) => string
  /**
   * Legend text of a level. "0 to under 100", "Under 50", "300 or more",
   * "200 to 300" with `includesTo`, and "42" when `from` equals `to`.
   */
  level: (
    level: GhostHeatmapLevel,
    fromText: string | undefined,
    toText: string | undefined,
  ) => string
  /** Legend name. "Scale" */
  legendLabel: string
}

/** Keys, records and value, as in the line chart. `origin` is always `'plot'`. */
export type GhostHeatmapActivation<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> = LineChartActivation<TSeries, TPoint>

/** Props of the `readout` slot. */
export interface GhostHeatmapReadoutSlotProps<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> extends LineChartObservation<TSeries, TPoint> {
  /** `formatValue` output, or `messages.noData`. */
  readonly text: string
  /** `undefined` for a missing value. */
  readonly level: GhostHeatmapLevel | undefined
}

/** Props for {@link GhostHeatmap}. */
export interface GhostHeatmapProps<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  /** Accessible name of the grid. Use the visible title. */
  label: string
  /** Columns, in order. */
  points: readonly TPoint[]
  /** Rows, in order. `marker` and `dash` are ignored. */
  series: readonly TSeries[]
  /** Text of the corner cell, above the row names. */
  seriesLabel?: string | undefined
  /**
   * Prints each number in its cell. When `false`, a readout above the grid
   * shows the inspected one.
   * @default true
   */
  showValues?: boolean
  /**
   * Range that the levels divide, so that two heatmaps can be compared.
   * Automatic when omitted: the smallest and largest value, with round ends. A
   * value outside gets the first or last level, which the legend then shows as
   * open.
   */
  valueDomain?: readonly [number, number] | undefined
  /**
   * One to four rising numbers where a new level starts. Replaces the even
   * steps, and wins over `valueDomain`.
   */
  thresholds?: readonly number[] | undefined
  /**
   * Text for cells, names, readout and legend. `observation` is `undefined` for
   * the legend and the summary. Defaults to `Intl.NumberFormat(locale)`.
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
   * Direction of the columns and the arrow keys. When omitted, read from the
   * root's computed `direction` in the browser.
   */
  dir?: LineChartDirection | undefined
  /**
   * Which measured values can be activated. Missing ones never are. Called
   * during render: keep it synchronous and side-effect free.
   * @default false
   */
  activatable?:
    | boolean
    | ((observation: LineChartMeasuredObservation<TSeries, TPoint>) => boolean)
  /**
   * The value whose records the application is showing. Marks its cell with
   * `aria-current="true"` and `data-opened`. Unknown refs are ignored.
   */
  openedPoint?: LineChartPointRef | undefined
  /** Text overrides, merged over the English defaults. */
  messages?: Partial<GhostHeatmapMessages> | undefined
}

/** Events of {@link GhostHeatmap}. */
export interface GhostHeatmapEmits<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  /** Once per activation of an activatable value, after focus is on its cell. */
  activate: [activation: GhostHeatmapActivation<TSeries, TPoint>]
}

/** Slots of {@link GhostHeatmap}. */
export interface GhostHeatmapSlots<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  /**
   * Replaces the readout content, with `showValues` off. Must be
   * non-interactive; the readout is `aria-hidden`.
   */
  readout?: (props: GhostHeatmapReadoutSlotProps<TSeries, TPoint>) => unknown
  /** Replaces the empty-state content (`messages.empty` by default). */
  empty?: () => unknown
}

/** Template ref contract of {@link GhostHeatmap}. */
export interface GhostHeatmapExposed {
  /**
   * Focuses the cell and makes it the Tab stop. Missing values can be focused.
   * Resolves against the data the heatmap has rendered: after changing props,
   * call it after `nextTick()`. `false`, with focus unchanged, when the row or
   * the column is not rendered.
   */
  focusPoint: (ref: LineChartPointRef) => boolean
  /** Focuses the current Tab stop. `false` when there is no cell. */
  focusPlot: () => boolean
}
