# GhostBarChart

`GhostBarChart` is a headless, native SVG bar chart for a few series over an
ordered set of points, such as findings by status for each scan. It draws
columns or rows that are [stacked, side by side, or full bars of
shares](#layouts), and plain bars when there is one series.
Every value can be inspected with a keyboard, a pointer, touch or a screen
reader, and, when your app opts in, **activated**, so your app can open the
matching records.

Import it from `@ghostvue/vue`. It is headless, so it ships structure, ARIA
and positions but no colors: import the ready-made
[theme recipe](#theme-recipe), or bring your own CSS through the
[styling hooks](#styling). The full contract is the
[GhostBarChart specification](/specs/bar-chart). The component is
`beta`.

<GhostExample id="bar-chart/findings-by-status" />

Hover a column, or `Tab` into the plot and use the arrow keys. The readout
lists every status and the total. Scan 3 has no Accepted count, so its total
says "incomplete" and a dashed line caps the column. Scan 6 found nothing, so
it shows a line on the baseline.

## Bar or line chart? {#which-chart}

Both charts take the same `points` and `series`, so you can pass one dataset
to either.

- Use a **bar chart** to show what a total is made of, or to compare a few
  categories. Bars always start at zero.
- Use a [line chart](./line-chart.md) to show how values change over many
  points, or to compare series that do not add up to a total.

## Data {#data}

```ts
import type { BarChartPoint, BarChartSeries } from '@ghostvue/vue'

const points: BarChartPoint[] = [
  { key: 'scan-3', label: 'Scan 3', description: 'Dec 8' },
  { key: 'scan-4', label: 'Scan 4', description: 'Dec 11' },
]

const series: BarChartSeries[] = [
  {
    key: 'open',
    label: 'Open',
    values: [
      { pointKey: 'scan-3', value: 7 },
      { pointKey: 'scan-4', value: 5 },
    ],
  },
  // No entry for scan-3: a missing value, not a zero.
  {
    key: 'accepted',
    label: 'Accepted',
    values: [{ pointKey: 'scan-4', value: 3 }],
  },
]
```

- `points` are the columns (start to end) or rows (top to bottom), in array
  order. `label` is the axis label, the readout heading and the table row
  header. The optional `description` is added to cell names and the row header.
- Each series lists sparse `values` keyed by `pointKey`, in any order. **Missing
  means no entry.**
- Your records may carry extra fields. The chart is generic over them, never
  changes them, and hands them back in `activate`, `activatable`,
  `formatValue` and the `readout` slot without casts.
- Duplicate keys, a second value for the same point, a value for an unknown
  point and a value that is not finite are dropped. The first occurrence wins,
  and development builds warn ([GHOST150–GHOST152](../warnings.md)).

## Columns and rows {#orientation}

`orientation="vertical"` (the default) draws columns. `orientation="horizontal"`
draws rows, which leave more room for long labels. One series needs no legend
and no totals, so the chart leaves them out.

<GhostExample id="bar-chart/severity-rows" />

Point labels are one line of text and are not shortened. Raise
`--ghost-bar-chart-point-axis-size` when row labels are long. Give the plot a
height in CSS; for rows, use a height per row.

## Layouts {#layouts}

`layout` says how the series share a point. Choose by the question that the chart
answers:

| `layout`              | Draws                                             | Use it to                                                      |
| --------------------- | ------------------------------------------------- | -------------------------------------------------------------- |
| `stacked` _(default)_ | One bar for each point, a segment for each series | Compare totals, and see roughly what they are made of          |
| `grouped`             | One bar for each series, side by side             | Compare the series, at a point and from point to point         |
| `percent`             | One full bar for each point, a share for each     | Compare what the totals are made of when their size is no help |

<GhostExample id="bar-chart/layouts" />

**Grouped.** Every bar starts at zero, and the axis covers single values. A series
keeps its place at each point: a zero has a line there and a missing value a dashed
one. Totals are off, because the picture does not show them. Set `totals` to add them
to the names, the readout and the table. Bars get thin when there are many: with
more than three or four series, a [line chart](./line-chart.md) is often clearer.

**Percent.** Names, the readout and the table state the value and its share, such as
"42 (47%)". Shares are of the shown, measured values, and each is rounded to a whole
percent, so they can add up to 99% or 101%. A small share reads "<1%", never "0%".

- Keep `totals` on. Every bar has the same length, so the total is what tells 3 of 4
  from 300 of 400.
- A missing value leaves the shares of the others as they are and marks the total as
  incomplete, with a dashed line at the end of the bar.
- A point whose values are all zero has no shares, so it has no bar. The same goes for
  a point with a negative value, since a part of a whole cannot be negative.
  Development builds warn about that one ([GHOST157](../warnings.md#ghost157)).
- The axis always runs from 0% to 100%, and `valueDomain` is ignored
  ([GHOST156](../warnings.md#ghost156)). `formatValue` still formats values and totals.

Shares make the readout longer. In a narrow chart it may need another line: raise
`--ghost-bar-chart-readout-band-height` for `[data-bar-layout='percent']`.

**The arrow keys do not change with the layout.** In grouped columns `ArrowDown`
still goes to the next series, although its bar is now beside the last one, and in
grouped rows `ArrowRight` does. Changing `layout` keeps focus where it is.

## Stacking order, scale and totals {#stacking}

**Series stack in reading order.** The first series is at the top of a column
or at the start of a row. The legend, the readout, the table and the arrow keys
use the same order, so `ArrowDown` in a column moves to the segment below. To
put a series on the baseline of a column, list it last.

Negative values stack on the other side of the baseline.

The value axis always includes zero and ends on a rounded tick. Pass
`valueDomain` to fix the range, for example `[0, 100]`, or to give two charts
the same scale. A range without zero is not used, and development builds warn
([GHOST154](../warnings.md#ghost154)), because the length of a bar would no
longer show its value. A bar that runs past a fixed range is cut off at the
plot edge with `data-clipped`; its name and table text still state the value.

With two or more series, the total at each point is part of every cell name,
the readout and the table, except in the `grouped` layout. Set `:totals="false"` when a sum has no meaning, such
as for averages.

## Value labels {#value-labels}

`value-labels` prints the value past the end of each bar, so a reader does not have
to hover for it. With two or more stacked series it is the total of the stack,
"incomplete" included. There are none with `:totals="false"` on such a stack, and none
in the `percent` layout.

<GhostExample id="bar-chart/targets" />

**They show all together or not at all.** When one label would touch a bar or another
label, or leave the plot, the chart draws none of them, because some labels without the
rest would look like missing data. So a chart with many bars has none on a phone. The
readout, the cell names and the exact values table always have the values.

The automatic range leaves room for the labels. A fixed `valueDomain` does not change,
so leave some room in it yourself. Labels need the size of their text, so they are not in
server markup and appear when the chart is measured in the browser.

## Targets and ranges {#reference-lines}

`referenceLines` draws a line across the bars, such as a target, and `referenceBands` a
band between two values, such as a usual range:

```vue
<GhostBarChart
  label="Net change in accounts by month"
  :points="months"
  :series="series"
  :reference-lines="[{ value: 20, label: 'Target' }]"
  :reference-bands="[{ from: 5, to: 12, label: 'Last year' }]"
/>
```

- They are not data. The arrow keys, the legend, the readout and the table body skip
  them. The summary and the table caption name them once: "Reference line: Target at
  20." Change that text with `messages.referenceLineSummary` and
  `messages.referenceBandSummary`.
- Lines are drawn over the bars, so a target is still visible once it is passed. A
  casing in the surface color sets the line off from a bar of the same color.
- Labels stand outside the bars. Beside columns they take
  `--ghost-bar-chart-reference-label-size` (72 pixels, at most half the plotting region) from the plot: raise it for longer
  labels. Above rows they take a line of text each time two would touch, so give the plot
  some more height.
- The automatic range covers them. With a fixed `valueDomain`, a line outside it is not
  drawn and a band is cut to the part inside. The text still names both, and development
  builds warn about the line ([GHOST159](../warnings.md#ghost159)).
- In the `percent` layout, use shares: `{ value: 0.8, label: 'Goal' }` is a line at 80%.

## Hide and show series {#hide-series}

`interactive-legend` turns the legend into a toolbar of buttons that hide and show
series, and `v-model:hidden-series` holds the hidden keys. It works
[as in the line chart](./line-chart.md#hide-series).

<GhostExample id="bar-chart/show-and-hide" />

Totals add up the shown series only, so hiding a series changes them, and a total is
incomplete only when a shown series has no value. With one shown series there is no
total. Patterns stay with their series.

## Linked charts {#linked-charts}

`linkedPoint` and `inspect` show the same point in several charts, also in a bar chart
next to a line chart. See [the example and the rules](./line-chart.md#linked-charts) in
the line chart guide.

## Save as an image or CSV {#export}

`chartToSvg` and `chartToPng` turn the chart into a file, with its patterns, totals and value labels.
[Save as an image or CSV](./line-chart.md#export) describes both.

## Zero and missing values {#zero-and-missing}

In a stack, a zero and a missing value both just make the bar shorter, so the
chart tells them apart:

- A **zero** has a cell named "Open, Scan 6, Dec 18: 0". When every value at a
  point is zero, a solid line marks the baseline (`zero-mark`).
- A **missing** value has a cell named "No data" that covers the whole column or
  row. The total says "12, incomplete", and a dashed line marks the end of the
  bar (`incomplete-mark`).

## Keyboard {#keyboard}

The plot is one `Tab` stop. In `toggle` mode the "Show exact values" button is
the next one; table buttons are never in the Tab order. An
[interactive legend](#hide-series) is one more stop, before the plot, with
`ArrowLeft`, `ArrowRight`, `Home`, `End`, `Enter` and `Space`.

| Key                        | Columns (`vertical`)                                                                                   | Rows (`horizontal`)                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| `ArrowRight` / `ArrowLeft` | Next or previous point, same series.                                                                   | Next or previous series, same point. |
| `ArrowDown` / `ArrowUp`    | Next or previous series, same point.                                                                   | Next or previous point, same series. |
| `Home` / `End`             | First or last point, same series.                                                                      | First or last series, same point.    |
| `Ctrl+Home` / `Ctrl+End`   | First point of the first series, or last point of the last series.                                     | Same.                                |
| `Enter`                    | Activate an activatable value; otherwise announce why there is nothing to open.                        | Same.                                |
| `Escape`                   | Hide the readout while it shows. Otherwise not handled, so an enclosing dialog or drawer still closes. | Same.                                |

Movement stops at the edges. In right-to-left layouts `ArrowRight` and
`ArrowLeft` swap.

## Activation and drill-down {#activation}

Set `activatable` to `true`, or to a function of the measured value, and listen
for `activate`. The payload has the same members as the
[line chart's](./line-chart.md#activation): the series and point keys, your own
records, the value the chart showed, and `origin`.

```vue
<GhostBarChart
  ref="chart"
  label="Findings by status"
  :points="scans"
  :series="statuses"
  :activatable="(observation) => observation.value > 0"
  :opened-point="opened"
  @activate="open"
/>
```

`activate` is emitted after focus is on the activated cell or table button, so
your handler can move focus. Set `openedPoint` while your app shows the
records. To come back, call
`focusPoint(activation, { origin: activation.origin })` on the template ref. The
line chart guide shows the same pattern for
[an inline table, a route and a dialog](./line-chart.md#activation).

If `orientation` can change while a dialog is open, call `focusPoint` when the
dialog closes, because the cells are new elements.

## Pointer, touch and screen readers {#pointer}

- **Hover** inspects the column or row nearest the pointer and the segment under
  it, or in `grouped` the series whose place is under it. Focus does not move.
- **Mouse and pen.** A press focuses that value, and activates it when the press
  is inside its box. The grid has `data-press-activates` while a press would
  activate: use it for `cursor: pointer`.
- **Touch.** A first tap focuses. A second tap on the focused value activates
  it. Segments shorter than 24 pixels also take taps close to them.
- **Zeros and thin segments.** A pointer cannot reach a zero that shares its bar
  with other values, and a very thin segment is hard to press with a mouse. The
  keyboard and the values table reach every value.
- **Screen readers and voice control.** A bare `click` on a cell acts on exactly
  that cell.

## The readout {#readout}

The readout lists every series and the total at the inspected point. It sits in
a band above the plotting region whose height is always reserved, so it never
covers a bar. The inspection lasts while the pointer is inside the plot, so in a
row chart you can move sideways off the bars and then up to the readout.
`Escape` hides it until the inspected value changes.

Replace its content with the `readout` slot, which receives `point`, `rows`,
`total` and `activeSeriesKey`. Keep it non-interactive: the readout is
`aria-hidden`, because the focused cell already says the same.

## The values table {#values-table}

The chart renders an exact-values `<table>`: rows are points, columns are
series, and the last column is the total. By default it sits behind a
disclosure button (`valuesTable="toggle"`). Set `default-values-table-open` to start
with it open, or bind `v-model:values-table-open` to control it.
`valuesTable="visible"` always shows it, without a button.

`valuesTable="none"` leaves out the table and its button, for a page that shows the
same values in its own table. The line chart's guide says
[when that is right](./line-chart.md#page-table) and shows an example.

`getValueHref` makes the values in the table links, so they can be opened in a new tab.
See [links to each value's page](./line-chart.md#value-links).

## Patterns and colors {#patterns}

Each series has a fill pattern as well as a color: solid, diagonal, dots,
crosshatch, reverse diagonal and stripes, in that order. The pattern lets a
reader match a segment to the legend without telling colors apart. Set `pattern`
on a series to choose one, or `pattern: 'solid'` to turn it off. After six
series the patterns repeat, and development builds warn
([GHOST155](../warnings.md#ghost155)).

Bars and patterns are drawn with `currentColor`, so an unstyled chart is
readable. Color series by `data-series-index`, which is on the series group, its
legend item and its readout row:

```css
.my-chart [data-series-index='0'] {
  color: var(--ghost-chart-series-0);
}
.my-chart [data-series-index='1'] {
  color: var(--ghost-chart-series-1);
}
.my-chart [data-series-index='2'] {
  color: var(--ghost-chart-series-2);
}
.my-chart [data-series-index='3'] {
  color: var(--ghost-chart-series-3);
}
/* Text keeps the text color, so series colors need only 3:1 contrast. */
.my-chart [data-part='legend-item'] > span,
.my-chart [data-part='readout-row'],
.my-chart [data-part='value-label'] {
  color: var(--ghost-surface-fg);
}
/* What sets a target off from the bars, and a value from a line through it. */
.my-chart :is([data-part='reference-line-casing'], [data-part='value-label']) {
  stroke: var(--ghost-surface-bg);
}
```

See [chart colors](../architecture/tokens.md#chart-colors) for these tokens and
the ones to use for grid lines, labels and status. To color single bars, such as
one severity in a row chart, use `data-point-index` on a solid series:

```css
.my-chart [data-part='bar'][data-point-index='0'] {
  color: var(--ghost-text-danger);
}
```

## Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` can skip writing chart CSS. Import the bar chart
recipe once, next to the theme, and put the chart inside a theme scope:
`.ghost-theme` on the app, or a `.ghost-themed-scope` wrapper as here.

<GhostExample id="bar-chart/themed" />

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/bar-chart.css'
```

The recipe is opt-in: neither `default.css` nor any import from
`@ghostvue/themes` loads it. Your own CSS always wins over it, so an app that copied
the CSS of an example can add the import and keep its look.

In 0.9.0 and earlier, import it after
`@ghostvue/themes/default.css`. Later versions take [any order](../themes/default.md#opt-in-recipe-order).

- **Colors.** Series 1 to 4 take the [chart colors](../architecture/tokens.md#chart-colors)
  of the palette, and a fifth series starts again. Set `--ghost-chart-series-0` to
  `--ghost-chart-series-3` on the chart to use your own. Text keeps the text color, so
  yours need only 3:1 contrast against the surface.
- **Height.** The plot is `20rem` high, and `16rem` in a chart narrower than `36rem`. Set
  `--ghost-bar-chart-plot-height` on the chart or any ancestor to change it.
- **Rows.** CSS cannot count the rows of a horizontal chart. Set
  `--ghost-bar-chart-rows` to the number of points, and the plot gets `2.5rem` for each.
  Grouped rows need more: set the height yourself.
- **Print.** The button that shows the table is left out. Open the table with
  `values-table="visible"` when a printed page needs the numbers.

```css
.my-chart {
  --ghost-bar-chart-plot-height: 14rem;
  --ghost-chart-series-0: var(--ghost-text-primary);
}
```

## Long value labels {#long-value-labels}

In a chart with columns, the value axis makes room for its longest label, so `3,000,000`
stays inside the chart. It takes at most half of the width. Set
`--ghost-bar-chart-value-axis-size` for a size of your own, and see [the line
chart](./line-chart.md#long-value-labels) for a shorter format. The names beside rows
get no more room by themselves: set `--ghost-bar-chart-point-axis-size` for them.

The names below columns are centered on them. When the first or last one is wider than its
column, the plot gets a few pixels narrower so that the name stays inside the chart.

## Height and printing {#height-and-printing}

Give the plot a height of at least `10rem`, or `12rem` with axis titles. The axis labels
and the readout take a fixed part of it, so in a lower plot the values run together. For rows,
use a height per row.

On paper the plot is at most as large as on the screen, so a page printed from a phone
has a small chart with clear labels. For a larger one, add a chart that only paper shows.
The page never measures it, so it is printed at its `initial-size`. Choose a width that fits the sheet, and the height that your CSS gives the plot. It keeps the default sizes: `--ghost-bar-chart-*` lengths for the axes and larger text do not apply, so give long values a short format:

```vue
<template>
  <GhostBarChart class="on-screen" label="Requests" :points :series />
  <GhostBarChart
    class="on-paper"
    label="Requests"
    :points
    :series
    :initial-size="{ width: 680, height: 320 }"
    values-table="visible"
  />
</template>

<style>
@media screen {
  .on-paper {
    display: none;
  }
}
@media print {
  .on-screen {
    display: none;
  }
}
</style>
```

## Styling hooks {#styling}

The focused cell's own box is the focus indicator: style
`[data-part='cell'][data-focus-visible]` with at least 3:1 contrast against the
bars and the surface. The examples use an outline with a ring in the surface
color inside it, and set the drawing to `CanvasText` under
`@media (forced-colors: active)`. There they also set the stroke of
`reference-line-casing` and `value-label` back to `Canvas`. They carry a complete
stylesheet to copy.

The chart reads the `--ghost-bar-chart-*` lengths below from the root once per
measurement, in `px` or `rem`, and sets `--ghost-bar-chart-readout-x` on the
readout. The defaults fit 12-pixel labels and grow with the tick labels' font
size. A length you set is used as written: set it in `rem` to make it grow too.

<!-- @generated docs-api:styling/ghost-bar-chart begin -->

<!-- Source: styling in packages/vue/manifests/ghost-bar-chart.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                                                                                     | Description                                                                                                                                                                                                                                             |
| --------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostBarChart` | `data-part="root"`                                                                       | Outer element. Native attributes, class and style land here. Carries data-orientation, data-bar-layout and data-dir.                                                                                                                                    |
| `GhostBarChart` | `data-part="legend"`                                                                     | The series legend, named by messages.legendLabel: a &lt;ul&gt;, or a role="toolbar" with interactiveLegend. Rendered with two or more series, hidden ones included, or with interactiveLegend.                                                          |
| `GhostBarChart` | `data-part="legend-item"`                                                                | One legend entry: a decorative sample and the series label. With interactiveLegend a &lt;button aria-pressed&gt;, pressed while the series is shown.                                                                                                    |
| `GhostBarChart` | `data-part="legend-sample"`                                                              | aria-hidden SVG sample of the series fill pattern.                                                                                                                                                                                                      |
| `GhostBarChart` | `data-part="summary"`                                                                    | Visually hidden summary before the grid, referenced by the grid's aria-describedby.                                                                                                                                                                     |
| `GhostBarChart` | `data-part="plot"`                                                                       | Plot frame holding the drawing, the readout band and the grid layer. Give it a height in CSS; the chart measures it.                                                                                                                                    |
| `GhostBarChart` | `data-part="drawing"`                                                                    | The decorative, aria-hidden &lt;svg&gt;. Bars and patterns use currentColor.                                                                                                                                                                            |
| `GhostBarChart` | `data-part="axis-point"`                                                                 | Group of point labels and the point-axis title.                                                                                                                                                                                                         |
| `GhostBarChart` | `data-part="axis-value"`                                                                 | Group of value ticks, grid lines and the value-axis title.                                                                                                                                                                                              |
| `GhostBarChart` | `data-part="axis-title"`                                                                 | pointLabel or valueLabel text inside its axis group.                                                                                                                                                                                                    |
| `GhostBarChart` | `data-part="tick"`                                                                       | One tick label. Value ticks use formatValue; point labels are thinned to the space they have.                                                                                                                                                           |
| `GhostBarChart` | `data-part="gridline"`                                                                   | Line across the bars at a value tick.                                                                                                                                                                                                                   |
| `GhostBarChart` | `data-part="baseline"`                                                                   | Line at zero.                                                                                                                                                                                                                                           |
| `GhostBarChart` | `data-part="reference-band"`                                                             | Group of one reference band behind the bars: a faint fill and a line at each end.                                                                                                                                                                       |
| `GhostBarChart` | `data-part="reference-band-label"`                                                       | Label of a reference band, outside the bars.                                                                                                                                                                                                            |
| `GhostBarChart` | `data-part="reference-line-casing"`                                                      | Line under a reference line, 1 pixel wider on each side, that sets it off from a bar of the same color. Canvas by default: set stroke to your surface color, and leave it at Canvas in forced colors.                                                   |
| `GhostBarChart` | `data-part="reference-line"`                                                             | One reference line, drawn over the bars.                                                                                                                                                                                                                |
| `GhostBarChart` | `data-part="reference-label"`                                                            | Label of a reference line, outside the bars: beside the plot in vertical, above it in horizontal.                                                                                                                                                       |
| `GhostBarChart` | `data-part="value-label"`                                                                | The value past the end of a bar, or the total of a stack, with valueLabels. Rendered in the browser only, and only when all of them fit. Its outline (stroke, Canvas by default) keeps it readable over a reference line: set it to your surface color. |
| `GhostBarChart` | `data-part="guide"`                                                                      | Rectangle behind the bar of the inspected point.                                                                                                                                                                                                        |
| `GhostBarChart` | `data-part="series"`                                                                     | Group of one series' bars and its fill pattern.                                                                                                                                                                                                         |
| `GhostBarChart` | `data-part="bar"`                                                                        | One segment, or one bar in grouped, for a value that is not zero.                                                                                                                                                                                       |
| `GhostBarChart` | `data-part="zero-mark"`                                                                  | Solid line on the baseline at a point whose values are all zero. In grouped, in the slot of each zero.                                                                                                                                                  |
| `GhostBarChart` | `data-part="incomplete-mark"`                                                            | Dashed line past the end of the bar at a point where a series has no value. In grouped, on the baseline of that series' slot. In percent also at a point with a negative value, which has no bar.                                                       |
| `GhostBarChart` | `data-part="grid"`                                                                       | The role="grid" layer over the plotting region. Receives every pointer, click and key event; touch-action is pan-y.                                                                                                                                     |
| `GhostBarChart` | `data-part="row"`                                                                        | One series in vertical, or one point in horizontal (role="row").                                                                                                                                                                                        |
| `GhostBarChart` | `data-part="cell"`                                                                       | One value (role="gridcell"): a box over its segment, at least 24 pixels on each side, or the whole band of a missing value (its slot in grouped). The roving focus target and its own focus indicator.                                                  |
| `GhostBarChart` | `data-part="readout-band"`                                                               | Band above the plotting region that holds the readout. Its height is reserved whether or not the readout shows.                                                                                                                                         |
| `GhostBarChart` | `data-part="readout"`                                                                    | aria-hidden readout listing every series and the total at the inspected point. Holds the readout slot.                                                                                                                                                  |
| `GhostBarChart` | `data-part="readout-heading"`                                                            | Default readout heading: the point label.                                                                                                                                                                                                               |
| `GhostBarChart` | `data-part="readout-row"`                                                                | Default readout row: a series label and its value or "No data".                                                                                                                                                                                         |
| `GhostBarChart` | `data-part="readout-total"`                                                              | Default readout total, when totals are shown.                                                                                                                                                                                                           |
| `GhostBarChart` | `data-part="status"`                                                                     | Visually hidden role="status" element that carries announcements.                                                                                                                                                                                       |
| `GhostBarChart` | `data-part="table-toggle"`                                                               | Native disclosure button for the values table in toggle mode.                                                                                                                                                                                           |
| `GhostBarChart` | `data-part="table"`                                                                      | The exact-values &lt;table&gt;: rows are points, columns are series, then the total.                                                                                                                                                                    |
| `GhostBarChart` | `data-part="caption-reference-lines"`                                                    | Text of the reference lines in the table caption.                                                                                                                                                                                                       |
| `GhostBarChart` | `data-part="caption-reference-bands"`                                                    | Text of the reference bands in the table caption.                                                                                                                                                                                                       |
| `GhostBarChart` | `data-part="table-button"`                                                               | Native button (tabindex="-1") on an activatable value in the table. With an address from getValueHref it is a link instead, and a Tab stop. Name: the value, then visually hidden messages.tableButtonContext.                                          |
| `GhostBarChart` | `data-part="all-hidden"`                                                                 | Focusable (tabindex="-1") text in place of the plot and the table while every series is hidden. Holds messages.allHidden.                                                                                                                               |
| `GhostBarChart` | `data-part="empty"`                                                                      | Focusable (tabindex="-1") empty state when points or series are empty. Holds the empty slot.                                                                                                                                                            |
| `GhostBarChart` | `data-orientation`: `vertical`, `horizontal`                                             | On root: vertical or horizontal.                                                                                                                                                                                                                        |
| `GhostBarChart` | `data-bar-layout`: `stacked`, `grouped`, `percent`                                       | On root: stacked, grouped or percent.                                                                                                                                                                                                                   |
| `GhostBarChart` | `data-dir`: `ltr`, `rtl`                                                                 | On root: ltr or rtl, the plot and arrow direction.                                                                                                                                                                                                      |
| `GhostBarChart` | `data-series-index`: `0`, `1`, `2`                                                       | On series, legend-item, readout-row and a value-label of a single bar: 0-based position in the full series list, also while others are hidden, for coloring series. Any index; the first three are listed.                                              |
| `GhostBarChart` | `data-hidden` (presence)                                                                 | On legend-item: the series is hidden. Show it by more than a color.                                                                                                                                                                                     |
| `GhostBarChart` | `data-dimmed` (presence)                                                                 | On series: a legend button of another shown series has the pointer or visible focus. Fade it.                                                                                                                                                           |
| `GhostBarChart` | `data-pattern`: `solid`, `diagonal`, `dots`, `crosshatch`, `reverse-diagonal`, `stripes` | On series, legend-item and readout-row: the series fill pattern.                                                                                                                                                                                        |
| `GhostBarChart` | `data-point-index`: `0`, `1`, `2`                                                        | On bar and cell: 0-based point position, for coloring single bars of a solid series. Any index; the first three are listed.                                                                                                                             |
| `GhostBarChart` | `data-reference-index`: `0`, `1`, `2`                                                    | On reference-band, reference-line and their labels: 0-based position among the lines or bands that can be used. Any index; the first three are listed.                                                                                                  |
| `GhostBarChart` | `data-missing` (presence)                                                                | On cell: the series has no value at the point.                                                                                                                                                                                                          |
| `GhostBarChart` | `data-activatable` (presence)                                                            | On cell and bar: the value can be activated.                                                                                                                                                                                                            |
| `GhostBarChart` | `data-opened` (presence)                                                                 | On cell and table-button: the value is openedPoint (also aria-current="true").                                                                                                                                                                          |
| `GhostBarChart` | `data-inspected` (presence)                                                              | On cell and bar: the value the readout is about.                                                                                                                                                                                                        |
| `GhostBarChart` | `data-focus-visible` (presence)                                                          | On cell: focused and the browser reports :focus-visible.                                                                                                                                                                                                |
| `GhostBarChart` | `data-clipped` (presence)                                                                | On bar: the segment runs past a fixed valueDomain and is cut off at the plot edge.                                                                                                                                                                      |
| `GhostBarChart` | `data-incomplete` (presence)                                                             | On readout-total: a series has no value at the point.                                                                                                                                                                                                   |
| `GhostBarChart` | `data-press-activates` (presence)                                                        | On grid: a mouse press at the pointer would activate the inspected value. Use it for cursor: pointer.                                                                                                                                                   |
| `GhostBarChart` | `data-side`: `start`, `end`                                                              | On readout: start or end, the half of the plot it is anchored in.                                                                                                                                                                                       |
| `GhostBarChart` | `data-open` (presence)                                                                   | On table-toggle: the table is open.                                                                                                                                                                                                                     |
| `GhostBarChart` | `data-ghost-bar-chart` (presence)                                                        | Present on the root. The recipe starts at it.                                                                                                                                                                                                           |
| `GhostBarChart` | `--ghost-bar-chart-point-axis-size`                                                      | Read by the chart: room for point labels. Default 28px in vertical, 96px in horizontal, there at most half the width.                                                                                                                                   |
| `GhostBarChart` | `--ghost-bar-chart-value-axis-size`                                                      | Read by the chart: room for value ticks. Without it, 28px in horizontal, and in vertical as wide as the longest label needs: at least 40px, at most half of the width.                                                                                  |
| `GhostBarChart` | `--ghost-bar-chart-tick-spacing`                                                         | Read by the chart: minimum distance between point labels in vertical. Default 56px.                                                                                                                                                                     |
| `GhostBarChart` | `--ghost-bar-chart-bar-max-size`                                                         | Read by the chart: largest bar thickness. Default 48px.                                                                                                                                                                                                 |
| `GhostBarChart` | `--ghost-bar-chart-readout-band-height`                                                  | Read by the chart: height of the readout band above the plotting region. Default 40px; raise it for more series.                                                                                                                                        |
| `GhostBarChart` | `--ghost-bar-chart-reference-label-size`                                                 | Read by the chart: room for the labels of reference lines and bands beside a vertical chart. Default 72px, taken only when there is a label.                                                                                                            |
| `GhostBarChart` | `--ghost-bar-chart-readout-x`                                                            | Set on the readout: the inspected column, or the end of the inspected row's bar, as a percentage of the plot width.                                                                                                                                     |
| `GhostBarChart` | `--ghost-bar-chart-plot-height`                                                          | Set by your stylesheet, for the recipes/bar-chart.css recipe: the height of the plot.                                                                                                                                                                   |
| `GhostBarChart` | `--ghost-bar-chart-rows`                                                                 | Set by your page, for the recipes/bar-chart.css recipe: the number of rows of a horizontal chart, which gives the plot its height.                                                                                                                      |

The components on this page also set `[aria-readonly]`, `[aria-current]`, `[aria-expanded]`, `[aria-pressed]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-bar-chart end -->

## RTL and server rendering {#rtl-ssr}

With `dir="rtl"`, columns run from right to left, and rows grow from the right.
Without `dir`, the chart reads the root's computed direction after mount and
follows later changes of a `dir` attribute above it.

Server rendering lays out at `initialSize` (`640 × 320` by default), and the
first client render matches it, so markup hydrates without mismatches. After
mount the chart measures the plot and lays out again in the next frame.

To draw the same chart without Vue, for example into an email, use
[`@ghostvue/core/chart`](../tooling/core.md#chart).

## Performance {#performance}

The chart supports up to 8 series × 60 points. Layout work is linear in
series × points and runs once per data or size change. Moving focus or the
pointer does not lay out again.

This is what 8 series cost at half the supported size, at it and at double, with the
CPU slowed down 4 times (median of 12 runs of `pnpm bench:line-chart`):

| Points | Elements | First render | One arrow key |
| ------ | -------- | ------------ | ------------- |
| 30     | 606      | 91 ms        | 9 ms          |
| 60     | 1,084    | 156 ms       | 12 ms         |
| 120    | 2,040    | 296 ms       | 19 ms         |

Above 8 × 60 values the chart still draws and lists every one of them, and warns once
in development (`GHOST256`). Pass weekly or monthly values instead of daily ones, or a
part of the period.

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider,
and so does the direction until the chart mounts.

<!-- @generated docs-api:vue/ghost-bar-chart begin -->

<!-- Source: packages/vue/manifests/ghost-bar-chart.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                     | Type                                                                                      | Default                         | Description                                                                                                                                                                                                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activatable`            | `((observation: BarChartMeasuredObservation<TSeries, TPoint>) => boolean) \| boolean`     | `false`                         | Which measured values can be activated. Missing values never are. Called during render: keep it synchronous and side-effect free.                                                                                                                                                      |
| `defaultHiddenSeries`    | `readonly string[]`                                                                       | `"[]"`                          | Hidden series to start with when `hiddenSeries` is not bound.                                                                                                                                                                                                                          |
| `defaultValuesTableOpen` | `boolean`                                                                                 | `false`                         | Whether the values table starts open when `valuesTableOpen` is not bound. Read once, and only in `toggle` mode.                                                                                                                                                                        |
| `dir`                    | `LineChartDirection` `'ltr' \| 'rtl'`                                                     | —                               | Plot and arrow direction. When omitted, read from the root's computed `direction` in the browser; server markup is LTR.                                                                                                                                                                |
| `formatValue`            | `((value: number, observation?: BarChartMeasuredObservation<TSeries, TPoint>) => string)` | —                               | Text for cells, readout, table, totals and value ticks. `observation` is `undefined` for totals and ticks. Defaults to `Intl.NumberFormat(locale)`.                                                                                                                                    |
| `getValueHref`           | `((observation: BarChartMeasuredObservation<TSeries, TPoint>) => string \| undefined)`    | —                               | The address of a value. In the values table it is then a link, with the name of its button. Called for activatable values only, while the table is rendered; `undefined` or an empty string keeps the button. A link emits no `activate`, and is a Tab stop. The plot does not change. |
| `hiddenSeries`           | `readonly string[]`                                                                       | —                               | Keys of the series that are not shown (`v-model:hiddenSeries`). A hidden series leaves everything but the legend. Unknown keys are kept and ignored.                                                                                                                                   |
| `initialSize`            | `LineChartSize`                                                                           | `"{ width: 640, height: 320 }"` | Layout size for server rendering and the first client render, before the plot is measured.                                                                                                                                                                                             |
| `interactiveLegend`      | `boolean`                                                                                 | `false`                         | Turns the legend into a toolbar with a toggle button for each series.                                                                                                                                                                                                                  |
| `label`                  | `string`                                                                                  | Required                        | Accessible name of the grid and the base of the table caption. Use the visible chart title.                                                                                                                                                                                            |
| `layout`                 | `BarChartLayout` `'grouped' \| 'percent' \| 'stacked'`                                    | `"stacked"`                     | `stacked` draws one bar for each point, `grouped` one for each series side by side, and `percent` one full bar of each series' share. The arrow keys are the same in all of them.                                                                                                      |
| `linkedPoint`            | `string`                                                                                  | —                               | The point inspected in another chart. Shows its guide and readout here, and moves no focus. Set it from the other chart's `inspect`.                                                                                                                                                   |
| `locale`                 | `string`                                                                                  | —                               | Locale of the default formatter. A fixed default keeps server and client text equal. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                                                                                                          |
| `messages`               | `Partial<BarChartMessages>`                                                               | —                               | Overrides for labels and announcements, merged over the English defaults.                                                                                                                                                                                                              |
| `openedPoint`            | `LineChartPointRef`                                                                       | —                               | The value whose records the application is showing. Marks its cell and table button with `aria-current="true"` and `data-opened`. Unknown refs are ignored.                                                                                                                            |
| `orientation`            | `BarChartOrientation` `'horizontal' \| 'vertical'`                                        | `"vertical"`                    | `vertical` draws columns; `horizontal` draws rows.                                                                                                                                                                                                                                     |
| `pointLabel`             | `string`                                                                                  | —                               | Visible title of the point axis and the table's first column header (`messages.pointColumn` when unset).                                                                                                                                                                               |
| `points`                 | `readonly TPoint[]`                                                                       | Required                        | Ordered columns (start to end) or rows (top to bottom), shared by every series.                                                                                                                                                                                                        |
| `referenceBands`         | `readonly LineChartReferenceBand[]`                                                       | `"[]"`                          | Bands between two values, such as a normal range. Drawn behind the bars and named in the same places. A fixed range cuts a band to the part inside it.                                                                                                                                 |
| `referenceLines`         | `readonly LineChartReferenceLine[]`                                                       | `"[]"`                          | Lines across the bars, such as a target. Drawn over the bars, and named in the summary and the table caption. The automatic range covers them. Shares from 0 to 1 in the `percent` layout.                                                                                             |
| `series`                 | `readonly TSeries[]`                                                                      | Required                        | App-owned series. Order is stack, legend, readout and table column order: the first series is at the top of a column or the start of a row.                                                                                                                                            |
| `totals`                 | `boolean`                                                                                 | —                               | Shows the total at each point in cell names, the readout and the table. No effect with one series. Turn it off when a sum has no meaning. On by default, except in the `grouped` layout.                                                                                               |
| `valueDomain`            | `readonly [number, number]`                                                               | —                               | Fixed value range, such as `[0, 100]`, or one range shared by two charts. Must include 0. Automatic when omitted, and ignored in the `percent` layout.                                                                                                                                 |
| `valueLabel`             | `string`                                                                                  | —                               | Visible title of the value axis. Not part of cell names; put units in `formatValue`.                                                                                                                                                                                                   |
| `valueLabels`            | `boolean`                                                                                 | `false`                         | Prints the value past the end of each bar, or the total of a stack. All of them are left out when one would touch a bar or another label, or leave the plot. No effect in the `percent` layout. The names, the readout and the table state the values either way.                      |
| `valuesTable`            | `'none' \| 'toggle' \| 'visible'`                                                         | `"toggle"`                      | `toggle` renders a disclosure button for the values table; `visible` always renders the table and no button.                                                                                                                                                                           |
| `valuesTableOpen`        | `boolean`                                                                                 | —                               | Open state of the values table in `toggle` mode (`v-model:valuesTableOpen`). Omit for uncontrolled, starting closed. Ignored in `visible` mode.                                                                                                                                        |

| Event      | Payload                               | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activate` | `BarChartActivation<TSeries, TPoint>` | Once per activation of a measured, activatable observation: Enter on a plot cell, a mouse or pen press inside its 24×24 marker box, a touch tap on the already focused value, a bare click on a cell (screen reader, voice control, element.click()), or a table button. A link in the table (getValueHref) emits nothing. Emitted after focus is on the activated cell or button. Never emitted for a missing or non-activatable observation; those announce messages.noDataToOpen or messages.notOpenable. Repeated activations emit again. |
| `inspect`  | `LineChartPointRef \| undefined`      | The user pointed at or moved focus to another observation in this chart, or stopped (undefined). When the pointer leaves a plot that has focus, that is the focused observation. Never emitted for linkedPoint, and not when a point that a newer link replaced loses focus or the pointer. Set another chart's linkedPoint from it, in the handler itself.                                                                                                                                                                                   |

| Slot      | Slot props                                                                                                                      | Description                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `empty`   | —                                                                                                                               | Replaces the empty-state content (`messages.empty` by default).                      |
| `readout` | `activeSeriesKey: string`, `point: TPoint`, `rows: readonly BarChartReadoutRow<TSeries>[]`, `total: BarChartTotal \| undefined` | Replaces the readout content. Must be non-interactive; the readout is `aria-hidden`. |

<!-- @generated docs-api:vue/ghost-bar-chart end -->

### Template ref {#template-ref}

- `focusPoint(ref, { origin })` focuses a value's plot cell, or its table button
  with `origin: 'table'` while the table is open, and makes it the plot's Tab
  stop. Missing values can be focused. Returns `false` when the keys are not
  rendered. After changing props, call it after `nextTick()`.
- `focusPlot()` focuses the plot's current Tab stop, or returns `false` when
  nothing is charted.

## Not in this release {#not-yet}

Selecting a range by dragging in the plot, and a themed `GhostBarChart` in
`@ghostvue/themes`. To zoom, pass fewer points, as
[in the line chart](./line-chart.md#zoom). See the specification's [non-goals](/specs/bar-chart#non-goals).
