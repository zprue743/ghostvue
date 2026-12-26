/**
 * `@ghostvue/core/chart`: the layout of `GhostLineChart` and `GhostBarChart`,
 * without Vue.
 *
 * Every export is public and follows semantic versioning.
 */

export { layoutBarChart } from './bar-chart-layout.js'
export type {
  BarChartAxis,
  BarChartDrawing,
  BarChartLayoutOptions,
  BarChartLine,
  BarChartReference,
  BarChartSeriesDrawing,
  BarChartSizedPart,
  BarChartTextAttributes,
} from './bar-chart-layout.js'
export type {
  BarChartLabelPosition,
  BarChartValueLabel,
} from './bar-chart-annotations.js'
export type {
  BarChartGeometry,
  BarChartMark,
  BarChartRect,
  PatternTile,
} from './bar-chart-model.js'
export { layoutLineChart } from './line-chart-layout.js'
export type {
  LineChartDirectLabel,
  LineChartDrawing,
  LineChartLayoutOptions,
  LineChartSeriesDrawing,
} from './line-chart-layout.js'
export type {
  LineChartGeometry,
  LineChartMarkLayout,
  LineChartRect,
  LineChartReferenceLayout,
} from './line-chart-model.js'
export type {
  BarChartLayout,
  BarChartOrientation,
  BarChartPattern,
  BarChartSeries,
  LineChartDash,
  LineChartDirection,
  LineChartMarker,
  LineChartMeasuredObservation,
  LineChartObservation,
  LineChartPoint,
  LineChartPointKey,
  LineChartPointRef,
  LineChartReferenceBand,
  LineChartReferenceLine,
  LineChartReferencePoint,
  LineChartSeries,
  LineChartSeriesKey,
  LineChartSize,
  LineChartValue,
} from './chart-types.js'
