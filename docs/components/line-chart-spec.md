---
schemaVersion: 1.0.0
component: GhostLineChart
components:
  - GhostLineChart
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-06, accepting each of the decisions L1–L17 as written, after independent reviews whose recommended changes were all applied; the specification merged in PR #808: https://github.com/zprue743/ghostvue/pull/808. Design approval only; not merge approval of any implementation. No implementation release is assigned by this approval. zprue743 approved the zoom, pan and brush review, which adds no API, on 2026-12-27, as written in PR #1321: https://github.com/zprue743/ghostvue/pull/1321. Design approval only. zprue743 approved the values table, links and legend amendment on 2026-12-27, as written in PR #1327: https://github.com/zprue743/ghostvue/pull/1327. Implemented in PR #1333: https://github.com/zprue743/ghostvue/pull/1333 and, for links in the table, PR #1341: https://github.com/zprue743/ghostvue/pull/1341. The amendment for readable reference labels was accepted on 2026-12-28 under the zprue743 instruction to go ahead with 0.10.0 work without waiting for approvals, as written in PR #1371: https://github.com/zprue743/ghostvue/pull/1371. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-line-chart.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostLineChart specification

> [!IMPORTANT]
> **Status:** Approved. The maintainer approved this specification on
> 2026-12-06, accepting each of the decisions in
> [Decisions for review](#line-chart-decisions) as written; see
> [Approval](#approval). The
> [implementation gate](#line-chart-implementation-gate) records the
> dependent implementation work. Approval does not assign an implementation
> release.

> **Amendment (approved 2026-12-23, implemented):** an
> optional `referenceLines` prop draws horizontal lines at y values, such as
> a limit, behind the series. They are not focusable, stay out of the legend
> and point navigation, and are named once in the summary and the table
> caption. One prop, two types and one message member are added. See the
> [Reference lines amendment](#line-chart-reference-lines-amendment).

> **Amendment (approved 2026-12-25, implemented):** axis areas and label
> positions follow the label font size, and the geometry variables also take
> `rem`. See [Text size](#line-chart-text-size).

> **Additions (approved 2026-12-25, implemented):** irregular point spacing, areas and steps, bands and marked
> points, a legend that hides series, linked charts and image export. See
> [0.9.0 additions](#line-chart-additions).

> **Amendment (approved 2026-12-25, implemented):** an opt-in stylesheet,
> `recipes/line-chart.css`, makes a chart match its theme without
> copied example CSS. See the
> [themed recipe amendment](#line-chart-themed-recipe-amendment).

> **Review (approved 2026-12-27, implemented):** zoom stays a recipe with the slider, with an overview
> and a period that survives new data. See
> [Zoom, pan and brush review](#zoom-review).

> **Amendment (approved 2026-12-27, implemented):** a chart without its values table,
> for a page that has its own, a table that starts open, links in the table, and no legend
> for a single series, for the line, bar, combo and scatter charts. See
> [Values table, links and legend](#values-table-amendment).

> **Amendment (approved 2026-12-28, implemented):** the labels of reference lines, bands and marked points are
> drawn over the series, with an outline. See [Readable reference labels](#reference-labels-amendment).

> **Amendment (approved 2026-12-29 and implemented for 0.10.0):** a recipe for each of the other six charts, from one
> source with this chart's. See
> [Recipes for the other six charts](#chart-recipes-amendment).

> **Amendment (approved 2026-12-30 and implemented for 0.11.0):** a value axis beside the plot makes room for its
> longest label, in the line, bar, combo and scatter charts. See
> [Room for long value labels](#value-label-room).

## Purpose and user problems

A team lead looks at weekly issue closures for several teams and asks three
questions: which team accounts for a change, what the exact number was, and
which records make up that number. They must be able to answer all three with
a keyboard, a pointer, touch, or a screen reader, on a wide screen or a phone.

`GhostLineChart` is a headless Vue component that draws **app-supplied
series** over an **ordered set of app-supplied points** (such as reporting
weeks) as a **native SVG** line chart, and makes every observation
inspectable and, when the application allows it, **activatable**. Activation
hands the application a stable series key and point key; the application
decides where the user goes next (an inline table, a route, a dialog) and
resolves the matching records itself.

The chart never fetches, filters or counts records. It shows the numbers the
application charted, tells the application which one was activated and what
value the chart showed, and gives focus back when asked.

The first delivery covers:

- Lines with **gaps for missing observations** and markers on every measured
  value, so a **measured zero** sits on the baseline and a missing week is a
  visible break.
- **One Tab stop** for the plot, with arrow keys that move between points
  (Left/Right) and between series at the same point (Up/Down), and Enter to
  activate a measured value, including zero.
- **Pointer, touch and assistive-technology activation** equivalent to Enter,
  with a readout that lists every series at the inspected point.
- **Non-color series cues**: a marker shape and dash pattern per series, a
  legend, and direct labels at the line ends when there is room.
- An **exact-values table** with "No data" for missing observations and an
  activation button for each activatable value.
- An **activation contract** with a return path: `focusPoint` puts focus back
  on the originating point after the application's own drill-down view.

The [worked fixture](#line-chart-fixture), [traces](#line-chart-traces) and
[layout sketches](#line-chart-layouts) follow the reference dashboard from
inspection to drill-down and back, including a value that changed after it
was charted.

## Non-goals

- **Other chart types.** No grouped or stacked bars, areas, scatter plots,
  pie charts, or combined chart types. A shared chart foundation is not
  extracted by this work ([L1](#line-chart-decisions)).
- **Continuous or time-scaled x axes.** Points are ordered, evenly spaced
  positions. Uneven dates, zoom, pan, brushing and range selection are later
  work.
- **Dense telemetry.** No downsampling, decimation, Canvas or WebGL
  rendering, streaming append, or virtualization. The supported scale is in
  [Performance](#performance).
- **A data or analytics engine.** No aggregation, grouping, filtering,
  forecasting, trend lines or statistics. The application supplies values.
- **Fetching or showing drill-down records.** The chart emits an activation.
  The application resolves records and chooses the destination; the reference
  dashboard uses `GhostDataTablePreset` ([Composition](#composition)).
- **Curved interpolation.** Segments are straight between adjacent measured
  points ([L11](#line-chart-decisions)).
- **Series visibility toggles and selection.** The legend is not
  interactive, and there is no selected-point model. Space is reserved for a
  later selection feature.
- **Live value announcements.** A value that changes while focused updates its
  name but is not announced.
- **Dual y axes, logarithmic scales, annotations, and thresholds.**
  Horizontal reference lines at a y value are supported through
  `referenceLines` (see the
  [Reference lines amendment](#line-chart-reference-lines-amendment)).
  Vertical reference lines, shaded bands or ranges, per-point annotations, and
  threshold behavior (recoloring or flagging values above or below a line)
  stay out.
- **A themed `GhostLineChart` in `@ghostvue/themes`.** This is the headless
  contract. The reference example styles its parts. The approved
  [themed recipe amendment](#line-chart-themed-recipe-amendment) adds an opt-in
  stylesheet for this component. A themed component stays out.

## Public API

### Exports

| Export                                      | Package         | Role                                                        |
| ------------------------------------------- | --------------- | ----------------------------------------------------------- |
| `GhostLineChart`                            | `@ghostvue/vue` | Headless component that renders the plot, legend and table. |
| `LineChartSeries`, `LineChartActivation`, … | `@ghostvue/vue` | Public types listed in [Types](#line-chart-types).          |

The composable behind the component stays internal in the first delivery
([L12](#line-chart-decisions)). No new runtime dependency is added.

### Types (exact contracts) {#line-chart-types}

```ts
/** Stable identities supplied by the application. Never an array index. */
export type LineChartSeriesKey = string
export type LineChartPointKey = string

/**
 * One position on the shared x axis, such as a reporting week. Points are
 * evenly spaced in `points` array order. Application records may extend this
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

export type LineChartMarker =
  'circle' | 'square' | 'triangle' | 'diamond' | 'cross' | 'ring'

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
  readonly values: ReadonlyArray<LineChartValue>
  /** Overrides the marker assigned by series index. */
  readonly marker?: LineChartMarker
  /** Overrides the dash pattern assigned by series index. */
  readonly dash?: LineChartDash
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
  readonly value: number | undefined
  /** `formatValue` output, or `messages.noData` for a missing observation. */
  readonly text: string
  readonly marker: LineChartMarker
  readonly dash: LineChartDash
}

export interface LineChartReadoutSlotProps<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> {
  readonly point: TPoint
  /** In `series` order. */
  readonly rows: ReadonlyArray<LineChartReadoutRow<TSeries>>
  /** The series of the focused or pointer-inspected observation. */
  readonly activeSeriesKey: LineChartSeriesKey
}

/**
 * Localizable text. Every member has an English default, shown here. This is
 * the only label override path: every string the chart renders or announces
 * itself comes from one of these members, from `formatValue`, or from
 * application labels. Members receive the base record types; they read
 * `label` and `description` only.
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
    readonly series: ReadonlyArray<LineChartSeries>
    readonly points: ReadonlyArray<LineChartPoint>
  }) => string
  /** Appended to `summary` when any value is activatable. "Press Enter to open a value." */
  activateHint: string
  /** Announced when a missing observation is activated. "No data for Platform, Week 3. There is nothing to open." */
  noDataToOpen: (observation: LineChartObservation) => string
  /** Announced when a measured value that is not activatable is activated. "Platform, Week 4 cannot be opened." */
  notOpenable: (observation: LineChartObservation) => string
  /** Table disclosure. "Show exact values", "Hide exact values" */
  showTable: string
  hideTable: string
  /** Table caption. "Weekly issue closures by team, exact values" */
  tableCaption: (label: string) => string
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
}

export interface LineChartFocusOptions {
  /**
   * `table` focuses the observation's button in the open values table.
   * When the table is closed, or the observation has no button there, focus
   * goes to the plot cell instead. @default 'plot'
   */
  readonly origin?: 'plot' | 'table'
}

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
```

### Props and configuration

`GhostLineChart` is generic over the series and point records:
`<script setup lang="ts" generic="TSeries extends LineChartSeries, TPoint extends LineChartPoint">`.
Both are inferred from `series` and `points`; `activate`, `activatable`,
`formatValue` and the `readout` slot receive the application's own record
types without casts. `messages` members receive the base types.

| Prop                     | Type                                                                                     | Default                       | Notes                                                                                                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`                  | `string`                                                                                 | required                      | Accessible name of the grid and the base of the table caption. Use the visible chart title.                                                                                       |
| `points`                 | `ReadonlyArray<TPoint>`                                                                  | required                      | Ordered x positions shared by every series.                                                                                                                                       |
| `series`                 | `ReadonlyArray<TSeries>`                                                                 | required                      | Order is legend, Up/Down, readout and table column order.                                                                                                                         |
| `xLabel`                 | `string`                                                                                 | —                             | Visible x-axis title and the table's first column header (`messages.pointColumn` when unset).                                                                                     |
| `yLabel`                 | `string`                                                                                 | —                             | Visible y-axis title. Not part of cell names; put units in `formatValue`.                                                                                                         |
| `yDomain`                | `readonly [number, number]`                                                              | automatic                     | Fixed y range. Automatic: from `min(0, smallest value)` to a rounded top tick above the largest value, so zero is always on the scale ([L11](#line-chart-decisions)).             |
| `formatValue`            | `(value: number, observation?: LineChartMeasuredObservation<TSeries, TPoint>) => string` | `Intl.NumberFormat(locale)`   | Text for cells, readout, table and y ticks. `observation` is `undefined` for ticks and reference lines.                                                                           |
| `locale`                 | `string`                                                                                 | `'en-US'`                     | Locale of the default formatter. A fixed default keeps server and client text equal.                                                                                              |
| `dir`                    | `'ltr' \| 'rtl'`                                                                         | `undefined`                   | Plot and arrow direction ([RTL](#line-chart-rtl)). When omitted, read from the root's computed `direction` in the browser.                                                        |
| `activatable`            | `boolean \| ((observation: LineChartMeasuredObservation<TSeries, TPoint>) => boolean)`   | `false`                       | Which measured values can be activated. Missing observations never are.                                                                                                           |
| `openedPoint`            | `LineChartPointRef`                                                                      | —                             | The observation whose records the application is showing. Marks its cell and table button with `aria-current="true"` and `data-opened`. Unknown refs are ignored.                 |
| `directLabels`           | `'auto' \| 'always' \| 'never'`                                                          | `'auto'`                      | `auto` draws series labels at the line ends when the plot is at least `narrowBelow` wide.                                                                                         |
| `narrowBelow`            | `number`                                                                                 | `480`                         | CSS pixels. Below this plot width the root has `data-layout="narrow"` and `auto` hides direct labels.                                                                             |
| `valuesTable`            | `'toggle' \| 'visible' \| 'none'`                                                        | `'toggle'`                    | `toggle` renders a disclosure button for the table; `visible` always renders the table and no button ([L7](#line-chart-decisions)); `none` renders [neither](#values-table-none). |
| `defaultValuesTableOpen` | `boolean`                                                                                | `false`                       | Open state at first in `toggle` mode, when `valuesTableOpen` is not bound. Read once.                                                                                             |
| `valuesTableOpen`        | `boolean` (`v-model:valuesTableOpen`)                                                    | uncontrolled, `false`         | Open state in `toggle` mode. Ignored in the other modes.                                                                                                                          |
| `initialSize`            | `{ width: number; height: number }`                                                      | `{ width: 640, height: 320 }` | Layout size for server rendering and the first client render, before the plot is measured.                                                                                        |
| `messages`               | `Partial<LineChartMessages>`                                                             | English defaults              | Merged over the defaults.                                                                                                                                                         |

Invariants:

- Keys are compared with `===`. A duplicate series key or point key, or a
  second value for the same point in one series, is dropped with a
  development warning; the first wins.
- A value whose `pointKey` is not in `points`, or whose `value` is not
  finite, is dropped with a development warning. The slot stays missing.
- `activatable` is called for measured observations only, during render; it
  must be synchronous and side-effect free.
- With a fixed `yDomain`, values outside it are drawn clipped at the plot
  edge with `data-clipped` on their marker; their cell names and table text
  still state the value. A development warning names the first one.

### v-model contracts

- `v-model:valuesTableOpen` (`boolean`). Emits `update:valuesTableOpen` when
  the disclosure button is pressed. Uncontrolled when unbound, starting from
  `defaultValuesTableOpen`. The chart never opens or closes the table by itself.

There is no model for the focused or inspected observation; `focusPoint` and
`openedPoint` cover the drill-down round trip ([L5](#line-chart-decisions)).

### Events, callbacks, slots, and exposed methods

**Events.**

- `activate(activation: LineChartActivation<TSeries, TPoint>)`: once per
  activation of a measured, activatable observation, from Enter on a plot
  cell, a qualifying press or click
  ([Pointer, touch and assistive technology](#line-chart-pointer)), or a
  table button. Emitted after focus is on the activated cell or button, so
  the handler can move focus elsewhere. Never emitted for a missing
  observation or when `activatable` returns `false`; those announce
  `messages.noDataToOpen` or `messages.notOpenable` instead. Repeated
  activations emit again; the application decides whether to reload.
- `update:valuesTableOpen(open: boolean)`.

**Slots.**

- `readout` (`LineChartReadoutSlotProps<TSeries, TPoint>`): replaces the
  readout content. The container, its position and its `aria-hidden` stay
  the chart's. Content must be non-interactive.
- `empty`: replaces the empty-state content (`messages.empty` by default).

**Exposed methods** (`LineChartExposed`): `focusPoint` and `focusPlot`, as
typed above. Neither changes data or emits.

## State model

| State           | Owner       | Notes                                                                                                                        |
| --------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Data            | Application | `points`, `series`, `yDomain`. Read by reference.                                                                            |
| Tab stop        | Chart       | One `LineChartPointRef`, starting at the first series and first point. Moves with focus; tracked by keys, not indexes.       |
| Inspected point | Chart       | The observation shown in the readout: the pointer's when one is inspecting, otherwise the Tab stop while the plot has focus. |
| Readout hidden  | Chart       | Set by Escape; cleared when the inspected observation changes.                                                               |
| Readout frozen  | Chart       | While a mouse or pen pointer is in the readout band ([WCAG 1.4.13](#line-chart-pointer)).                                    |
| Table open      | Either      | `v-model:valuesTableOpen`.                                                                                                   |
| Opened point    | Application | `openedPoint`.                                                                                                               |
| Plot size       | Chart       | `initialSize` until the first measurement, then the measured content box of the plot.                                        |

**Data changes.** Layout is recomputed when `points`, `series`, `yDomain`,
`formatValue`, `dir` or the plot size changes. The Tab stop is kept by keys:

- If its series is gone, it moves to the series now at the same index
  (clamped to the last), at the same point.
- If its point is gone, it moves to the point now at the same index
  (clamped), in the same series.
- If the plot had focus, focus follows the moved Tab stop, so the screen
  reader reads the new cell. If nothing is charted any more, focus moves to
  the empty state (`tabindex="-1"`) and `messages.empty` is announced.
- A changed value at the Tab stop updates the cell name without an
  announcement.

**Pointer inspection** starts on `pointermove` over the grid layer and ends
when the pointer leaves the union of the grid layer and the readout band,
after which the readout returns to the Tab stop when the plot has focus, or
hides.

### Loading, empty, disabled, read-only, and error states

- **Empty.** `points` or `series` empty (after duplicates are dropped):
  no plot, legend, table or toggle; the root renders the `empty` slot in
  `data-part="empty"`. A chart with points and series but no measured values
  is not empty: it renders the axes, a grid of "No data" cells, and a table
  of "No data".
- **Loading and errors** belong to the application. For a first load, render
  a skeleton or an inline alert in place of the chart. For a refresh while a
  drill-down is open, keep the chart mounted with its previous data, so
  `focusPoint` still has its cell. If the chart is unmounted instead, call
  `focusPoint` once it is mounted again and has rendered the data, and fall
  back to `focusPlot()`.
- **Read-only.** With `activatable` false, cells are inspectable, the summary
  has no activation hint, and Enter on a measured value announces
  `messages.notOpenable`; the table shows plain text.
- **Disabled.** Not supported: a chart that cannot be inspected should not be
  rendered.

### Async behavior

The chart performs no async work. Activation is fire-and-forget. The
application may resolve records, change `series`, set `openedPoint` and call
`focusPoint`; `focusPoint` reads the rendered data, so after a prop change in
the same tick it must wait for `nextTick()`. A return after a data refresh
lands on the same keys or reports `false`.

## Consumer data

- **Shape.** Two arrays: `points` (ordered x positions) and `series`, each with
  a sparse `values` array keyed by `pointKey`. Missing means "no entry"; there
  is no `null` placeholder, so a missing observation and a zero can never be
  confused ([L2](#line-chart-decisions)).
- **Identity.** Application keys identify series and points across renders.
  Array indexes are never exposed in place of keys; `seriesIndex` and
  `pointIndex` are for layout and styling only.
- **Mutation.** The chart never mutates or clones application records. It
  builds one internal index per data change (point key to index, and a dense
  series × point value table) and passes the original records to payloads.
- **Reactivity.** Deep reactivity is not required. Replacing arrays or
  records triggers a relayout; mutating a `values` array in place also works
  when it is reactive. `markRaw` data is read once per relayout.
- **Typed records.** `TSeries` and `TPoint` may carry extra fields (team ID,
  ISO week bounds); they come back in `activate`, `activatable`,
  `formatValue` and `readout` without casts.

## Accessibility contract

### Semantics and relationships {#line-chart-semantics}

The drawing is a decorative SVG. Interaction and semantics live in a
**positioned HTML grid layer** over it, with series as rows and points as
cells ([L3](#line-chart-decisions)).

- A visually hidden element with `messages.summary` (plus
  `messages.activateHint` when anything is activatable) comes before the grid
  in reading order, so browse-mode reading reaches it; the grid also
  references it with `aria-describedby`.
- The grid is a `<div role="grid">` with `aria-label` from `label`,
  `aria-readonly="true"`, `aria-rowcount` (series count) and
  `aria-colcount` (point count). It covers the plotting region.
- Each series is a `<div role="row">` with `aria-rowindex` and `aria-label`
  from the series label.
- Each observation is a `<div role="gridcell">` with `aria-colindex`, the name
  from `messages.cellName`, `tabindex` (0 for the Tab stop, -1 otherwise),
  and `aria-current="true"` when it is `openedPoint`. It is absolutely
  positioned over its observation: a 24×24 pixel box centered on the marker
  for a measured value, or a full-height column band at least 24 pixels wide
  for a missing one. It has no children and no listeners.
- The `<svg>` drawing (axes, grid lines, line paths, markers, guide line and
  direct labels) is `aria-hidden="true"`.
- The legend, left out for [one series](#single-series-legend), is a `<ul>` named by
  `messages.legendLabel`; each item has a
  decorative SVG sample (`aria-hidden`) of its marker and dash, and the series
  label as text.
- The readout is `aria-hidden="true"`: it repeats what the focused cell's
  name already says.
- The values table is a native `<table>` with a `<caption>`
  (`messages.tableCaption(label)`), a header row (`xLabel` and series labels,
  `scope="col"`), and a row header per point (`scope="row"`, label and
  description). Rows are points and columns are series, so a row reads as
  "every team in Week 4". Cells hold the formatted value, `messages.noData`,
  or, for an activatable value, a native `<button tabindex="-1">` whose text
  is the value followed by visually hidden `messages.tableButtonContext`,
  giving a name like "6, Platform, Week 4" ([L7](#line-chart-decisions)).
- The disclosure button has `aria-expanded` and `aria-controls` pointing at
  the table. A closed table is not rendered.
- A visually hidden `role="status"` element carries announcements.

### Keyboard interaction {#line-chart-keyboard}

With focus on a plot cell (LTR; see [RTL](#line-chart-rtl)):

| Key                  | Behavior                                                                                                                                                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Right Arrow          | Next point in the same series. Stops at the last point.                                                                                                                                                                           |
| Left Arrow           | Previous point in the same series. Stops at the first point.                                                                                                                                                                      |
| Down Arrow           | Same point, next series in `series` order. Stops at the last series.                                                                                                                                                              |
| Up Arrow             | Same point, previous series. Stops at the first series.                                                                                                                                                                           |
| Home / End           | First / last point in the same series.                                                                                                                                                                                            |
| Ctrl+Home / Ctrl+End | First point of the first series / last point of the last series.                                                                                                                                                                  |
| Enter                | Activatable measured value: emit `activate` (`origin: 'plot'`). Missing observation: announce `messages.noDataToOpen`. Measured but not activatable: announce `messages.notOpenable`. Focus stays in the last two cases.          |
| Escape               | Only while the readout is visible: hide it until the inspected observation changes, through the shared Escape layer stack ([readout](#line-chart-pointer)). Otherwise not handled, so an enclosing dialog or drawer still closes. |
| Tab / Shift+Tab      | Leaves the plot. The plot is one Tab stop.                                                                                                                                                                                        |

Missing observations are ordinary stops for every movement key, so a gap is
discovered where it is ([L6](#line-chart-decisions)). Up/Down follow series
order, not the vertical order of values at that point, so the same key always
reaches the same team ([L4](#line-chart-decisions)). Keys not listed (Space,
Page Up, Page Down, letters) are not handled and are left to the browser and
assistive technology. Movement keys call `preventDefault` only when they are
handled, including at an edge, so the page does not scroll.

**Tab order.** The plot is one Tab stop and, in `toggle` mode, the disclosure
button is another. Table buttons are not in the Tab order: keyboard users
activate the same value from the plot with Enter, and pointer, touch and
screen-reader users activate the buttons directly. Opening the table never
adds Tab stops between the chart and the content after it.

### RTL {#line-chart-rtl}

With `dir="rtl"` the plot mirrors, as [Gantt](/specs/gantt#gantt-keyboard) does
([L16](#line-chart-decisions)): the first point is at the right, the y axis and
its ticks are at the right, direct labels sit to the left of the line ends, and
the readout's `data-side` flips. Right Arrow and Left Arrow swap, so Left Arrow
moves to the next point; Home and End stay logical (first and last point). The
legend and table follow the document direction. Without an explicit `dir`,
server markup is LTR and the browser reads the root's computed `direction` after
mount, when the plot is measured, and when the `dir` attribute of the root or an
ancestor changes; applications with RTL server rendering pass `dir` so the first
render matches.

### Focus behavior {#line-chart-focus}

- **Entry.** Tab enters the plot at the Tab stop: the first series and first
  point on first visit, then wherever focus last was.
- **Visible focus.** The focused cell's own box is the focus indicator: a ring
  around the marker for a measured value, or a column band for a missing one.
  The cell carries `data-focus-visible` when the browser reports
  `:focus-visible`, and the guide line marks the point. Themes give the ring
  at least 3:1 contrast against the plot background.
- **Pointer focus.** A mouse, pen or touch press on the plot focuses the
  observation it resolves to (with `preventScroll`), so keys continue from
  where the user pointed.
- **Activation.** Focus is on the activated cell or table button when
  `activate` is emitted. The chart never moves focus afterwards; the
  application's destination takes it.
- **Return.** `focusPoint(activation, { origin: activation.origin })` puts
  focus back on the originating cell or table button and makes it the Tab
  stop. If the table was closed meanwhile, focus goes to the plot cell. If
  the keys no longer exist, it returns `false` and the application falls
  back to `focusPlot()`.
- **Element identity.** A cell or table button keeps the same DOM element
  across relayouts and data changes for as long as its series key and point
  key are rendered.
- **Overlays.** Cells and table buttons are `HTMLElement`s, so an overlay
  opened from `activate` (such as `GhostDialog`) records the originating cell
  or button and restores focus to it on close without extra code, including
  after a relayout (such as the width change from scroll lock) or a data
  refresh that keeps its keys.
- **Removal.** See [data changes](#state-model).

### Assistive technology expectations

These are the intended behaviors. Each is listed in the manual checks below,
and none is claimed as verified by this specification.

- Reading the page in browse mode reaches the summary before the grid.
  Tabbing in reads the grid's name, its role and the first cell, for example
  "Weekly issue closures by team, grid, Platform, Week 1, Jan 4 to Jan 10:
  4"; screen readers that read a container's description on entry also read
  the summary.
- The grid role puts NVDA and JAWS in focus mode, so arrow keys reach the
  chart. Row and column positions come from `aria-rowindex` and
  `aria-colindex`.
- Moving Down at Week 4 reads "Design, Week 4, Jan 25 to Jan 31: 0". Moving
  Left from Platform, Week 4 reads "Platform, Week 3, Jan 18 to Jan 24: No
  data". Enter there reads "No data for Platform, Week 3. There is nothing to
  open."
- When a screen-reader or voice-control activation of a cell arrives as a
  bare `click`, it acts on exactly that cell. When it arrives as a pointer
  press at the cell's center, press resolution applies, and the table button
  is the exact path ([Pointer](#line-chart-pointer)).
- In the reference dashboard, focusing the results heading reads "Platform ·
  Week 4, heading level 3". The count is announced by the example's status
  element when the response arrives, and the heading's `aria-describedby`
  supplies it ("7 now, 6 when charted") on later re-reads.

**Manual checks** required before the component leaves `experimental`
([assistive-technology review](../standards/assistive-technology-review.md)):
NVDA + Firefox and VoiceOver + Safari for the entry announcement including
the summary, the switch to focus mode, per-cell reading while arrowing, Enter
on measured, zero, missing and non-activatable cells, browse-mode reading of
the summary and the table, and the return from the results; VoiceOver on iOS
and TalkBack on Android for swipe navigation to cells and double-tap
activation of a cell and of a table button. With NVDA and Firefox, NVDA or
JAWS with Chrome, VoiceOver on iOS, and TalkBack, activate "Design, Week 5" (a
tie) and "Design, Week 4" and record the event sequence that arrives (bare
`click` or pointer press). If the desktop pairs cannot reach or read cells in
the grid layer, or a supported pair activates a different observation than
the one it read, or does not activate on the first activation, the
implementation stops and the grid design returns to review.

## Pointer, touch and assistive technology {#line-chart-pointer}

The grid layer receives every pointer event over the plot (delegated
listeners on the grid, coalesced to one update per animation frame); cells
have no listeners.

- **Inspection.** On hover or touch drag, the inspected point is the one whose
  x position is nearest the pointer. Among series with a measured value
  there, the inspected series is the one whose marker is nearest vertically;
  exact ties go to the earlier series. If no series has a value there, the
  first series is inspected and the readout lists "No data" for every series.
  The guide line and readout follow; DOM focus does not move on hover.
- **Press resolution.** A press (pointer down and up within 4 CSS pixels)
  resolves to an observation in this order, and the resolved observation is
  focused. The focused observation is the one that had focus at pointer-down:
  the grid calls `preventDefault()` on `mousedown`, so the browser never moves
  focus by hit-testing the overlapping cells, and focus moves only to the
  resolved observation.
  1. If the focused observation is measured and the press is inside its 24×24
     marker box, the press resolves to it. This keeps a chosen series when
     lines meet or values tie ([L15](#line-chart-decisions)).
  2. If the focused observation is missing, the press resolves to it only when
     the nearest point is its own point and no series is measured there.
  3. Otherwise the press resolves by the inspection rule above.
- **Mouse and pen.** The press also activates the resolved observation if it
  is measured and activatable and the press is inside its 24×24 marker box. A
  press farther away only focuses, so a stray click in empty space never
  opens records. A press that resolves by rule 1 or 2 to a missing or
  non-activatable observation announces as Enter does.
- **Touch.** The grid has `touch-action: pan-y`, so vertical page scrolling is
  untouched. A tap resolves and focuses without activating; a horizontal drag
  scrubs the inspection. A tap that resolves by rule 1 or 2 (on the already
  focused observation) activates it, or announces as Enter does for a missing
  or non-activatable observation. On a phone, points are about 5 pixels
  apart, so the rule 1 check runs before nearest-point resolution and a
  second tap a few pixels off still lands on the focused value. The trade-off
  is that a second tap aimed at a neighbor inside the focused box activates
  the focused value; a horizontal drag moves the inspection instead.
- **Assistive technology and programmatic clicks.** The grid ignores a
  `click` only when it is the click of a primary-button pointer sequence
  whose `pointerup` the grid received, because the press rules above have
  already handled it. The grid sets a marker on that `pointerup` only when it
  also received the same pointer's `pointerdown`, and records the
  `pointerId` and client coordinates. The next `click` is ignored only when
  it matches the marker: the same `pointerId` when the click exposes one,
  otherwise client coordinates within 1 CSS pixel of the recorded `pointerup`
  (coordinates are never compared for exact equality, because a `click` can
  report rounded coordinates); any other `click` discards the marker and is
  treated as exact. `pointercancel`, a non-primary button, and the next
  `pointerdown` clear the marker. Every other `click` on a cell (screen-reader
  activation that arrives as a bare `click`, voice control,
  `element.click()`), including one after a right-click, a touch pan or
  scrub, or a press that started or ended outside the grid, acts on its target cell exactly:
  activation for an activatable measured value, otherwise the matching
  announcement, with no proximity test and no second tap. Assistive technology that delivers a real pointer press
  at the cell's center goes through press resolution like any press; the
  table button is the exact path in that case.
- **Ties.** When two series have the same value at a point, a press with
  neither focused reaches the earlier series. Focus the later one with
  Up/Down and the focused-box rule keeps it. Every tied value is also
  reachable from the values table and the keyboard, and the readout lists
  both.
- **Affordance.** `data-activatable` marks activatable cells and their
  markers, and the grid carries `data-press-activates` while the inspected
  observation would activate on a mouse press there, so themes can show
  `cursor: pointer`.
- **Target size.** At 52 points on a phone, markers cannot each have a
  separate 24-pixel target. Focused-box resolution, the keyboard, and the
  table buttons are the equivalent controls.
- **Readout and WCAG 1.4.13.** The readout sits in a band
  (`data-part="readout-band"`) that abuts the top edge of the plotting region
  in every layout, so it never covers the plot or the pointer's inspection
  path ([L17](#line-chart-decisions)). It is dismissible: while it is visible, from the pointer or from focus, the
  chart registers it with the shared Escape layer stack
  (`useEscapeDismissableLayer`, as `GhostTooltipContent` does), so one Escape
  hides it from any focus position and the next Escape goes to an enclosing
  overlay. It is hoverable: the band, not only the readout box, keeps the
  inspection alive. While a mouse or pen pointer is anywhere in the band,
  inspection is frozen and the readout stays, so the pointer can leave the
  plot upward at any x and reach the readout wherever the theme places it in
  the band. Touch drags never freeze inspection. It is persistent: it stays
  until the pointer leaves the grid and the band, the inspection changes, or
  Escape is pressed.

## Rendering and customization

- **Structure.** `GhostLineChart` renders: root, legend, summary, plot frame
  (SVG drawing, grid layer and readout), status element, disclosure button
  and table. Internal wrapper nesting is not public API.
- **Native SVG drawing.** Lines are `<path>` elements, one per run of
  consecutive measured values. A run of one value draws no segment and its
  marker gets `data-isolated`, so themes can keep it visible. Coordinates are
  CSS pixels of the measured plot size, with a matching `viewBox`, so text and
  markers never stretch ([L10](#line-chart-decisions)). Grid cells are
  positioned with the same pixel coordinates and keep their DOM elements
  across relayouts and data changes while their keys are rendered
  ([Focus behavior](#line-chart-focus)).
- **Styling hooks.** `data-part` values: `root`, `legend`, `legend-item`,
  `legend-sample`, `summary`, `plot`, `drawing` (the `<svg>`), `axis-x`,
  `axis-y`, `axis-title`, `tick`, `gridline`, `baseline`, `reference-line`,
  `reference-label`, `series`, `line`, `marker`, `guide`, `direct-label`, `grid`, `row`, `cell`, `readout-band`, `readout`,
  `readout-heading`, `readout-row`, `status`, `table-toggle`, `table`,
  `caption-reference-lines`, `table-button`, `empty`. State attributes: `data-layout="wide|narrow"` and
  `data-dir` on the root; `data-series-index`, `data-marker`, `data-dash` on
  `series`, `legend-item`, `readout-row` and `direct-label`;
  `data-reference-index` on `reference-line` and `reference-label`; `data-missing`,
  `data-activatable`, `data-opened`, `data-inspected`, `data-focus-visible`
  on `cell`; `data-activatable`, `data-isolated`, `data-clipped` on `marker`;
  `data-press-activates` on `grid`; `data-side` on `readout`; `data-open` on
  `table-toggle`; `data-opened` on `table-button`.
- **Non-color cues** ([L9](#line-chart-decisions)). Series get markers in the
  order circle, square, triangle, diamond, cross, ring and dashes in the order
  solid, dashed, dotted, dash-dot, cycling independently, unless the series
  sets `marker` or `dash`. The headless output draws every line and marker
  with `currentColor`, so an unstyled chart is legible. Themes color series by
  `data-series-index` and keep marker and dash as the redundant cue.
- **Direct labels.** In SVG text, after each series' last measured value.
  Labels closer than one line height are pushed apart vertically, keeping
  series order. Hidden when `directLabels` is `never`, or `auto` in a narrow
  layout; the legend is rendered in both, with two or more
  series.
- **Ticks.** Y ticks use steps of 1, 2 or 5 times a power of ten, about one per
  40 pixels of height (times the [text size](#line-chart-text-size) factor),
  never fractional when every value and the domain are integers. When only one
  of them fits a fixed `yDomain`, the end farthest from it is a tick too. When
  none does, both ends are. X ticks label
  every _k_-th point so labels are at least the minimum spacing apart, always
  including the first point.
- **Geometry variables**, read once per measurement from the root's computed
  style (defaults used during server rendering). A value is in `px` (or a plain
  number) or `rem`. A variable that is set is used as written, without the [text
  size](#line-chart-text-size) factor, so set it in `rem` to make it follow the
  browser's text size: `--ghost-line-chart-y-axis-width` (40px, or what [long labels](#value-label-room) need),
  `--ghost-line-chart-x-axis-height` (28px),
  `--ghost-line-chart-direct-label-width` (96px),
  `--ghost-line-chart-tick-spacing` (56px),
  `--ghost-line-chart-readout-band-height` (40px). The plot height comes from
  CSS (the reference example uses `aspect-ratio` with a minimum height).
- **Readout position.** The readout is rendered in the readout band above the
  plotting region, outside the grid layer, in every layout. The band's block
  size comes from `--ghost-line-chart-readout-band-height`, is subtracted from
  the plot height before the plotting region is laid out, and is reserved
  whether or not the readout is visible, so showing or hiding the readout never
  moves the plot. The band abuts the plotting region with no gap; padding
  belongs inside the band. The readout box is confined to the band: the 40px
  default fits the two-series reference fixture on one line at 375 pixels, and
  themes or consumers raise `--ghost-line-chart-readout-band-height` (per layout
  if needed) for more series. Larger text also wraps the readout onto more
  lines, which the text size factor does not count, so the examples set the band
  in `rem` for narrow containers. The readout sets
  `--ghost-line-chart-readout-x` (the guide line's position as a percentage of
  the plot width) and `data-side="start|end"`, so a wide theme can align it with
  the guide line within the band, and a narrow theme can stretch it across the
  band.

### Text size {#line-chart-text-size}

Every length the chart reserves for label text is set for 12-pixel labels: the
defaults of the geometry variables, the room for axis titles, the label offsets,
the label line height and the distance between y ticks. At each measurement the
chart reads the computed font size of its first tick label and multiplies those
lengths by that size over 12, never by less than 1. So labels do not run into
each other or into the axis titles when the browser's text size, or the
application's CSS, enlarges them, and a chart with labels of 12 pixels or less
keeps its layout. Give axis titles, direct labels and reference labels the tick
labels' size, because one factor covers them all. The chart measures again after
`data-layout` changes, because CSS can give each layout its own label size. Any
other text size change that does not resize the plot applies at the next
measurement. The 4-pixel gaps around reference labels do not grow. Server markup
uses a factor of 1.

## Layout sketches {#line-chart-layouts}

Wide (container 960 pixels), reference dashboard:

```text
Weekly issue closures by team                       [filter: Bugs ▾]
● Platform ──    ■ Design - -
┌───────────────────────────────────────────────────────────────┐
│      ┌ Week 4 · ● Platform 6 · ■ Design 0 ┐                    │
│15┤      ┊                                                      │
│10┤      ┊ ●                                        ● Platform  │
│ 5┤ ●──● ┊╵  ●──●──●                                            │
│ 0┼■- -■-┊-■- -■- -■- -■- -                         ■ Design    │
│  W1    W9    W17   W25   W33   W41   W49                       │
└───────────────────────────────────────────────────────────────┘
[Show exact values]

Platform · Week 4                          (focus lands here)
7 now · 6 when charted                       [Back to chart]
[Search……………]
┌ Issue ─┬ Title ───────────────┬ Closed ┐
│ …                                      │
└────────────────────────────── 3 of 7 ──┘
```

Narrow (container 375 pixels): the legend wraps above the plot, the readout
stretches across its band above the plot, direct labels are hidden, x ticks label every
ninth week, and the results follow the chart in one column.

```text
Weekly issue closures by team
● Platform ──   ■ Design - -
┌ Week 4 ─ ● Platform 6 · ■ Design 0 ┐
┌─────────────────────────────────────┐
│10┤   ●                              │
│ 5┤●─╯ ●──●                          │
│ 0┼■-■-■-■-■-                        │
│  W1     W10     W19     W28   W37   │
└─────────────────────────────────────┘
[Show exact values]
Platform · Week 4
7 now · 6 when charted
[Back to chart]
```

**Choosing a destination.** The chart only emits `activate`. Every
destination keeps the same three steps: read the keys, resolve records under
the application's own filters, and return focus with `focusPoint` (or let an
overlay restore it). The reference dashboard renders a results section below
the chart ([trace](#drill-down-and-return)). A route destination encodes the
keys and the origin in the URL and calls `focusPoint` when the chart view is
restored, and a `GhostDialog` destination relies on the dialog's own focus
restore ([traces](#route-and-dialog-destinations)).

## Environment behavior

### Print

A page is laid out for the sheet without a resize. From `beforeprint` to `afterprint`,
the plot is at most as large as its layout, so a chart from a narrow window is printed at
its size on the screen, and text and markers do not stretch ([L10](#line-chart-decisions)).
On a sheet that is narrower than the plot, the drawing is fitted to the width. A chart that the screen has never shown is printed at its `initialSize`, with the default geometry variables and text size. The bar, combo and scatter
charts do the same.

### SSR and hydration

- Server rendering lays out at `initialSize` with default geometry variables,
  and the first client render uses the same values, so markup hydrates
  without mismatch. Measurement starts in `onMounted` with a
  `ResizeObserver` on the plot frame; the measured layout replaces the
  initial one in the next frame. The SVG keeps `width="100%"` and
  `height="100%"`, and grid cells are positioned in the same initial
  coordinates, so the server layout scales into the real box until then.
- `data-layout` follows the same rule, so a phone gets the wide layout until
  the first measurement. The legend renders in both layouts so this does not
  move page content outside the plot.
- Without an explicit `dir`, server markup is LTR ([RTL](#line-chart-rtl)).
- IDs come from `useId()`. Default text uses `locale` (default `'en-US'`), not
  the runtime's default locale.
- No `window`, `document` or `matchMedia` access during setup. The status
  element renders empty on the server.

### Mobile and touch

See [Pointer, touch and assistive technology](#line-chart-pointer). The plot
never scrolls horizontally; narrow layouts thin x ticks instead. The values
table may scroll horizontally inside its own region when there are many
series. Table buttons keep at least a 24×24 pixel target (the reference
theme uses 44 on coarse pointers).

## Performance

- **Representative scale.** The budget fixture is two series × 52 points
  (104 observation slots) with one missing observation and one zero. The
  first delivery supports up to 8 series × 260 points (five years of weeks);
  larger data needs the downsampling or virtualization this slice excludes.
- **Complexity.** Indexing, the dense value table, runs, ticks and direct
  label placement are O(series × points) per data or size change, never per
  frame or per keypress. Pointer inspection is O(series) per frame. A
  keypress changes the Tab stop, focused cell, guide and readout only.
- **Listeners.** One `ResizeObserver` on the plot frame, and delegated
  pointer, click and `keydown` listeners on the grid. While the readout is
  visible the chart joins the shared Escape layer stack. No scroll or
  resize listeners of its own; on the window only `beforeprint` and `afterprint`
  ([Print](#print)). Resize work is coalesced to one relayout per animation
  frame.

### Measurements and budgets {#line-chart-budgets}

**Method.** The implementation commits a fixture page and a script, run as
`pnpm bench:line-chart`. It loads the two-series, 52-week fixture in a
960-pixel container in the repository's Playwright Chromium, applies 4× CPU
throttling through the DevTools protocol, takes 105 runs of each measurement,
drops the first 5 as warm-up, and reports the median and 95th percentile:

1. **Render**: synchronous `mount()` plus a forced layout
   (`getBoundingClientRect()` on the root).
2. **Render to measured layout**: from the start of `mount()` to the DOM laid
   out at the measured size after the first `ResizeObserver` relayout
   (`initialSize` 640 differs from the 960 container, so this always
   includes one relayout).
3. **Resize relayout**: from the start of the animation frame scheduled by the
   `ResizeObserver` to the re-rendered DOM laid out, alternating the container
   between 960 and 375 pixels.
4. **Keyboard handler**: from the start of the `keydown` handler to the new
   cell focused, the readout updated and layout forced.
5. **Keyboard frames**: animation frames from the frame in which `keydown`
   was handled to the first frame that presents the update (1 means the next
   frame).
6. **Bundle**: `pnpm size`, gzip of a fixture that imports only
   `GhostLineChart` from built `@ghostvue/vue`.
7. **DOM size**: elements under the root with the table closed and open.

**Provisional baseline.** While drafting this specification, a throwaway
prototype of the planned DOM was measured with this method: a Vue
render-function component (not an SFC) with the decorative SVG drawing (line
runs with gaps, markers, ticks, guide, direct labels), the HTML grid layer of
104 positioned cells, the legend, the readout, and a table rendered only
when open with `tabindex="-1"` buttons and hidden context. It omitted pointer
handling, messages, validation, warnings and exposed methods. Environment:
Chromium 158.0.8127.88 headless (Playwright 1.63.0), Intel Xeon 2.10 GHz,
4 vCPU cloud container. Its bundle figure is an esbuild minified ESM bundle
with Vue external, gzip level 9.

| Measurement                | No throttling (median / p95) | 4× throttling (median / p95) |
| -------------------------- | ---------------------------- | ---------------------------- |
| Render                     | 4.3 / 5.4 ms                 | 16.6 / 25.8 ms               |
| Render to measured layout  | 19.1 / 19.8 ms               | 32.2 / 50.2 ms               |
| Resize relayout            | 2.6 / 3.3 ms                 | 9.8 / 15.8 ms                |
| Keyboard handler           | 0.7 / 1.1 ms                 | 3.5 / 5.6 ms                 |
| Keyboard frames            | p95 2, max 2                 | p95 2, max 2                 |
| Bundle (gzip)              | 2,615 bytes                  | —                            |
| DOM elements (closed/open) | 279 / 701                    | —                            |

**Budgets** at 4× throttling, set at about twice the prototype's figures and
rounded up, to leave room for the parts the prototype omitted:

| Measurement                | Budget                                    |
| -------------------------- | ----------------------------------------- |
| Render                     | median 35 ms, p95 55 ms                   |
| Render to measured layout  | median 65 ms, p95 100 ms                  |
| Resize relayout            | median 20 ms, p95 32 ms                   |
| Keyboard handler           | median 8 ms, p95 12 ms                    |
| Keyboard frames            | p95 at most 2, max at most 3              |
| DOM elements (closed/open) | 600 / 1,400                               |
| Bundle (gzip)              | review threshold 10,000 bytes (see below) |

**Re-baseline.** The implementation's first pull request runs the committed
script on a GitHub-hosted `ubuntu-latest` runner (the reference
environment), records the numbers in the pull request and in the guide, and
amends this section with them. Timing budgets then become twice that
measurement, rounded up, by the same rule. The script exits non-zero when a
median or p95 is over budget. Timing is not a required CI job, because shared
runners vary.

**Enforced in CI.** The DOM element counts (a Vue test at the budget
fixture) and the bundle budget. The bundle budget is the `pnpm size` entry
`@ghostvue/vue:GhostLineChart`, set by `pnpm size:write` (measured gzip +
10%, rounded up to the next 100 bytes). The prototype's 2,615 bytes are not
representative of the full component, so 10,000 bytes is a review threshold,
not a measured budget: an implementation whose entry exceeds it needs a
maintainer-approved amendment to this section. The entry is 15,500 bytes
today, which is the threshold that the
[later additions](#line-chart-additions-size) set.

## Composition

- Reuses `GhostVisuallyHidden` (status element, summary, table button
  context) and `useId`. The values table uses native table elements rather
  than `GhostTable` parts, to keep the chart's bundle to one import; it
  carries the same semantics.
- The roving Tab stop and grid key handling follow the row-focus grids in
  [Gantt](/specs/gantt#gantt-keyboard) and
  [Scheduler](/specs/scheduler#scheduler-keyboard), extended to two
  dimensions. No private mechanics are extracted by this work.
- The reference dashboard composes `GhostDataTablePreset` with its `#footer`
  layout slot listed in `layoutSlots`. The footer's `rowCount` is the
  table's filtered count (3 after searching); the 7 is the application's own
  count of the records it resolved. It also uses `GhostButton` ("Back to
  chart"), `GhostInlineAlert` (a failed request) and a heading with
  `tabindex="-1"`. None of them changes.
- `GhostDialog` restores focus to the originating cell or table button with
  its existing focus scope, because both are `HTMLElement`s.
- Activation follows the hand-off style of [Board](/specs/board): the
  component reports stable keys and the application owns records, policy and
  the next view.

## Worked fixture {#line-chart-fixture}

The fixture is shared by unit, Vue, browser and measurement tests and by the
reference example. Points are 52 weeks, keys `2027-W01` to `2027-W52`, labels
`Week 1` to `Week 52`, each with a description of its Monday-to-Sunday dates
in English (`Jan 4 to Jan 10` for week 1, `Jan 25 to Jan 31` for week 4,
`Dec 27 to Jan 2` for week 52). Series are **Platform** (`platform`) and
**Design** (`design`). Values are weekly closed issues under the dashboard's
applied filter ("Bugs"):

| Week | Platform        | Design |
| ---- | --------------- | ------ |
| 1    | 4               | 2      |
| 2    | 5               | 1      |
| 3    | (no entry)      | 3      |
| 4    | 6               | 0      |
| 5    | 3               | 3      |
| 6    | 0               | 0      |
| 7–52 | generated, 0–14 | 0–14   |

Week 5 is a tie and week 6 is a shared zero. Platform's week 4 is six issues,
`GV-1041` to `GV-1046`. The example's issue source holds records with
`team`, `closedWeek`, `labels` and `title`; the chart data is a count grouped
by team and week under the filter. The source pages results two at a time,
so the first response holds two records and the rest load on demand.

## Traces {#line-chart-traces}

### Keyboard: inspect, compare, activate

1. Tab into the plot: focus on "Platform, Week 1, Jan 4 to Jan 10: 4".
2. End, then Home: Week 52, then Week 1. Right Arrow three times: "Platform,
   Week 4, Jan 25 to Jan 31: 6". The readout shows Week 4 with Platform 6
   and Design 0.
3. Down Arrow: "Design, Week 4, Jan 25 to Jan 31: 0". The marker sits on the
   baseline. Up Arrow returns to Platform.
4. Left Arrow: "Platform, Week 3, Jan 18 to Jan 24: No data". The focused
   cell is a column band, the line has a gap between weeks 2 and 4, and the
   readout lists "Platform No data" and "Design 3". Enter: the status element
   announces "No data for Platform, Week 3. There is nothing to open."; no
   `activate`; focus stays.
5. Right Arrow, Enter: `activate` with
   `{ seriesKey: 'platform', pointKey: '2027-W04', value: 6, origin: 'plot' }`.

### Drill-down and return

1. On `activate`, the example stores the activation with a new request
   number, sets `openedPoint`, renders the results section with the heading
   "Platform · Week 4" and a loading status, and moves focus to the heading.
   Focus moves once, immediately, never when the response arrives.
2. It asks its issue source for every issue matching Platform, week 4 and the
   applied filter. With unchanged data the source returns all six records
   (`GV-1041`–`GV-1046`) across pages, although the first response held two.
   The count text "6 issues" appears (the heading's `aria-describedby`) and
   is announced through the example's status element.
3. "Back to chart" calls `focusPoint(activation, { origin: 'plot' })`, which
   returns `true`; focus is on "Platform, Week 4, Jan 25 to Jan 31: 6", and
   the cell has `aria-current="true"`. The results stay open until another
   activation replaces them or the filter changes.
4. **Out of order.** Activating Week 5 before Week 4's response arrives
   gives a new request number; Week 4's late response is ignored, and the
   section shows Week 5 only.
5. **Failure.** A failed request shows an inline alert with "Try again" under
   the heading; "Back to chart" still works.
6. **Filter change.** Changing the dashboard filter closes the results and
   clears `openedPoint`; focus stays on the filter control, and the chart
   reloads under the new filter.

### A seventh match after charting

1. Before activation, the fixture closes `GV-1047` in Platform, week 4. The
   chart still shows 6 because the example has not reloaded it.
2. Activation reports `value: 6`. The source returns seven records; the
   results show "7 now · 6 when charted".
3. Searching the table for a term in three titles shows "3 of 7" (the
   preset footer's filtered `rowCount` and the example's count); clearing
   search shows seven. The chart, `openedPoint` and the activation are
   unchanged by either.
4. When the example reloads the chart data, Platform, Week 4 reads 7; the
   open results keep "6 when charted" because that came from the activation.

### Zero

A pointer user opens the table and clicks the "0, Design, Week 4" button:
`activate` with `value: 0, origin: 'table'`. The source returns no records;
the results show "0 issues" with an empty table. "Back to chart" calls
`focusPoint(activation, { origin: 'table' })`, which focuses the same table
button. Enter on "Platform, Week 6, Feb 8 to Feb 14: 0" in the plot
activates the same way with `origin: 'plot'`.

### Pointer and touch

- A mouse hover near Week 4 at Platform's height inspects Platform, Week 4. A
  click inside its marker box focuses that cell and emits the same activation
  as Enter. Near Week 3 only Design is measured, so Design, Week 3 is
  inspected and a click focuses it, activating only inside Design's marker
  box. Platform, Week 3 is reached from there with Up Arrow, or read in the
  readout.
- Week 5 is a tie at 3. A click on the shared marker, with neither focused,
  focuses and activates Platform, and the dashboard moves focus to its
  results heading. To open Design, Week 5, the user presses "Back to chart"
  (focus returns to Platform, Week 5), presses Down Arrow, and clicks the
  marker: the focused-box rule resolves to Design. A mouse-only user uses
  the "3, Design, Week 5" table button.
- With Platform, Week 3 (missing) focused, a click on Design, Week 3's marker
  resolves by the inspection rule (rule 2 does not apply, because Design is
  measured there) and activates Design, Week 3.
- On a phone at 375 pixels, a tap near Week 4 focuses and inspects Platform,
  Week 4 without activating; a second tap three pixels to the right still
  falls inside the focused box and activates it. A vertical swipe scrolls the
  page.
- VoiceOver on iOS: swiping reaches "Design, Week 4, Jan 25 to Jan 31: 0". If
  the double tap arrives as a bare `click` on that cell, it activates exactly
  Design, Week 4 with no second tap; if it arrives as a pointer press, press
  resolution applies. Which one arrives is recorded by the manual checks.

### Route and dialog destinations

- **Route.** A consumer's `activate` handler navigates to
  `/issues?team=platform&week=2027-W04&from=plot`. The chart view unmounts.
  On Back, the view remounts, loads the chart data, and once the chart has
  rendered it (`await nextTick()` after the data arrives) calls
  `focusPoint({ seriesKey, pointKey }, { origin })` from the URL, falling
  back to `focusPlot()` when it returns `false`.
- **Dialog.** A consumer opens a `GhostDialog` from `activate`. The dialog's
  focus scope records the focused plot cell. On close, focus returns to that
  cell. If the chart data changed while the dialog was open so that the cell
  is no longer rendered, the dialog cannot restore it; the consumer then
  calls `focusPoint(activation, { origin: activation.origin })` after
  `update:open(false)` and `nextTick()`, falling back to `focusPlot()`.

### Data change while focused

With focus on "Design, Week 52, Dec 27 to Jan 2" (its value), the application
removes the Design series. The Tab stop moves to the series now at index 1,
clamped to index 0 (Platform), at Week 52; focus follows and the screen reader
reads Platform's Week 52 cell. After `nextTick()`,
`focusPoint({ seriesKey: 'design', pointKey: '2027-W04' })` returns `false`,
and the example falls back to `focusPlot()`.

## Test plan

The fixture above is shared by Vue and browser tests. Browser tests press
every documented key and assert real focus with `toBeFocused()` and ARIA
state.

**Framework-neutral unit tests (internal model).**

- Indexing: duplicates (series, points, values) dropped first-wins; unknown
  point keys and non-finite values dropped; dense table with missing slots.
- Runs: gaps split lines; a single value between gaps is an isolated marker;
  all-missing series draw nothing.
- Automatic domain includes zero; negative values extend it; all-missing data
  gives `[0, 1]`; fixed domain clips and flags.
- Ticks: steps of 1, 2 and 5, integer-only for integer data, about one per 40
  pixels; x tick thinning at 960 and 375 pixels for 52 points always
  includes the first.
- Direct label collision pushes labels apart in series order; RTL placement.
- Press resolution: focused-box rule first, for a measured focused
  observation only; a focused missing observation takes a press only at its
  own point when no series is measured there (a press on Design, Week 3's
  marker with Platform, Week 3 focused resolves to Design); nearest point by
  x, nearest measured series by y, ties to the earlier series; all-missing
  point;
  24×24 activation box; a second tap at 5-pixel point spacing, 3 pixels off,
  resolves to the focused value; the week 5 tie resolves to the focused
  series.
- Tab stop repair after series and point removal and reorder.
- Default `messages` text for the fixture's cells (with descriptions),
  summary, table button context and announcements.

**Vue component tests.**

- Rendering of the fixture: summary, grid, rows, cells and counts; names,
  indexes, `tabindex`, cell positions; `aria-current` from `openedPoint`;
  hooks and state attributes including `data-activatable`; legend samples;
  direct labels in wide and their absence in narrow and `never`; `dir="rtl"`
  mirroring.
- `activate` payloads for Enter, a mouse press, a focused-box touch tap, a
  programmatic `click()` on a cell, and table buttons; not emitted for
  missing, non-activatable, far-away presses or first taps; the matching
  announcements.
- `activatable` as boolean and function (typed measured observation);
  `formatValue`, `locale`, `xLabel`, `yLabel`, `messages` overrides.
- `v-model:valuesTableOpen` controlled and uncontrolled; `visible` mode;
  table structure, captions, scopes, `tabindex="-1"` buttons and "No data".
- Exposed methods: `focusPoint` for plot and table origins, with the table
  closed, with unknown keys, after a same-tick data change (`false` before
  `nextTick`, correct after), after unmount and remount, and before the first
  measurement; `focusPlot` on empty.
- Escape handled only while the readout is visible, through the shared
  Escape layer stack; not handled otherwise.
- Empty state and transitions into and out of it with focus inside.
- Development warnings for each dropped input.
- DOM element counts at the budget fixture (closed and open table).

**Browser tests (Playwright).**

- Every key in the [keyboard table](#line-chart-keyboard), including edges,
  Ctrl+Home/End, Escape and Enter on zero, missing and non-activatable cells;
  page scroll unchanged by arrow keys at edges; swapped arrows in RTL.
- Tab order: exactly one plot Tab stop and the disclosure button, unchanged
  when the table opens, preserved after leaving and re-entering.
- Mouse hover readout, moving onto the readout keeps it, Escape hides it
  with focus outside the plot, and inside a `GhostDialog` the first Escape
  hides the readout and the dialog stays open; press activation inside the
  marker box only; the week 5 tie through the focused-box rule with
  Platform focused (a real mouse press does not move focus to Design's
  overlapping cell on `mousedown`); a press on a measured marker with a
  missing cell focused.
- A drag of more than 4 pixels inside one cell neither activates nor counts
  as an assistive click. After a right-click, a touch pan starting on the
  plot, or a press released outside the grid, `dispatchEvent('click')` on a
  cell activates it.
- A horizontal mouse sweep along the top row of the plotting region inspects
  every point in turn. From the start-side and end-side edges of a point's
  slot, moving straight up into the band and onto the readout keeps the same
  point and the readout; leaving the band hides it.
- The plotting region's box is identical with the readout hidden and shown,
  at 375 and 960 pixels, and the readout's box lies inside the band for the
  reference fixture at both widths.
- A touch tap and a mouse click at fractional client coordinates (page zoom
  125%) are handled once by press resolution: the first tap only focuses.
- After a touch scrub, or a mouse press that starts outside the grid and is
  released over it, `dispatchEvent('click')` on a cell activates it.
- Touch: tap, scrub and second-tap activation with `touch-action: pan-y`.
- `click()` dispatched on a gridcell for measured, zero, missing and
  non-activatable cells.
- `GhostDialog` opened from a plot cell's `activate` returns focus to the cell
  on close, also after resizing the container and replacing `series` with
  equal keys while it is open.
- The reference dashboard: pointer and keyboard activation of Platform, Week
  4 open the same six IDs; focus on the results heading immediately; Back to
  chart restores the cell; the seventh-match and "3 of 7" search flows; zero
  opens empty results; Enter on Week 3 stays put; an out-of-order response is
  ignored; a failure shows the alert and Back to chart still works; a filter
  change closes the results.
- Narrow (375) and wide (960) layouts: `data-layout`, legend, ticks, readout
  placement, no horizontal page scroll.
- Every example with the root font size doubled, at 375 and 960 pixels: no two
  axis labels overlap, none overlaps an axis title or leaves the plot, and the
  readout stays inside its band. Boxes are compared with a tolerance of a
  quarter of the label size, which is line-box padding, not glyphs. At the
  default size the visual baselines do not change.
- Unit: a variable in `px`, as a plain number and in `rem`; a set variable is
  not multiplied; labels under 12 pixels keep the default layout; a tick size
  set only under `[data-layout='narrow']` is used after the layout switches,
  without a resize.
- Axe on the reference dashboard with the table closed and open, in light
  and dark.
- Grid and cell roles and names in Chromium, Firefox and WebKit through
  `getByRole('gridcell', { name })`.

**Accessibility and keyboard evidence.** Keyboard evidence entries for the
manifest, a focus ring contrast check in the reference theme, and the manual
checks listed under
[Assistive technology expectations](#assistive-technology-expectations)
before promotion beyond `experimental`.

**SSR and hydration.** Server-render the fixture and hydrate without
mismatch warnings; markup uses `initialSize` and LTR without `dir`; first
measurement relayouts without remounting; no browser globals touched during
setup (a `node` environment test).

**Type tests.** `TSeries` and `TPoint` inferred from props and preserved in
`activate`, `activatable`, `formatValue` and slot props; `activatable` and
`formatValue` receive `value: number`; `openedPoint` and `focusPoint` accept
`LineChartActivation`; `valuesTableOpen` binds to a `boolean` ref under
`strictTemplates`; wrong key types fail to compile.

**Measurements.** `pnpm bench:line-chart` with the
[budgets](#line-chart-budgets), and the `pnpm size` budget entry.

## Documentation plan

- Canonical spec at `docs/components/line-chart-spec.md` and a public guide at
  `docs/components/line-chart.md` with generated API tables.
- Executable examples under `examples/line-chart/`: a read-only two-series
  chart with a gap and a zero; and the weekly issue closures dashboard with
  drill-down into `GhostDataTablePreset`, "Back to chart", the seventh-match
  flow, loading and failure, and narrow and wide layouts.
- Guide sections: data shape and why missing is "no entry", zero versus
  missing, keyboard model and Tab order, pointer, touch and screen-reader
  activation, ties, non-color cues and theming series, the values table,
  wiring activation to an inline table, a route or a dialog and returning
  focus, charted versus current counts, RTL, SSR sizing, and the measured
  performance. A testing note explains that Playwright's
  `getByRole('gridcell').click()` performs a real pointer press, which goes
  through press resolution, while `dispatchEvent('click')` is a bare click.
- A playground section exercising data changes while focused, `yDomain`
  clipping, many series, RTL and the empty state.
- All example text in English.

## Compatibility and release impact

- New additive exports in `@ghostvue/vue`, released as `experimental` with a
  minor Changeset when implemented. This specification changes no existing
  component.
- **Room for later work.** `LineChartMarker` and `LineChartDash` are unions so
  more cues can be added; `origin` is a union so a further activation
  surface can be added. Adding a union member is a type-level change for
  exhaustive consumer `switch` statements and ships with a Changeset that
  says so. A time-scaled x axis or selection would be new props.
- **Package boundary.** All code lives in `@ghostvue/vue`; no new package and
  no new runtime dependency.

## Implementation gate {#line-chart-implementation-gate}

Implementation is one piece of work that waits for this specification to be
merged on `master` with `specStatus: approved`, `approval.evidence`, and no
blocking `unresolvedQuestions`. It delivers the component, the reference
dashboard example, the guide, playground, manifest, generated API docs, the
measurement fixture and script, the re-baselined budgets, and a Changeset
together, with the evidence in the [test plan](#test-plan).

The dependent work is tracked outside the public issue queue, so this change
adds no `implementationGates` entry to `.github/release-scope.json`; this
section is the gate record.

## Open architectural questions

**Resolved 2026-12-06.** The maintainer approved each decision below as
written. The alternatives stay listed as the record of what was considered.

### Decisions for review {#line-chart-decisions}

1. **L1: One `GhostLineChart` for this slice, no chart foundation.** The
   component owns its layout and SVG. Alternative: extract a shared scale,
   axis and series layer first, which designs for chart types not yet
   specified.
2. **L2: Ordered `points` plus sparse `values` keyed by point; absence is
   missing.** Alternative: dense arrays aligned by index with `null` for
   missing, which breaks silently when one series is shorter, or a flat list
   of observations, which needs a separate series list for labels anyway.
3. **L3: An ARIA grid (series rows, point cells) in a positioned HTML layer
   over a decorative native SVG drawing,** with a roving Tab stop. HTML cells
   are reliably focusable and readable across browsers and screen readers,
   receive synthesized clicks, and are restored by existing focus scopes.
   Alternatives: grid roles on SVG `<g>` elements, which have weaker
   VoiceOver and Safari support and are not `HTMLElement`s for focus
   restoration; `role="application"`, which removes every reading aid; one
   focusable image with a live region, which has no stable focus to return
   to.
4. **L4: Up/Down follow series order,** matching the legend, readout and
   table. Alternative: the vertical order of values at the current point,
   which changes as lines cross and has no place for missing values.
5. **L5: Activation is an opt-in `activatable` prop and an `activate` event
   with keys, the charted value and the origin; the application picks the
   destination and returns with `focusPoint`.** Alternative: a built-in
   drill-down panel, which would make the chart own records and their table.
6. **L6: Missing observations are focusable cells** that say "No data" and
   announce that there is nothing to open. Alternative: skip them, which
   hides gaps from keyboard and screen reader users.
7. **L7: The chart renders the exact-values table, behind a disclosure by
   default, with `tabindex="-1"` activation buttons,** like Gantt's Edit
   dates button. Keyboard users activate from the plot, so the table adds no
   Tab stops. Alternatives: Tab-reachable buttons, which add up to 103 Tab
   stops at the budget fixture; a roving table, which is a second composite
   widget; always visible, which doubles every dashboard's length; or an
   app-supplied table, which leaves the equivalent to each consumer. Changed on
   2026-12-27: a page that has its own table can
   [leave the chart's out](#values-table-none).
8. **L8: Pointer activation needs a press inside the value's 24×24 marker
   box; touch activates with a tap inside the already focused box;
   synthesized clicks act on their target cell.** Alternative: activate on
   any click or first tap, which opens records from stray presses on a dense
   plot.
9. **L9: Marker shape and dash pattern per series, a legend always, and
   direct labels when wide.** Alternative: legend only, which relies on
   matching colors or shapes across distance. Changed on 2026-12-27:
   [one series has no legend](#single-series-legend).
10. **L10: Lay out in measured CSS pixels with a `ResizeObserver`;** server
    render at `initialSize`. Alternative: a fixed `viewBox` scaled to fit,
    which stretches text and markers and cannot thin ticks for narrow
    widths.
11. **L11: Straight segments, and an automatic y domain that includes
    zero.** Alternatives: smoothed curves, which invent values between
    weeks; or a domain fitted to the data, which exaggerates small changes
    and lifts zero off the baseline.
12. **L12: Internal composable.** Only `GhostLineChart` and its types are
    exported; a `useGhostLineChart` escape hatch waits for a demonstrated
    need.
13. **L13: Provisional budgets from a measured prototype, re-baselined on the
    reference runner by the implementation,** enforced in CI for bundle and
    DOM size and by a reported script for timing. Alternative: timing budgets
    as a required CI job, which flakes on shared runners.
14. **L14: No themed `GhostLineChart` in the first delivery.** The reference
    example styles the parts. Alternative: ship a themed preset now, which
    fixes series colors before the dashboard is reviewed. A
    [themed recipe decision](#line-chart-themed-recipe-decision) kept this
    after delivery, until the themes had series colors. The
    [themed recipe amendment](#line-chart-themed-recipe-amendment) then added an
    opt-in stylesheet.
15. **L15: A press inside the focused cell's box resolves to the focused
    observation;** otherwise nearest point, nearest measured series, ties to
    the earlier series. Tied values are always reachable by keyboard and the
    table, and a mouse-only user reaches a later tied series through its
    table button. On a phone, a second tap aimed at a neighbor inside the
    focused box activates the focused value; dragging moves the inspection.
    Alternatives: cycle through tied series on repeated taps, which conflicts
    with second-tap activation; or ignore focus and always resolve by
    proximity, which makes second taps on a phone land on neighbors.
16. **L16: The plot mirrors in RTL and Left/Right swap,** following Gantt.
    Alternative: always lay the plot out left to right with visual arrows,
    which differs from the other planning views.
17. **L17: The readout lives in a band above the plotting region,** aligned
    with the guide line, so it never sits in the pointer's inspection path
    and can be hovered by moving straight up. Alternative: a floating readout
    beside the guide line inside the plot, which either blocks inspection
    while the pointer travels toward it or moves away before it can be
    hovered.

## Approval {#approval}

Approved by @zprue743 on 2026-12-06, at the revision merged in
[PR #808](https://github.com/zprue743/ghostvue/pull/808), after independent
reviews whose recommended changes were all applied. Decisions L1–L17 take the
option described in
[Open architectural questions](#open-architectural-questions). This is design
approval of the public API only. It releases the
[implementation gate](#line-chart-implementation-gate) and is not merge
approval of any implementation.

## Themed recipe decision (approved) {#line-chart-themed-recipe-decision}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-16.** The decision text merged in
> [PR #878](https://github.com/zprue743/ghostvue/pull/878) is accepted as written: no recipe stylesheet yet,
> a token-correct docs-only styled example now, and a series color token
> proposal before any recipe amendment. This is design approval only: it
> assigns no implementation release and is not merge approval of any
> implementation.
>
> The opt-in recipes approved for the other
> headless composites (see the
> [Gantt](/specs/gantt#gantt-themed-recipe-amendment),
> [board](/specs/board#board-themed-recipe-amendment) and
> [query builder](/specs/query-builder#query-builder-themed-recipe-amendment)
> amendments) raised the same question for the line chart. This section
> decides **not** to add a recipe stylesheet yet. Instead, the examples
> become a correct, token-based styled example that apps copy, and a recipe
> is reconsidered once the themes define series colors. The
> [non-goal](#non-goals) and [L14](#line-chart-decisions) stay as they are,
> and nothing in the approved public API changes.

### Why not a recipe yet {#line-chart-recipe-reasons}

- **No series colors in the palettes.** A recipe colors series by
  `data-series-index` and may read semantic tokens only. The semantic tokens
  have no categorical or chart colors. The only hues are `primary` and the four
  status tones. Of the text and border values a line could use, only `primary`
  changes between the flagship palettes: the status text and border tones
  (`text.info`, `border.danger` and the like) come from the shared palette sheet
  and are the same in every palette. They also carry meaning: coloring a team's
  series `danger` suggests a problem that the data does not show. In the default
  palette, `primary` (`#1d4ed8`) and `info` (`#0369a1`) are both blues. In the
  mono palette, `primary` is near-black (`#171717`), close to the text color. A
  recipe would either reuse status meanings, hard-code colors outside the token
  system, or need new tokens, which are a themes design decision (DTCG tokens,
  `defineTheme` inputs and contrast checks in every palette and mode), not a
  recipe.
- **The non-color cues already carry the hard cases.** Lines and markers use
  `currentColor`, and every series has a marker shape and dash pattern
  ([L9](#line-chart-decisions)). Under `forced-colors: active` an unstyled
  series follows the forced text color, and so does a series colored with
  the palettes' tokens, which map to system colors there. The browser does
  not replace a color a stylesheet sets on the SVG parts, so a stylesheet
  that colors series or axis text another way sets them to `CanvasText`
  under forced colors, as the examples do. Every series then resolves to the
  same system color, so the markers and dashes carry the distinction there.
  (Corrected 2026-12-24 in
  [PR #1026](https://github.com/zprue743/ghostvue/pull/1026), approved that day
  on behalf of @zprue743 under the maintainer's delegation for 0.8.0: this
  said every series resolves to the same system color whether or not a stylesheet colors it.
  A Chromium check with `forcedColors: 'active'` showed that series and tick
  colors set by a stylesheet are kept.) In print, strokes and
  markers are foreground and print without background graphics. Only the focus
  band of a missing value is a fill, and it shows only on focus. `data-dir` and
  the chart's own mirroring handle RTL, and the chart reads its [geometry
  variables](#rendering-and-customization) in pixels, so a density-aware recipe
  would only add pixel values per density.
- **Most of what remains is small.** Without series colors, a recipe would
  style the legend layout, tick and axis text, the focus ring, the readout
  box and the table toggle and buttons. The examples' stylesheet for that is
  about 190 lines (about 1.0 kB minified gzip), and its readout placement
  and plot height are layout choices apps tune.

### The styled example today {#line-chart-styled-example}

The examples (`line-chart/read-only` and `line-chart/weekly-closures`) read
six custom properties that no palette defines: `--ghost-accent-solid-bg`,
`--ghost-warning-fg`, `--ghost-success-fg`, `--ghost-danger-fg`,
`--ghost-surface-muted-fg` and `--ghost-focus-ring`. The guide's
[series snippet](/components/line-chart#series-cues) reads the first two. On
a themed page they fall back to `LinkText`, three fixed hex colors,
`GrayText` and `Highlight`, so the "themed" chart does not follow the
palette. The palettes set `color-scheme`, so the system-color fallbacks
follow the color mode, but the three hex fallbacks do not. In dark mode,
series 3 falls back to `#b3261e`, which has 2.87:1 contrast against the
default palette's dark surface (`#0d1219`), under the 3:1 minimum for
graphics.

### Decision {#line-chart-recipe-proposal}

1. **Now: a docs-only styled example.** The examples share one stylesheet that
   reads only defined semantic tokens. They keep their four input custom
   properties, `--line-chart-demo-series-0` to `-3` on the chart root, which are
   example-local names, not library API. Their defaults change to named, defined
   tokens. For an example that apps copy and adjust, the status-tone caveat
   above is accepted, and the guide says to replace the defaults with the app's
   own series colors. Each default has at least 3:1 contrast against
   `surface.bg` in every flagship palette and mode. Adjacent series are checked
   against each other with the same 3:1 target; the check records any pair the
   defined tokens cannot separate, where the marker and dash cues carry the
   distinction. The example also gets a `forced-colors` rule that replaces the
   box-shadow focus ring with a `Highlight` outline, because forced colors
   removes box-shadows and the focused cell has no indicator there today. The
   guide's series snippet uses the same tokens. This is a docs change;
   `@ghostvue/themes` does not change.
2. **Later: a recipe, after series tokens.** A proposal for categorical
   series color tokens in `@ghostvue/themes` comes first: how many, how they
   derive from a `defineTheme` palette, and contrast of at least 3:1 against
   the surface and between neighboring series in every palette and mode. A
   line chart recipe amendment follows that proposal, with the same contract
   shape as the other opt-in recipes (file, opt-in list, scope
   `[data-ghost-line-chart]`, `ghostvue-theme` layer with zero specificity,
   states, forced colors, print and a bundle budget).

   _Update, 2026-12-23:_ the
   [series color tokens](../plans/series-color-tokens.md) are approved and in
   the themes as `chart.series.0` to `chart.series.3`. The examples and guide
   use them, so the status-tone caveat no longer applies.

   _Update, 2026-12-25:_ the
   [themed recipe amendment](#line-chart-themed-recipe-amendment) is approved.

Alternative: an opt-in `recipes/line-chart.css` now that colors series with
`primary` and the status tones. It would ship the problems in the first
bullet of [Why not a recipe yet](#line-chart-recipe-reasons), and changing
series colors after release would change every themed chart that imports it.

## Themed recipe amendment (approved) {#line-chart-themed-recipe-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25, implemented.** It covers this chart and the
> [bar chart](/specs/bar-chart#bar-chart-themed-recipe-amendment). This is design
> approval only and not merge approval of any implementation.

Without it an app copies about 200 lines of CSS from an example to make a chart match
its theme. The [decision of 2026-12-16](#line-chart-themed-recipe-decision) held a
stylesheet back until the themes had series colors. They have them since 2026-12-23.

- **Files.** `recipes/line-chart.css` and `recipes/bar-chart.css`, in
  `@ghostvue/themes`. They are opt-in like the
  [Gantt](/specs/gantt#gantt-themed-recipe-amendment) and
  [board](/specs/board#board-themed-recipe-amendment) recipes: not in `default.css`
  and not in the all-in import. Nothing changes for an app until it imports one.
- **No new component API.** The files style documented parts and state attributes only,
  under a theme scope and `[data-ghost-line-chart]` or `[data-ghost-bar-chart]`. Both
  attributes become documented styling hooks.
- **The app always wins.** Rules are in the `ghostvue-theme` layer with zero
  specificity. An app that copied the example CSS can add the import, and its own
  rules stay in force.
- **Colors.** Series 1 to 4 read `chart.series.0` to `chart.series.3`. A fifth series
  starts again and keeps its own marker, dash or fill pattern. Text, lines, focus
  ring, readout, table and buttons read the existing semantic tokens, so every palette
  and color mode works without extra rules. An app changes a series color by setting
  `--ghost-chart-series-0` to `-3` on the chart.
- **Size.** The plot is 20rem high, and 16rem in the chart's narrow layout. One custom
  property for each chart changes it: `--ghost-line-chart-plot-height` and
  `--ghost-bar-chart-plot-height`. Horizontal bars get 2.5rem for each row counted in
  `--ghost-bar-chart-rows`, which the app sets, because CSS cannot count the rows.
- **Forced colors and print.** The rules of the examples move over: the forced text
  color for every series, and outlines in place of shadows.
- **Later parts.** Each of the [0.9.0 additions](#line-chart-additions) (areas, bands,
  marked points, value labels, legend buttons) brings its own rules in the change that
  builds it, or in the change that adds the stylesheet if that comes later.
- **The headless examples stay** with their own CSS. Each chart gets one more example
  that uses the stylesheet.
- **Checks.** Visual references in light and dark, narrow and wide, right to left and
  forced colors; an axe scan; a test that one app class overrides a rule; and a size
  limit for each file, estimated at 1.5 kB compressed.

**Not included:** a stylesheet for the [sparkline](/specs/sparkline),
[bullet](/specs/bullet-chart), [pie](/specs/pie-chart),
[scatter](/specs/scatter-chart), [combo](/specs/combo-chart) and
[heatmap](/specs/heatmap). They got theirs later, see
[Recipes for the other six charts](#chart-recipes-amendment).

**Alternative not taken:** keep copying from the examples. It costs nothing to
maintain, but each app has to copy every fix to the example CSS again.

## Recipes for the other six charts (approved) {#chart-recipes-amendment}

> [!NOTE]
> **Approved for `0.10.0` on 2026-12-29** in [PR #1402](https://github.com/zprue743/ghostvue/pull/1402),
> on behalf of @zprue743, who chose the six recipes on 2026-12-27 and on 2026-12-28 asked for
> 0.10.0 contracts to go ahead without a separate approval. An independent review came
> first, and its findings were applied. **Implemented** in the same pull request.

The combo, scatter, bullet and pie chart, the heatmap and the sparkline ship with example
CSS to copy: about 850 lines for all six. An app that copied it gets none of the later
fixes. These charts get what the line and the bar chart have since `0.9.0`: one import each.

```ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/combo-chart.css'
```

```vue
<div class="ghost-themed-scope">
  <GhostComboChart label="Sales and plan" :points :bars :lines />
</div>
```

### What each file sets {#chart-recipes-files}

The contract is that of the [recipes for the line and bar chart](#line-chart-themed-recipe-amendment):
opt-in, no new component API, below every rule of the app that is not in a layer, semantic
tokens only, and no effect outside a theme scope. The table has what differs. The
custom properties are set by the app, on the chart or on anything around it. A recipe
reads them and never sets them.

| File in `recipes/`  | Starts at                  | Size                                                            | Default                                      |
| ------------------- | -------------------------- | --------------------------------------------------------------- | -------------------------------------------- |
| `combo-chart.css`   | `data-ghost-combo-chart`   | `--ghost-combo-chart-plot-height`                               | A third of the chart's width, at least 16rem |
| `scatter-chart.css` | `data-ghost-scatter-chart` | `--ghost-scatter-chart-plot-height`                             | 45% of the chart's width, at least 18rem     |
| `bullet-chart.css`  | `data-ghost-bullet-chart`  | `--ghost-bullet-chart-bar-height`                               | 1.75rem                                      |
| `pie-chart.css`     | `data-ghost-pie-chart`     | `--ghost-pie-chart-size`: width of the drawing, which is square | 13rem                                        |
| `heatmap.css`       | `data-ghost-heatmap`       | None: the text and the number of cells decide                   |                                              |
| `sparkline.css`     | `data-ghost-sparkline`     | `--ghost-sparkline-width` and `--ghost-sparkline-height`        | 6rem and 1.5rem                              |

The six attributes are on the roots already and become documented styling hooks.

- **Series colors** are `chart.series.0` to `chart.series.3` by position, and a fifth
  series starts again, up to the 12 slices a pie chart is meant for. The combo chart
  counts its bars first and then its lines. An app changes one by setting
  `--ghost-chart-series-0` to `-3` on the chart.
- **A sparkline** has the first series color. Without a recipe it has the color of the text
  around it, and `color: inherit` on the sparkline brings that back. It still sits in a line
  of text like a word. In a tile, `--ghost-sparkline-width: 100%` makes it fill the tile.
- **Shades of the heatmap** are `chart.scale.0` to `chart.scale.4` with their text colors,
  spread by `data-level-count` as [its contract says](/specs/heatmap#heatmap-colors). The
  chart's background is `surface.bg`, because the faintest shade nearly blends in on a
  muted panel. Padding and corners around it belong to the app.
- **Width** belongs to the app, except for the drawing of the pie chart and the sparkline.
  The combo chart, the scatter chart and the heatmap adapt to their own width, so they need
  a parent that gives them one, as the line and bar chart do with their recipes.
- **A narrow combo or scatter chart** gets more room above the plot for a readout that
  wraps. The room for the axis labels stays the chart's own, which grows with the text. An
  app changes it with the chart's documented properties, such as
  `--ghost-combo-chart-line-axis-size`.

### One source for shared parts {#chart-recipes-shared}

The charts have rules in common for the legend, the buttons, series colors, axis text, the
box of the readout, the values table and the text of an empty chart. These rules are
written once in the source of `@ghostvue/themes`, for the line and bar recipes too, and
the build puts what a chart needs into its file. What differs on purpose stays with the
chart:

- rows of the readout have the series color in the line chart, and normal text next to a
  sample of the color in the bar and combo chart;
- the readout of the scatter chart stays at the start of its band, and the one of the
  heatmap is a line of bold text without a box;
- the tables of the bullet and pie chart keep numbers aligned to the end and a muted
  head.

So:

- each file works alone, and no recipe needs another one;
- any combination of these files, in any order and next to `default.css`, gives the same
  result as each file alone;
- the line and bar recipes look as before, except that a 9th to 12th series now has a color.

There is no public file for the shared rules, because it would be a second import to
forget.

### Forced colors and print {#chart-recipes-modes}

- **Forced colors.** Series and text drawn as SVG take `CanvasText`, also when the app set
  its own series color, and casings take `Canvas`. Patterns, markers and dashes tell the
  series apart. Focus is an outline in `Highlight`. The heatmap has no shades there: every
  cell has a border, a dashed one when it has no value, and the numbers are the only cue.
  With `showValues` off only the readout and the names have them, as
  [its contract says](/specs/heatmap#heatmap-colors).
- **Print.** The button for the values table is hidden, and a plot, a pie or a bar is not
  split between pages. The heatmap asks the browser to print its shades, because
  browsers leave out backgrounds and the shades are the data. A heatmap wider than the
  page is cut off at its edge, as it is today. The examples have no print rules, so the
  rest is new.

### Examples and guides {#chart-recipes-examples}

Every example of the six charts uses the recipe instead of its own copy, and keeps only
the CSS of the page around the chart. Each guide gets a "Theme recipe" section like the
one of the line chart, and keeps its short CSS sample for an app without a GhostVue
theme. The sample of the heatmap grows to all levels, their spread and forced colors,
because the guide sends such an app to the examples today.

The examples look as before, with these differences. An app that replaces its copy with
the import sees them too:

- buttons, legend, readout and values table of the combo and scatter chart look as in the
  line and bar recipes: control sizes and spacing that follow the density, a shadow under the
  readout, and a hover color. The spacing of the heatmap's legend is the same;
- in the values table of a scatter chart whose points can be opened, only the opened one is
  bold;
- a narrow combo or scatter chart has the extra room for its readout above the plot and not
  inside it, so it is a little taller, and its axes keep their default room. Examples that
  need more room for the marks on a phone with large text set the axis size themselves;
- the text of an empty chart is muted, centered and has space around it;
- slices of a pie chart and parts of a bullet chart have the text color in forced colors;
- the text is in the font of the theme, and in its small size (0.8125rem, was 0.875rem);
- spacing in the tables of the bullet and pie chart comes from the theme and follows the
  density, except between the columns of the pie chart;
- the sparkline in the table example has the first series color in place of the text color.

An app that keeps its copy sees no change, because nothing loads a recipe on its own. If it
adds the import and keeps the copy, its own rules win, and what they don't set comes from
the recipe.

### Not included {#chart-recipes-not-included}

- New charts, new color tokens, and a themed component in `@ghostvue/themes/components`.
- A layout for a chart in a card or tile. That is page CSS.
- A headless example for each chart with full CSS. The copy in the docs is what this
  replaces, and it would have to be kept in step by hand.

### Evidence {#chart-recipes-evidence}

- Pictures of each example before and after, in light and dark, default and comfortable,
  with every difference on the list above. Pictures of the five charts with a layout right to left
  and in forced colors.
- `tests/integration/chart-recipe-parts.test.ts`: every copy of a shared rule is the same as
  its source, and each is used by two recipes or more.
- `tests/integration/ghost-chart-theme-css.test.ts`, for all eight recipes: one layer, zero
  specificity, documented parts and states only, no size set by the recipe, colors from
  tokens, logical properties, no motion, and a chart color for twelve series.
- `tests/e2e/theme-recipe-order.spec.ts`: the same computed styles before and after
  `default.css` for each file, and for all eight on one page in two orders.
- `tests/e2e/chart-recipe.spec.ts`: sizes and series colors set by an app, also in the
  narrow layout, the place of the readout, a phone's width in both directions, touch
  sizes, a pie chart with 12 slices, forced colors, print, and an axe scan of each chart in
  every palette and mode.
- Text at 200% on a phone and a tablet stays readable in the examples of the combo and
  scatter chart (`tests/e2e/ghost-combo-chart.spec.ts` and `ghost-scatter-chart.spec.ts`).
- A size limit for each file, compressed: 1.75 kB for the combo chart, 1.52 kB
  for the scatter chart, 1.25 kB for the heatmap, 0.9 kB for the pie chart, 0.8 kB for the
  bullet chart and 0.28 kB for the sparkline. The bar recipe goes from 1.75 kB to 1.8 kB for
  the colors of the 9th to 12th series. `default.css` does not grow.

The change is a minor Changeset for `@ghostvue/themes`.

## Reference lines amendment (approved) {#line-chart-reference-lines-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-23.** The amendment text merged in
> [PR #951](https://github.com/zprue743/ghostvue/pull/951), after an independent
> review, is accepted as written, including the proposed answers to the review
> questions. **Implemented**: `referenceLines` ships in `@ghostvue/vue` with a
> minor Changeset. This is design approval only: it assigns no implementation
> release and is not merge approval of any implementation.
>
> The amendment adds a small `referenceLines` prop of `{ value, label }`
> entries for horizontal lines on the y axis only. They are drawn behind the
> series, are not focusable, stay out of the legend and point navigation, and
> are named once in the accessible description and once in the values table
> caption. Vertical lines, bands and per-point annotations are not added.
> Approval narrowed the [non-goal](#non-goals) as stated below. The amendment
> adds one optional prop, two exported types and one member of the exported
> `LineChartMessages` type, so the implementation carries a minor Changeset
> for `@ghostvue/vue`.

### Problem {#line-chart-reference-lines-problem}

An application that must show a limit on a chart, such as "capacity is 8
issues a week", has one way to do it today: a third series with the same
value at every point. That series is data as far as the chart knows. It gets
a legend item, a marker shape and dash pattern, a row of focusable cells
that the arrow keys walk through, a readout row, a column in the values
table and an activation path. A keyboard or screen reader user has to step
over 52 copies of the limit to compare two teams, and the table states the
limit as if it were a measurement.

### Decision {#line-chart-reference-lines-decision}

- One optional prop, `referenceLines`, of `{ value, label }` entries. Each
  draws one horizontal line across the plotting region at `value` on the y
  scale, with its `label` beside it.
- The lines are decoration in the drawing and text in two places: once in
  the summary that describes the grid, and once in the values table caption.
  They are not series, cells, rows, columns, legend items or readout rows.
- One message member, `referenceLineSummary`, writes that text. No event,
  slot, exposed member or `data-*` state attribute is added.

Alternatives not taken:

- **Document the constant-series workaround.** It keeps every problem listed
  above, and each application pays it again.
- **A general annotation layer** (vertical lines, shaded bands, per-point
  notes, threshold coloring of the series). Each needs its own rendering,
  text and, for per-point notes, keyboard model. None is needed for a limit
  line, and each can be added later as its own prop without changing this
  one.

### Public API {#line-chart-reference-lines-api}

Two types are added to [Types](#line-chart-types), and one member to
`LineChartMessages`, after `tableCaption`. The `messages` prop keeps its
`Partial<LineChartMessages>` type.

```ts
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

/** One reference line and its formatted value. */
export interface LineChartReferenceLineText {
  readonly line: LineChartReferenceLine
  /** `formatValue(line.value)`, called without an observation, as for y ticks. */
  readonly valueText: string
}

export interface LineChartMessages {
  // … every existing member, unchanged …
  /**
   * Text for the reference lines, in `referenceLines` order. Rendered once
   * after `summary` and once in the table caption, and only when at least
   * one reference line is kept. "Reference line: Capacity at 8."; with two
   * lines "Reference lines: Capacity at 8, Minimum at 2."
   */
  referenceLineSummary: (
    lines: ReadonlyArray<LineChartReferenceLineText>,
  ) => string
}
```

| Prop             | Type                                    | Default | Notes                                                                                                                   |
| ---------------- | --------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| `referenceLines` | `ReadonlyArray<LineChartReferenceLine>` | `[]`    | Horizontal lines at y values, in array order. Drawn behind the series; named in the summary and the table caption only. |

- **Kept entries.** An entry whose `value` is not finite, or whose `label`
  is empty after trimming, is dropped with a development warning, as other invalid input
  is ([invariants](#props-and-configuration)). Every other entry is kept,
  including two with the same value. Entries have no key: the chart keeps
  no state for a reference line, so array position is enough. The 0-based
  position among kept entries is `data-reference-index`.
- **`formatValue`.** Each kept entry's `valueText` is
  `formatValue(line.value)` with `observation` `undefined`, as for y ticks.
  The `formatValue` prop's note changes to "`observation` is `undefined`
  for ticks and reference lines."
- **Default English text.** `Reference line: ${label} at ${valueText}.` for
  one entry, and `Reference lines: ` followed by each `${label} at
${valueText}` joined with `, ` and a final `.` for more than one. The text
  names the value because the summary and the caption are where a screen
  reader user learns where the line is.
- **Generic types.** `referenceLines` is not generic. Reference line
  records are not passed back in any payload or slot; only
  `referenceLineSummary` receives them, with the base type, as the other
  messages receive base records.

### Scale domain {#line-chart-reference-lines-domain}

- **Automatic domain.** The kept reference values join the measured values
  when the y domain is computed. The domain runs from the rounded tick at or
  below `min(0, smallest measured value, smallest reference value)` to the
  rounded tick at or above
  `max(0, largest measured value, largest reference value)`, so a limit is
  always on the scale, even when every value is below it. Values 0 to 6 with
  a line at 8 give `[0, 8]`; with a line at -3 they give `[-4, 6]`. Zero
  stays on the scale ([L11](#line-chart-decisions)). With no measured values
  and no reference lines, the domain is `[0, 1]` as today.
- **Ticks.** The integer-only test still reads the measured values and the
  domain only. A fractional reference value (such as 0.8) does not make
  ticks fractional on integer data; the line falls between ticks. The one
  exception is a chart with no measured value other than 0 (no values yet,
  or only zeros): the reference values alone set the top of the scale, so
  the test reads the kept reference values too. A limit of 0.005 over four
  weeks of 0 gets the domain `[0, 0.005]`, not `[0, 1]` with the line one
  pixel above the baseline.
- **Fixed `yDomain`.** The fixed domain is used as given and reference
  values do not change it. A reference line on or inside the domain is drawn
  (a value equal to a bound is drawn at that bound). A line outside it is
  not drawn, and is not clipped to the edge, because a line drawn at the
  edge would show a limit at a value it does not have. A development warning
  names the first one. It stays in the summary and caption text, as a
  clipped value's cell name still states its value.

### Rendering {#line-chart-reference-lines-rendering}

- **Order.** In the decorative `<svg>`, reference lines are drawn after the
  axes, grid lines and `baseline`, and before the first `series` group. So
  series lines, markers, the guide line and direct labels are painted over them.
  Their labels are drawn
  [after the last `series` group](#reference-labels-amendment). A reference line at 0 is drawn over the baseline.
  The grid layer is above the whole drawing, so pointer events and cell
  positions do not change.
- **Line.** One `<line data-part="reference-line">` per drawn entry, from
  the start to the end of the plotting region at the entry's y position,
  with `stroke="currentColor"`, `stroke-width="1"` and
  `stroke-dasharray="12 4"`. It has no markers. The long dash matches no
  series dash pattern (`6 4`, `1.5 3`, `6 3 1.5 3` or solid), and the 1-pixel
  width is half a series line's.
- **Label.** One `<text data-part="reference-label">` per drawn entry, with
  `fill="currentColor"`, inside the plotting region at its start side (the left
  in LTR, the right in RTL, with `text-anchor` to match), 4 pixels from the
  region edge. A label takes a box one label line height (16 pixels, times the
  [text size](#line-chart-text-size) factor) tall, with its text centered in the
  box (`dominant-baseline="middle"`, as direct labels are). Labels are placed in
  the vertical order of their lines, top first; lines at the same position keep
  array order. A label sits above its line, its box ending 4 pixels above the
  line. When that box would start above the region top or overlap a label
  already placed, the label sits below its line instead, its box starting 4
  pixels below the line, and moves further down only as far as needed to clear
  the labels already placed. When that box would end below the region bottom,
  the label goes above its line after all, and the labels already placed move
  up, nearest first, only as far as needed to clear it. So no label leaves the
  region at the bottom, and labels keep the order of their lines. The
  direct-label rule is not reused: it orders labels by their own position, which
  would swap the labels of a line at the region top and a line just below it.
  When drawn lines are at least one label line height plus 4 pixels apart and no
  label needs the region-bottom step, every label is beside its own line and
  crosses no line and no other label. Closer lines cannot all be labelled
  cleanly, and a label can cross a neighboring line; the guide recommends few,
  well separated lines. Labels are drawn in every layout, including narrow,
  because the label is the line's main non-color cue. They are not truncated;
  the guide recommends short labels. A series drawn through the label is painted under it, and an
  [outline](#reference-labels-amendment) keeps the text readable; the text is
  also in the summary and the caption.
- **Attributes.** `reference-line` and `reference-label` carry
  `data-reference-index`. Both are added to the `data-part` list in
  [Rendering and customization](#rendering-and-customization), with
  `caption-reference-lines` (below). Internal grouping elements are not API.
- **Not in the data surfaces.** The legend, direct labels, readout, grid
  rows and cells, `aria-rowcount`, the table's header row, rows and cells,
  and the status element are unchanged by reference lines.

### Accessible text {#line-chart-reference-lines-text}

- **Summary.** When at least one entry is kept,
  `messages.referenceLineSummary(lines)` is added to the visually hidden
  summary after `messages.summary(...)` and, when present, after
  `messages.activateHint`, so the two instructions stay together. It is
  joined with a space, as the activation hint is joined today. The grid's
  `aria-describedby` already points at the summary, so the text is part of
  the grid's description and is reached in browse mode before the grid.
  Example: "Line chart, 2 series: Platform, Design. 12 points from Week 1 to
  Week 12. Use the arrow keys to inspect values. Reference line: Capacity at
  8." With an activatable value, "Press Enter to open a value." comes before
  the reference line text.
- **Table caption.** The `<caption>` keeps `messages.tableCaption(label)` and
  adds the same text in a `<span data-part="caption-reference-lines">` after
  it, separated by a space. It is rendered by the chart, not by
  `tableCaption`, so an application that overrides `tableCaption` still gets
  it. Example: "Weekly issue closures by team, exact values Reference line:
  Capacity at 8." (The reference example shows the span on its own line.)
- **Once each.** The text is not added to cell names, the grid's or rows'
  names, the legend, the readout, table headers or announcements. The SVG
  labels stay inside the `aria-hidden` drawing, so the line is not read a
  third time.
- **Changes.** A change to `referenceLines` updates the summary and caption
  without an announcement, as a value change does
  ([data changes](#state-model)).

### Forced colors and print {#line-chart-reference-lines-cues}

- **Color.** The headless output draws the line and label with
  `currentColor`, so an unstyled chart shows them in the root's text color.
  The reference example colors `reference-line` and `reference-label` with
  the existing semantic token `text.muted` (`--ghost-text-muted`, fallback
  `GrayText`), which it already uses for tick text. The theme contrast check
  holds `text.muted` to WCAG AA text contrast against `surface.bg` in every
  flagship palette and mode, more than the 3:1 a graphic needs. It is a
  neutral, so it neither reuses a status meaning nor takes a color a series
  may use. No new token is needed, so this amendment does not depend on the
  separate proposal for categorical series color tokens.
- **Forced colors.** Under `forced-colors: active`, an unstyled chart draws
  the line and label in the root's forced text color, which may be the same
  as every series'. The line stays distinct without color: it carries a
  visible text label, has no markers, and uses a 1-pixel long dash that no
  series uses. A color that a stylesheet sets on a part inside the `<svg>`
  is not replaced in forced colors (Chromium keeps author colors there), so
  the example's `text.muted` color would stay and can fall to about 2:1 or
  less against the forced background (`#334155` on a black `Canvas`). The
  example stylesheet therefore sets `reference-line` and `reference-label`
  to `CanvasText` under `@media (forced-colors: active)`, and the
  [outline](#reference-labels-amendment) of the label to `Canvas`. The guide
  tells applications that color these parts to do the same.
- **Print.** The line and label are strokes and text, so they print without
  background graphics, and the same non-color cues hold in grayscale.

### What does not change {#line-chart-reference-lines-unchanged}

- **Keyboard and focus.** The [keyboard table](#line-chart-keyboard), the
  single plot Tab stop, the Tab order with the table open or closed, entry,
  return and element identity are unchanged. Reference lines are never
  focusable and never a stop for any key.
- **Pointer and touch.** Inspection, press resolution and activation read
  series only. A press on a reference line resolves as a press on empty plot
  area does today.
- **Data changes.** `referenceLines` joins the list of inputs that recompute
  the layout. Markers move when the automatic domain changes; the Tab stop is
  kept by keys as today and focus is not moved.
- **Empty state.** With no points or no series, the chart renders the empty
  state and no reference lines, as before.
- **Activation and payloads.** `activate`, `activatable`, `focusPoint` and
  `focusPlot` are unchanged.

### Revised non-goal {#line-chart-reference-lines-non-goal}

The [non-goal](#non-goals) now reads: "**Dual y axes,
logarithmic scales, annotations, and thresholds.** Horizontal reference
lines at a y value are supported through `referenceLines`. Vertical
reference lines, shaded bands or ranges, per-point annotations, and
threshold behavior (recoloring or flagging values above or below a line)
stay out."

### Compatibility {#line-chart-reference-lines-compatibility}

- `referenceLines` is optional with an empty default, so existing charts
  render the same markup, domain and text.
- The `messages` prop is `Partial<LineChartMessages>`, so passing messages is
  unaffected. An application that declares a complete `LineChartMessages`
  object by type gets a type error until it adds `referenceLineSummary`. An
  application that translates every member as a partial object gets the
  English default for the new text until it adds a translation, and only on
  charts that use `referenceLines`. The component is `experimental`; the
  minor Changeset for `@ghostvue/vue` names the new prop, types and member
  and says both things.
- A `formatValue` that treats `observation === undefined` as "format a tick"
  now formats reference values the same way. The Changeset and the prop's
  TSDoc say so.
- SSR: reference lines render on the server at `initialSize` from the same
  domain as the first client render, so hydration is unchanged. RTL mirrors
  the label as above.
- Performance: O(reference lines) per relayout and two elements per line.
  The budget fixture has no reference lines, so its DOM counts and timing
  budgets are unchanged. The `pnpm size` entry
  `@ghostvue/vue:GhostLineChart` is 12,400 bytes today, already above the
  10,000-byte review threshold in
  [Measurements and budgets](#line-chart-budgets). An implementation that
  fits the current entry changes nothing; raising the entry with
  `pnpm size:write` needs the maintainer's approval in the implementation
  pull request.
- This amendment is documentation only and needs no Changeset.

### Review questions {#line-chart-reference-lines-questions}

Resolved 2026-12-23: all three proposed answers are accepted as written.

#### Extend the automatic domain {#line-chart-reference-lines-question-domain}

- **Proposed answer: yes.** A limit above every value is the case the line
  exists for ("we never reached capacity"), and a line that is not drawn
  cannot show it.
- **Alternative:** fit the domain to measured values only, and treat
  reference lines like a fixed domain treats them. Observable consequence:
  the same chart drops its limit line as the data falls, and the visible
  scale never shows how far below the limit the data is.

#### A reference line outside a fixed domain {#line-chart-reference-lines-question-fixed}

- **Proposed answer: not drawn, still named in the text,** with a
  development warning.
- **Alternative:** draw it on the plot edge with a state attribute, as a
  clipped marker is. Observable consequence: a sighted user reads a limit at
  the domain bound, a value the application never gave.

#### Caption text in its own element {#line-chart-reference-lines-question-caption}

- **Proposed answer: a chart-rendered span after `tableCaption(label)`.** It
  keeps the text in the caption whatever `tableCaption` returns and keeps
  `tableCaption`'s signature. Known cost: the two texts are joined by a space
  with no punctuation between them, so the default reads "…, exact values
  Reference line: …"; screen readers read it as one caption.
- **Alternative:** pass the reference lines to `tableCaption` as a second
  argument. Observable consequence: every existing `tableCaption` override
  silently drops the reference line text from the caption.

### Evidence {#line-chart-reference-lines-evidence}

The implementation PR adds:

- **Unit tests (internal model),** at the default size: the automatic domain
  with a reference value above every measured value (0 to 6 with a line at 8
  gives `[0, 8]`), below zero (a line at -3 gives `[-4, 6]`), and between
  ticks (0.8 on integer data keeps integer ticks); no measured values with one
  reference line; only zeros with a line at 0.005 gives `[0, 0.005]`; a fixed
  domain keeps its bounds, draws a line on a bound and drops a line outside
  it; non-finite values and empty labels are dropped; label placement above
  the line, below it near the region top, for two close lines (10 and 9 on
  `[0, 10]`: both labels below their own lines, in line order, for either
  array order), for two close lines near the region bottom (12 pixels apart,
  the lower one at the lowest data position: both labels inside the region, in
  line order), for two lines with the same value, and mirrored in RTL; the
  default `referenceLineSummary` text for one and for two lines.
- **Vue component tests** on the [fixture](#line-chart-fixture) with
  `referenceLines: [{ value: 8, label: 'Capacity' }]`:
  - one `reference-line` and one `reference-label` with
    `data-reference-index="0"`, the line before the first `series` group in the
    drawing and the label after the last, with the dash and width above;
  - the summary contains "Reference line: Capacity at 8." exactly once,
    at the end, after the activation hint when one is shown;
  - the open table's caption contains it exactly once, in
    `caption-reference-lines`, also with a `tableCaption` override; the
    table's header row, row count and cell texts equal those of the same
    chart without reference lines;
  - the legend items, direct labels, readout rows, grid `aria-rowcount`,
    rows and cells, and their names equal those without reference lines;
  - `formatValue` is called with the reference value and no observation;
  - a `messages.referenceLineSummary` override replaces both texts;
  - development warnings for a non-finite value, an empty label, and a line
    outside a fixed `yDomain`, which is not drawn but is still in the text;
  - replacing `referenceLines` while a cell is focused keeps focus and the
    Tab stop and sends nothing to the status element;
  - with `[{ value: 20, label: 'Capacity' }]`, above every fixture value,
    the largest y tick text is 20 (15 without the line) and the
    `reference-line` is at that tick's grid line; with a fixed `yDomain` the
    tick texts are the same with and without the line;
  - at a narrow `initialSize` the `reference-label` is still rendered, and
    with `dir="rtl"` it is at the right edge of the plotting region with the
    matching `text-anchor`;
  - with an invalid entry before a valid one, the valid entry's parts carry
    `data-reference-index="0"`;
  - with no series, the empty state renders no `reference-line`, no
    `reference-label` and no reference line text.
- **SSR test:** the fixture with a reference line server-renders and
  hydrates without mismatch warnings.
- **Type test:** `referenceLines` accepts a readonly array of
  `LineChartReferenceLine`, and rejects an entry without `label` or with a
  string `value`; `referenceLineSummary` is a member of `LineChartMessages`
  with the signature above, and `messages` still accepts an object without
  it.
- **Keyboard path unchanged (Playwright, `chromium-e2e`):** on the new
  example, every key in the [keyboard table](#line-chart-keyboard) is
  pressed from the same start as on `line-chart/read-only`, asserting real
  focus with `toBeFocused()` and the same sequence of focused cell names;
  the Tab order is the plot and the disclosure button, unchanged when the
  table opens. The test is added to the manifest's automated keyboard
  evidence for the keys it presses, so `pnpm keyboard-evidence` covers it.
  The axe scan gains the example with the table closed and open, in light
  and dark, and a check with `forcedColors: 'active'`, in the light theme
  with a dark emulated color scheme, that the label is rendered, the line
  keeps its dash, and the computed color of both equals the chart root's.
  The narrow layout check (375 pixels) gains the example: the label is
  visible and the page does not scroll horizontally.
- **Screen reader notes.** The NVDA + Firefox and VoiceOver + Safari checks
  in [Assistive technology expectations](#assistive-technology-expectations)
  add: browse mode reads the reference line text once in the summary and
  once in the caption; arrowing through cells never reads it. Recorded with
  the existing manual review before the manifest leaves `experimental`; no
  new manual gate.
- **Docs:** a new executable example `examples/line-chart/limit-line.vue`
  (the read-only two-series data with one limit line,
  `{ value: 8, label: 'Capacity' }`), listed in the manifest's `examples`; a
  guide section on reference lines that shows it, says what they are not
  (not data, not focusable, not in the legend or table body) and recommends
  short labels and few, well separated lines; the guide's non-goal sentence
  updated to the
  [revised non-goal](#line-chart-reference-lines-non-goal). The shared
  example stylesheet, kept identical in every line chart example, gains the
  `reference-line`, `reference-label` and `caption-reference-lines` rules,
  including the forced-colors rule for the first two.
  The manifest's prop and part descriptions and the generated API tables
  are regenerated.

## 0.9.0 additions (approved) {#line-chart-additions}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25, built one at a time;
> each part below says when it is implemented.** The text merged in
> [PR #1099](https://github.com/zprue743/ghostvue/pull/1099), with a correction in
> [PR #1102](https://github.com/zprue743/ghostvue/pull/1102), after an independent review, is accepted as
> written, with decisions L18 to L24. Where it differs from the [non-goals](#non-goals)
> and decisions above, this section applies. This is design approval only and not
> merge approval of any implementation.

An outside audit of the library listed nine chart capabilities that are missing.
This section answers each one for the line chart. The
[bar chart](/specs/bar-chart#bar-chart-additions) and the new
[combo](/specs/combo-chart) and [scatter](/specs/scatter-chart) charts use the
shared parts by reference.

| Capability                         | Answer                                                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Points at irregular dates          | **Add** [`pointPosition`](#line-chart-additions-position).                                                  |
| Area fills and stepped lines       | **Add** [`area` and `curve`](#line-chart-additions-area).                                                   |
| Threshold bands and marked points  | **Add** [`referenceBands` and `referencePoints`](#line-chart-additions-marks).                              |
| Legend that shows and hides series | **Add** [`interactiveLegend` and `hiddenSeries`](#line-chart-additions-legend).                             |
| Linked charts                      | **Add** [`linkedPoint` and `inspect`](#line-chart-additions-linked).                                        |
| Image export                       | **Add** [two functions](#line-chart-additions-export), outside the component. CSV stays a recipe.           |
| Eight series                       | **No new colors.** Eight are already [distinct](#line-chart-additions-series).                              |
| Zoom and pan                       | **A recipe** with [`GhostSlider`](#line-chart-additions-zoom). No new API.                                  |
| Larger data                        | **Measure and warn** at the [current limits](#line-chart-additions-scale).                                  |
| Smooth curves                      | **Not added.** They draw values nobody measured ([L11](#line-chart-decisions)).                             |
| Stacked areas                      | **Not added.** Stacked columns show the same data with totals and a mark for incomplete ones.               |
| Two y axes                         | **Not added here.** Use two linked charts, or the [combo chart](/specs/combo-chart) for bars and lines.     |
| Logarithmic scale                  | **Not added.** It has no place for a zero, which this chart promises to show. No consumer has asked for it. |

Every addition is optional. A chart that uses none keeps its markup, text, keys
and events.

### API {#line-chart-additions-api}

| Prop                  | Type                                                     | Default    | Notes                                                                       |
| --------------------- | -------------------------------------------------------- | ---------- | --------------------------------------------------------------------------- |
| `pointPosition`       | `(point: TPoint) => number`                              | —          | Where a point sits on the x axis, such as a time. Without it, even spacing. |
| `curve`               | `'linear' \| 'step'`                                     | `'linear'` | `step` holds each value until the next point.                               |
| `area`                | `boolean`                                                | `false`    | Fills between each line and zero.                                           |
| `referenceBands`      | `readonly LineChartReferenceBand[]`                      | `[]`       | Horizontal bands between two y values.                                      |
| `referencePoints`     | `readonly LineChartReferencePoint[]`                     | `[]`       | Vertical lines at points, such as an incident.                              |
| `interactiveLegend`   | `boolean`                                                | `false`    | Legend items become toggle buttons.                                         |
| `hiddenSeries`        | `readonly LineChartSeriesKey[]` (`v-model:hiddenSeries`) | —          | Series that are not shown.                                                  |
| `defaultHiddenSeries` | `readonly LineChartSeriesKey[]`                          | `[]`       | Starting value when `hiddenSeries` is not bound.                            |
| `linkedPoint`         | `LineChartPointKey`                                      | —          | The point inspected in another chart.                                       |

| Event                 | Payload                          | When                                                                            |
| --------------------- | -------------------------------- | ------------------------------------------------------------------------------- |
| `update:hiddenSeries` | `LineChartSeriesKey[]`           | A legend button was pressed. Always a new array.                                |
| `inspect`             | `LineChartPointRef \| undefined` | The user inspected another observation in this chart, or stopped (`undefined`). |

```ts
/** A band across the plot between two y values, such as a normal range. */
export interface LineChartReferenceBand {
  /** Both finite, `from` below `to`. */
  readonly from: number
  readonly to: number
  /** Plain text, not empty. "Normal" */
  readonly label: string
}

/** One reference band and its formatted ends. */
export interface LineChartReferenceBandText {
  readonly band: LineChartReferenceBand
  readonly fromText: string
  readonly toText: string
}

/** A vertical line at one point. */
export interface LineChartReferencePoint {
  readonly pointKey: LineChartPointKey
  /** Plain text, not empty. "Outage" */
  readonly label: string
}

/** One reference point and the record it marks. */
export interface LineChartReferencePointText {
  readonly mark: LineChartReferencePoint
  readonly point: LineChartPoint
}

export interface LineChartMessages {
  // … every existing member, unchanged …
  /** "Reference band: Normal from 2 to 6." Plural as for reference lines. */
  referenceBandSummary: (bands: readonly LineChartReferenceBandText[]) => string
  /** "Marked point: Outage at Week 4." With two, "Marked points: …, …." */
  referencePointSummary: (
    marks: readonly LineChartReferencePointText[],
  ) => string
  /** Added to the summary while series are hidden. "Hidden: Design." */
  hiddenSummary: (hidden: readonly LineChartSeries[]) => string
  /** Shown in the plot when every series is hidden. "No series shown" */
  allHidden: string
}
```

As with reference lines, an application that types a complete
`LineChartMessages` object gets a type error until it adds the four members. The
messages of `GhostBarChart` gain the ones that chart uses.

### Points at irregular dates {#line-chart-additions-position}

**Implemented** in 0.9.0. `:point-position="(p) => p.start.getTime()"` spaces points by time. Only the
drawing changes: points keep their keys, labels, order and arrow keys, so a
chart of irregular check-ins reads the same in the grid and the table.

- Results must be finite and grow from each point to the next. Otherwise the
  whole chart is spaced evenly, with a development warning that names the first
  bad point. No point is dropped for it.
- **Ticks are still the points' own labels.** The first is always shown, and then
  each one that is far enough from the last shown. The chart never writes a date
  itself, so there is no time zone or calendar to get wrong. A long period
  without points is a long empty axis.
- **A line still means "next measurement".** Two neighboring points are joined
  however far apart they are. To show that a reading was expected and did not
  come, add a point without a value.
- Points can be closer than 24 pixels, as they already can on a phone. The same
  press, touch and table routes apply. The column of a missing value reaches
  halfway to its neighbors and is at least 24 pixels wide. With any spacing, it ends
  at the edge of the plotting region where there is no neighbor.

It is a function and not a field on `points`, because an application record may
already have a field of that name.

### Area and step {#line-chart-additions-area}

**Implemented** in 0.9.0.

- **Area.** One fill for each run of two or more values, from the line to zero,
  drawn before all lines (`data-part="area"` with `data-series-index`,
  `currentColor` at 15% opacity). A
  gap stays empty from top to bottom. Areas of several series overlap; they do
  not add up. The fill claims "this much above zero", so with a fixed `yDomain`
  that leaves zero out there is no fill, and development warns.
- **Step.** The value holds until the next measured neighbor and then jumps, as a
  price or a quota does. A run ends at its last measured point: the line is not
  held into a gap or past the end.

Markers, dashes, cells and names stay the same with both.

### Bands and marked points {#line-chart-additions-marks}

**Implemented** in 0.9.0.

They follow the approved [reference
lines](#line-chart-reference-lines-amendment): decoration in the drawing, text once
in the summary and once in the table caption, no legend item, cell or readout row.
The order of these texts is lines, bands, marked points, hidden series.

- **Bands** are drawn after the grid lines and before the reference lines, as a
  fill of `currentColor` at 8% with a 1-pixel line at each end. The end lines keep
  the band visible in forced colors and grayscale. Both ends join the automatic
  y domain. With a fixed domain the band is cut to the part inside it, without a
  line at the cut, and it is not drawn when none of it is inside. Its label is placed and drawn as the label of a reference line at the band's
  upper end.
- **Marked points** are lines from top to bottom at the point's x position, with
  `stroke-dasharray="2 4"`. The label starts at the top of the region, on the side
  toward the end, and changes side when it would leave the region. When the
  other side has no room either, it moves over its line until it is inside. A label
  that would touch an earlier one moves down one line. All three need the label's
  measured width, so server markup and the first render put every label on the end
  side in the first line.
- An entry with an empty label, a band with unusable ends and a mark with an
  unknown point key are dropped, with a development warning.

Parts: `reference-band`, `reference-band-label`, `reference-point` and
`reference-point-label`, each with `data-reference-index`, and
`caption-reference-bands` and `caption-reference-points`.

A mark says where something happened. When it explains one value, put it in the
point's `description` too, which is read with every cell of that point.

### Legend that shows and hides series {#line-chart-additions-legend}

**Implemented** in 0.9.0, also in the bar chart.

- **Structure.** The legend becomes a `role="toolbar"` named by
  `messages.legendLabel`, with one `<button aria-pressed>` for each series. Pressed
  means shown. It is one Tab stop before the plot. Left and Right move between
  buttons (swapped in RTL), Home and End go to the ends, and Enter or Space
  toggles. Without `interactiveLegend` it stays the list it is today.
- **A hidden series leaves everything but the legend:** drawing, grid rows,
  readout, direct labels, table and automatic y domain. So the chart, the table
  and a screen reader never disagree about what is shown. A fixed `yDomain` keeps
  the scale still.
- **Identity is kept.** `data-series-index`, marker, dash and color still come
  from the full `series` list. Hiding Design never recolors Platform.
- **Grid.** `aria-rowcount` and `aria-rowindex` count the shown rows.
- **The Tab stop** is repaired as if the series had been removed
  ([data changes](#state-model)), and `focusPoint` returns `false` for a hidden
  series.
- **All hidden.** The plot shows `messages.allHidden` in place of the grid, and the
  table and its button are not rendered. That text and `messages.hiddenSummary`
  are then the whole summary. Focus that was in the plot, in the table or on its
  button moves to the text and it is announced, as for the empty state. `focusPlot`
  returns `false`. The legend stays.
- **Text.** Otherwise `messages.summary` gets the shown series, and
  `messages.hiddenSummary` ends the text. A toggle is announced by its pressed state only.
- **Keys not in `series`** are kept in the model and ignored, so a series that is
  gone during a refresh comes back hidden.
- **Highlight.** While a legend button has the pointer or visible focus, the other
  shown series have `data-dimmed` on their `series` groups and their `area`,
  `direct-label` and, in the bar chart, `value-label` parts, so a theme can fade
  them. It is a visual aid only and says nothing that the names do not.
- **Showing one series alone** has no gesture of its own, since a double click or
  a modifier key would be hidden from most people. The model makes it one line in
  the app, and the guide has a "Show only" menu that works by keyboard and
  pointer.

`hiddenSeries` works without `interactiveLegend`, for an app with its own
controls. Attribute: `data-hidden` on `legend-item`. Part: `all-hidden`. `LineChartReadoutRow`
gains `readonly seriesIndex: number`, the position in the full list, so that a custom
readout keeps the colors when an earlier series is hidden.

### Linked charts {#line-chart-additions-linked}

**Implemented** in 0.9.0, also in the bar chart.

```vue
<GhostLineChart … :linked-point="week" @inspect="week = $event?.pointKey" />
<GhostBarChart … :linked-point="week" @inspect="week = $event?.pointKey" />
```

Charts with the same point keys then show the same point. This also replaces most
uses of two y axes: one chart for each unit, one above the other.

- **A link shows the guide and the readout** for that point, with every shown
  series. It moves no focus and changes no Tab stop, cell attribute or model.
- **The latest change wins.** If focus is on Week 4 here and the user then points at
  Week 5 in the other chart, both show Week 5.
- **The key is all that the charts share,** not who set it. With focus on Week 4 here
  and the pointer on Week 4 in the other chart, both inspect that point themselves
  and the key does not change. That is fine, since both show the same point.
- **When `linkedPoint` becomes `undefined`, the readout hides,** whichever chart opened
  it and also when this chart has focus. It stays hidden until the user inspects
  another value in this chart or a new `linkedPoint` arrives. The focus ring stays.
  That keeps the charts in agreement.
- **`inspect`** is emitted for pointer and focus inspection in this chart. When the
  pointer leaves a chart whose plot has focus, that is its focused point, as
  today, and otherwise `undefined`. A chart whose own point was replaced by a newer
  link emits nothing when its focus or pointer leaves. `inspect` is never emitted for
  a link, so charts cannot answer each other.
- **A chart ignores its own echo.** In the example each chart gets its own key back.
  A `linkedPoint` equal to the point this chart shows by its own inspection changes
  nothing, so the series under the pointer stays the active one. The handler must set
  the value in the same tick.
- **Escape** is handled by a chart that shows a readout from its own inspection. When
  two do, for the same point, the shared Escape layer stack picks the latest. That
  chart hides its readout and emits `undefined`, which hides the other one too, so one
  press closes both.
- An unknown key shows nothing. In the `readout` slot, `activeSeriesKey` is the
  series of the Tab stop while a link is shown.
- **For screen readers a link is silent,** because announcing a second chart on
  every arrow key would drown the first. The other chart has its own cells and
  table.

### Image export {#line-chart-additions-export}

Two functions in `@ghostvue/vue`, so a chart that is never exported does not pay
for them:

```ts
export interface ChartImageOptions {
  /** Drawn above the chart. */
  readonly title?: string
  /** Draws the legend above the chart. @default true */
  readonly legend?: boolean
  /** Any CSS color. Default: the first opaque background behind the chart. */
  readonly background?: string
}
/** The chart's template ref, or its root element. */
export type ChartImageSource =
  | Element
  | LineChartExposed // also the type of a bar or combo chart's ref
  | GhostScatterChartExposed

export function chartToSvg(
  chart: ChartImageSource,
  options?: ChartImageOptions,
): string

export function chartToPng(
  chart: ChartImageSource,
  /** Pixels per CSS pixel. @default 2 */
  options?: ChartImageOptions & { readonly scale?: number },
): Promise<Blob>
```

- **What you see is what you get:** the current size, theme, mode, shown series,
  bands and marks. The guide, focus ring, dimming and readout are left out. The
  title and legend add height and never overlap the plot.
- **The SVG stands alone.** Computed colors, strokes and text styles are written
  into it. It has no script, no outside address, no `var()` and no stylesheet.
  Labels are text and are escaped.
- **Fonts are named, not embedded.** On a machine without the font, and in every
  PNG that uses a web font, a fallback is drawn. Label widths can differ slightly.
- **Errors.** Both throw when there is nothing to draw (empty, all hidden or not
  mounted) and on the server. `chartToPng` rejects when the browser cannot make
  the image, for example when it is too large.
- **The file is a picture.** The SVG has `role="img"` and the title. The app still
  needs alternative text or the numbers where it uses the image.
- They work for the line, bar, combo and scatter charts. The function returns
  data and never starts a download.

**CSV** stays app code, as [decided for the data table](/plans/csv-export#serializer).
The app has `points` and `series` already. The guide gets an example that uses that
recipe's escaping rules, with an empty cell for a missing value.

### Eight series {#line-chart-additions-series}

The approved [four colors](../plans/series-color-tokens.md#six-colors) repeat from
the fifth series on. That note measured why more hues would not help: with six, two
pairs become nearly identical for some readers. The first eight series still differ
from each other, because the marker cycle is six long: series 0 and 4 share a
color and a dash but are a circle and a cross. A stylesheet colors series `n` with
token `n mod 4`, as the examples do, and this becomes the documented rule. No token
is added.

### Zoom and pan {#line-chart-additions-zoom}

An application zooms by passing part of `points`, with the matching values. The
Tab stop, focus and table already follow by key. The missing piece is a control,
and `GhostSlider` with `range` is one: two labeled handles, arrow keys, Home and
End, touch and RTL. The guide gets an example with the slider, "Earlier", "Later"
and "Reset" buttons that stop at the ends, a text with the shown period, and a
fixed `yDomain` so that the scale does not jump.

Selecting by dragging in the plot is not added. A drag there already scrubs the
readout on touch, and the keyboard would need a second mode inside the grid.

### Larger data {#line-chart-additions-scale}

The supported size stays 8 series × 260 points. `pnpm bench:line-chart` gains runs
at half of it, at it and at double, and the guide states the element count, render
time and key response of each. Above the limit the chart still draws everything,
and development logs one warning that says to pass weekly or monthly values
instead. The chart never drops or averages points itself.

### Size {#line-chart-additions-size}

The entry `@ghostvue/vue:GhostLineChart` was 12,800 bytes with the text
size rule. These additions are estimated at 2 to 2.5 kB. Approval raises
the review threshold to 15,500 bytes. The export functions get an entry of their
own, at most 2,500 bytes. The whole package needs a higher total too: it has
less than 1 kB left. The features are built and measured one at a time, in the
order of the table above, so work can stop at the threshold.

### Decisions {#line-chart-additions-decisions}

| Id  | Decision                                                           | Alternative not taken                                                                              |
| --- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| L18 | Irregular spacing through a function; labels stay the app's.       | A time axis with its own ticks and date formats, which needs time zones and a second kind of data. |
| L19 | A hidden series is gone from every view, also the table.           | Hiding only the line, so the table and the plot disagree.                                          |
| L20 | No solo gesture; the model makes it an app control.                | Double click or Shift, which nobody can discover by keyboard or screen reader.                     |
| L21 | Linking through a key the app passes on.                           | A shared group name with hidden global state, which breaks with two dashboards on a page.          |
| L22 | Zoom as a recipe with the slider.                                  | A brush in the plot, with its own keys and a conflict with touch.                                  |
| L23 | Export as functions.                                               | A method on every chart, which every app would download.                                           |
| L24 | No log scale, second y axis, smooth curve or stacked area for now. | Adding them because other libraries have them. Each can still be added as its own prop.            |

### Test plan {#line-chart-additions-tests}

| Invariant                                                      | A violation                                           | Evidence                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Charts without the new props do not change.                    | A new wrapper in the default markup.                  | Every existing test passes unedited; baselines do not change.                                                                                                                                                                                                                |
| Distance on the axis is proportional to position.              | Days 1, 2 and 10 evenly spaced.                       | Unit test of positions, ticks and nearest point, with repeated, falling and `NaN` positions; every key in a browser.                                                                                                                                                         |
| Gaps stay empty.                                               | A step or fill across a missing week.                 | Unit test of path runs for both curves, with and without `area`, and negative values.                                                                                                                                                                                        |
| A fill always reaches zero.                                    | A fill down to 90 with `yDomain` `[90, 100]`.         | Vue test that there is no `area` and one warning.                                                                                                                                                                                                                            |
| Marks are drawn at their value or point and named once.        | A mark that stays put after a resize.                 | Browser test of positions at 375 and 960 pixels; Vue test of summary and caption; labels of two marks close together do not overlap.                                                                                                                                         |
| Hiding never changes another series' identity or loses focus.  | Series 1 takes color 0, or focus falls to the page.   | Vue test of attributes; browser test that hides the focused series, then all, from outside.                                                                                                                                                                                  |
| The legend is one Tab stop with a visible and announced state. | A state shown by color only.                          | Browser test of every key in both directions, `aria-pressed`, and forced colors.                                                                                                                                                                                             |
| Linked charts agree and never loop.                            | Two charts that emit `inspect` forever.               | Browser test with a line and a bar chart: hover, keys, Escape with focus in one chart and the pointer in the other, both on the same point and then Escape or leaving one, leaving one chart while the other has focus, a series that is not the Tab stop's, an unknown key. |
| An exported SVG needs nothing from the page.                   | `var(--…)`, a class or a missing pattern in the file. | Browser test that opens the file alone and compares it with the chart, light and dark; a label with `<script>`; PNG pixel size.                                                                                                                                              |

Also: server rendering and hydration with each prop, type tests for inferred
points in `pointPosition`, for `ref<string[]>` in `v-model:hiddenSeries` and for
`chartToSvg` with a `useTemplateRef<LineChartExposed>` under `strictTemplates`, 200% text
size, and axe. The keyboard evidence in the manifest gains the legend. Manual
before the component is `stable`: the toolbar and the "all hidden" text with NVDA
in Firefox and VoiceOver in Safari.

## Zoom, pan and brush review {#zoom-review}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1321](https://github.com/zprue743/ghostvue/pull/1321). The example and the guide are
> done in [PR #1335](https://github.com/zprue743/ghostvue/pull/1335). It adds no API and no code to a package.

Selecting a period by dragging in the plot, zooming and panning were looked at again,
for all charts. This review keeps decision
[L22](#line-chart-additions-decisions): zoom is a recipe with `GhostSlider`. The shipped
[example](/components/line-chart#zoom) selects a period, moves it to both ends and
resets it, by keyboard, mouse and touch.

A brush in the plot would do the same thing a second time. On touch a sideways drag
already moves the readout. In the grid the arrow keys already move between points, so the
keyboard would need a mode that nobody can see. `GhostLineChart` also has almost
nothing left under its approved size limit.

The recipe has two gaps, and both are closed in the example and the guide:

- **An overview.** A small `GhostSparkline` of the whole year above the slider shows what
  the chosen period is part of, which is what a brush strip is good at.
- **Data that changes during a zoom.** The example keeps the period as two positions, so
  new weeks at the start would shift it. It keeps the keys of the first and last point
  instead. When a key is gone, it takes the nearest one that is left and keeps the
  shortest period. The guide explains why.

**Tests.** Browser: with a period chosen, add weeks at both ends and remove the first
chosen week; the same dates stay on screen, the active point follows the chart's existing
rule for changed data, and "Reset" shows the new full range. axe on the example. Its
screenshots change.

**Other charts.** The bar chart takes the same recipe, because it also draws the points it
gets. In a scatter chart the app passes the points of the period with a matching
`xDomain` and `yDomain`, because marks outside a fixed domain stay at its edge.

## Values table, links and legend (approved) {#values-table-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1327](https://github.com/zprue743/ghostvue/pull/1327). Implemented in
> [PR #1333](https://github.com/zprue743/ghostvue/pull/1333) and, for
> [links in the table](#values-table-links),
> [PR #1341](https://github.com/zprue743/ghostvue/pull/1341).

Four small changes for a page that is built around its charts. They apply like this:

| Change                                            | Line | Bar | Combo  | Scatter |
| ------------------------------------------------- | ---- | --- | ------ | ------- |
| [`valuesTable="none"`](#values-table-none)        | Yes  | Yes | Yes    | Yes     |
| [`defaultValuesTableOpen`](#values-table-default) | New  | New | Has it | Has it  |
| [`getValueHref`](#values-table-links)             | Yes  | Yes | Yes    | Yes     |
| [Legend for one series](#single-series-legend)    | Yes  | Fix | Fix    | No      |

A chart that uses none of them changes in one way: a line chart with one series loses
its legend.

### No values table {#values-table-none}

**Task.** A report shows a chart above the app's own table of the same numbers, with
sorting and more columns. Today the chart adds a second table or a button for one.

**Contract.** `valuesTable` becomes `'toggle' | 'visible' | 'none'`. The default stays
`'toggle'`. With `none`:

- There is no button, no table and no `aria-controls`. `valuesTableOpen` and
  `defaultValuesTableOpen` do nothing, and `update:valuesTableOpen` is never emitted.
- The summary, the grid with one cell for each value, the arrow keys, the readout and
  `activate` stay as they are. The plot is the chart's only Tab stop, plus the
  legend when it is interactive.
- `focusPoint(ref, { origin: 'table' })` goes to the value's cell in the plot, as it
  already does while the table is closed.
- When the prop changes to `none` while focus is on the button or in the table, focus
  goes to the plot's Tab stop. It never falls back to the page.

This changes decision [L7](#line-chart-decisions), which rejected a table supplied by the
app because each app would then have to provide the equivalent. The guide therefore says
when `none` is right:

1. The page shows every value of the chart as text, close to the chart, without a
   press.
2. Text beside the chart says where, for example "All values are in the table below".
3. If the chart's values can be opened, the page's table can open them too. A point that
   is less than 24px from its neighbor has no touch target of its own size in the plot,
   so on touch the table is the way to open it.
4. The page's table also names the limits that `referenceLines` and bands draw.

A chart cannot check any of this, so there is no warning. The guide shows a complete
example.

### A table that starts open {#values-table-default}

**Contract.** `defaultValuesTableOpen?: boolean`, `false` by default, on the line and bar
chart, with the meaning it has in the combo and scatter charts. It is read once and
ignored when `valuesTableOpen` is bound, or when `valuesTable` is not `toggle`. The user
can then close the table without any state in the app. This closes a gap that the
[shared conventions](../standards/public-api.md#convention-models) list.

### Links in the table {#values-table-links}

**Task.** Each value of a chart leads to a page, such as the findings of one week. A
person wants to open two of them in new tabs, copy an address, or see where a press goes.
The table has buttons, which can do none of this.

**Contract.** `getValueHref?: (observation) => string | undefined`. It gets what
`activatable` gets in the same chart. The name follows
[`getPageHref`](/specs/pagination#pagination-links).

```vue
<script setup lang="ts">
const weekHref = (seriesKey: string, pointKey: string) =>
  `/findings?team=${seriesKey}&week=${pointKey}`
</script>

<template>
  <GhostLineChart
    :series="series"
    :points="points"
    activatable
    default-values-table-open
    :get-value-href="({ series, point }) => weekHref(series.key, point.key)"
    @activate="
      ({ seriesKey, pointKey }) => router.push(weekHref(seriesKey, pointKey))
    "
  />
</template>
```

- **Which values.** It is called only for values that are `activatable`, while the table
  is rendered. The plot and the table then always agree about what can be opened.
  `undefined` or an empty string keeps the button for that value.
- **What is rendered.** A native `<a href>`, or the link that `resolveLink` of the nearest
  [`GhostConfigProvider`](/specs/config-provider) returns, with the content of the button:
  the value and the hidden context, so the name is "6, Platform, Week 4". The
  chart sets `aria-current="true"` and `data-opened` for `openedPoint`, as on the
  button. It keeps `data-part="table-button"`, so existing styles apply. The recipes keep
  its underline. The address is used as given, as in `GhostLink`, so an address from
  user data has to be checked by the app.
- **A link emits no `activate`** and the chart adds no click handler to it. The press
  goes to the address, once. A press with a modifier key and a middle press do what the
  browser does with every link.
- **The plot does not change.** Enter and a press in the plot still emit `activate` with
  `origin: 'plot'`, and the app goes to the same address there.
- **Links are Tab stops.** The buttons are not, because Enter in the plot does the same
  thing. A link does more: opening a tab, showing its address, working before the
  scripts have loaded. A keyboard user has to be able to reach that. So a table with links that
  is open adds one Tab stop for each link, which changes "opening the table never adds
  Tab stops" for this case only. The table comes after the plot and its button, and closing it
  removes the stops. The guide advises against links for a chart with very many values.
- **Before the scripts load,** a link works only when the table is in the server's markup:
  `valuesTable="visible"` or `defaultValuesTableOpen`.
- **`focusPoint`** with `origin: 'table'` focuses the link, also when `resolveLink`
  returns a component. A focused control that turns from a link into a button, or back,
  during a data change keeps focus in its cell.

### No legend for a single series {#single-series-legend}

**Problem.** One line gets a legend with one entry, which repeats the title above the chart.
The bar and combo charts already leave it out.

**Contract.** All three charts use one rule: the legend is rendered with two or more
series in the full list, hidden ones included, or when `interactiveLegend` is set.

- **Line chart:** a legend with one entry goes away. This changes decision
  [L9](#line-chart-decisions), "a legend always". The name stays in the summary, the
  readout, the table and the direct label. An app that wants it visible elsewhere writes
  it in its heading. An exported image also has no legend then.
- **With `interactiveLegend`** one entry stays, because it is a control and not a
  caption. Without it, a series that is hidden when the others are removed could never be shown again.
  In the bar chart that is a dead end today: the plot says that no series is shown, and
  there is no button. The bar and combo charts therefore start to show the legend in this
  case.
- **Room for the readout.** Below 16rem the line chart recipe leaves 3rem above the plot,
  because a legend of several rows can meet the readout. Without a legend it keeps the 1rem that it
  has below 36rem. With one series the readout has two lines and fits, also with 200%
  text.
- **Scatter chart:** no change. Its legend stands next to the note about sizes, and nobody asked.

### Not added {#values-table-not-added}

- **Links in the plot.** The plot is a grid with one Tab stop, over a drawing. What
  a link in it does on touch and for a screen reader is still undecided.
- **The address in the `activate` payload.** The app has the function that makes it.
- **A plain press on a link that opens a panel.** That is what the buttons are for.
- **`none` for other charts.** Pie, bullet, heatmap and sparkline were not asked for.

### Size {#values-table-size}

Measured on a prototype, in bytes with gzip. An app pays for one chart about 0.5 kB more.
Nearly all of it is the links, and charts on one page share it.

| Entry               | Today   | All changes | Limit today | Proposed limit |
| ------------------- | ------- | ----------- | ----------- | -------------- |
| `GhostLineChart`    | 15,495  | 16,024      | 15,500      | 16,100         |
| `GhostBarChart`     | 18,277  | 18,803      | 18,400      | 18,900         |
| `GhostComboChart`   | 17,389  | 17,887      | 17,600      | 18,000         |
| `GhostScatterChart` | 14,162  | 14,635      | 14,350      | 14,750         |
| All of the package  | 332,518 | 332,720     | 335,586     | no change      |

A build that needs over 0.1 kB more than this stops and asks.

### Tests {#values-table-tests}

| Must hold                                                  | Broken if                                                      | Evidence                                                                                    |
| ---------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `none` leaves the plot complete                            | The summary, a cell or a key is gone                           | Vue test of the markup against `toggle`, in four charts; axe                                |
| Changing to `none` keeps focus in the chart                | Focus is on `body`                                             | Browser test with focus on the button, a table button and a link                            |
| The default is read once                                   | A later change opens the table, or a bound model is ignored    | Vue test                                                                                    |
| Plot and table agree on what can be opened                 | A link for a value that `activatable` refuses                  | Vue test with a function for both                                                           |
| A link goes to its address once                            | `activate` navigates a second time, or Ctrl+press opens no tab | Browser test of press, Ctrl+press, middle press and Enter, with and without a router's link |
| A keyboard user reaches each link and gets out             | Tab skips a link, or focus is lost when the table closes       | Browser test, three engines                                                                 |
| Links work without scripts                                 | The server's markup has buttons                                | SSR test, and a browser test with scripts turned off                                        |
| No legend for one line; one entry with `interactiveLegend` | A hidden only series cannot be shown again                     | Vue test in three charts, from two series to one while that one is hidden                   |
| The readout is whole without the legend                    | Its first line is cut off                                      | Browser test at 168, 240 and 343px, also with 200% text; screenshots                        |
| The rest does not change                                   | Another chart's markup or screenshot differs                   | Existing tests and screenshots                                                              |

Read the table with links in NVDA with Firefox and VoiceOver with Safari before `stable`.

### Compatibility {#values-table-compatibility}

Minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. The upgrade note says that a
line chart with one series has no legend, and that its plot moves up by that height. An app that reads
`[data-part='legend']` in a line chart with one series has to expect none.

## Readable reference labels (approved) {#reference-labels-amendment}

> [!IMPORTANT]
> **Approved for `0.10.0`**, as written in
> [PR #1371](https://github.com/zprue743/ghostvue/pull/1371). Implemented in [PR #1379](https://github.com/zprue743/ghostvue/pull/1379).
> @zprue743 approved the direction for the label of a reference line on 2026-12-27: draw it after the series, with a casing
> in the surface color, and leave the line behind the series. The wording and the labels of bands and marked points were added
> after that. They were accepted after an independent review, under the instruction @zprue743 gave on 2026-12-28 to go
> ahead with `0.10.0` work without waiting for approvals. Design approval only.

### Problem {#reference-labels-problem}

A chart has a limit at 8, labelled "Capacity", and a series that starts at 9. The label stands at the start of the
plot, just above its line, so the series and its markers are drawn through the word. The text is also in the summary
and the table caption, but a person who looks at the plot sees a dashed line that they cannot name. The rule before this amendment said so: "A series drawn through the label paints over it."

### Contract {#reference-labels-contract}

**Reference labels are drawn over the series, with an outline in the surface color. What they name stays behind the
series.** This applies to `reference-label`, `reference-band-label` and `reference-point-label`. The bar chart already
draws its [values](/specs/bar-chart#bar-chart-additions-labels) this way.

- **Order.** From back to front: axes, grid lines and `baseline`; bands; areas; reference lines; marked points; all
  `series` groups; then the labels of bands, of reference lines and of marked points; the `guide` line; direct labels.
- **Outline.** Each label is one `<text>` with `stroke="Canvas"`, `stroke-width="3"` and `paint-order="stroke"`, so
  1.5 pixels show around each letter and the letters keep their shape and weight. `Canvas` is the system color of the
  page. A stylesheet sets `stroke` to the surface behind the chart, and in forced colors back to `Canvas`, as for the
  [values of a bar chart](/specs/bar-chart#bar-chart-additions-labels). On another surface, such as a raised card, the
  app sets `stroke` to that surface, also with the recipe. On a gradient or an image `stroke: none` removes the
  outline.
- **What a label covers.** The part of a line or marker under the letters and their outline. On the page no value is
  lost: the cell box, focus ring, pointer and touch targets lie above the drawing and do not move, and the value is in
  the readout, the cell name and the table. Paper and exported images have only the drawing, and a table when one is
  shown. There a label can hide most of a marker, where today the marker hides the label. The same outline covers grid
  lines, reference lines and the line of a marked point, so a label that crosses a neighboring line stays readable
  too.
- **The guide line** is drawn over the labels. It is one pixel wide and half transparent, it is there only during
  inspection, and it has to lead the eye from the readout to the marker without a break.
- **Two labels that overlap** are still not readable. The placement rules do not change, so the advice stays: few,
  well separated lines with short labels.
- **Dimming.** Labels are not dimmed while a legend button has the pointer or focus, as today.
- **Image export** writes the outline, because it copies the computed style of each text. The `background` option does
  not change it: for an image on another color than the page, set `stroke` as for another surface.

The stylesheet `recipes/line-chart.css` and the shared styles of the examples set the outline to `surface.bg`. The
labels of reference lines and bands in the [bar chart](/specs/bar-chart#bar-chart-additions-reference) stand outside
its bars and do not change. No prop, part, attribute, message or text is added, and no position changes.

### Not included {#reference-labels-not-included}

- **Moving a label to an emptier side.** It takes more code, moves labels when values change, and does not help when
  both sides are busy.
- **The lines, bands and marks in front of the series.** They are context. Bars can hide a line completely, which is
  why the bar chart draws them in front. A series here is a thin line and hides only a crossing.
- **An outline for direct labels and axis text.** They stand outside the plotting region.

### Size {#reference-labels-size}

Measured on a prototype, in bytes with gzip.

| Entry                    | Today  | With the amendment | Limit today | Proposed limit |
| ------------------------ | ------ | ------------------ | ----------- | -------------- |
| `GhostLineChart`         | 16,064 | 16,095             | 16,100      | no change      |
| `recipes/line-chart.css` | 1,638  | 1,659              | 1,640       | 1,680          |

A build that needs more than this stops and asks.

### Evidence {#reference-labels-evidence}

| Must hold                                                                                                                              | Would break it                                                             | Evidence                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| All three kinds of labels come after the last `series`; their lines and bands before the first                                         | A second series is drawn over the label                                    | Vue test of the order, with two series, `area`, a readout and all three kinds                                |
| A label that a series crosses is readable in light, dark and forced colors                                                             | The outline has the color of the text, or is over the letters              | Browser test that reads pixels around and inside the letters where a series runs through; pictures looked at |
| The recipe and the example styles use `surface.bg`, and `Canvas` in forced colors; one app rule changes the outline on another surface | A white outline on a dark surface, or a recipe rule that wins over the app | Browser test of the computed `stroke` on both, and on the recipe with the rule below                         |
| An exported image keeps the outline                                                                                                    | The label is unreadable in the image                                       | Browser test of `stroke`, `stroke-width` and `paint-order` on an exported label                              |
| A value under a label can still be inspected, focused and activated                                                                    | The drawing is moved above the grid layer                                  | Existing pointer and keyboard tests; the layers do not change                                                |
| Label positions, summary, caption and cell names do not change                                                                         | A label moves                                                              | Existing tests pass; only the ones about order are edited                                                    |
| Charts without references do not change                                                                                                | A new element in the default markup                                        | Existing tests and screenshots                                                                               |

### Compatibility {#reference-labels-compatibility}

Minor for `@ghostvue/vue`, patch for `@ghostvue/themes`. The Changeset and the upgrade note say who has to act: an app
with its own chart styles on a surface that is not close to `Canvas`, such as a dark page that does not set
`color-scheme`, sets the outline once:

```css
.my-chart [data-ghost-line-chart] text[data-reference-index] {
  stroke: var(--my-surface);
}

@media (forced-colors: active) {
  .my-chart [data-ghost-line-chart] text[data-reference-index] {
    stroke: Canvas;
  }
}
```

`.my-chart` is an element around the chart. The rules name the line chart because the labels of a bar chart have the
same attribute and no room for an outline: a `stroke` there covers the letters. An app that copied the example styles
copies the two rules again. An app that uses the recipe does nothing when the chart stands on `surface.bg`, and sets
the first rule for a chart on another surface. An app that reads the drawing by element order finds the labels after
the series.

With this amendment, the following also changed: the order and the last sentence about labels under [Reference lines,
Rendering](#line-chart-reference-lines-rendering), the order in the [evidence for reference
lines](#line-chart-reference-lines-evidence), the stylesheet rules under [Forced colors and
print](#line-chart-reference-lines-cues), and the first bullet of [Bands and marked
points](#line-chart-additions-marks).

## Room for long value labels (approved) {#value-label-room}

> [!IMPORTANT]
> **Approved for `0.11.0`.** The maintainer approved this section on 2026-12-30, as written in
> [PR #1426](https://github.com/zprue743/ghostvue/pull/1426). It applies to `GhostLineChart`, `GhostBarChart`,
> `GhostComboChart` and `GhostScatterChart`, and is implemented in [PR #NNNN](https://github.com/zprue743/ghostvue/pull/NNNN).
> That pull request also changed one rule: the room "only grows" in a bar chart with `valueLabels`, and no longer in
> every chart, because only there the labels depend on the room.

### Problem {#value-label-room-problem}

The room for the labels of a value axis beside the plot was always 40 pixels. That fits about five
characters, and `3,000,000` is 59 pixels wide. In a bar chart on a phone the label runs through the axis
title, and without a title it starts 24 pixels outside the chart. The page does not scroll sideways, so a test for
overflow does not find it. An app can set a variable, but it has to guess the width of its longest label.

### Contract {#value-label-room-contract}

**When the app sets no size, a value axis beside the plot is as wide as its longest label needs. It is never narrower
than today.**

- **Room.** The width of the longest label, rounded up, plus the 6 pixels between a label and the plot. At least the
  default of 40 pixels times the [text size](#line-chart-text-size) factor. Room for an axis title is added as before.
- **Limit.** At most half of the width that axis titles and direct labels leave. The combo chart can have an axis on both sides, so there each takes at most 40% of it. Never less than the default, which wins in a very narrow chart. A label that is still too long sticks out, as today: format such values shorter, for example with
  `notation: 'compact'`.
- **Which axes.** Those that stand beside the plot: `--ghost-line-chart-y-axis-width`,
  `--ghost-bar-chart-value-axis-size` in `vertical`, `--ghost-combo-chart-value-axis-size`,
  `--ghost-combo-chart-line-axis-size` and `--ghost-scatter-chart-y-axis-width`. The value axis of a `horizontal` bar
  chart lies below the plot and does not change, and neither does the room for row labels.
- **A size that is set** is used as written, also when it is smaller. An app that raised a variable for its own labels
  keeps its look, and can remove the line.
- **When it is measured.** With every other measurement, and when the text of the labels changes, for example with new
  data or another locale. In a bar chart with `valueLabels` the room only grows until the data, the format, another prop that the scale depends on, the size of the plot or the text size changes. There the width of the plot decides whether the numbers fit above the bars, and they can change the scale, which changes the axis labels. Without this rule the room could go back and forth without end. In the other charts the labels do not depend on the room. A web font that arrives later applies at the next measurement, as another text size does.
- **On a server** nothing is measured. The markup keeps 40 pixels. `layoutLineChart` and `layoutBarChart` keep it too, so
  for long labels an app passes `yAxisWidth` or `valueAxisSize` in their `geometry` option.
- **On paper,** a chart that the screen has never shown cannot be measured either, and keeps 40 pixels.
- **Charts above each other** no longer start at the same place when only one has long labels. An app that lines up
  [linked charts](#line-chart-additions-linked) sets the variable to the same length on both.

No prop, part, attribute or text is added.

### Not included {#value-label-room-not-included}

- **Shorter labels by default.** `3M` instead of `3,000,000` changes what the chart says. It stays the app's choice.
- **Room for long row labels** in a `horizontal` bar chart. Names have no typical length, so a measured size could
  take half of every chart. `--ghost-bar-chart-point-axis-size` stays the way to set it.
- **Hiding labels that do not fit.** A scale without numbers is worse than one that is narrow.

### Size {#value-label-room-size}

In bytes with gzip. "Before" has the print fix of [PR #1426](https://github.com/zprue743/ghostvue/pull/1426).

| Entry               | Before | Now    | Limit before | Approved limit |
| ------------------- | ------ | ------ | ------------ | -------------- |
| `GhostLineChart`    | 16,180 | 16,458 | 16,200       | 16,500         |
| `GhostBarChart`     | 18,937 | 19,275 | 19,000       | 19,300         |
| `GhostComboChart`   | 18,010 | 18,332 | 18,050       | 18,400         |
| `GhostScatterChart` | 14,774 | 15,044 | 14,800       | 15,100         |

A change that needs more than this stops and asks.

### Evidence {#value-label-room-evidence}

| Must hold                                                                   | Would break it                     | Evidence                                                                                                                                                                |
| --------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No label starts outside the chart with values up to 3,000,000               | The fixed 40 pixels                | Browser test of the label boxes in all four charts at 390 and 1280 pixels, left to right and right to left                                                              |
| The same at 200% text size, and marks keep some room                        | A limit that is too low, or none   | The same test with a root font size of 32 pixels, and the line chart with `directLabels: 'always'`                                                                      |
| A chart whose labels fit in 40 pixels does not move                         | Room that follows every label      | Existing tests and screenshots pass unedited, except the screenshots of two examples whose labels are wider than 34 pixels, which leaves less than 6 pixels to the plot |
| New data with longer labels gets more room, and shorter labels give it back | Measuring only on a resize         | Browser test that changes the data in both directions                                                                                                                   |
| A variable that is set wins, also when it is smaller                        | The larger of the two              | Browser test with 20 and 120 pixels                                                                                                                                     |
| The plot settles                                                            | A measurement that causes the next | Browser test that counts layouts after one change of data, also in a bar chart with `valueLabels` whose top label is 800,000 or 1,000,000 depending on the width        |
| Server markup does not change, and hydration has no mismatch                | Measuring during setup             | Existing server and hydration tests                                                                                                                                     |

### Compatibility {#value-label-room-compatibility}

Patch for `@ghostvue/vue`. The upgrade note says that a chart with long value labels gets a narrower plot, and that a
variable set only to make room for them can go. It names the case of two charts above each other. Its screenshots change.

With this amendment, the following also changed: the default of `--ghost-line-chart-y-axis-width` under [Rendering and
customization](#rendering-and-customization), the row for `--ghost-bar-chart-value-axis-size` in the [bar chart's geometry
variables](/specs/bar-chart), and the same defaults in the specifications of the [combo](/specs/combo-chart) and
[scatter](/specs/scatter-chart) charts and in the four guides. The guide to linked charts says to set the variable on both. `docs/tooling/core.md` and the comments of the two layout functions say that they keep 40 pixels.
