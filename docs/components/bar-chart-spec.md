---
schemaVersion: 1.0.0
component: GhostBarChart
components:
  - GhostBarChart
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-23, accepting each of the decisions B1–B9 as written, with patterned fills by default (B5), after an independent review whose recommended changes were all applied; the specification merged in PR #964: https://github.com/zprue743/ghostvue/pull/964. Design approval only; not merge approval of any implementation. zprue743 approved the values table, links and legend amendment on 2026-12-27, as written in PR #1327: https://github.com/zprue743/ghostvue/pull/1327. Implemented in PR #1333: https://github.com/zprue743/ghostvue/pull/1333 and, for links in the table, PR #1341: https://github.com/zprue743/ghostvue/pull/1341.'
manifests:
  - packages/vue/manifests/ghost-bar-chart.manifest.json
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

# GhostBarChart specification

> [!IMPORTANT]
> **Status:** Approved. The maintainer approved this specification on
> 2026-12-23, accepting each of the decisions in
> [Decisions for review](#bar-chart-decisions) as written; see
> [Approval](#approval).

> **Amendment (approved 2026-12-25, implemented):** axis areas and label
> positions follow the label font size, and the geometry variables also take
> `rem`. See [Text size](#bar-chart-text-size).

> **Additions (approved 2026-12-25, implemented except for image export):**
> grouped and percent layouts, value labels, reference lines and bands, a legend
> that hides series, linked charts and image export. See
> [0.9.0 additions](#bar-chart-additions).

> **Amendment (approved 2026-12-25, implemented):** an opt-in stylesheet,
> `recipes/bar-chart.css`, makes a chart match its theme without
> copied example CSS. See the
> [themed recipe amendment](#bar-chart-themed-recipe-amendment).

> **Amendment (approved 2026-12-27, implemented):** `valuesTable="none"`,
> `defaultValuesTableOpen`, links in the table, and a legend for one series when
> it is interactive. See
> [Values table, links and legend](/specs/line-chart#values-table-amendment) in the line
> chart, which covers this chart too.

> **Amendment (approved 2026-12-30 and implemented for 0.11.0):** the value axis of `vertical` makes room for its
> longest label. See [Room for long value labels](/specs/line-chart#value-label-room) in the line chart.

## Purpose and user problems

A reporting page answers two questions that a line chart answers badly: what a
total is made of in each period, and how a few categories compare. An app
builder on 0.7.0 needed exactly this page: findings by status for each scan
(stacked columns), findings by severity (bar rows), and a small trend line,
each with details on hover and a table of the exact values. They drew all of
it by hand.

`GhostBarChart` is a headless Vue component that draws **app-supplied series**
over an **ordered set of app-supplied points** as stacked bars, in columns or
in rows. It takes the same data as [`GhostLineChart`](/specs/line-chart) and
keeps the same keyboard model, readout, values table and activation contract,
so a page can show one dataset both ways and a user learns one chart.

The first delivery covers:

- **Stacked columns** (`orientation="vertical"`) and **stacked rows**
  (`orientation="horizontal"`). One series gives plain columns or rows.
- **One Tab stop**, with arrow keys that follow what is on screen, and a
  readout on hover, focus and touch that lists every series and the total.
- **An exact-values table** with totals, and "No data" for missing values.
- **Non-color cues**: a fill pattern per series, a gap between segments, and a
  legend.
- **Activation** of a segment by keyboard, pointer, touch and assistive
  technology, with `focusPoint` to return.

The small trend line needs no new component. `GhostLineChart` already draws
it, and the implementation adds a guide section and an example at that size.

## Non-goals

- **Grouped (side-by-side) bars.** No current request needs them. They can be
  added later as a prop without changing this contract
  ([B1](#bar-chart-decisions)).
- **100% stacking, sorting, grouping or aggregation.** The application
  supplies the numbers in the order it wants. The chart only adds up the
  values it draws, for the total.
- **Other chart types,** including combined bars and lines, histograms with
  uneven bins, and pie charts.
- **A bar that does not start at zero** ([B3](#bar-chart-decisions)).
- **Values printed on the bars, reference lines, and annotations.** Reference
  lines are approved for the line chart only.
- **Series toggles, selection, zoom, scrolling and virtualization.**
- **A themed `GhostBarChart`.** The approved
  [themed recipe amendment](#bar-chart-themed-recipe-amendment) adds an opt-in
  stylesheet for this component. A themed component stays out.
- **Public shared chart primitives.** What the two charts share stays
  internal ([B9](#bar-chart-decisions)).

## Public API

### Exports

`GhostBarChart` and the types below, from `@ghostvue/vue`. No new package or
runtime dependency.

### Types (exact contracts) {#bar-chart-types}

Points, values and references are the line chart's own types under bar chart
names, so the same records work in both charts without casts.

```ts
export type BarChartSeriesKey = LineChartSeriesKey // string
export type BarChartPointKey = LineChartPointKey // string
/** `{ key, label, description? }`: one column or row. */
export type BarChartPoint = LineChartPoint
/** `{ pointKey, value }`. A value of 0 is a measurement. */
export type BarChartValue = LineChartValue
/** `{ seriesKey, pointKey }`. */
export type BarChartPointRef = LineChartPointRef
export type BarChartDirection = LineChartDirection // 'ltr' | 'rtl'
export type BarChartSize = LineChartSize // { width, height }
export type BarChartFocusOptions = LineChartFocusOptions // { origin? }
/** `focusPoint` and `focusPlot`, with the line chart's behavior. */
export type BarChartExposed = LineChartExposed

export type BarChartOrientation = 'vertical' | 'horizontal'

export type BarChartPattern =
  'solid' | 'diagonal' | 'dots' | 'crosshatch' | 'reverse-diagonal' | 'stripes'

/** One app-owned series. Application records may extend this type. */
export interface BarChartSeries {
  readonly key: BarChartSeriesKey
  /** Plain text. Legend, readout, table column header and cell names. */
  readonly label: string
  /** Sparse, in any order. A point with no entry is missing: "No data". */
  readonly values: readonly BarChartValue[]
  /** Overrides the fill pattern assigned by series index. */
  readonly pattern?: BarChartPattern
}

/** One slot, measured or missing. Same members as `LineChartObservation`. */
export type BarChartObservation<TSeries, TPoint> = LineChartObservation<
  TSeries,
  TPoint
>
/** A slot with a value. Passed to `activatable` and `formatValue`. */
export type BarChartMeasuredObservation<TSeries, TPoint> =
  LineChartMeasuredObservation<TSeries, TPoint>
/** Same members as `LineChartActivation`: keys, records, `value`, `origin`. */
export type BarChartActivation<TSeries, TPoint> = LineChartActivation<
  TSeries,
  TPoint
>

/** The sum of the measured values at one point. */
export interface BarChartTotal {
  /** `undefined` when no series is measured at the point. */
  readonly value: number | undefined
  /** At least one series has no value at the point. */
  readonly incomplete: boolean
  /** Ready to show: "18", "12, incomplete" or "No data". */
  readonly text: string
}

export interface BarChartReadoutRow<TSeries> {
  readonly series: TSeries
  readonly value: number | undefined
  /** `formatValue` output, or `messages.noData`. */
  readonly text: string
  readonly pattern: BarChartPattern
}

export interface BarChartReadoutSlotProps<TSeries, TPoint> {
  readonly point: TPoint
  /** In `series` order. */
  readonly rows: readonly BarChartReadoutRow<TSeries>[]
  /** `undefined` when totals are not shown. */
  readonly total: BarChartTotal | undefined
  readonly activeSeriesKey: BarChartSeriesKey
}

/** Every member has an English default, shown here. */
export interface BarChartMessages {
  /** "No data" */
  noData: string
  /**
   * "High, Scan 4, Dec 18: 6, total 18". Without a shown total:
   * "High, Scan 4, Dec 18: 6". Missing: "High, Scan 3: No data, total 12,
   * incomplete".
   */
  cellName: (
    observation: BarChartObservation,
    valueText: string,
    total: BarChartTotal | undefined,
  ) => string
  /**
   * "Stacked bar chart, 3 series: Critical, High, Medium. 8 points from Scan 1
   * to Scan 8. Use the arrow keys to inspect values." With one series, "Bar
   * chart, 1 series: Findings. …"
   */
  summary: (context: {
    readonly series: readonly BarChartSeries[]
    readonly points: readonly BarChartPoint[]
  }) => string
  /** "Press Enter to open a value." */
  activateHint: string
  /** "No data for High, Scan 3. There is nothing to open." */
  noDataToOpen: (observation: BarChartObservation) => string
  /** "High, Scan 4 cannot be opened." */
  notOpenable: (observation: BarChartObservation) => string
  /** "Show exact values", "Hide exact values" */
  showTable: string
  hideTable: string
  /** "Findings by status, exact values" */
  tableCaption: (label: string) => string
  /** First column header when `pointLabel` is not set. "Point" */
  pointColumn: string
  /** Visually hidden text after a table button's value. ", High, Scan 4" */
  tableButtonContext: (observation: BarChartObservation) => string
  /** Total row in the readout and total column in the table. "Total" */
  total: string
  /** Total text when a series is missing at the point. "12, incomplete" */
  incompleteTotal: (valueText: string) => string
  /** "Series" */
  legendLabel: string
  /** "No data to chart" */
  empty: string
}
```

Every generic parameter above defaults to its base type, as in the line chart.

### Props and configuration

`GhostBarChart` is generic over `TSeries extends BarChartSeries` and
`TPoint extends BarChartPoint`, inferred from `series` and `points`.

| Prop              | Type                                                                                    | Default                       | Notes                                                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `label`           | `string`                                                                                | required                      | Accessible name of the grid and base of the table caption. Use the visible chart title.                                                   |
| `points`          | `readonly TPoint[]`                                                                     | required                      | Ordered columns (start to end) or rows (top to bottom).                                                                                   |
| `series`          | `readonly TSeries[]`                                                                    | required                      | Stack, legend, readout and table column order.                                                                                            |
| `orientation`     | `'vertical' \| 'horizontal'`                                                            | `'vertical'`                  | Columns, or rows.                                                                                                                         |
| `pointLabel`      | `string`                                                                                | —                             | Visible title of the point axis, and the table's first column header.                                                                     |
| `valueLabel`      | `string`                                                                                | —                             | Visible title of the value axis. Not part of cell names; put units in `formatValue`.                                                      |
| `valueDomain`     | `readonly [number, number]`                                                             | automatic                     | Fixed value range, for example `[0, 100]`, or one range shared by two charts. Must include 0 ([scale](#bar-chart-scale)).                 |
| `totals`          | `boolean`                                                                               | `true`                        | Shows the total at each point in cell names, the readout and the table. No effect with one series. Turn it off when a sum has no meaning. |
| `formatValue`     | `(value: number, observation?: BarChartMeasuredObservation<TSeries, TPoint>) => string` | `Intl.NumberFormat(locale)`   | Text for cells, readout, table, totals and value ticks. `observation` is `undefined` for totals and ticks.                                |
| `locale`          | `string`                                                                                | `'en-US'`                     | Locale of the default formatter.                                                                                                          |
| `dir`             | `'ltr' \| 'rtl'`                                                                        | `undefined`                   | As in the line chart: when omitted, read from the computed `direction` in the browser, and again when a `dir` attribute above changes.    |
| `activatable`     | `boolean \| ((observation) => boolean)`                                                 | `false`                       | Which measured values can be activated. Synchronous, no side effects.                                                                     |
| `openedPoint`     | `BarChartPointRef`                                                                      | —                             | Marks the opened cell and table button with `aria-current="true"` and `data-opened`.                                                      |
| `valuesTable`     | `'toggle' \| 'visible' \| 'none'`                                                       | `'toggle'`                    | Table behind a disclosure button, always shown, or [left out](/specs/line-chart#values-table-none).                                       |
| `valuesTableOpen` | `boolean` (`v-model:valuesTableOpen`)                                                   | uncontrolled, `false`         | Open state in `toggle` mode.                                                                                                              |
| `initialSize`     | `BarChartSize`                                                                          | `{ width: 640, height: 320 }` | Layout size before the first measurement.                                                                                                 |
| `messages`        | `Partial<BarChartMessages>`                                                             | English defaults              | Merged over the defaults.                                                                                                                 |

Invalid input follows the line chart's
[invariants](/specs/line-chart#props-and-configuration): duplicate keys,
duplicate values, unknown point keys and non-finite values are dropped with a
development warning, and the first occurrence wins.

### v-model contracts

`v-model:valuesTableOpen`, as in the line chart. The chart never opens or
closes the table by itself.

### Events, callbacks, slots, and exposed methods

- `activate(activation)`: once per activation of a measured, activatable
  value, after focus is on the activated cell or table button.
- `update:valuesTableOpen(open)`.
- Slot `readout` (`BarChartReadoutSlotProps`): replaces the readout content.
  Must be non-interactive.
- Slot `empty`: replaces the empty-state text.
- Exposed: `focusPoint(ref, options?)` and `focusPlot()`, with the line
  chart's return values and timing.

## Stacking, scale and totals {#bar-chart-scale}

- **Stack order is reading order.** In a column, the first series is at the
  top and the last sits on the baseline. In a row, the first series is at the
  start and the last is at the end. The legend, readout, table and arrow keys
  use the same order, so, among values of one sign, Down in a column and
  Right in a row move to the next segment on screen
  ([B2](#bar-chart-decisions)).
- **Negative values** stack on the other side of the baseline, below it in a
  column and on the start side in a row. Within each side, reading order
  holds. When a point mixes signs, the arrow keys still follow `series` order,
  so a move can cross the baseline.
- **Automatic domain.** From the rounded tick at or below the smallest
  negative stack to the rounded tick at or above the largest positive stack.
  Zero is always included. Ticks follow the line chart's 1, 2, 5 rule and are
  never fractional when every value is an integer. No values, or only zeros,
  give `[0, 1]`.
- **Fixed domain.** `valueDomain` must be finite, ascending and include 0.
  Otherwise a development warning is logged and the automatic domain is used. A
  segment past the domain is drawn cut off at the plot edge with `data-clipped`.
  Its name, readout and table text still state its value. A development warning
  names the first one. A segment wholly outside the domain draws nothing, and
  its cell is a 24-pixel box at that plot edge.
- **Total.** The sum of the measured values at a point, positive and negative
  together. A sum with a fraction is rounded to 12 significant digits to hide
  floating-point noise before `formatValue` runs; a whole sum keeps every
  digit (corrected on 2026-12-24 in
  [PR #1035](https://github.com/zprue743/ghostvue/pull/1035)). If a series is missing there, the total is marked incomplete, because
  the bar is shorter than the real total. With nothing measured it is "No
  data".

### Zero, missing and incomplete points {#bar-chart-zero-missing}

A stack hides both a zero and a missing value: each just makes the bar
shorter. The chart tells them apart in text and in the drawing
([B4](#bar-chart-decisions)):

- A **zero** has a cell named "High, Scan 4: 0" at its place in the stack. A
  point whose measured values are all zero, with none missing, draws a solid
  line on the baseline (`zero-mark`), as wide as the bar and 3 pixels thick.
- A **missing** value has a cell that covers the whole column or row band and
  is named "No data". Any point with a missing value draws a dashed line
  (`incomplete-mark`) just past the end of its positive stack, or on the
  baseline when there is none.

## State model

The states, their owners, and the rules for data changes are the line chart's
([state model](/specs/line-chart#state-model)): the Tab stop is tracked by
keys, moves to the same index when its series or point is removed, and focus
follows it when the plot had focus. Two additions:

- Changing `orientation` keeps the Tab stop. If the plot had focus, focus
  follows to the same value's new cell.
- **Pointer inspection ends when the pointer leaves the plot frame**, not the
  grid ([readout](#bar-chart-readout)).

### Loading, empty, disabled, read-only, and error states

As the line chart. `points` or `series` empty renders the `empty` slot only.
Points and series with no measured values render axes, "No data" cells and
the table. Loading and errors belong to the application. With `activatable`
false the chart is inspectable and read-only. There is no disabled state.

### Async behavior

None. After changing props, call `focusPoint` after `nextTick()`.

## Consumer data

Same shape and rules as the [line chart](/specs/line-chart#consumer-data):
sparse `values` keyed by `pointKey`, missing means no entry, records are read by
reference and never cloned or mutated, and extra fields come back in `activate`,
`activatable`, `formatValue` and `readout` without casts. A `LineChartSeries`
array can be passed to `GhostBarChart` as is; `marker` and `dash` are ignored.

## Accessibility contract

### Semantics and relationships

The structure is the line chart's
([semantics](/specs/line-chart#line-chart-semantics)): a visually hidden
summary, a `role="grid"` HTML layer with `aria-readonly="true"` over an
`aria-hidden` SVG, an `aria-hidden` readout, a native table, and a
`role="status"` element. The differences:

- **Rows and columns match the screen.** In `vertical`, grid rows are series
  and columns are points. In `horizontal`, grid rows are points and columns
  are series. `aria-rowcount`, `aria-colcount`, `aria-rowindex`,
  `aria-colindex` and row names follow.
- **Cell boxes.** A measured cell covers its segment. Along the value axis it is
  at least 24 pixels long, centered on the segment and moved inside the plotting
  region. Its other side is the bar's thickness, or 24 pixels centered on the
  bar when the bar is thinner.
- **Totals.** The readout is hidden from assistive technology, so the total is
  in the cell name and in the table's last column.
- **Legend.** Rendered only with two or more series, or with `interactiveLegend`. With one series it would
  repeat the chart's own title.
- **Table.** Rows are points and columns are series in both orientations, with
  a last "Total" column when totals are shown.

### Keyboard interaction {#bar-chart-keyboard}

The plot is one Tab stop. In LTR:

| Key                  | `vertical`                                                                              | `horizontal`                       |
| -------------------- | --------------------------------------------------------------------------------------- | ---------------------------------- |
| Right / Left Arrow   | Next / previous point, same series                                                      | Next / previous series, same point |
| Down / Up Arrow      | Next / previous series, same point                                                      | Next / previous point, same series |
| Home / End           | First / last point, same series                                                         | First / last series, same point    |
| Ctrl+Home / Ctrl+End | First point of the first series / last point of the last series                         | Same                               |
| Enter                | Activate; or announce `noDataToOpen` or `notOpenable`                                   | Same                               |
| Escape               | Hide the readout while it shows, through the shared Escape layer; otherwise not handled | Same                               |
| Tab / Shift+Tab      | Leave the plot                                                                          | Same                               |

In both orientations, arrows move to the next cell in that direction in the
grid, and Home and End go to the ends of the grid row. Movement stops at
edges. Missing values are ordinary stops. In RTL, Right and Left swap; Home
and End stay first and last. Other keys are not handled.

### Focus behavior

As the line chart: entry at the last Tab stop, `data-focus-visible` on the cell,
focus on the activated element before `activate` is emitted, return through
`focusPoint`, and stable cell elements for as long as their keys and the
orientation stay the same. An overlay's own focus restore does not survive an
orientation change, because the cells are new elements; call
`focusPoint(activation, { origin: activation.origin })` on close in that case.
The focused or inspected segment also has `data-inspected` in the drawing, so a
theme can mark a segment thinner than its cell box.

### Assistive technology expectations

Entering the grid reads its name, role and first cell, for example "Findings
by status, grid, Critical, Scan 1, Dec 1: 2, total 14". The line chart's
[manual checks](/specs/line-chart#assistive-technology-expectations) apply to
both orientations, with one more: reaching the `horizontal` readout with a
screen magnifier at 400% ([readout](#bar-chart-readout)). All are required
before the component leaves `experimental`. None is claimed here.

## Pointer and touch {#bar-chart-pointer}

- **Inspection.** The point is the one whose band is nearest the pointer. The
  series is the one whose segment contains the pointer along the value axis. If
  none does, it is the nearest segment with length, then the earlier series. A
  zero is chosen only when no segment there has length. If nothing is measured,
  it is the first series.
- **Mouse and pen press.** Focuses the inspected value, and activates it when
  the press is inside its cell box. Segments never overlap, so the line chart's
  "focused value keeps the press" rule is not needed here
  ([B6](#bar-chart-decisions)). A zero is inspected only when no segment at the
  point has length. A press inside its cell box then focuses and activates it
  like any other value. At a point that has a segment with length, a zero is
  never the pointer's target; the keyboard and its table button reach it.
- **Touch.** `touch-action` is `pan-y`. A first tap focuses. A tap inside the
  focused cell's box activates it, even when it lands on a neighboring thin
  segment, and otherwise focuses what it hits. For touch, a segment shorter than
  24 pixels also takes taps anywhere inside its cell box; where such boxes
  overlap, the nearer segment center wins, then the earlier series. A drag
  scrubs. In `horizontal` the browser may take a vertical drag for scrolling;
  tapping still works.
- **Target size.** With a mouse or pen, a segment shorter than 24 pixels has no
  24-pixel target of its own. The keyboard and the table buttons are the
  equivalent controls, and the readout lists every series at the point.
- **Missing values.** A press on a band where nothing is measured focuses the
  first series there, or keeps a focused missing value at that point. When it
  was already focused, the press announces `noDataToOpen`.
- **Assistive clicks.** A bare `click` on a cell acts on exactly that cell,
  by the line chart's [rules](/specs/line-chart#line-chart-pointer). A real
  press at a non-zero cell's center lands inside its own segment, except where
  the box was moved to stay inside the region.

### Readout {#bar-chart-readout}

The readout sits in a band above the plotting region with a reserved height,
as in the line chart (L17). It lists the point, every series and the total.

In `horizontal`, moving straight up to the band crosses other rows and changes
the inspection, so the band cannot be reached by the direct path. Two routes
keep one point's readout:

- The pointer can go sideways into the point-axis area (when that is at least
  24 pixels wide) and then up. The inspection stays while the pointer is
  anywhere in the plot frame, and only moving over the grid changes it.
- A press focuses the value. After the pointer leaves the frame, the readout
  shows the focused value, and it stays when the pointer enters the band from
  outside.

Escape hides the readout. This is a narrower guarantee than the line chart's.
Hoverability in `horizontal` under [WCAG
1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)
is a manual check with a screen magnifier at 400% before the component leaves
`experimental`, and is not claimed here ([B7](#bar-chart-decisions)).

## Rendering and customization

- **Drawing.** Native SVG in measured CSS pixels, with the line chart's
  measurement and `viewBox` rules. Each non-zero segment is one path with
  `data-part="bar"`, filled with its series' pattern and outlined in
  `currentColor`. Neighboring segments have a 1-pixel gap when both are at
  least 3 pixels long.
- **Bar thickness.** Three quarters of the space per point, at most
  `--ghost-bar-chart-bar-max-size` and at least 1 pixel.
- **Patterns** ([B5](#bar-chart-decisions)). Assigned by index in the order
  solid, diagonal, dots, crosshatch, reverse-diagonal, stripes. Each keeps most
  of its area filled, so the series color still reads as a color. They are drawn
  in `currentColor` inside the series group, so coloring `[data-series-index]`
  colors the pattern too, and an unstyled or forced-colors chart stays readable.
  Set `pattern: 'solid'` on a series to turn it off. Six patterns are distinct.
  From the seventh series they repeat, with a development warning, so charts
  that rely on the pattern keep to six series.
- **Ticks.** Value ticks about every 40 pixels in `vertical` and 80 in
  `horizontal`. These distances and the 16 pixels between row labels grow with
  the [text size](#bar-chart-text-size) factor. Point labels are thinned to
  `--ghost-bar-chart-tick-spacing` in `vertical` and to 16 pixels in
  `horizontal`, always keeping the first. Labels are one line of SVG text and
  are not shortened: raise `--ghost-bar-chart-point-axis-size` for long row
  labels. The full label is always in the readout and the table.
- **Guide.** The inspected point has a `guide` rectangle behind its bar.
- **RTL.** `vertical` mirrors the point order. `horizontal` mirrors the value
  axis, so bars grow from the right. The value axis in `vertical` and the point
  axis in `horizontal` are on the right.

**Parts:** `root`, `legend`, `legend-item`, `legend-sample`, `summary`,
`plot`, `drawing`, `axis-point`, `axis-value`, `axis-title`, `tick`,
`gridline`, `baseline`, `guide`, `series`, `bar`, `zero-mark`,
`incomplete-mark`, `grid`, `row`, `cell`, `readout-band`, `readout`,
`readout-heading`, `readout-row`, `readout-total`, `status`, `table-toggle`,
`table`, `table-button`, `empty`.

**State attributes:** `data-orientation` and `data-dir` on the root;
`data-series-index` and `data-pattern` on `series`, `legend-item` and
`readout-row`; `data-point-index` on `bar` and `cell`; `data-missing`,
`data-activatable`, `data-opened`, `data-inspected` and `data-focus-visible` on
`cell`; `data-activatable`, `data-inspected` and `data-clipped` on `bar`;
`data-incomplete` on `readout-total`; `data-press-activates` on `grid`;
`data-side` on `readout`; `data-open` on `table-toggle`; `data-opened` on
`table-button`.

**Geometry variables,** read once per measurement, in `px` (or a plain number)
or `rem`. The defaults are in pixels, for 12-pixel labels:

| Variable                                | Default                                                                                        |
| --------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `--ghost-bar-chart-point-axis-size`     | 28 `vertical`, 96 `horizontal`, there at most half the width                                   |
| `--ghost-bar-chart-value-axis-size`     | 40 `vertical`, or what [long labels](/specs/line-chart#value-label-room) need; 28 `horizontal` |
| `--ghost-bar-chart-tick-spacing`        | 56                                                                                             |
| `--ghost-bar-chart-bar-max-size`        | 48                                                                                             |
| `--ghost-bar-chart-readout-band-height` | 40                                                                                             |

The readout sets `--ghost-bar-chart-readout-x`, the position of the inspected
column (`vertical`) or the end of the inspected bar (`horizontal`), as a
percentage of the plot width.

**Colors.** The chart ships none. A theme colors series by `data-series-index`,
or single bars by `data-point-index` when the series is `solid` (a pattern takes
its color from the series group). The examples color series from the themes'
categorical chart tokens when those are defined, with fixed fallbacks, and set
the drawing to `CanvasText` in forced colors.

### Text size {#bar-chart-text-size}

As in the [line chart](/specs/line-chart#line-chart-text-size): the axis, tick
spacing and readout band defaults, the room for axis titles, the label offsets,
the 16 pixels between row labels, the distance between value ticks and the room
past the end of a horizontal value axis are multiplied by the tick labels'
computed font size over 12, never by less than 1. The bar size is not. A
variable that is set is used as written. In a narrow container the grown
row-label area of a `horizontal` chart takes at most half the width, and the
readout wraps onto more lines, so the examples set
`--ghost-bar-chart-point-axis-size` and `--ghost-bar-chart-readout-band-height`
in `rem` there.

## Environment behavior

### SSR and hydration

As the line chart: server markup uses `initialSize`, default geometry and LTR
unless `dir` is set, IDs (including pattern IDs) come from `useId()`, and no
browser globals are read during setup.

### Mobile and touch

See [Pointer and touch](#bar-chart-pointer). The plot never scrolls sideways.
The application sets the plot height; for rows, a height per row keeps bars
readable.

## Performance

- **Scale.** The budget fixture is 4 series × 26 points (104 slots, as for
  the line chart). Supported up to 8 series × 60 points.
- **Complexity.** Layout is O(series × points) per data or size change.
  Pointer inspection is O(series) per frame. A key press does not relayout.
- **DOM budget at the fixture,** enforced by a Vue test: 600 elements with the
  table closed, 1,400 open.
- **Bundle.** Review threshold 13,000 bytes gzip for a fixture importing only
  `GhostBarChart`. Because the two charts share their interaction code, adding
  the bar chart must cost the whole `@ghostvue/vue` package at most 8,000
  bytes. Exceeding either needs maintainer approval. The enforced entry is set
  by `pnpm size:write`.
- **Timing.** The bar chart renders the same slot count through the same
  shared code as the line chart, so it gets no separate timing benchmark. The
  line chart's `pnpm bench:line-chart` must stay within its budgets after the
  extraction.

## Composition

- **Shared with the line chart, internal only.** Indexing, the scale, Tab stop
  repair, moves, press and click handling, the readout's Escape layer,
  announcements, focus return, measurement and the values table state move to an
  internal composable that both charts use. `GhostLineChart`'s public API,
  markup and behavior do not change, and its existing unit, SSR and browser
  tests pass without edits ([B9](#bar-chart-decisions)). The extraction is its
  own commit, before the bar chart, so it can be reviewed and reverted alone.
- Reuses `GhostVisuallyHidden`, `useGhostId`, `useControllableState` and
  `useEscapeDismissableLayer`.
- The readout is the chart's own part, as in the line chart. It does not mount
  a `GhostTooltip` or `GhostHoverCard`, so it does not depend on any future
  way to share one of those between many triggers.
- Activation destinations (inline table, route, dialog) work as in the line
  chart's [traces](/specs/line-chart#line-chart-traces).

## Worked uses {#bar-chart-uses}

**Stacked columns.** Eight scans; series Open, Accepted, Fixed. "Scan 3" has no
Accepted value and "Scan 6" is all zeros.

```vue
<GhostBarChart
  label="Findings by status"
  :points="scans"
  :series="statuses"
  point-label="Scan"
  value-label="Findings"
  activatable
  @activate="openFindings"
/>
```

Tab lands on "Open, Scan 1: 9, total 14". Down reads Accepted, the segment
below it. Right moves to the next scan. Hovering Scan 3 shows "Open 7,
Accepted No data, Fixed 5, Total 12, incomplete", and a dashed line caps the
column. Scan 6 shows a solid line on the baseline.

**Bar rows.** Four severities, one series, so no legend and no totals:

```vue
<GhostBarChart
  orientation="horizontal"
  label="Open findings by severity"
  :points="severities"
  :series="[{ key: 'open', label: 'Open findings', values }]"
/>
```

Down reads each severity. A row split by status is the same chart with more
series, and Right moves along the row.

**Small line chart.** `GhostLineChart` with `direct-labels="never"`, smaller
axis variables and a plot height of about 10rem.

## Test plan

- **Model unit tests.** Stack offsets for positive, negative, mixed, zero and
  missing values in both orientations and directions; reading order; automatic
  and fixed domains, including one without zero; totals, incomplete totals and
  0.1 + 0.2; cell boxes for thin, zero and edge segments; inspection inside,
  between and beyond segments; the touch rule; thickness limits; tick
  thinning; default messages.
- **Vue tests.** Roles, names, counts and indexes in both orientations;
  patterns, legend rule, marks and state attributes; every prop, event, slot
  and exposed method; activation from Enter, press, tap, bare click and table;
  data and orientation changes while focused; the empty state; development
  warnings; DOM budgets; a `LineChartSeries` array passed unchanged.
- **Browser tests.** Every key in both orientations with real focus, and
  swapped arrows in RTL; one Tab stop; hover, the sideways path to the readout
  in `horizontal`, and Escape inside and outside a `GhostDialog`; mouse press
  on each segment of a stack; first and second tap; focus return from a
  dialog; 375 and 960 pixel layouts with no sideways page scroll; every
  example with the root font size doubled at both widths, with the line
  chart's [checks](/specs/line-chart#test-plan), a readout that does not cover
  the legend, and bars that are still visible; a four-digit last tick
  on a horizontal value axis stays inside the plot at that size; computed
  colors in forced colors; axe with the table closed and open, in light and
  dark.
- **SSR and hydration** without mismatches, including pattern IDs with two
  charts on a page.
- **Type tests.** Inferred records in events, callbacks and slots, and
  `valuesTableOpen` under `strictTemplates`.
- **Regression.** All existing `GhostLineChart` tests unchanged and passing.

## Documentation plan

- This spec and a guide at `docs/components/bar-chart.md` with generated
  tables: data, stacking order, totals, zero and missing, keyboard, readout,
  patterns and colors, activation, and choosing between the two charts.
- Examples: stacked columns with drill-down, bar rows, and a small line chart,
  added to the line chart guide as a "Small charts" section.
- A playground section with negative values, RTL, a fixed domain and the empty
  state.

## Compatibility and release impact

Additive exports in `@ghostvue/vue`, `experimental`, with a minor Changeset.
`BarChartPattern` and `BarChartOrientation` are unions, so adding a member is
a type-level change for exhaustive `switch` statements. Because the shared
types are aliases, a later change to a line chart type also changes its bar
chart alias.

## Implementation gate {#bar-chart-implementation-gate}

The implementation can merge once this specification is on `master` with
`specStatus: approved` and `approval.evidence`.

## Open architectural questions

### Decisions for review {#bar-chart-decisions}

1. **B1: One component with `orientation`, stacked only.** One series gives
   plain bars. Alternatives: separate column and row components, which would
   duplicate the contract; or grouped bars now, which nobody has asked for.
2. **B2: Stack order is reading order, so in a column the first series is on
   top.** Alternative: first series on the baseline, which many chart
   libraries do. The legend, the table and Down Arrow would then run opposite
   to the picture. An application that wants a series on the baseline lists it
   last.
3. **B3: Bars always start at zero.** A `valueDomain` without zero is
   rejected, because bar length would no longer show the value.
4. **B4: Totals are shown by default, and an incomplete total says so,** in
   text and with a dashed line. Alternative: ignore missing values, which
   shows a short bar as if it were complete.
5. **B5: Fill patterns by default, with a per-series opt-out.** Color alone
   cannot match a segment to its legend entry for every reader. Alternative:
   solid fills by default and patterns only in forced colors, which looks
   plainer but leaves some readers relying on the readout.
6. **B6: A mouse press takes the segment under it.** Only touch widens thin
   segments and keeps the focused value, so a thin segment can be tapped, and
   tapped again to open.
7. **B7: The inspection lasts while the pointer is in the plot frame.**
   Alternative: a floating tooltip beside the bar, which covers other bars.
8. **B8: `points` and `values[].pointKey`, as in the line chart,** instead of
   `categories`. One dataset fits both charts.
9. **B9: Share the chart interaction code internally now.** The line chart
   deferred this ([L1](/specs/line-chart#line-chart-decisions)) until a second
   chart existed. Alternative: copy about 700 lines, which would let the two
   charts drift and add their full size twice.

## Approval {#approval}

Approved by @zprue743 on 2026-12-23, at the revision merged in
[PR #964](https://github.com/zprue743/ghostvue/pull/964), after an independent
review whose recommended changes were all applied. Decisions B1 to B9 take the
option described above, including patterned fills by default (B5). This is
design approval of the public API only. It releases the
[implementation gate](#bar-chart-implementation-gate) and is not merge approval
of any implementation.

## Themed recipe amendment (approved) {#bar-chart-themed-recipe-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25, implemented.** This is design approval only
> and not merge approval of any implementation.

`recipes/bar-chart.css` in `@ghostvue/themes` is an opt-in stylesheet
with the contract of the line chart's
[themed recipe amendment](/specs/line-chart#line-chart-themed-recipe-amendment), which
also names the parts that are specific to bars: the scope `[data-ghost-bar-chart]`, the
plot height in `--ghost-bar-chart-plot-height`, and the number of rows in
`--ghost-bar-chart-rows` for `horizontal`.

## 0.9.0 additions (approved) {#bar-chart-additions}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25, implemented except for
> image export.** The text merged in
> [PR #1099](https://github.com/zprue743/ghostvue/pull/1099), after an independent review, is accepted as
> written, with decisions B10 to B14. Where it differs from the [non-goals](#non-goals)
> and decisions above, this section applies. This is design approval only and not
> merge approval of any implementation.

The bar chart's part of the same audit. What it shares with the line chart is
specified [there](/specs/line-chart#line-chart-additions) and only the differences
are here.

| Capability                         | Answer                                                                                                                                                               |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Grouped bars, 100% stacks          | **Add** [`layout`](#bar-chart-additions-layout).                                                                                                                     |
| Values on the bars                 | **Add** [`valueLabels`](#bar-chart-additions-labels).                                                                                                                |
| Reference lines and bands          | **Add** [`referenceLines` and `referenceBands`](#bar-chart-additions-reference) on the value axis.                                                                   |
| Legend that shows and hides series | **Add,** as in the line chart. Totals add up the shown series only. The legend is rendered when the full list has two or more series, or `interactiveLegend` is set. |
| Linked charts                      | **Add,** as in the line chart. In `horizontal` the guide is a row.                                                                                                   |
| Image export                       | **Add,** the same two functions.                                                                                                                                     |
| Eight series                       | **No new colors.** Patterns repeat from the seventh series, so with solid colors taken away only six are distinct. The warning stays.                                |
| Zoom and pan, larger data          | **As in the line chart:** a recipe, and a warning above 8 series × 60 points.                                                                                        |
| Marked points                      | **Not added.** A line through the middle of a bar would be hidden by it. Use the point's `description`.                                                              |
| Irregular dates                    | **Not added.** A bar has a width, so an uneven axis would make bars overlap. Add the missing periods as points without values.                                       |
| Logarithmic scale, two value axes  | **Not added.** Bars start at zero ([B3](#bar-chart-decisions)). For two units, see the [combo chart](/specs/combo-chart).                                            |

### API {#bar-chart-additions-api}

| Prop                                                                      | Type                                                               | Default                              | Notes                                                                    |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------ | ------------------------------------------------------------------------ |
| `layout`                                                                  | `'stacked' \| 'grouped' \| 'percent'`                              | `'stacked'`                          | One bar per point, a bar for each series, or one full bar of shares.     |
| `totals`                                                                  | `boolean`                                                          | `true`, but `false` with `'grouped'` | As today. Grouped bars do not show a sum, so the text starts without it. |
| `valueLabels`                                                             | `boolean`                                                          | `false`                              | Prints values at the ends of bars, when all of them fit.                 |
| `referenceLines`                                                          | `readonly BarChartReferenceLine[]`                                 | `[]`                                 | The line chart's type.                                                   |
| `referenceBands`                                                          | `readonly BarChartReferenceBand[]`                                 | `[]`                                 | The line chart's type.                                                   |
| `interactiveLegend`, `hiddenSeries`, `defaultHiddenSeries`, `linkedPoint` | [as in the line chart](/specs/line-chart#line-chart-additions-api) |                                      | With their events `update:hiddenSeries` and `inspect`.                   |

```ts
export type BarChartLayout = 'stacked' | 'grouped' | 'percent'

export interface BarChartReadoutRow<TSeries> {
  // … existing members …
  /** Position in the full `series` list, also while others are hidden. */
  readonly seriesIndex: number
  /** 0 to 1 in the `percent` layout. `undefined` otherwise, or without a share. */
  readonly share: number | undefined
}

export interface BarChartMessages {
  // … existing members …
  /** Value text in the `percent` layout. "6 (33%)" */
  valueWithShare: (valueText: string, shareText: string) => string
  /** Value text in `percent` when the point has no shares. "0, no share" */
  valueWithoutShare: (valueText: string) => string
  // referenceLineSummary, referenceBandSummary, hiddenSummary and allHidden,
  // as in the line chart
}
```

`cellName` keeps its signature. In the `percent` layout its `valueText` is
"6 (33%)", and so are the readout and table texts.

### Grouped and percent layouts {#bar-chart-additions-layout}

**Implemented** in 0.9.0.

**Grouped.**

- Bars stand side by side in `series` order: from the start in `vertical`, from
  the top in `horizontal`. Each shown series has a slot at each point, also when
  its value is missing, so a series keeps its place.
- The [thickness rule](#rendering-and-customization) applies to the slot: together
  the bars take up to three quarters of the space, each at most the maximum size
  and at least 1 pixel.
- A zero draws its `zero-mark` in its own slot. A missing value draws a dashed
  `incomplete-mark` on the baseline of its slot, and its cell covers that slot.
- The value axis covers single values, not sums.
- **The keys do not change with the layout.** In a column chart Right is still the
  next point and Down the next series, although that bar is now beside and not
  below. One rule for every column chart, and the same one as in the line chart,
  is easier to learn than one for each layout. In `horizontal` it means that Right
  goes to the next bar of the same point, which is drawn below, and Down goes to the
  next point. So for `grouped` the sentence "Rows and columns match the
  screen" [above](#semantics-and-relationships) covers the points and not the series.
- A pointer takes the series of the slot under it, and a press activates when it
  is also inside that cell's box. The touch rules stay.

**Percent.**

- Shares follow the [shared rule](/specs/pie-chart#shares): of the measured
  values at the point, and none when the sum is 0 or a value is negative.
- The value axis is fixed from 0 to 1 and its ticks read 0% to 100%.
  `valueDomain` is ignored with a development warning. `formatValue` still formats
  the values and the total.
- Every bar with shares has the same length, so the total in the name, readout and
  table is what tells 3 of 4 from 300 of 400. Turning `totals` off is possible and
  the guide advises against it.
- A missing value adds the dashed mark at the end of the full bar and "incomplete"
  to the total, because the shares may be of too small a whole.
- A point without shares draws no bar. All zeros draw the `zero-mark`. A negative
  value draws the dashed mark on the baseline and logs a development warning. All
  cells there are boxes on the baseline and state the values.

Changing `layout` keeps the Tab stop, focus and cell elements. The root has the
value in `data-bar-layout`.

### Value labels {#bar-chart-additions-labels}

**Implemented** in 0.9.0.

- **Where.** Just past the end of a bar, away from the baseline, in the text color:
  above a positive column and below a negative one. Never on a bar, where a pattern
  would run through the digits.
- **What.** The value of each bar with one series or in `grouped`. The total of each
  bar in `stacked`, as shown in the readout, so an incomplete one says so. With `totals` off, a stack of two or more series
  has no label. When the
  values at a point have different signs, the total stands past the positive end.
  Nothing in `percent`.
- **All or none.** If one label would touch another label or a bar, or leave the
  plot, none is drawn. A chart with some labels would look like one with some data
  missing. The automatic domain leaves room for the labels; a given `valueDomain`
  is not changed.
- Whether labels fit depends on their measured width. So they are not in the server
  markup and appear with the first measured layout, like other size changes.
- A missing value has no label. A clipped bar has its label at the plot edge only
  if it fits there; otherwise the rule above applies.
- They are part of the hidden drawing. The names, readout and table state the
  values with or without them.
- A reference line can run through a label. So each label has an outline in the system
  color `Canvas`, which a theme sets to its surface color, as for the casing
  [below](#bar-chart-additions-reference).

Part: `value-label`, with `data-series-index` when it belongs to a series.

### Reference lines and bands {#bar-chart-additions-reference}

**Implemented** in 0.9.0.

As in the line chart, with these differences:

- They lie on the value axis: horizontal in `vertical`, and vertical in
  `horizontal`.
- **Lines are drawn over the bars** and bands behind them. A target that a bar
  hides would be missing exactly when it is reached. A solid bar and the line can both
  be `currentColor`, and in forced colors they are. So each line has a casing under it
  (`data-part="reference-line-casing"`), 1 pixel wider on each side and in the system
  color `Canvas`. A theme sets it to its surface color, and stylesheets that color the
  drawing in forced colors leave it at `Canvas`.
- **Labels stand outside the bars.** `vertical` reserves
  `--ghost-bar-chart-reference-label-size` (72 pixels, at most half the plotting region) at the end side, where labels
  that are too close move apart as direct labels do. `horizontal` reserves a line of
  text above the plotting region, and one more for each label that would touch
  another. The space is reserved only when there is something to label.
- In `percent`, `value`, `from` and `to` are shares from 0 to 1 and are shown as
  percents.

### Size {#bar-chart-additions-size}

The entry `@ghostvue/vue:GhostBarChart` is 14,300 bytes. These additions are
estimated at 2.5 to 3.5 kB, part of it shared with the line chart. Approval sets the
review threshold at 18,000 bytes. As there, each feature is its own change and is
measured. The DOM budget of the [performance](#performance) fixture stays, because it
uses none of them.

### Decisions {#bar-chart-additions-decisions}

| Id  | Decision                                                                             | Alternative not taken                                                                           |
| --- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| B10 | `layout` with three values.                                                          | Separate `grouped` and `percent` booleans, which can contradict each other.                     |
| B11 | The same keys in every layout, also where a horizontal group is drawn the other way. | Right for the next bar in `grouped`, so that the keys follow the screen and change with a prop. |
| B12 | No totals by default in `grouped`.                                                   | Totals everywhere, which adds a number that the picture does not show to every name.            |
| B13 | Percent bars keep the values and the total in the text.                              | Percents only, which hides that a 100% bar stands for two records.                              |
| B14 | Value labels outside the bars, all or none, totals only for stacks.                  | A number on each segment, which is unreadable on patterns and thin segments.                    |

### Test plan {#bar-chart-additions-tests}

| Invariant                                                          | A violation                                            | Evidence                                                                                                                                  |
| ------------------------------------------------------------------ | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Charts without the new props do not change.                        | Different markup or default totals.                    | Every existing test passes unedited; baselines do not change.                                                                             |
| Grouped lengths equal the values, and every series keeps its slot. | Bars that close up around a missing value.             | Unit test of slots for zero, missing, negative and hidden series, in both orientations and directions.                                    |
| Shares, values and total agree.                                    | "0%" for a missing value; a bar for an all-zero point. | Unit table for zero total, one missing, one negative, rounding near 0% and 100%; Vue test of names, readout and table.                    |
| No label on a bar, a neighbor or outside the plot.                 | Half of the labels at 375 pixels.                      | Browser test of label boxes with positive, negative, incomplete and long values at both widths and at 200% text size.                     |
| A target is visible when a bar passes it.                          | A line behind a full bar.                              | Browser test in both orientations that compares the line's pixels with a solid bar around it, unstyled and in forced colors; label boxes. |
| The keys are the same in every layout.                             | Down does nothing in `grouped`.                        | Browser test of every key in all layouts and orientations; layout change while focused.                                                   |
| A hidden series leaves totals, shares and scale.                   | "Total 18" with Critical hidden.                       | Vue test in all three layouts, with all series hidden, and back.                                                                          |

The line chart's tests for the legend, linked charts and image export run for the
bar chart too, in both orientations. The rest of its
[list](/specs/line-chart#line-chart-additions-tests) applies: server rendering, types,
text size, axe, keyboard evidence and the manual checks.
