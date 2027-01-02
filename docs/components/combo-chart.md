# GhostComboChart

`GhostComboChart` draws bars and lines over the same row of points: sales next to their
plan, or deployments next to the error rate. The lines can have an axis of their own when
their unit is another one.

Import it from `@ghostvue/vue`. The full contract is the
[GhostComboChart specification](/specs/combo-chart). The component is `beta`.

## Two units? Try two charts first {#two-charts}

With two axes in one plot, the place where a line meets the bars depends on how the two
scales were chosen. Readers still see a connection there. Two charts, one above the other
and linked by point, answer the same question without that risk, and each has the full
height for its own values:

<GhostExample id="combo-chart/two-charts" />

| To show                                        | Use                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------ |
| Two units over the same periods                | A bar and a line chart, linked, as above                                 |
| Two units, and there is room for one plot only | `GhostComboChart` with `line-axis`                                       |
| Amounts and a plan or average in the same unit | `GhostComboChart` with one axis                                          |
| One fixed target                               | [`GhostBarChart`](./bar-chart.md) with a reference line                  |
| Only bars, or only lines                       | [`GhostBarChart`](./bar-chart.md) or [`GhostLineChart`](./line-chart.md) |

`GhostComboChart` still works when `bars` or `lines` is empty, for example while one of them
loads. If one of them is always empty, the chart for the other one has more to offer.

## One axis {#one-axis}

Without `line-axis`, bars and lines share one scale and one number format. The total of the
bars is what the line compares with, so stacked bars and a plan fit together:

<GhostExample id="combo-chart/sales-and-plan" />

## Two axes {#axes}

Give `line-axis`, and the lines get their own scale at the end side:

<GhostExample id="combo-chart/two-axes" />

```vue
<GhostComboChart
  label="Deployments and error rate"
  :points="weeks"
  :bars="[{ key: 'deploys', label: 'Deployments', values: deploys }]"
  :lines="[{ key: 'errors', label: 'Error rate', values: errors }]"
  :value-axis="{ label: 'Deployments' }"
  :line-axis="{ label: 'Errors per 1,000 requests', formatValue: oneDecimal }"
/>
```

- **Name both axes.** The legend repeats the title of the line's axis. With two axes a
  missing `label` logs [GHOST249](../warnings.md#ghost249). On a phone the titles take room
  from the bars. Set `label` to an empty string there to leave a title out on purpose, as the
  example does.
- **Put the unit in `formatValue`.** A screen reader hears a value without seeing which axis
  it belongs to. `formatValue` gets the observation for a value, and nothing for a tick or a
  total, so ticks can be shorter.
- **Long labels get more room.** Each axis is as wide as its longest label needs, up to 40%
  of the width. The two variables for the axis sizes set a size of your own. When the first or
  last name below the plot is wider than its column, the plot gets a few pixels narrower.
- **Zero is one line.** Both axes include 0, and both zeros are at the same height. When only
  one of them has negative values, the other one gets empty room below 0.

A fixed `domain` must include 0 ([GHOST247](../warnings.md#ghost247)). It is made longer when
the zeros could not line up otherwise ([GHOST248](../warnings.md#ghost248)).

## Data {#data}

`points` are the columns, in order. `bars` takes the series records of the
[bar chart](./bar-chart.md) and `lines` those of the [line chart](./line-chart.md): a `key`,
a `label` and `values` with a `pointKey` and a `value`. Leave out a value that you do not
have. It is a dashed mark in the bars, a gap in a line and "No data" in the text.

<GhostExample id="combo-chart/gaps" />

A key can be used once in `bars` and `lines` together. Development builds warn about data
that the chart cannot use, such as a repeated key
([GHOST243](../warnings.md#ghost243), [GHOST244](../warnings.md#ghost244)).

`bar-layout="grouped"` puts the bars of a point side by side. The marks of the lines stay in
the middle of the point. Bars and lines together can have up to 8 series with 60 points.

## Events and `kind` {#kind}

`activate`, `activatable`, `formatValue` and the rows of the `readout` slot tell with `kind`
which list a series is from. TypeScript narrows the record with it:

```ts
function open(activation: GhostComboChartActivation<TeamBar, RateLine>) {
  if (activation.kind === 'bar') openDeployments(activation.series.teamId)
  else openErrors(activation.series.metricId)
}
```

If closing your view does not return focus by itself, call `focusPoint(activation, {
origin: activation.origin })` on the template ref.

`linked-point` and `inspect` link the chart with others, and `interactive-legend` lets
readers hide a series. Both work as in the [bar chart](./bar-chart.md).

## Save as an image or CSV {#export}

`chartToSvg` and `chartToPng` turn the chart into a file, with its patterns, lines and both axes.
[Save as an image or CSV](./line-chart.md#export) describes both.

## Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` don't need the CSS below. Import the recipe once, next to
the theme, and put the chart inside a theme scope: `.ghost-theme` on the app, or a
`.ghost-themed-scope` wrapper as in the examples on this page.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/combo-chart.css'
```

The recipe is opt-in: neither `default.css` nor any import from `@ghostvue/themes` loads it.
Your own CSS always wins over it.

- **Colors.** The bars and then the lines
  take the [chart colors](../architecture/tokens.md#chart-colors) of the palette in turn. Set
  `--ghost-chart-series-0` to `--ghost-chart-series-3` on the chart to use your own.
- **Height.** The plot is a third as high as the chart is wide, and at least `16rem`. Set
  `--ghost-combo-chart-plot-height` on the chart or any ancestor to change it.
- **Width.** The chart adapts to its own width, so give it a parent that has one: a flex
  item may need `flex: 1`.
- **Print.** The button that shows the table is left out. Open the table with
  `values-table="visible"` when a printed page needs the numbers. The plot is
  [at most as large as on the screen](./line-chart.md#height-and-printing).

```css
.my-chart {
  --ghost-combo-chart-plot-height: 14rem;
  --ghost-chart-series-0: var(--ghost-text-primary);
}
```

## Styling {#styling}

Give `[data-part='plot']` a height in your CSS; the chart measures it. Everything is drawn in
`currentColor`. `data-series-index` counts through the bars and then the lines, so one
set of colors serves both, and `data-kind` tells them apart.

A line has a casing that sets it off from the bars. It is `Canvas`; set it to your background
color, and back to `Canvas` in forced colors:

```css
.chart [data-part='plot'] {
  block-size: 20rem;
}
.chart [data-part='line-casing'],
.chart [data-part='marker-casing'] {
  stroke: var(--ghost-surface-bg, Canvas);
}
.chart [data-part='marker-casing'] {
  fill: var(--ghost-surface-bg, Canvas);
}
```

<!-- @generated docs-api:styling/ghost-combo-chart begin -->

<!-- Source: styling in packages/vue/manifests/ghost-combo-chart.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component         | Hook                                                                                     | Description                                                                                                                                                                                                         |
| ----------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostComboChart` | `data-part="root"`                                                                       | Outer element. Native attributes, class and style land here. Carries data-bar-layout and data-dir.                                                                                                                  |
| `GhostComboChart` | `data-part="legend"`                                                                     | The series legend, named by messages.legendLabel: a &lt;ul&gt;, or a role="toolbar" with interactiveLegend. Rendered with two or more series, hidden ones included, or with interactiveLegend.                      |
| `GhostComboChart` | `data-part="legend-item"`                                                                | One legend entry: a decorative sample and the series label, and for a line with its own axis the title of that axis. With interactiveLegend a &lt;button aria-pressed&gt;, pressed while the series is shown.       |
| `GhostComboChart` | `data-part="legend-sample"`                                                              | aria-hidden SVG sample: the fill pattern of a bar series, or the dash and marker of a line.                                                                                                                         |
| `GhostComboChart` | `data-part="summary"`                                                                    | Visually hidden summary before the grid, referenced by the grid's aria-describedby.                                                                                                                                 |
| `GhostComboChart` | `data-part="plot"`                                                                       | Plot frame holding the drawing, the readout band and the grid layer. Give it a height in CSS; the chart measures it.                                                                                                |
| `GhostComboChart` | `data-part="drawing"`                                                                    | The decorative, aria-hidden &lt;svg&gt;. Marks use currentColor.                                                                                                                                                    |
| `GhostComboChart` | `data-part="axis-point"`                                                                 | Group of point labels and the point-axis title.                                                                                                                                                                     |
| `GhostComboChart` | `data-part="axis-value"`                                                                 | Group of ticks, grid lines and the title of valueAxis, at the start side.                                                                                                                                           |
| `GhostComboChart` | `data-part="axis-line-value"`                                                            | Group of ticks and the title of lineAxis, at the end side. Rendered with lineAxis.                                                                                                                                  |
| `GhostComboChart` | `data-part="axis-title"`                                                                 | pointLabel or the label of an axis, inside its axis group.                                                                                                                                                          |
| `GhostComboChart` | `data-part="tick"`                                                                       | One tick label. Value ticks use the formatValue of their axis; point labels are thinned to the space they have.                                                                                                     |
| `GhostComboChart` | `data-part="gridline"`                                                                   | Line across the plot at a tick of valueAxis.                                                                                                                                                                        |
| `GhostComboChart` | `data-part="baseline"`                                                                   | Line at zero.                                                                                                                                                                                                       |
| `GhostComboChart` | `data-part="guide"`                                                                      | Rectangle behind the column of the inspected point.                                                                                                                                                                 |
| `GhostComboChart` | `data-part="series"`                                                                     | Group of one series: its bars and fill pattern, or its line and markers.                                                                                                                                            |
| `GhostComboChart` | `data-part="bar"`                                                                        | One segment, or one bar in grouped, for a value that is not zero.                                                                                                                                                   |
| `GhostComboChart` | `data-part="zero-mark"`                                                                  | Solid line on the baseline at a point whose bars are all zero. In grouped, in the slot of each zero.                                                                                                                |
| `GhostComboChart` | `data-part="incomplete-mark"`                                                            | Dashed line past the end of the column at a point where a bar series has no value. In grouped, on the baseline of that series' slot.                                                                                |
| `GhostComboChart` | `data-part="line-casing"`                                                                | Line under a line segment, 1 pixel wider on each side, that sets it off from a bar of the same color. Canvas by default: set stroke to your surface color, and leave it at Canvas in forced colors.                 |
| `GhostComboChart` | `data-part="line"`                                                                       | One stretch of a line without a gap.                                                                                                                                                                                |
| `GhostComboChart` | `data-part="marker-casing"`                                                              | Shape under a marker, 1 pixel wider on each side. Canvas by default: set fill and stroke like the line casing.                                                                                                      |
| `GhostComboChart` | `data-part="marker"`                                                                     | The mark of one line value, in the marker shape of its series.                                                                                                                                                      |
| `GhostComboChart` | `data-part="grid"`                                                                       | The role="grid" layer over the plotting region. Receives every pointer, click and key event; touch-action is pan-y.                                                                                                 |
| `GhostComboChart` | `data-part="row"`                                                                        | One series, the bars first (role="row").                                                                                                                                                                            |
| `GhostComboChart` | `data-part="cell"`                                                                       | One value (role="gridcell"): a box over its bar segment, at least 24 pixels on each side, a 24×24 box around its marker, or the whole band of a missing value. The roving focus target and its own focus indicator. |
| `GhostComboChart` | `data-part="readout-band"`                                                               | Band above the plotting region that holds the readout. Its height is reserved whether or not the readout shows.                                                                                                     |
| `GhostComboChart` | `data-part="readout"`                                                                    | aria-hidden readout listing every series, and the total of the bars, at the inspected point. Holds the readout slot.                                                                                                |
| `GhostComboChart` | `data-part="readout-heading"`                                                            | Default readout heading: the point label.                                                                                                                                                                           |
| `GhostComboChart` | `data-part="readout-row"`                                                                | Default readout row: a series label and its value or "No data".                                                                                                                                                     |
| `GhostComboChart` | `data-part="readout-total"`                                                              | Default readout total of the bars, after their rows, when totals are shown.                                                                                                                                         |
| `GhostComboChart` | `data-part="status"`                                                                     | Visually hidden role="status" element that carries announcements.                                                                                                                                                   |
| `GhostComboChart` | `data-part="table-toggle"`                                                               | Native disclosure button for the values table in toggle mode.                                                                                                                                                       |
| `GhostComboChart` | `data-part="table"`                                                                      | The exact-values &lt;table&gt;: rows are points, columns are the bars, their total and the lines.                                                                                                                   |
| `GhostComboChart` | `data-part="table-button"`                                                               | Native button (tabindex="-1") on an activatable value in the table. With an address from getValueHref it is a link instead, and a Tab stop. Name: the value, then visually hidden messages.tableButtonContext.      |
| `GhostComboChart` | `data-part="all-hidden"`                                                                 | Focusable (tabindex="-1") text in place of the plot and the table while every series is hidden. Holds messages.allHidden.                                                                                           |
| `GhostComboChart` | `data-part="empty"`                                                                      | Focusable (tabindex="-1") empty state without points, or when bars and lines are both empty. Holds the empty slot.                                                                                                  |
| `GhostComboChart` | `data-bar-layout`: `stacked`, `grouped`                                                  | On root: stacked or grouped.                                                                                                                                                                                        |
| `GhostComboChart` | `data-dir`: `ltr`, `rtl`                                                                 | On root: ltr or rtl, the plot and arrow direction.                                                                                                                                                                  |
| `GhostComboChart` | `data-kind`: `bar`, `line`                                                               | On series, legend-item, row and readout-row: bar or line.                                                                                                                                                           |
| `GhostComboChart` | `data-series-index`: `0`, `1`, `2`                                                       | On series, legend-item and readout-row: 0-based position in bars and then lines, also while others are hidden, for coloring series. Any index; the first three are listed.                                          |
| `GhostComboChart` | `data-hidden` (presence)                                                                 | On legend-item: the series is hidden. Show it by more than a color.                                                                                                                                                 |
| `GhostComboChart` | `data-dimmed` (presence)                                                                 | On series: a legend button of another shown series has the pointer or visible focus. Fade it.                                                                                                                       |
| `GhostComboChart` | `data-pattern`: `solid`, `diagonal`, `dots`, `crosshatch`, `reverse-diagonal`, `stripes` | On series, legend-item and readout-row of a bar: the fill pattern.                                                                                                                                                  |
| `GhostComboChart` | `data-marker`: `circle`, `square`, `triangle`, `diamond`, `cross`, `ring`                | On series, legend-item and readout-row of a line: the marker shape.                                                                                                                                                 |
| `GhostComboChart` | `data-dash`: `solid`, `dashed`, `dotted`, `dash-dot`                                     | On series, legend-item and readout-row of a line: the dash.                                                                                                                                                         |
| `GhostComboChart` | `data-point-index`: `0`, `1`, `2`                                                        | On bar, marker and cell: 0-based point position. Any index; the first three are listed.                                                                                                                             |
| `GhostComboChart` | `data-missing` (presence)                                                                | On cell: the series has no value at the point.                                                                                                                                                                      |
| `GhostComboChart` | `data-activatable` (presence)                                                            | On cell, bar and marker: the value can be activated.                                                                                                                                                                |
| `GhostComboChart` | `data-opened` (presence)                                                                 | On cell and table-button: the value is openedPoint (also aria-current="true").                                                                                                                                      |
| `GhostComboChart` | `data-inspected` (presence)                                                              | On cell, bar and marker: the value the readout is about.                                                                                                                                                            |
| `GhostComboChart` | `data-focus-visible` (presence)                                                          | On cell: focused and the browser reports :focus-visible.                                                                                                                                                            |
| `GhostComboChart` | `data-clipped` (presence)                                                                | On bar and marker: the value is past a fixed domain. The bar is cut off at the plot edge, and the marker sits there.                                                                                                |
| `GhostComboChart` | `data-isolated` (presence)                                                               | On marker: both neighbors are missing, so no line reaches it.                                                                                                                                                       |
| `GhostComboChart` | `data-incomplete` (presence)                                                             | On readout-total: a bar series has no value at the point.                                                                                                                                                           |
| `GhostComboChart` | `data-press-activates` (presence)                                                        | On grid: a mouse press at the pointer would activate the inspected value. Use it for cursor: pointer.                                                                                                               |
| `GhostComboChart` | `data-side`: `start`, `end`                                                              | On readout: start or end, the half of the plot it is anchored in.                                                                                                                                                   |
| `GhostComboChart` | `data-open` (presence)                                                                   | On table-toggle: the table is open.                                                                                                                                                                                 |
| `GhostComboChart` | `data-ghost-combo-chart` (presence)                                                      | Present on the root. The recipe starts at it.                                                                                                                                                                       |
| `GhostComboChart` | `--ghost-combo-chart-point-axis-size`                                                    | Read by the chart: room for point labels. Default 28px.                                                                                                                                                             |
| `GhostComboChart` | `--ghost-combo-chart-value-axis-size`                                                    | Read by the chart: room for the ticks of valueAxis. Without it, as wide as the longest label needs: at least 40px, at most 40% of the width.                                                                        |
| `GhostComboChart` | `--ghost-combo-chart-line-axis-size`                                                     | Read by the chart: room for the ticks of lineAxis, taken only with lineAxis. Without it, as wide as the longest label needs: at least 40px, at most 40% of the width.                                               |
| `GhostComboChart` | `--ghost-combo-chart-tick-spacing`                                                       | Read by the chart: minimum distance between point labels. Default 56px.                                                                                                                                             |
| `GhostComboChart` | `--ghost-combo-chart-bar-max-size`                                                       | Read by the chart: largest bar thickness. Default 48px.                                                                                                                                                             |
| `GhostComboChart` | `--ghost-combo-chart-readout-band-height`                                                | Read by the chart: height of the readout band above the plotting region. Default 40px; raise it for more series.                                                                                                    |
| `GhostComboChart` | `--ghost-combo-chart-readout-x`                                                          | Set on the readout: the inspected column as a percentage of the plot width.                                                                                                                                         |
| `GhostComboChart` | `--ghost-combo-chart-plot-height`                                                        | Set by your stylesheet, for the recipes/combo-chart.css recipe: the height of the plot. Default a third of the width, at least 16rem.                                                                               |

The components on this page also set `[aria-readonly]`, `[aria-current]`, `[aria-expanded]`, `[aria-pressed]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-combo-chart end -->

## Accessibility {#accessibility}

The drawing is hidden from assistive technology. Over it lies a grid with one row for each
series, the bars first, and one cell for each point. A cell is named with its series, point
and value. The grid is one Tab stop:

| Key                  | Behavior                                                     |
| -------------------- | ------------------------------------------------------------ |
| Right / Left Arrow   | Next / previous point                                        |
| Down / Up Arrow      | Next / previous series; from the last bars to the first line |
| Home / End           | First / last point of the series                             |
| Ctrl+Home / Ctrl+End | First point of the first series / last point of the last one |
| Enter                | Open the value, or say that it cannot be opened              |
| Escape               | Hide the readout                                             |

When the page reads right to left, the plot is mirrored, and so are Left and Right.

"Show exact values" opens a table with every number. "Total" is of the bars, and stands
before the lines. Set `default-values-table-open` or `values-table="visible"` to show the
table from the start. `values-table="none"` leaves the button and the table out, for a page
that shows the same values in its own table. The line chart's guide says
[when that is right](./line-chart.md#page-table). `getValueHref` makes the values
[links](./line-chart.md#value-links).

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider,
and so does the direction until the chart mounts.

<!-- @generated docs-api:vue/ghost-combo-chart begin -->

<!-- Source: packages/vue/manifests/ghost-combo-chart.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                     | Type                                                                                              | Default                         | Description                                                                                                                                                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activatable`            | `((observation: GhostComboChartMeasuredObservation<TBar, TLine, TPoint>) => boolean) \| boolean`  | `false`                         | Which measured values can be activated. Missing values never are. Called during render: keep it synchronous and side-effect free.                                                                                                                                                      |
| `barLayout`              | `'grouped' \| 'stacked'`                                                                          | `"stacked"`                     | `stacked` draws one column for each point, and `grouped` one for each bar series side by side.                                                                                                                                                                                         |
| `bars`                   | `readonly TBar[]`                                                                                 | Required                        | Series drawn as columns, in stacking, legend and table order.                                                                                                                                                                                                                          |
| `defaultHiddenSeries`    | `readonly string[]`                                                                               | `"[]"`                          | Hidden series to start with when `hiddenSeries` is not bound.                                                                                                                                                                                                                          |
| `defaultValuesTableOpen` | `boolean`                                                                                         | `false`                         | Whether the values table starts open when `valuesTableOpen` is not bound.                                                                                                                                                                                                              |
| `dir`                    | `LineChartDirection` `'ltr' \| 'rtl'`                                                             | —                               | Plot and arrow direction. When omitted, read from the root's computed `direction` in the browser; server markup is LTR.                                                                                                                                                                |
| `getValueHref`           | `((observation: GhostComboChartMeasuredObservation<TBar, TLine, TPoint>) => string \| undefined)` | —                               | The address of a value. In the values table it is then a link, with the name of its button. Called for activatable values only, while the table is rendered; `undefined` or an empty string keeps the button. A link emits no `activate`, and is a Tab stop. The plot does not change. |
| `hiddenSeries`           | `readonly string[]`                                                                               | —                               | Keys of the series that are not shown (`v-model:hiddenSeries`). A hidden series leaves everything but the legend. Unknown keys are kept and ignored.                                                                                                                                   |
| `initialSize`            | `LineChartSize`                                                                                   | `"{ width: 640, height: 320 }"` | Layout size for server rendering and the first client render, before the plot is measured.                                                                                                                                                                                             |
| `interactiveLegend`      | `boolean`                                                                                         | `false`                         | Turns the legend into a toolbar with a toggle button for each series.                                                                                                                                                                                                                  |
| `label`                  | `string`                                                                                          | Required                        | Accessible name of the grid and the base of the table caption. Use the visible chart title.                                                                                                                                                                                            |
| `lineAxis`               | `GhostComboChartAxis<TBar, TLine, TPoint>`                                                        | —                               | Giving it, also as `{}`, puts the lines on their own axis at the end side.                                                                                                                                                                                                             |
| `lines`                  | `readonly TLine[]`                                                                                | Required                        | Series drawn as lines over the columns. Keys are unique across `bars` and `lines`.                                                                                                                                                                                                     |
| `linkedPoint`            | `string`                                                                                          | —                               | The point inspected in another chart. Shows its guide and readout here, and moves no focus. Set it from the other chart's `inspect`.                                                                                                                                                   |
| `locale`                 | `string`                                                                                          | —                               | Locale of the default formatters. A fixed default keeps server and client text equal. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                                                                                                         |
| `messages`               | `Partial<GhostComboChartMessages>`                                                                | —                               | Overrides for labels and announcements, merged over the English defaults.                                                                                                                                                                                                              |
| `openedPoint`            | `LineChartPointRef`                                                                               | —                               | The value whose records the application is showing. Marks its cell and table button with `aria-current="true"` and `data-opened`. Unknown refs are ignored.                                                                                                                            |
| `pointLabel`             | `string`                                                                                          | —                               | Visible title of the point axis and the table's first column header (`messages.pointColumn` when unset).                                                                                                                                                                               |
| `points`                 | `readonly TPoint[]`                                                                               | Required                        | Ordered columns, evenly spaced and shared by every series.                                                                                                                                                                                                                             |
| `totals`                 | `boolean`                                                                                         | —                               | Shows the total of the bars at each point in their cell names, the readout and the table. No effect with one bar series. On by default, except in the `grouped` layout.                                                                                                                |
| `valueAxis`              | `GhostComboChartAxis<TBar, TLine, TPoint>`                                                        | `"{}"`                          | Axis at the start side. For the bars, and for the lines too unless `lineAxis` is given.                                                                                                                                                                                                |
| `valuesTable`            | `'none' \| 'toggle' \| 'visible'`                                                                 | `"toggle"`                      | `toggle` renders a disclosure button for the values table; `visible` always renders the table and no button.                                                                                                                                                                           |
| `valuesTableOpen`        | `boolean`                                                                                         | —                               | Open state of the values table in `toggle` mode (`v-model:valuesTableOpen`). Omit for uncontrolled. Ignored in `visible` mode.                                                                                                                                                         |

| Event      | Payload                                          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activate` | `GhostComboChartActivation<TBar, TLine, TPoint>` | Once per activation of a measured, activatable observation: Enter on a plot cell, a mouse or pen press inside its 24×24 marker box, a touch tap on the already focused value, a bare click on a cell (screen reader, voice control, element.click()), or a table button. A link in the table (getValueHref) emits nothing. Emitted after focus is on the activated cell or button. Never emitted for a missing or non-activatable observation; those announce messages.noDataToOpen or messages.notOpenable. Repeated activations emit again. |
| `inspect`  | `LineChartPointRef \| undefined`                 | The user pointed at or moved focus to another observation in this chart, or stopped (undefined). When the pointer leaves a plot that has focus, that is the focused observation. Never emitted for linkedPoint, and not when a point that a newer link replaced loses focus or the pointer. Set another chart's linkedPoint from it, in the handler itself.                                                                                                                                                                                   |

| Slot      | Slot props                                                                                                                                 | Description                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `empty`   | —                                                                                                                                          | Replaces the empty-state content (`messages.empty` by default).                      |
| `readout` | `activeSeriesKey: string`, `point: TPoint`, `rows: readonly GhostComboChartReadoutRow<TBar, TLine>[]`, `total: BarChartTotal \| undefined` | Replaces the readout content. Must be non-interactive; the readout is `aria-hidden`. |

<!-- @generated docs-api:vue/ghost-combo-chart end -->
