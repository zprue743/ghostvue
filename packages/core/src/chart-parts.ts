/**
 * `@ghostvue/core/chart-parts`: the building blocks of the GhostVue charts,
 * without Vue, for a chart of your own in the same style.
 *
 * Every export is public and follows semantic versioning. Only what a chart of
 * `@ghostvue/vue` uses is here.
 */

export {
  asMeasured,
  at,
  computeScale,
  findChartInputIssues,
  indexChart,
  intervalsIn,
  isValidDomain,
  niceStep,
  observationAt,
  pathData,
  percent,
  px,
  shareValues,
  slotKey,
  tickIndices,
  ticksBetween,
} from './chart-model.js'
export type {
  ChartExtent,
  ChartIndex,
  ChartInputIssue,
  ChartScale,
  ChartSlot,
} from './chart-model.js'
export {
  DASH_ARRAY,
  defaultLineChartGeometry,
  isOpenMarker,
  keepReferenceBands,
  keepReferenceLines,
  LINE_CHART_GEOMETRY,
  linePath,
  MARKER_BOX,
  MARKER_ORDER,
  markerPath,
  pointRatios,
  seriesCues,
  seriesRuns,
  Y_TICK_PIXELS,
} from './line-chart-model.js'
export type {
  LineChartFrame,
  LineChartGeometry,
  LineChartMarkerCenters,
} from './line-chart-model.js'
export { drawLineChart, keepReferencePoints } from './line-chart-layout.js'
export type {
  LineChartDrawingInput,
  LineChartDrawingOptions,
} from './line-chart-layout.js'
export {
  BAR_CHART_GEOMETRY,
  barSpan,
  CELL_BOX,
  createBarChartFrame,
  createBarChartRegion,
  defaultBarChartGeometry,
  INCOMPLETE_MARK_OFFSET,
  isBarDomain,
  layoutMarks,
  layoutSegments,
  missingCell,
  PATTERN_ORDER,
  patternTile,
  rectPath,
  roundSum,
  segmentPath,
  seriesPattern,
  SHARE_DOMAIN,
  stackPoints,
} from './bar-chart-model.js'
export type {
  BarChartFrame,
  BarChartFrameOptions,
  BarChartGeometry,
  BarChartSegment,
  BarChartSegments,
  BarChartSpan,
  BarChartStack,
} from './bar-chart-model.js'
export { barValueLabels, drawBarChart } from './bar-chart-layout.js'
export type {
  BarChartDrawingInput,
  BarChartDrawingOptions,
} from './bar-chart-layout.js'
