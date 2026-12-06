---
schemaVersion: 1.0.0
component: GhostLineChart
components:
  - GhostLineChart
packages:
  - '@ghostvue/vue'
specStatus: proposed
manifests: []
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
unresolvedQuestions:
  - question: 'Maintainer sign-off on decisions L1–L14 in "Decisions for review".'
    blocking: false
    reviewer: zprue743
---

# GhostLineChart specification

> [!IMPORTANT]
> **Status:** Proposed. This specification is not approved. The decisions in
> [Decisions for review](#line-chart-decisions) need maintainer sign-off. The
> [implementation gate](#line-chart-implementation-gate) records the
> dependent implementation work.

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
- **Pointer and touch inspection** with a readout that lists every series at
  the inspected point, and pointer activation equivalent to Enter.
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
  forecasting, trend lines or statistics. The application supplies values;
  `ghostvue-internal` processing investigations may reuse the fixture
  separately.
- **Fetching or showing drill-down records.** The chart emits an activation.
  The application resolves records and chooses the destination; the reference
  dashboard uses `GhostDataTable` ([Composition](#composition)).
- **Curved interpolation.** Segments are straight between adjacent measured
  points ([L11](#line-chart-decisions)).
- **Series visibility toggles and selection.** The legend is not
  interactive, and there is no selected-point model. Space is reserved for a
  later selection feature.
- **Live value announcements.** A value that changes while focused updates its
  name but is not announced.
- **Dual y axes, logarithmic scales, annotations, reference lines, and
  thresholds.**
- **A themed `GhostLineChart` in `@ghostvue/themes`.** This is the headless
  contract. The reference example styles its parts.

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
  /** Optional plain text added to the cell name and row header. "Jan 25 to Jan 31" */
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

/** One observation slot, passed to callbacks and slots. */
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
  /** `keyboard` for Enter (or a keyboard-activated table button). */
  readonly input: 'keyboard' | 'pointer'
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
 * application labels.
 */
export interface LineChartMessages {
  /** Missing observation text in cells, the readout and the table. "No data" */
  noData: string
  /**
   * Cell name. "Platform, Week 4: 6"; with a point description
   * "Platform, Week 4, Jan 25 to Jan 31: 6"; for a missing observation
   * "Platform, Week 3: No data".
   */
  cellName: (observation: LineChartObservation, valueText: string) => string
  /**
   * Plot description, read after the name. "Line chart, 2 series: Platform,
   * Design. 52 points from Week 1 to Week 52. Use the arrow keys to inspect
   * values."
   */
  summary: (context: {
    readonly series: ReadonlyArray<LineChartSeries>
    readonly points: ReadonlyArray<LineChartPoint>
  }) => string
  /** Appended to `summary` when any value is activatable. "Press Enter to open a value." */
  activateHint: string
  /** Announced when Enter is pressed on a missing observation. "No data for Platform, Week 3. There is nothing to open." */
  noDataToOpen: (observation: LineChartObservation) => string
  /** Table disclosure. "Show exact values", "Hide exact values" */
  showTable: string
  hideTable: string
  /** Table caption. "Weekly issue closures by team, exact values" */
  tableCaption: (label: string) => string
  /** First column header when `xLabel` is not set. "Point" */
  pointColumn: string
  /** Visually hidden text after a table button's value. ", Platform, Week 4" */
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
   * observations can be focused. `false`, with focus unchanged, when the
   * series or the point is not supplied.
   */
  focusPoint: (
    ref: LineChartPointRef,
    options?: LineChartFocusOptions,
  ) => boolean
  /** Focuses the plot's current Tab stop. `false` when nothing is charted. */
  focusPlot: () => boolean
  /** Sends a polite message through the chart's status element. */
  announce: (message: string) => void
}
```

### Props and configuration

`GhostLineChart` is generic over the series and point records:
`<script setup lang="ts" generic="TSeries extends LineChartSeries, TPoint extends LineChartPoint">`.
Both are inferred from `series` and `points`; `activate`, slots and callbacks
receive the application's own record types.

| Prop              | Type                                                                           | Default                       | Notes                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------ | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`           | `string`                                                                       | required                      | Accessible name of the plot and the base of the table caption. Use the visible chart title.                                                                           |
| `points`          | `ReadonlyArray<TPoint>`                                                        | required                      | Ordered x positions shared by every series.                                                                                                                           |
| `series`          | `ReadonlyArray<TSeries>`                                                       | required                      | Order is legend, Up/Down, readout and table column order.                                                                                                             |
| `xLabel`          | `string`                                                                       | —                             | Visible x-axis title and the table's first column header (`messages.pointColumn` when unset).                                                                         |
| `yLabel`          | `string`                                                                       | —                             | Visible y-axis title. Not part of cell names; put units in `formatValue`.                                                                                             |
| `yDomain`         | `readonly [number, number]`                                                    | automatic                     | Fixed y range. Automatic: from `min(0, smallest value)` to a rounded top tick above the largest value, so zero is always on the scale ([L11](#line-chart-decisions)). |
| `formatValue`     | `(value: number, observation?: LineChartObservation) => string`                | `Intl.NumberFormat(locale)`   | Text for cells, readout, table and y ticks. `observation` is `undefined` for ticks.                                                                                   |
| `locale`          | `string`                                                                       | `'en-US'`                     | Locale of the default formatter. A fixed default keeps server and client text equal.                                                                                  |
| `activatable`     | `boolean \| ((observation: LineChartObservation<TSeries, TPoint>) => boolean)` | `false`                       | Which measured values can be activated. Missing observations never are.                                                                                               |
| `openedPoint`     | `LineChartPointRef`                                                            | —                             | The observation whose records the application is showing. Marks its cell and table button with `aria-current="true"` and `data-opened`. Unknown refs are ignored.     |
| `directLabels`    | `'auto' \| 'always' \| 'never'`                                                | `'auto'`                      | `auto` draws series labels at the line ends when the plot is at least `narrowBelow` wide.                                                                             |
| `narrowBelow`     | `number`                                                                       | `480`                         | CSS pixels. Below this plot width the root has `data-layout="narrow"` and `auto` hides direct labels.                                                                 |
| `valuesTable`     | `'toggle' \| 'visible'`                                                        | `'toggle'`                    | `toggle` renders a disclosure button for the table; `visible` always renders the table and no button ([L7](#line-chart-decisions)).                                   |
| `valuesTableOpen` | `boolean` (`v-model:valuesTableOpen`)                                          | uncontrolled, `false`         | Open state in `toggle` mode. Ignored in `visible` mode.                                                                                                               |
| `initialSize`     | `{ width: number; height: number }`                                            | `{ width: 640, height: 320 }` | Layout size for server rendering and the first client render, before the plot is measured.                                                                            |
| `messages`        | `Partial<LineChartMessages>`                                                   | English defaults              | Merged over the defaults.                                                                                                                                             |

Invariants:

- Keys are compared with `===`. A duplicate series key or point key, or a
  second value for the same point in one series, is dropped with a
  development warning; the first wins.
- A value whose `pointKey` is not in `points`, or whose `value` is not
  finite, is dropped with a development warning. The slot stays missing.
- `activatable` is read for measured observations only, during render; it
  must be synchronous and side-effect free.
- With a fixed `yDomain`, values outside it are drawn clipped at the plot
  edge with `data-clipped` on their marker; their cell names and table text
  still state the value. A development warning names the first one.

### v-model contracts

- `v-model:valuesTableOpen` (`boolean`). Emits `update:valuesTableOpen` when
  the disclosure button is pressed. Uncontrolled when unbound, starting
  closed. The chart never opens or closes the table by itself.

There is no model for the focused or inspected observation; `focusPoint` and
`openedPoint` cover the drill-down round trip ([L5](#line-chart-decisions)).

### Events, callbacks, slots, and exposed methods

**Events.**

- `activate(activation: LineChartActivation<TSeries, TPoint>)`: once per
  activation of a measured, activatable observation, from Enter on a plot
  cell, a qualifying pointer press ([Pointer](#line-chart-pointer)), or a
  table button. Emitted after focus is on the activated cell or button, so
  the handler can move focus elsewhere. Never emitted for a missing
  observation or when `activatable` returns `false`. Repeated activations
  emit again; the application decides whether to reload.
- `update:valuesTableOpen(open: boolean)`.

**Slots.**

- `readout` (`LineChartReadoutSlotProps<TSeries, TPoint>`): replaces the
  readout content. The container, its position and its `aria-hidden` stay
  the chart's.
- `empty`: replaces the empty-state content (`messages.empty` by default).

**Exposed methods** (`LineChartExposed`): `focusPoint`, `focusPlot` and
`announce`, as typed above. None of them changes data or emits.

## State model

| State           | Owner       | Notes                                                                                                                        |
| --------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Data            | Application | `points`, `series`, `yDomain`. Read by reference.                                                                            |
| Tab stop        | Chart       | One `LineChartPointRef`, starting at the first series and first point. Moves with focus; tracked by keys, not indexes.       |
| Inspected point | Chart       | The observation shown in the readout: the pointer's when one is inspecting, otherwise the Tab stop while the plot has focus. |
| Readout hidden  | Chart       | Set by Escape; cleared when the inspected observation changes.                                                               |
| Table open      | Either      | `v-model:valuesTableOpen`.                                                                                                   |
| Opened point    | Application | `openedPoint`.                                                                                                               |
| Plot size       | Chart       | `initialSize` until the first measurement, then the measured content box of the plot.                                        |

**Data changes.** Layout is recomputed when `points`, `series`, `yDomain`,
`formatValue` or the plot size changes. The Tab stop is kept by keys:

- If its series is gone, it moves to the series now at the same index
  (clamped to the last), at the same point.
- If its point is gone, it moves to the point now at the same index
  (clamped), in the same series.
- If the plot had focus, focus follows the moved Tab stop, so the screen
  reader reads the new cell. If nothing is charted any more, focus moves to
  the empty state (`tabindex="-1"`) and `messages.empty` is announced.
- A changed value at the Tab stop updates the cell name without an
  announcement.

**Pointer inspection** starts on `pointermove` over the plot and ends on
`pointerleave`, after which the readout returns to the Tab stop when the plot
has focus, or hides.

### Loading, empty, disabled, read-only, and error states

- **Empty.** `points` or `series` empty (after duplicates are dropped):
  no plot, legend, table or toggle; the root renders the `empty` slot in
  `data-part="empty"`. A chart with points and series but no measured values
  is not empty: it renders the axes, a grid of "No data" cells, and a table
  of "No data".
- **Loading and errors** belong to the application, which renders a skeleton
  or an inline alert in place of the chart. The chart has no loading prop.
- **Read-only.** With `activatable` false, cells are inspectable and Enter
  does nothing; the table shows plain text.
- **Disabled.** Not supported: a chart that cannot be inspected should not be
  rendered.

### Async behavior

The chart performs no async work. Activation is fire-and-forget: the
application may resolve records, change `series`, set `openedPoint` and call
`focusPoint` in any order. `focusPoint` reads the current data, so a return
after a data refresh lands on the same keys or reports `false`.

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
  ISO week bounds); they come back in `activate`, `readout` and callbacks
  without casts.

## Accessibility contract

### Semantics and relationships {#line-chart-semantics}

The plot is an ARIA **grid**: series are rows and points are cells
([L3](#line-chart-decisions)).

- The `<svg>` has `role="grid"`, `aria-label` from `label`,
  `aria-describedby` pointing to a visually hidden element with
  `messages.summary` (plus `messages.activateHint` when anything is
  activatable), `aria-readonly="true"`, `aria-rowcount` (series count) and
  `aria-colcount` (point count).
- Each series is a `<g role="row">` with `aria-rowindex` and `aria-label`
  from the series label.
- Each observation is a `<g role="gridcell">` with `aria-colindex`, the name
  from `messages.cellName`, `tabindex` (0 for the Tab stop, -1 otherwise),
  and `aria-current="true"` when it is `openedPoint`. Its marker, focus ring
  and hit area are its children.
- Axes, grid lines, line paths, the guide line and direct labels are inside
  `aria-hidden="true"` groups, so the grid owns only rows and cells.
- The legend is a `<ul>` named by `messages.legendLabel`; each item has a
  decorative SVG sample (`aria-hidden`) of its marker and dash, and the series
  label as text.
- The readout is `aria-hidden="true"`: it repeats what the focused cell's
  name already says.
- The values table is a native `<table>` with a `<caption>`
  (`messages.tableCaption(label)`), a header row (`xLabel` and series labels,
  `scope="col"`), and a row header per point (`scope="row"`, label and
  description). Rows are points and columns are series, so a row reads as
  "every team in Week 4". Cells hold the formatted value, `messages.noData`,
  or, for an activatable value, a native `<button>` whose text is the value
  followed by visually hidden `messages.tableButtonContext`, giving a name
  like "6, Platform, Week 4".
- The disclosure button has `aria-expanded` and `aria-controls` pointing at
  the table. A closed table is not rendered.
- A visually hidden `role="status"` element carries announcements.

### Keyboard interaction {#line-chart-keyboard}

With focus on a plot cell:

| Key                  | Behavior                                                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Right Arrow          | Next point in the same series. Stops at the last point.                                                                                                                     |
| Left Arrow           | Previous point in the same series. Stops at the first point.                                                                                                                |
| Down Arrow           | Same point, next series in `series` order. Stops at the last series.                                                                                                        |
| Up Arrow             | Same point, previous series. Stops at the first series.                                                                                                                     |
| Home / End           | First / last point in the same series.                                                                                                                                      |
| Ctrl+Home / Ctrl+End | First point of the first series / last point of the last series.                                                                                                            |
| Enter                | Activatable measured value: emit `activate` (`origin: 'plot'`, `input: 'keyboard'`). Missing observation: announce `messages.noDataToOpen`, focus stays. Otherwise nothing. |
| Escape               | Hides the readout until the inspected observation changes. Focus stays.                                                                                                     |
| Tab / Shift+Tab      | Leaves the plot. The plot is one Tab stop.                                                                                                                                  |

Missing observations are ordinary stops for every movement key, so a gap is
discovered where it is ([L6](#line-chart-decisions)). Up/Down follow series
order, not the vertical order of values at that point, so the same key always
reaches the same team ([L4](#line-chart-decisions)). Keys not listed (Space,
Page Up, Page Down, letters) are not handled and are left to the browser and
assistive technology. Movement keys call `preventDefault` only when they are
handled, including at an edge, so the page does not scroll.

In the values table, buttons and the disclosure use native Tab order and
native Enter/Space.

### Focus behavior {#line-chart-focus}

- **Entry.** Tab enters the plot at the Tab stop: the first series and first
  point on first visit, then wherever focus last was.
- **Visible focus.** The focused cell renders `data-part="focus-ring"`: a ring
  around its marker, or a full-height column band for a missing observation.
  The cell carries `data-focus-visible` when the browser reports
  `:focus-visible`, and the guide line marks the point. Themes give the ring
  at least 3:1 contrast against the plot background.
- **Pointer focus.** A mouse, pen or touch press on the plot focuses the
  observation it inspects (with `preventScroll`), so keys continue from where
  the user pointed.
- **Activation.** Focus is on the activated cell or table button when
  `activate` is emitted. The chart never moves focus afterwards; the
  application's destination takes it.
- **Return.** `focusPoint(activation, { origin: activation.origin })` puts
  focus back on the originating cell or table button and makes it the Tab
  stop. If the table was closed meanwhile, focus goes to the plot cell. If
  the keys no longer exist, it returns `false` and the application falls
  back to `focusPlot()`.
- **Removal.** See [data changes](#state-model).

### Assistive technology expectations

- Tabbing in reads the plot's name, its role, the summary and the first cell,
  for example "Weekly issue closures by team, grid. Line chart, 2 series:
  Platform, Design. 52 points from Week 1 to Week 52. Use the arrow keys to
  inspect values. Press Enter to open a value. Platform, Week 1: 4".
- Grid roles put NVDA and JAWS in focus mode, so arrow keys reach the chart.
  VoiceOver reads each focused cell. Row and column positions come from
  `aria-rowindex` and `aria-colindex`.
- Moving Down at Week 4 reads "Design, Week 4: 0". Moving Left from Platform,
  Week 4 reads "Platform, Week 3: No data". Enter there reads "No data for
  Platform, Week 3. There is nothing to open."
- The reference dashboard's results heading takes focus after activation, so
  the screen reader reads "Platform · Week 4, heading level 3" and then the
  count text.
- Manual NVDA + Firefox and VoiceOver + Safari checks are required before the
  component leaves `experimental`
  ([assistive-technology review](../standards/assistive-technology-review.md)).
  No manual check is claimed by this specification.

## Pointer and touch {#line-chart-pointer}

The plot has one transparent hit area covering the plotting region. Pointer
events are handled there, coalesced to one update per animation frame; there
are no per-point listeners.

- **Inspection.** The inspected point is the one whose x position is nearest
  the pointer. Among series with a measured value there, the inspected series
  is the one whose marker is nearest vertically; ties go to the earlier
  series. If no series has a value there, the first series is inspected and
  the readout lists "No data" for every series. The guide line and readout
  follow; DOM focus does not move on hover.
- **Mouse and pen press.** A press and release within 4 CSS pixels focuses the
  inspected cell. If the inspected value is measured, activatable, and within
  12 CSS pixels vertically of the press (a 24-pixel target), it also emits
  `activate` with `origin: 'plot'` and `input: 'pointer'`. A press farther
  from any marker only focuses, so a stray click in empty space never opens
  records.
- **Touch.** The plot has `touch-action: pan-y`, so vertical page scrolling is
  untouched. A tap focuses and inspects the nearest observation without
  activating; a horizontal drag scrubs the inspection. A second tap within the
  24-pixel target of the already focused, activatable value activates it
  ([L8](#line-chart-decisions)).
- **Target size.** At 52 points on a phone, points are about 5 pixels apart,
  so markers cannot each have a separate 24-pixel target. Nearest-point
  inspection and the table buttons, which are full-size native buttons, are
  the equivalent controls.
- **Escape** hides a hover readout without moving the pointer, and the
  readout never covers the pointer's own point, so it is dismissible,
  hoverable and persistent as WCAG 1.4.13 requires.

## Rendering and customization

- **Structure.** `GhostLineChart` renders: root, legend, plot frame (SVG and
  readout), status element, disclosure button and table. Internal wrapper
  nesting is not public API.
- **Native SVG.** Lines are `<path>` elements, one per run of consecutive
  measured values. A run of one value draws no segment and its marker gets
  `data-isolated`, so themes can keep it visible. Coordinates are CSS pixels
  of the measured plot size, with a matching `viewBox`, so text and markers
  never stretch ([L10](#line-chart-decisions)).
- **Styling hooks.** `data-part` values: `root`, `legend`, `legend-item`,
  `legend-sample`, `plot`, `grid` (the `<svg>`), `axis-x`, `axis-y`,
  `axis-title`, `tick`, `gridline`, `baseline`, `series`, `line`, `marker`,
  `cell`, `focus-ring`, `guide`, `direct-label`, `readout`,
  `readout-heading`, `readout-row`, `status`, `table-toggle`, `table`,
  `table-button`, `empty`. State attributes: `data-layout="wide|narrow"` on
  the root; `data-series-index`, `data-marker`, `data-dash` on `series`,
  `legend-item`, `readout-row` and `direct-label`; `data-missing`,
  `data-opened`, `data-focus-visible` on `cell`; `data-isolated`,
  `data-clipped` on `marker`; `data-inspected` on the `cell` the readout
  shows; `data-open` on `table-toggle`.
- **Non-color cues** ([L9](#line-chart-decisions)). Series get markers in the
  order circle, square, triangle, diamond, cross, ring and dashes in the order
  solid, dashed, dotted, dash-dot, cycling independently, unless the series
  sets `marker` or `dash`. The headless output draws every line and marker
  with `currentColor`, so an unstyled chart is legible. Themes color series by
  `data-series-index` and keep marker and dash as the redundant cue.
- **Direct labels.** In SVG text, after each series' last measured value.
  Labels closer than one line height are pushed apart vertically, keeping
  series order. Hidden when `directLabels` is `never`, or `auto` in a narrow
  layout; the legend is always rendered.
- **Ticks.** Y ticks use steps of 1, 2 or 5 times a power of ten, about one per 40 pixels of
  height, never fractional when every value and the domain are integers.
  X ticks label every _k_-th point so labels are at least the minimum spacing
  apart, always including the first point.
- **Geometry variables**, read once per measurement from the root's computed
  style (defaults used during server rendering):
  `--ghost-line-chart-y-axis-width` (40px),
  `--ghost-line-chart-x-axis-height` (28px),
  `--ghost-line-chart-direct-label-width` (96px),
  `--ghost-line-chart-tick-spacing` (56px). The plot height comes from CSS
  (the reference example uses `aspect-ratio` with a minimum height).
- **Readout position.** The readout sets `--ghost-line-chart-readout-x` (a
  percentage of the plot width) and `data-side="start|end"` so it sits beside
  the guide line without covering it. In a narrow layout the reference theme
  pins it above the plot instead.

## Layout sketches {#line-chart-layouts}

Wide (container 960 pixels), reference dashboard:

```text
Weekly issue closures by team                       [filter: Bugs ▾]
● Platform ──    ■ Design - -
┌───────────────────────────────────────────────────────────────┐
│15┤                         ┊ ┌ Week 4 ─────────┐               │
│10┤       ●                 ┊ │ ● Platform    6 │   ● Platform  │
│ 5┤ ●──●  ╵  ●──●──●        ┊ │ ■ Design      0 │               │
│ 0┼■- -■- -■- -■- -■- -■- - ┊ └─────────────────┘   ■ Design    │
│  W1    W9    W17   W25   W33   W41   W49                       │
└───────────────────────────────────────────────────────────────┘
[Show exact values]

Platform · Week 4                          (focus lands here)
7 now · 6 when charted                       [Back to chart]
[Search……………]                                3 of 7
┌ Issue ─┬ Title ───────────────┬ Closed ┐
```

Narrow (container 375 pixels): the legend wraps above the plot, the readout
is pinned above the plot, direct labels are hidden, x ticks label every
ninth week, and the results table follows the chart in one column.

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

**Choosing a destination.** The chart only emits `activate`. The reference
dashboard renders a results section below the chart. Other consumers can
navigate to a route that encodes the keys (and call `focusPoint` when the
user comes back, from the restored view), open a `GhostDialog` (whose
return focus can call `focusPoint`), or update a side panel. Each keeps the
same three steps: read the keys, resolve records under the application's own
filters, and return focus with `focusPoint`.

## Environment behavior

### SSR and hydration

- Server rendering lays out at `initialSize` with default geometry variables,
  and the first client render uses the same values, so markup hydrates
  without mismatch. Measurement starts in `onMounted` with a
  `ResizeObserver` on the plot frame; the measured layout replaces the
  initial one in the next frame. The SVG keeps `width="100%"` and
  `height="100%"`, so the server layout scales into the real box until then.
- `data-layout` follows the same rule, so a phone gets the wide layout until
  the first measurement. The legend renders in both layouts so this does not
  move page content outside the plot.
- IDs come from `useId()`. Default text uses `locale` (default `'en-US'`), not
  the runtime's default locale.
- No `window`, `document` or `matchMedia` access during setup. The status
  element renders empty on the server.

### Mobile and touch

See [Pointer and touch](#line-chart-pointer). The plot never scrolls
horizontally; narrow layouts thin x ticks instead. The values table may
scroll horizontally inside its own region when there are many series. Table
buttons keep at least a 24×24 pixel target (the reference theme uses 44 on
coarse pointers).

## Performance

- **Representative scale.** The budget fixture is two series × 52 points
  (104 observation slots) with one missing observation and one zero. The
  first delivery supports up to 8 series × 260 points (five years of weeks);
  larger data needs the downsampling or virtualization this slice excludes.
- **Complexity.** Indexing, the dense value table, runs, ticks and direct
  label placement are O(series × points) per data or size change, never per
  frame or per keypress. Pointer inspection is O(series) per frame. A
  keypress changes the Tab stop, focus ring, guide and readout only.
- **Listeners.** One `ResizeObserver` on the plot frame, pointer listeners on
  the hit area, and `keydown` on the grid. No window, scroll or resize
  listeners. Resize work is coalesced to one relayout per animation frame.
- **DOM size.** At the budget fixture, at most 600 elements under the root
  with the table closed and 1,000 with it open.

### Measurements and budgets {#line-chart-budgets}

The method is reproducible with the repository's Playwright Chromium and
runs as `pnpm bench:line-chart` (a script added by the implementation). It
loads a fixture page with the two-series, 52-week data in a 960-pixel
container, applies 4× CPU throttling through the DevTools protocol, warms up
with 5 runs, then takes 30 runs of each measurement and reports the median and
95th percentile:

1. **Render**: synchronous `mount()` of the chart plus a forced layout
   (`getBoundingClientRect()` on the root).
2. **Resize**: from the start of the animation frame scheduled by the
   `ResizeObserver` to the re-rendered DOM laid out, alternating the container
   between 960 and 375 pixels.
3. **Keyboard response**: from the start of the `keydown` handler to the new
   cell focused, the readout updated and layout forced; and from the event's
   `timeStamp` to the next animation frame callback (input to next frame).
4. **Bundle**: `pnpm size`, gzip of a fixture that imports only
   `GhostLineChart` from built `@ghostvue/vue`.

A throwaway prototype of the planned DOM (rows and cells as SVG groups,
line runs with gaps, markers, ticks, direct labels, readout, legend, and the
table rendered hidden; 595 elements) was measured this way while drafting
this specification (Chromium headless, 4 vCPU cloud container):

| Measurement                      | No throttling (median / p95) | 4× throttling (median / p95) |
| -------------------------------- | ---------------------------- | ---------------------------- |
| Render                           | 4.5 / 7.0 ms                 | 15.3 / 22.9 ms               |
| Resize relayout                  | 1.9 / 2.9 ms                 | 7.6 / 13.7 ms                |
| Keyboard handler to focused cell | 0.9 / 1.6 ms                 | 3.5 / 6.3 ms                 |
| Keydown to next frame            | 8.0 / 16.7 ms                | 10.3 / 18.1 ms               |

Budgets at 4× throttling, about twice the prototype's figures to leave room
for the full contract:

| Measurement                      | Budget (median / p95) |
| -------------------------------- | --------------------- |
| Render                           | 30 / 45 ms            |
| Resize relayout                  | 16 / 28 ms            |
| Keyboard handler to focused cell | 8 / 16 ms             |
| Keydown to next frame            | 33 / 50 ms            |
| Bundle (gzip)                    | ceiling 10,000 bytes  |
| DOM elements (closed / open)     | 600 / 1,000           |

The implementation runs the script, records its numbers in its pull request
and in the guide, and fails the script when a median or p95 is over budget.
Timing is not a required CI job, because shared runners vary; the bundle
budget (measured gzip + 10%, rounded up to the next 100 bytes, as
`pnpm size:write` does) and the DOM element counts are enforced in CI. A
bundle budget above the ceiling, or any timing budget change, needs a
maintainer-approved amendment to this specification.

## Composition

- Reuses `GhostVisuallyHidden` (status element, summary, table button
  context) and `useId`. The values table uses native table elements rather
  than `GhostTable` parts, to keep the chart's bundle to one import; it
  carries the same semantics.
- The roving Tab stop and grid key handling follow the row-focus grids in
  [Gantt](/specs/gantt#gantt-keyboard) and [Scheduler](/specs/scheduler#scheduler-keyboard),
  extended to two dimensions. No private mechanics are extracted by this work.
- The reference dashboard composes `GhostDataTable` (search narrows only the
  table, `#footer` `rowCount` gives "3 of 7"), `GhostButton` ("Back to
  chart") and a heading with `tabindex="-1"`. None of them changes.
- Activation follows the hand-off style of [Board](/specs/board): the
  component reports stable keys and the application owns records, policy and
  the next view.

## Worked fixture {#line-chart-fixture}

The fixture is shared by unit, Vue, browser and measurement tests and by the
reference example. Points are 52 weeks, keys `2027-W01` to `2027-W52`, labels
`Week 1` to `Week 52`, each with a description of its Monday-to-Sunday dates
in English. Series are **Platform** (`platform`) and **Design** (`design`).
Values are weekly closed issues under the dashboard's applied filter
("Bugs"):

| Week | Platform        | Design |
| ---- | --------------- | ------ |
| 1    | 4               | 2      |
| 2    | 5               | 1      |
| 3    | (no entry)      | 3      |
| 4    | 6               | 0      |
| 5    | 3               | 2      |
| …    | generated, 0–14 | 0–14   |

Platform's week 4 is six issues, `GV-1041` to `GV-1046`. The example's
issue source holds records with `team`, `closedWeek`, `labels` and `title`;
the chart data is a count grouped by team and week under the filter. The
first page of results loads two records; the rest load on demand.

## Traces {#line-chart-traces}

### Keyboard: inspect, compare, activate

1. Tab into the plot: focus on Platform, Week 1 ("Platform, Week 1: 4").
2. End, then Home: Week 52, then Week 1. Right Arrow three times: Week 4,
   "Platform, Week 4, Jan 25 to Jan 31: 6". The readout shows Week 4 with
   Platform 6 and Design 0.
3. Down Arrow: "Design, Week 4: 0". The marker sits on the baseline. Up Arrow
   returns to Platform.
4. Left Arrow: "Platform, Week 3: No data". The focus ring is a column band,
   the line has a gap between weeks 2 and 4, and the readout says "Platform
   No data · Design 3". Enter: status announces "No data for Platform, Week 3. There is nothing to open."; no `activate`; focus stays.
5. Right Arrow, Enter: `activate` with
   `{ seriesKey: 'platform', pointKey: '2027-W04', value: 6, origin: 'plot', input: 'keyboard' }`.

### Drill-down and return

1. The example stores the activation, sets `openedPoint`, and asks its issue
   source for every issue matching Platform, week 4 and the applied filter.
2. With unchanged data the source returns six records (`GV-1041`–`GV-1046`),
   although only two were loaded with the first page. The results section
   renders the heading "Platform · Week 4" and the text "6 issues", and moves
   focus to the heading.
3. "Back to chart" calls `focusPoint(activation, { origin: 'plot' })`, which
   returns `true`; focus is on "Platform, Week 4, Jan 25 to Jan 31: 6", and
   the cell has `aria-current="true"` until the example clears
   `openedPoint`.

### A seventh match after charting

1. Before activation, the fixture closes `GV-1047` in Platform, week 4. The
   chart still shows 6 because the example has not reloaded it.
2. Activation reports `value: 6`. The source returns seven records; the
   results show "7 now · 6 when charted".
3. Searching the table for a term in three titles shows "3 of 7"; clearing
   search shows seven. The chart, `openedPoint` and the activation are
   unchanged by either.
4. When the example reloads the chart data, Platform, Week 4 reads 7; the
   open results keep "6 when charted" because that came from the activation.

### Zero

Design, Week 4 activated from the table ("0, Design, Week 4" button):
`activate` with `value: 0, origin: 'table', input: 'keyboard'`. The source
returns no records; the results show "0 issues" with an empty table. Back to
chart calls `focusPoint(activation, { origin: 'table' })`, which focuses the
same table button.

### Pointer and touch

- A mouse hover near Week 4 at Platform's height inspects Platform, Week 4. A
  click within 12 pixels vertically focuses that cell and emits the same
  activation as Enter, except `input: 'pointer'`. Near Week 3 only Design is
  measured, so Design, Week 3 is inspected and a click focuses it; the click
  activates it only if it lands within 12 pixels of Design's marker. Platform,
  Week 3 is reached from there with Up Arrow, or read in the readout.
- On a phone, a tap near Week 4 focuses and inspects Platform, Week 4 without
  activating; a second tap there activates it. A vertical swipe scrolls the
  page.

### Data change while focused

With focus on Design, Week 52, the application removes the Design series. The
Tab stop moves to the series now at index 1, clamped to index 0 (Platform),
at Week 52; focus follows and the screen reader reads "Platform, Week 52: …".
`focusPoint({ seriesKey: 'design', pointKey: '2027-W04' })` now returns
`false`, and the example falls back to `focusPlot()`.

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
- Ticks: 1/2/5 steps, integer-only for integer data, about one per 40 pixels;
  x tick thinning at 960 and 375 pixels for 52 points always includes the
  first.
- Direct label collision pushes labels apart in series order.
- Pointer inspection: nearest point by x, nearest measured series by y, ties
  to the earlier series, all-missing point; 12-pixel activation tolerance.
- Tab stop repair after series and point removal and reorder.
- Default `messages` text for the fixture's cells, summary and announcements.

**Vue component tests.**

- Rendering of the fixture: grid, rows, cells and counts; names, indexes,
  `tabindex`; `aria-current` from `openedPoint`; hooks and state attributes;
  legend samples; direct labels in wide and their absence in narrow and
  `never`.
- `activate` payloads for Enter, mouse press, second touch tap and table
  buttons (keyboard and pointer); not emitted for missing, non-activatable,
  far-away presses or first taps.
- `activatable` as boolean and function; `formatValue`, `locale`, `xLabel`,
  `yLabel`, `messages` overrides.
- `v-model:valuesTableOpen` controlled and uncontrolled; `visible` mode;
  table structure, captions, scopes, buttons and "No data".
- Exposed methods: `focusPoint` for plot and table origins, with the table
  closed, and with unknown keys; `focusPlot` on empty; `announce`.
- Empty state and transitions into and out of it with focus inside.
- Development warnings for each dropped input.
- DOM element counts at the budget fixture (closed and open table).

**Browser tests (Playwright).**

- Every key in the [keyboard table](#line-chart-keyboard), including edges,
  Ctrl+Home/End, Escape and Enter on zero, missing and non-activatable cells;
  page scroll unchanged by arrow keys at edges.
- Exactly one plot Tab stop in Tab order, preserved after leaving and
  re-entering.
- Mouse hover readout and press activation; touch tap, scrub and second-tap
  activation with `touch-action: pan-y`.
- The reference dashboard: pointer and keyboard activation of Platform, Week
  4 open the same six IDs; focus on the results heading; Back to chart
  restores the cell; the seventh-match and "3 of 7" search flows; zero opens
  empty results; Enter on Week 3 stays put.
- Narrow (375) and wide (960) layouts: `data-layout`, legend, ticks, readout
  placement, no horizontal page scroll.
- Axe on the reference dashboard with the table closed and open, in light
  and dark.
- Grid and cell roles and names in Chromium, Firefox and WebKit through
  `getByRole('gridcell', { name })`.

**Accessibility and keyboard evidence.** Keyboard evidence entries for the
manifest, a focus ring contrast check in the reference theme, and the manual
assistive-technology checks listed in
[Assistive technology expectations](#assistive-technology-expectations) before
promotion beyond `experimental`.

**SSR and hydration.** Server-render the fixture and hydrate without
mismatch warnings; markup uses `initialSize`; first measurement relayouts
without remounting; no browser globals touched during setup (a `node`
environment test).

**Type tests.** `TSeries` and `TPoint` inferred from props and preserved in
`activate`, `activatable`, `formatValue` and slot props; `openedPoint` and
`focusPoint` accept `LineChartActivation`; `valuesTableOpen` binds to a
`boolean` ref under `strictTemplates`; wrong key types fail to compile.

**Measurements.** `pnpm bench:line-chart` with the
[budgets](#line-chart-budgets), and the `pnpm size` budget entry.

## Documentation plan

- Canonical spec at `docs/components/line-chart-spec.md` and a public guide at
  `docs/components/line-chart.md` with generated API tables.
- Executable examples under `examples/line-chart/`: a read-only two-series
  chart with a gap and a zero; and the weekly issue closures dashboard with
  drill-down into `GhostDataTable`, "Back to chart", the seventh-match flow,
  and narrow and wide layouts.
- Guide sections: data shape and why missing is "no entry", zero versus
  missing, keyboard model, pointer and touch, non-color cues and theming
  series, the values table, wiring activation to an inline table, a route or
  a dialog and returning focus, charted versus current counts, SSR sizing,
  and the measured performance.
- A playground section exercising data changes while focused, `yDomain`
  clipping, many series, and the empty state.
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
dashboard example, the guide, playground, manifest, generated API docs,
measurements and a Changeset together, with the evidence in the
[test plan](#test-plan).

The dependent work is tracked outside the public issue queue, so this change
adds no `implementationGates` entry to `.github/release-scope.json`; this
section is the gate record.

## Open architectural questions

None block the specification. Each decision below needs maintainer sign-off.

### Decisions for review {#line-chart-decisions}

1. **L1: One `GhostLineChart` for this slice, no chart foundation.** The
   component owns its layout and SVG. Alternative: extract a shared scale,
   axis and series layer first, which designs for chart types not yet
   specified.
2. **L2: Ordered `points` plus sparse `values` keyed by point; absence is
   missing.** Alternative: dense arrays aligned by index with `null` for
   missing, which breaks silently when one series is shorter, or a flat list
   of observations, which needs a separate series list for labels anyway.
3. **L3: The plot is an ARIA grid** (series rows, point cells) with a roving
   Tab stop on SVG elements. Alternatives: `role="application"`, which
   removes every reading aid; one focusable image with a live region, which
   has no stable focus to return to; or an HTML overlay of buttons, which
   puts 104 Tab stops or a second structure over the SVG.
4. **L4: Up/Down follow series order,** matching the legend, readout and
   table. Alternative: the vertical order of values at the current point,
   which changes as lines cross and has no place for missing values.
5. **L5: Activation is an opt-in `activatable` prop and an `activate` event
   with keys, the charted value and the origin; the application picks the
   destination and returns with `focusPoint`.** Alternative: a built-in
   drill-down panel, which would make the chart own records and their table.
6. **L6: Missing observations are focusable cells** that say "No data" and
   announce that there is nothing to open on Enter. Alternative: skip them,
   which hides gaps from keyboard and screen reader users.
7. **L7: The chart renders the exact-values table, behind a disclosure by
   default,** with activation buttons for activatable values. Alternatives:
   always visible, which doubles the page length of every dashboard; or an
   app-supplied table, which leaves the equivalent to each consumer.
8. **L8: Pointer activation needs a press within 12 pixels of a measured
   marker; touch activates on a second tap.** Alternative: activate on any
   click or first tap, which opens records from stray presses on a dense
   plot.
9. **L9: Marker shape and dash pattern per series, a legend always, and
   direct labels when wide.** Alternative: legend only, which relies on
   matching colors or shapes across distance.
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
13. **L13: Budgets from a measured prototype,** enforced in CI for bundle
    and DOM size and by a reported script for timing. Alternative: timing
    budgets as a required CI job, which flakes on shared runners.
14. **L14: No themed `GhostLineChart` in the first delivery.** The reference
    example styles the parts. Alternative: ship a themed preset now, which
    fixes series colors before the dashboard is reviewed.

## Approval {#approval}

Pending. Approval will be recorded here, in the frontmatter (`specStatus:
approved` with `approval.evidence`), and in the pull request, after
maintainer sign-off on decisions L1–L14.
