/*
 * Records and options that the chart layouts read. `@ghostvue/vue` exports the
 * same types, so an application types its data once.
 */

/** Stable series identity supplied by the application. Never an array index. */
export type LineChartSeriesKey = string

/** Stable point identity supplied by the application. Never an array index. */
export type LineChartPointKey = string

/**
 * One position on the shared x axis, such as a reporting week. Points are in
 * `points` array order, evenly spaced unless `pointPosition` places them.
 * Application records may extend this
 * type; the chart passes the whole record to slots and payloads unchanged.
 */
export interface LineChartPoint {
  readonly key: LineChartPointKey
  /** Plain text. Axis tick, readout heading, table row header, cell names. "Week 4" */
  readonly label: string
  /** Optional plain text added to cell names and the table row header. "Jan 25 to Jan 31" */
  readonly description?: string
}

/** One measured value of a series. A value of 0 is a measurement. */
export interface LineChartValue {
  readonly pointKey: LineChartPointKey
  /** Must be finite. */
  readonly value: number
}

/** Marker shape drawn on every measured value of a series. */
export type LineChartMarker =
  'circle' | 'square' | 'triangle' | 'diamond' | 'cross' | 'ring'

/** Dash pattern of a series line. */
export type LineChartDash = 'solid' | 'dashed' | 'dotted' | 'dash-dot'

/**
 * One app-owned series. Application records may extend this type; the chart
 * reads it by reference and never clones or mutates it.
 */
export interface LineChartSeries {
  readonly key: LineChartSeriesKey
  /** Plain text. Legend, direct label, table column header, row and cell names. */
  readonly label: string
  /**
   * Sparse measurements, in any order. A point with no entry here is a
   * missing observation for this series: a gap in the line and "No data".
   */
  readonly values: readonly LineChartValue[]
  /** Overrides the marker assigned by series index. */
  readonly marker?: LineChartMarker
  /** Overrides the dash pattern assigned by series index. */
  readonly dash?: LineChartDash
}

/**
 * A horizontal line across the plot at one y value, such as a limit. It is
 * not data: it is drawn behind the series, is not focusable, and is not in
 * the legend, point navigation, the readout or the table body. Application
 * records may extend this type; the chart reads it by reference and never
 * clones or mutates it.
 */
export interface LineChartReferenceLine {
  /** y value, in the units of the series values. Must be finite. */
  readonly value: number
  /**
   * Plain text, not empty. Drawn beside the line, and used in the summary
   * and the table caption. "Capacity"
   */
  readonly label: string
}

/**
 * A band across the plot between two y values, such as a normal range. Like a
 * reference line it is not data: it is drawn behind the series and named in
 * the summary and the table caption only. Read by reference.
 */
export interface LineChartReferenceBand {
  /** Lower end, in the units of the series values. Finite and below `to`. */
  readonly from: number
  /** Upper end. Finite. */
  readonly to: number
  /** Plain text, not empty. "Normal" */
  readonly label: string
}

/**
 * A vertical line at one point, such as an incident. Not data, as a reference
 * line. Read by reference.
 */
export interface LineChartReferencePoint {
  /** Key of the point in `points`. */
  readonly pointKey: LineChartPointKey
  /** Plain text, not empty. "Outage" */
  readonly label: string
}

/** Identifies one observation slot: a series at a point. */
export interface LineChartPointRef {
  readonly seriesKey: LineChartSeriesKey
  readonly pointKey: LineChartPointKey
}

/** One observation slot, measured or missing. */
export interface LineChartObservation<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> extends LineChartPointRef {
  readonly series: TSeries
  readonly point: TPoint
  /** `undefined` for a missing observation. */
  readonly value: number | undefined
  /** 0-based positions in `series` and `points` after duplicates are dropped. */
  readonly seriesIndex: number
  readonly pointIndex: number
}

/** An observation that has a value. Passed to `activatable` and `formatValue`. */
export interface LineChartMeasuredObservation<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> extends LineChartObservation<TSeries, TPoint> {
  readonly value: number
}

/** Plot and arrow-key direction. */
export type LineChartDirection = 'ltr' | 'rtl'

/** Layout size before the plot is measured. */
export interface LineChartSize {
  readonly width: number
  readonly height: number
}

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
  readonly key: LineChartSeriesKey
  /** Plain text. Legend, readout, table column header and cell names. */
  readonly label: string
  /**
   * Sparse measurements, in any order. A point with no entry here is missing
   * for this series: "No data", and an incomplete total.
   */
  readonly values: readonly LineChartValue[]
  /** Overrides the fill pattern assigned by series index. */
  readonly pattern?: BarChartPattern
}
