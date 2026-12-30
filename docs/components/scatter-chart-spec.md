---
schemaVersion: 1.0.0
component: GhostScatterChart
components:
  - GhostScatterChart
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-25, accepting each of the decisions S1–S5 as written, after an independent review; the specification merged in PR #1099: https://github.com/zprue743/ghostvue/pull/1099. Design approval only; not merge approval of any implementation. zprue743 approved the values table, links and legend amendment on 2026-12-27, as written in PR #1327: https://github.com/zprue743/ghostvue/pull/1327. Implemented in PR #1333: https://github.com/zprue743/ghostvue/pull/1333 and, for links in the table, PR #1341: https://github.com/zprue743/ghostvue/pull/1341.'
manifests:
  - packages/vue/manifests/ghost-scatter-chart.manifest.json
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

# GhostScatterChart specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` and implemented as `experimental`. The maintainer approved this
> specification on 2026-12-25, accepting each of the [decisions](#scatter-chart-decisions) as
> written; see [Approval](#approval).

> **Amendment (approved 2026-12-27, implemented):** `valuesTable="none"` and links in the
> table. See
> [Values table, links and legend](/specs/line-chart#values-table-amendment) in the line
> chart, which covers this chart too.

> **Amendment (approved 2026-12-29 and implemented for 0.10.0):** an opt-in stylesheet, `recipes/scatter-chart.css`, in place
> of the example CSS to copy. See
> [Recipes for the other six charts](/specs/line-chart#chart-recipes-amendment) in the
> line chart.

> **Amendment (approved 2026-12-30 and implemented for 0.11.0):** the y axis makes room for its longest label. See
> [Room for long value labels](/specs/line-chart#value-label-room) in the line chart.

## Purpose and user problems

"Do bigger changes take longer to review?" is a question about two numbers of each
record. `GhostScatterChart` places every record by those two numbers. A third one
can set the size of the mark, which makes it a bubble chart.

The reader looks for a pattern and for the records that break it, and then wants to
know which record that is and open it. The other charts do not fit: their points are
shared positions such as weeks, while here each point has its own x value.

## Non-goals

- **Trend lines, clusters, correlation and binning.** The app calculates. A
  [heatmap](/specs/heatmap) shows counts when there are too many points.
- **Date axes and logarithmic axes.** Ticks are round numbers and not round dates.
  For values over time use the line chart, which takes irregular dates.
- **Lasso and range selection, zoom, and moving points.**
- **Labels on every point.**

## Public API

Exports from `@ghostvue/vue`: `GhostScatterChart` and the types below, plus
`GhostScatterChartProps` and `GhostScatterChartExposed` (`focusPoint` and `focusPlot`).

```vue
<GhostScatterChart
  label="Review time by change size"
  x-label="Lines changed"
  y-label="Hours to review"
  size-label="Comments"
  :series="[{ key: 'platform', label: 'Platform', points: reviews }]"
  activatable
  @activate="openReview"
/>
```

### Props and configuration

| Prop                               | Type                                                                   | Default                     | Contract                                                                 |
| ---------------------------------- | ---------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------ |
| `label`                            | `string`                                                               | required                    | Accessible name of the grid and base of the table caption.               |
| `series`                           | `readonly TSeries[]`                                                   | required                    | Groups of points, in legend and table order.                             |
| `xLabel`, `yLabel`                 | `string`                                                               | required                    | Axis titles. Also in cell names, the readout and the table headers.      |
| `sizeLabel`                        | `string`                                                               | omitted                     | What `size` means. Without it sizes are ignored and all marks are equal. |
| `xDomain`, `yDomain`               | `readonly [number, number]`                                            | automatic                   | Automatic fits the shown points, with round ends. It need not include 0. |
| `formatX`, `formatY`, `formatSize` | `(value: number, point?: TSeries['points'][number]) => string`         | `Intl.NumberFormat(locale)` | Text of each number. Without a point for ticks.                          |
| `activatable`                      | `boolean \| ((ref: GhostScatterChartObservation<TSeries>) => boolean)` | `false`                     | Which points can be activated.                                           |
| `openedPoint`                      | `GhostScatterChartRef`                                                 | omitted                     | Marks the opened point, as in the line chart.                            |
| `messages`                         | `Partial<GhostScatterChartMessages>`                                   | English defaults            | Text overrides, merged over the defaults.                                |

Also, with the types, defaults and meaning of the
[line chart](/specs/line-chart#props-and-configuration): `locale`, `dir`,
`valuesTable`, `valuesTableOpen` and `initialSize`, with the new
`defaultValuesTableOpen` (`false`); and from its [approved
additions](/specs/line-chart#line-chart-additions-legend) `interactiveLegend`,
`hiddenSeries` and `defaultHiddenSeries`.

The component has one type parameter, `TSeries extends GhostScatterChartSeries`. The
point type comes from `TSeries['points'][number]`, because TypeScript does not infer a
second parameter through the first.

```ts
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

export interface GhostScatterChartSeries<
  TPoint extends GhostScatterChartPoint = GhostScatterChartPoint,
> {
  readonly key: string
  readonly label: string
  readonly points: readonly TPoint[]
  /** Overrides the marker assigned by series index. */
  readonly marker?: LineChartMarker
}

export interface GhostScatterChartRef {
  readonly seriesKey: string
  readonly pointKey: string
}

export interface GhostScatterChartObservation<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> extends GhostScatterChartRef {
  readonly series: TSeries
  readonly point: TSeries['points'][number]
  /** Position in the full `series` list, also while others are hidden. */
  readonly seriesIndex: number
}

export interface GhostScatterChartActivation<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> extends GhostScatterChartObservation<TSeries> {
  readonly origin: 'plot' | 'table'
}

/** One number as text, with its axis name. */
export interface GhostScatterChartMeasure {
  readonly axis: 'x' | 'y' | 'size'
  readonly label: string
  /** Formatted, or `messages.noData` for a missing size. */
  readonly text: string
}

export interface GhostScatterChartReadoutSlotProps<
  TSeries extends GhostScatterChartSeries = GhostScatterChartSeries,
> extends GhostScatterChartObservation<TSeries> {
  /** x, y and, with `sizeLabel`, size. */
  readonly measures: readonly GhostScatterChartMeasure[]
  readonly marker: LineChartMarker
  /** Other shown points with their center within 4 pixels. */
  readonly overlapping: number
}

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
    readonly ranges: readonly (GhostScatterChartMeasure & {
      readonly toText: string
    })[]
    readonly dir: LineChartDirection
  }) => string
  /** Readout line when marks cover each other. "2 more points here" */
  overlapping: (count: number) => string
  /** Next to the legend with `sizeLabel`. "Size: Comments, largest 31" */
  sizeNote: (measure: GhostScatterChartMeasure) => string
  /** Missing size. "No data" */
  noData: string
  // activateHint, notOpenable, showTable, hideTable, tableCaption,
  // pointColumn, tableButtonContext, legendLabel, hiddenSummary, allHidden
  // and empty, with the line chart's texts
}
```

### v-model contracts

`v-model:valuesTableOpen` and `v-model:hiddenSeries`, as in the line chart.

### Events, callbacks, slots, and exposed methods

- `activate(activation)`, `update:valuesTableOpen(open)` and
  `update:hiddenSeries(keys)`.
- Slots `readout` (`GhostScatterChartReadoutSlotProps<TSeries>`) and `empty`.
- Exposed `focusPoint(ref, options?)` and `focusPlot()`, with the line chart's
  results and timing.

There is no `inspect` or `linkedPoint`, because no other chart has the same points.

## State model

As the [line chart](/specs/line-chart#state-model): the Tab stop is kept by keys.
When its point is gone it moves to the point now at the same place in the
[reading order](#scatter-chart-keyboard) of that series. A series that has no points
left counts as removed: the Tab stop goes to the next shown series that has points, or
else to the one before it.

### Loading, empty, disabled, read-only, and error states

- **Empty.** No point in any series renders the `empty` slot only. A series without
  points stays in the legend and has no row in the grid. When only hidden series have
  points, the chart shows `messages.allHidden`, as in the line chart.
- **Unusable numbers.** A point whose `x` or `y` is not finite cannot be placed and
  is dropped, with a development warning. An app with records that lack a number
  says how many are left out.
- **Sizes.** Without a `size` a point has the smallest mark, dashed, and "No data" for
  it. A size of 0 has the smallest mark, hollow. A negative or non-finite size is
  missing, with a warning.
- **Outside a fixed domain.** The mark sits at the edge with `data-clipped`, and its
  text states the real numbers.
- One point, or points that share a value, get a range around that value, so the
  mark is in the middle.

### Async behavior

None.

## Consumer data

Read by reference, never changed or cloned. The first of two equal keys wins, with a
development warning. The app's records come back typed in events, callbacks and
slots.

## Accessibility contract

### Semantics and relationships

The [line chart's structure](/specs/line-chart#line-chart-semantics): a hidden
summary, a `role="grid"` layer over a hidden drawing, a hidden readout, a status
element, and a table behind a button.

- Each series is a row, and its points are cells from the lowest `x` to the highest,
  then by `y`, then in the given order. Rows can have different lengths;
  `aria-colcount` is the longest.
- A cell is a 24-pixel box around the mark, or the mark's own box when that is
  larger.
- The table has one row per point: the series (with two or more), the label, x, y,
  and the size with `sizeLabel`. It has the order of the grid. Its button for
  activation is on the label.

### Keyboard interaction {#scatter-chart-keyboard}

One Tab stop. In LTR:

| Key                  | Behavior                                                        |
| -------------------- | --------------------------------------------------------------- |
| Right / Left Arrow   | Next / previous point of the series in reading order            |
| Down / Up Arrow      | The point nearest in `x` in the next / previous series          |
| Home / End           | First / last point of the series                                |
| Ctrl+Home / Ctrl+End | First point of the first series / last point of the last series |
| Enter                | Activate, or announce `notOpenable`                             |
| Escape               | Hide the readout while it shows; otherwise not handled          |

Up and Down measure from the last point that was reached in any other way: by another
key, a press, `focusPoint` or assistive technology. Moving back into that point's
series returns to exactly that point. Elsewhere, of two points equally near in `x` the
one earlier in reading order is taken. Movement stops at the ends. With `dir="rtl"`
the x axis is mirrored, and Left and Right are swapped.

### Focus behavior

As the line chart.

### Assistive technology expectations

A reader can go through one group in the order of one number and hear the other, and
find a record by name in the table. The shape of the cloud is not put into words.
The guide asks apps to say the finding in text next to the chart. Position is read
from `aria-colindex` in rows of different length, which is part of the manual
checks.

## Rendering and customization

- **Marks** use the line chart's marker shapes by series, and `currentColor`. The
  area of a bubble grows with its size: the largest shown one has the width
  `--ghost-scatter-chart-size-max` (40 pixels), none is narrower than 6. Without
  sizes, marks are 8 pixels wide.
- **Large marks are drawn first,** so a small one is not covered by a big one. Marks
  have an outline, and bubbles a fill of 25%, so overlaps stay visible.
- The inspected mark is drawn on top, with guide lines to both axes.
- The plot keeps half the largest mark free at each side, so no mark is cut off, and at
  least 16 pixels (times the text size factor) at the end of the x axis, for half of the
  last tick label. In a plotting region narrower than 120 pixels times that factor, the x
  title ends where the region ends, so that a long title stays in the plot.
- Parts: `root`, `legend`, `legend-item`, `legend-sample`, `size-note`, `summary`,
  `plot`, `drawing`, `axis-x`, `axis-y`, `axis-title`, `tick`, `gridline`, `guide`,
  `series`, `marker`, `grid`, `row`, `cell`, `readout-band`, `readout`,
  `readout-heading`, `readout-row`, `readout-overlap`, `status`, `table-toggle`,
  `table`, `table-button`, `all-hidden`, `empty`. State attributes as in the line
  chart, and `data-size="missing | zero"` on `marker`.
- Geometry variables as in the line chart, under `--ghost-scatter-chart-*`. They
  follow its rules for [text size](/specs/line-chart#line-chart-text-size) and
  [long labels](/specs/line-chart#value-label-room).

**Pointer.** The nearest mark within 24 pixels of the pointer is inspected; inside
several bubbles, the smallest one. Farther away the
last inspected mark stays until another one is near or the pointer leaves the plot and
the readout band; then the readout goes back to the focused point, or hides. A press focuses the inspected point, and activates it when the press is
inside its box. Touch, assistive clicks, the rule for the focused box and the readout
band are the [line chart's](/specs/line-chart#line-chart-pointer).

**Reaching the readout.** The way up to the band can pass other marks and change the
readout. So hoverability under [WCAG
1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) is
narrower than in the line chart: keyboard focus, and a press on a point, hold the
readout while the pointer is in the band. As for horizontal bars, a check with a screen
magnifier at 400% is due before the component leaves `experimental`.

**Points on top of each other.** The readout names one and says how many others have
their center within 4 pixels. Arrow keys and the table reach each of them.

## Environment behavior

### SSR and hydration

As the line chart.

### Mobile and touch

As the line chart. `touch-action` is `pan-y`.

## Performance

Up to 8 series and 500 points in total. Above that, development logs a warning.
Every point is a mark and a cell, so 500 points are about 1,000 elements with the
table closed. Finding the nearest mark is linear in the number of points, once per
frame. The size entry must not exceed 14,000 bytes gzip, and the whole package may
grow by at most 7,000 bytes.

## Composition

Shares the scale, measurement, press handling, readout, table state, legend and
export code with the line chart. Rows of different length and the nearest-`x` move
are new and internal. No public API of another chart changes.

## Decisions {#scatter-chart-decisions}

| Id  | Decision                                     | Alternative not taken                                                                       |
| --- | -------------------------------------------- | ------------------------------------------------------------------------------------------- |
| S1  | Left and Right follow `x` within one series. | Moving to the nearest mark in each direction, which can skip points and does not lead back. |
| S2  | The scale fits the data.                     | Always including 0, as bars and lines do. Position does not stand for an amount here.       |
| S3  | Bubbles are an option of the same component. | A second component that differs in one number.                                              |
| S4  | Area, not width, grows with the size.        | Width, which makes twice as much look four times as large.                                  |
| S5  | At most 500 points.                          | Canvas drawing without cells, which has no keyboard or screen reader route to a record.     |

## Test plan

| Invariant                                                  | A violation                                        | Evidence                                                                                                                                  |
| ---------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Position and area match the numbers.                       | A size of 40 with twice the width of 20.           | Unit test of positions and radii, with 0, missing, negative and equal sizes.                                                              |
| Every point is reachable by key, and Down then Up returns. | Two points with the same `x` where one is skipped. | Unit test of order and moves, with ties, a press before Down, and rows of different length; browser test of every key in both directions. |
| Names, readout and table say the same numbers.             | A bubble without its size in the name.             | Vue test with and without `sizeLabel`.                                                                                                    |
| A covered point can be found and opened.                   | Two equal points, one never named.                 | Browser test: the readout count, arrow keys to both, and the table button.                                                                |
| Axes never start at a made-up place without saying so.     | A cloud that hides that `y` starts at 40.          | Vue test that the first and last ticks are labeled; the guide shows a fixed domain from 0.                                                |

Also: data changes while focused, also a series that loses its last point; hidden
series, server rendering and hydration,
image export, 200% text size at 375 and 960 pixels, forced colors, type tests with
extended records, axe with the table closed and open, and a check of element counts
at 500 points. Manual before `stable`: the line chart's checks, the magnifier check, and moving between
rows of different length in NVDA with Firefox and VoiceOver with Safari.

## Documentation plan

`docs/components/scatter-chart.md` with two groups, bubbles with drill-down, crowded
points, and writing the finding next to the chart.

## Compatibility and release impact

Additive and `experimental`, with a minor Changeset for `@ghostvue/vue`.
`LineChartMarker` is shared, so a new marker shape reaches this chart too.

## Open architectural questions

None.

## Approval {#approval}

Approved by @zprue743 on 2026-12-25, as merged in [PR #1099](https://github.com/zprue743/ghostvue/pull/1099), after an
independent review whose blocking findings were all applied. Decisions S1 to S5 are
accepted as written. This is design approval of the public API only. It is not
merge approval of any implementation.
