# GhostScatterChart

`GhostScatterChart` places every record by two of its numbers: "Do bigger changes take
longer to review?" A reader sees the pattern and the records that break it, and can open
each one. A third number can set the size of the mark, which makes it a bubble chart.

Import it from `@ghostvue/vue`. The full contract is the
[GhostScatterChart specification](/specs/scatter-chart). The component is `beta`.

<GhostExample id="scatter-chart/two-groups" />

```vue
<GhostScatterChart
  label="Review time by change size"
  x-label="Lines changed"
  y-label="Hours to review"
  :series="[
    {
      key: 'platform',
      label: 'Platform',
      points: [{ key: 'GV-1041', label: 'GV-1041', x: 120, y: 3 }],
    },
  ]"
/>
```

## Say what the chart shows {#finding}

Write the finding in a sentence next to the chart, as above. The chart reads every point to
a screen reader, but it does not put the shape of the cloud into words. It also calculates
no trend line and no correlation: do that in your app, and say the result.

## Which component? {#which-component}

| To show                                       | Use                                 |
| --------------------------------------------- | ----------------------------------- |
| How two numbers of each record go together    | `GhostScatterChart`                 |
| One number over time, also at irregular dates | [`GhostLineChart`](./line-chart.md) |
| One number of a few categories                | [`GhostBarChart`](./bar-chart.md)   |

## Points {#data}

Each series is a group of points with a `key`, a `label` and its `points`. A point needs a
`key` that is unique in its series, a `label` that names the record, and two finite
numbers `x` and `y`. Your own fields stay on the record, and events and slots give it back
with its type.

Development builds warn about what the chart cannot use:

- A repeated `key` ([GHOST238](../warnings.md#ghost238)). The first one stays.
- A point whose `x` or `y` is not a finite number
  ([GHOST239](../warnings.md#ghost239)). It cannot be placed, so it is left out. Leave such
  records out yourself, and say next to the chart how many there are.
- A size that is negative or not finite ([GHOST240](../warnings.md#ghost240)).

A series without points stays in the legend. Without any point, the chart shows the
`empty` slot, or "No data to chart".

## Bubbles and drill-down {#bubbles}

`size-label` says what a point's `size` means and turns the marks into bubbles. The
area grows with the number, not the width, so twice the amount looks twice as large.
Without `size-label` sizes are ignored.

A size of 0 is a small hollow mark. A point without a size is a small dashed one, and its
text says "No data". The largest bubble is 40 pixels wide; set
`--ghost-scatter-chart-size-max` on the chart to change that.

With `activatable`, Enter, a click or a table button emits `activate` with the record.
Pass the open one back as `opened-point`:

<GhostExample id="scatter-chart/drill-down" />

If closing your view does not return focus by itself, call `focusPoint(activation, {
origin: activation.origin })` on the template ref.

## Crowded points {#crowded}

Marks that cover each other keep an outline. The readout names one point and says how many
more have their center within 4 pixels. Every one of them has its own place for the arrow
keys and its own row in the table.

<GhostExample id="scatter-chart/crowded" />

`interactive-legend` turns the legend into buttons that hide and show a group. The
automatic axes fit the points that are left, so the example fixes them.

## Fixed ranges {#fixed-ranges}

The axes fit the points, with round ends, and need not include 0. A position does not stand
for an amount as the length of a bar does. But a narrow range makes small differences look
large, so read the tick labels, or fix the range with `x-domain` and `y-domain`:

<GhostExample id="scatter-chart/from-zero" />

A point outside a fixed range sits at the edge with `data-clipped`, and its text keeps the
real numbers. A domain that is not two finite numbers in order is ignored
([GHOST242](../warnings.md#ghost242)).

## How many points {#how-many-points}

The chart is made for up to 500 points in up to 8 series, and development builds warn above
that ([GHOST241](../warnings.md#ghost241)). Every point is an element that the keyboard and a
screen reader can reach. Show fewer, for example the latest ones, or count them in groups.

## Save as an image or CSV {#export}

`chartToSvg` and `chartToPng` turn the chart into a file, with its legend and the
note about sizes.
[Save as an image or CSV](./line-chart.md#export) describes both.

## Text {#text}

`format-x`, `format-y` and `format-size` write the numbers. They get the point too, but not
for a tick of the axis. `locale` sets the default format, and `messages` changes the words:

```vue
<GhostScatterChart
  label="Load time by page size"
  x-label="Page size"
  y-label="Load time"
  :series="series"
  :format-x="(value) => `${value} kB`"
  :format-y="(value) => `${value} s`"
  :messages="{ pointColumn: 'Page' }"
/>
```

## Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` don't need the CSS below. Import the recipe once, next to
the theme, and put the chart inside a theme scope: `.ghost-theme` on the app, or a
`.ghost-themed-scope` wrapper as in the examples on this page.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/scatter-chart.css'
```

The recipe is opt-in: neither `default.css` nor any import from `@ghostvue/themes` loads it.
Your own CSS always wins over it.

- **Colors.** The series
  take the [chart colors](../architecture/tokens.md#chart-colors) of the palette in turn. Set
  `--ghost-chart-series-0` to `--ghost-chart-series-3` on the chart to use your own.
- **Height.** The plot is 45% as high as the chart is wide, and at least `18rem`. Set
  `--ghost-scatter-chart-plot-height` on the chart or any ancestor to change it.
- **Width.** The chart adapts to its own width, so give it a parent that has one: a flex
  item may need `flex: 1`.
- **Long labels of the y axis** get the room they need, as in the [line
  chart](./line-chart.md#long-value-labels).
- **Print.** The button that shows the table is left out. Open the table with
  `values-table="visible"` when a printed page needs the numbers. The plot is
  [at most as large as on the screen](./line-chart.md#height-and-printing).

```css
.my-chart {
  --ghost-scatter-chart-plot-height: 24rem;
  --ghost-chart-series-0: var(--ghost-text-primary);
}
```

## Styling {#styling}

Give `[data-part='plot']` a height in your CSS; the chart measures it. Everything is drawn in
`currentColor`, and each series has a marker shape, so groups can be told apart without
color. The outline of a filled mark is `Canvas`. Set it to your background color:

```css
.chart [data-part='plot'] {
  block-size: 20rem;
}
.chart [data-series-index='0'] {
  color: var(--ghost-chart-series-0);
}
.chart [data-part='marker'][stroke='Canvas'] {
  stroke: var(--ghost-surface-bg, Canvas);
}
```

<!-- @generated docs-api:styling/ghost-scatter-chart begin -->

<!-- Source: styling in packages/vue/manifests/ghost-scatter-chart.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component           | Hook                                                                      | Description                                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostScatterChart` | `data-part="root"`                                                        | Outer element. Native attributes, class and style land here. Carries data-dir.                                                                                             |
| `GhostScatterChart` | `data-part="legend"`                                                      | The series legend, named by messages.legendLabel: a &lt;ul&gt;, or a role="toolbar" with interactiveLegend. Rendered in every layout.                                      |
| `GhostScatterChart` | `data-part="legend-item"`                                                 | One legend entry: a decorative sample and the series label. With interactiveLegend a &lt;button aria-pressed&gt;, pressed while the series is shown.                       |
| `GhostScatterChart` | `data-part="legend-sample"`                                               | aria-hidden SVG sample of the series marker.                                                                                                                               |
| `GhostScatterChart` | `data-part="size-note"`                                                   | What the size of a bubble means and the largest one, next to the legend. Rendered with sizeLabel when a shown point has a size.                                            |
| `GhostScatterChart` | `data-part="summary"`                                                     | Visually hidden summary before the grid, referenced by the grid's aria-describedby.                                                                                        |
| `GhostScatterChart` | `data-part="plot"`                                                        | Plot frame holding the drawing, the readout band and the grid layer. Give it a height in CSS; the chart measures it.                                                       |
| `GhostScatterChart` | `data-part="drawing"`                                                     | The decorative, aria-hidden &lt;svg&gt;. Marks use currentColor.                                                                                                           |
| `GhostScatterChart` | `data-part="axis-x"`                                                      | Group of x ticks, vertical grid lines and the x-axis title.                                                                                                                |
| `GhostScatterChart` | `data-part="axis-y"`                                                      | Group of y ticks, horizontal grid lines and the y-axis title.                                                                                                              |
| `GhostScatterChart` | `data-part="axis-title"`                                                  | xLabel or yLabel text inside its axis group.                                                                                                                               |
| `GhostScatterChart` | `data-part="tick"`                                                        | One tick label, from formatX or formatY.                                                                                                                                   |
| `GhostScatterChart` | `data-part="gridline"`                                                    | Line across the plot at a tick.                                                                                                                                            |
| `GhostScatterChart` | `data-part="series"`                                                      | Group of marks of one series. With sizes a series can have several groups, because the largest marks are drawn first.                                                      |
| `GhostScatterChart` | `data-part="marker"`                                                      | The mark of one point, in the series' marker shape. A filled mark has a Canvas stroke that keeps overlapping marks apart; a bubble has a stroke in its own color.          |
| `GhostScatterChart` | `data-part="guide"`                                                       | Line from the inspected mark to both axes.                                                                                                                                 |
| `GhostScatterChart` | `data-part="grid"`                                                        | The role="grid" layer over the plotting region. Receives every pointer, click and key event; touch-action is pan-y.                                                        |
| `GhostScatterChart` | `data-part="row"`                                                         | One series that has points (role="row").                                                                                                                                   |
| `GhostScatterChart` | `data-part="cell"`                                                        | One point (role="gridcell"): a 24×24 box around the mark, or the box of a larger mark. The roving focus target and its own focus indicator.                                |
| `GhostScatterChart` | `data-part="readout-band"`                                                | Band above the plotting region that holds the readout. Its height is reserved whether or not the readout shows, and a mouse or pen pointer inside it keeps the inspection. |
| `GhostScatterChart` | `data-part="readout"`                                                     | aria-hidden readout of the inspected point. Holds the readout slot.                                                                                                        |
| `GhostScatterChart` | `data-part="readout-heading"`                                             | Default readout heading: the point label.                                                                                                                                  |
| `GhostScatterChart` | `data-part="readout-row"`                                                 | Default readout row: an axis title and its number.                                                                                                                         |
| `GhostScatterChart` | `data-part="readout-overlap"`                                             | Default readout line that says how many more points have their center within 4 pixels.                                                                                     |
| `GhostScatterChart` | `data-part="status"`                                                      | Visually hidden role="status" element that carries announcements.                                                                                                          |
| `GhostScatterChart` | `data-part="table-toggle"`                                                | Native disclosure button for the values table in toggle mode.                                                                                                              |
| `GhostScatterChart` | `data-part="table"`                                                       | The exact-values &lt;table&gt;: one row for each point, in the order of the grid.                                                                                          |
| `GhostScatterChart` | `data-part="table-button"`                                                | Native button (tabindex="-1") on the label of an activatable point in the table. With an address from getValueHref it is a link instead, and a Tab stop.                   |
| `GhostScatterChart` | `data-part="all-hidden"`                                                  | Focusable (tabindex="-1") text in place of the plot and the table while only hidden series have points. Holds messages.allHidden.                                          |
| `GhostScatterChart` | `data-part="empty"`                                                       | Focusable (tabindex="-1") empty state when no series has a point. Holds the empty slot.                                                                                    |
| `GhostScatterChart` | `data-dir`: `ltr`, `rtl`                                                  | On root: ltr or rtl, the plot and arrow direction.                                                                                                                         |
| `GhostScatterChart` | `data-series-index`: `0`, `1`, `2`                                        | On series, legend-item and row: 0-based position in the full series list, also while others are hidden, for coloring series. Any index; the first three are listed.        |
| `GhostScatterChart` | `data-hidden` (presence)                                                  | On legend-item: the series is hidden. Show it by more than a color.                                                                                                        |
| `GhostScatterChart` | `data-dimmed` (presence)                                                  | On series: a legend button of another shown series has the pointer or visible focus. Fade it.                                                                              |
| `GhostScatterChart` | `data-marker`: `circle`, `square`, `triangle`, `diamond`, `cross`, `ring` | On series and legend-item: the marker shape.                                                                                                                               |
| `GhostScatterChart` | `data-size`: `missing`, `zero`                                            | On marker, with sizeLabel: missing when the point has no size, zero when its size is 0. Both are the smallest mark, dashed or hollow.                                      |
| `GhostScatterChart` | `data-activatable` (presence)                                             | On cell and marker: the point can be activated.                                                                                                                            |
| `GhostScatterChart` | `data-opened` (presence)                                                  | On cell and table-button: the point is openedPoint (also aria-current="true").                                                                                             |
| `GhostScatterChart` | `data-inspected` (presence)                                               | On cell: the point shown in the readout. Also on the copy of its marker that is drawn above the others.                                                                    |
| `GhostScatterChart` | `data-focus-visible` (presence)                                           | On cell: focused and the browser reports :focus-visible.                                                                                                                   |
| `GhostScatterChart` | `data-clipped` (presence)                                                 | On marker: the point is outside a fixed domain and is drawn at the edge.                                                                                                   |
| `GhostScatterChart` | `data-press-activates` (presence)                                         | On grid: a mouse press at the pointer would activate the inspected point. Use it for cursor: pointer.                                                                      |
| `GhostScatterChart` | `data-side`: `start`, `end`                                               | On readout: start or end, the half of the plot the inspected mark is in.                                                                                                   |
| `GhostScatterChart` | `data-open` (presence)                                                    | On table-toggle: the table is open.                                                                                                                                        |
| `GhostScatterChart` | `data-ghost-scatter-chart` (presence)                                     | Present on the root. The recipe starts at it.                                                                                                                              |
| `GhostScatterChart` | `--ghost-scatter-chart-y-axis-width`                                      | Read by the chart: width reserved for y ticks. Without it, as wide as the longest label needs: at least 40px, at most half of the width.                                   |
| `GhostScatterChart` | `--ghost-scatter-chart-x-axis-height`                                     | Read by the chart: height reserved for x ticks. Default 28px.                                                                                                              |
| `GhostScatterChart` | `--ghost-scatter-chart-tick-spacing`                                      | Read by the chart: about the distance between x ticks. Default 56px.                                                                                                       |
| `GhostScatterChart` | `--ghost-scatter-chart-readout-band-height`                               | Read by the chart: height of the readout band above the plotting region. Default 40px.                                                                                     |
| `GhostScatterChart` | `--ghost-scatter-chart-size-max`                                          | Read by the chart: width of the largest bubble. Default 40px.                                                                                                              |
| `GhostScatterChart` | `--ghost-scatter-chart-readout-x`                                         | Set on the readout: the x position of the inspected mark as a percentage of the plot width.                                                                                |
| `GhostScatterChart` | `--ghost-scatter-chart-plot-height`                                       | Set by your stylesheet, for the recipes/scatter-chart.css recipe: the height of the plot. Default 45% of the width, at least 18rem.                                        |

The components on this page also set `[aria-readonly]`, `[aria-current]`, `[aria-expanded]`, `[aria-pressed]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-scatter-chart end -->

## Accessibility {#accessibility}

The drawing is hidden from assistive technology. Over it lies a grid with one row for each
series and one cell for each point, named with its series, label and numbers. It is one Tab
stop:

| Key                  | Behavior                                                    |
| -------------------- | ----------------------------------------------------------- |
| Right / Left Arrow   | Next / previous point of the group along the x axis         |
| Down / Up Arrow      | The point nearest in x in the next / previous group         |
| Home / End           | First / last point of the group                             |
| Ctrl+Home / Ctrl+End | First point of the first group / last point of the last one |
| Enter                | Open the point, or say that it cannot be opened             |
| Escape               | Hide the readout                                            |

Going down and up again always ends at the same point. When the page reads right to left,
the x axis is mirrored, and so are Left and Right.

The pointer inspects the nearest mark within 24 pixels. On a touch screen, a first tap
shows a point and a second one opens it. On the way up to the readout the pointer can pass
other marks and change it; keyboard focus or a press on a point holds it.

"Show exact values" opens a table with every number, in the order of the grid. Set
`default-values-table-open` or `values-table="visible"` to show it from the start.
`values-table="none"` leaves the button and the table out, for a page that lists the same
points in its own table. The line chart's guide says
[when that is right](./line-chart.md#page-table). `getValueHref` makes the points
[links](./line-chart.md#value-links).

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider,
and so does the direction until the chart mounts.

<!-- @generated docs-api:vue/ghost-scatter-chart begin -->

<!-- Source: packages/vue/manifests/ghost-scatter-chart.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                     | Type                                                                            | Default                         | Description                                                                                                                                                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activatable`            | `((observation: GhostScatterChartObservation<TSeries>) => boolean) \| boolean`  | `false`                         | Which points can be activated. Called during render: keep it synchronous and side-effect free.                                                                                                                                                                                         |
| `defaultHiddenSeries`    | `readonly string[]`                                                             | `"[]"`                          | Hidden series to start with when `hiddenSeries` is not bound.                                                                                                                                                                                                                          |
| `defaultValuesTableOpen` | `boolean`                                                                       | `false`                         | Whether the values table starts open when `valuesTableOpen` is not bound.                                                                                                                                                                                                              |
| `dir`                    | `LineChartDirection` `'ltr' \| 'rtl'`                                           | —                               | Plot and arrow direction. When omitted, read from the root's computed `direction` in the browser; server markup is LTR.                                                                                                                                                                |
| `formatSize`             | `((value: number, point?: TSeries['points'][number]) => string)`                | —                               | Text of a size, with the rules of `formatX`.                                                                                                                                                                                                                                           |
| `formatX`                | `((value: number, point?: TSeries['points'][number]) => string)`                | —                               | Text of an x value. Without a point for ticks and ranges. Defaults to `Intl.NumberFormat(locale)`.                                                                                                                                                                                     |
| `formatY`                | `((value: number, point?: TSeries['points'][number]) => string)`                | —                               | Text of a y value, with the rules of `formatX`.                                                                                                                                                                                                                                        |
| `getValueHref`           | `((observation: GhostScatterChartObservation<TSeries>) => string \| undefined)` | —                               | The address of a value. In the values table it is then a link, with the name of its button. Called for activatable values only, while the table is rendered; `undefined` or an empty string keeps the button. A link emits no `activate`, and is a Tab stop. The plot does not change. |
| `hiddenSeries`           | `readonly string[]`                                                             | —                               | Keys of the series that are not shown (`v-model:hiddenSeries`). A hidden series leaves everything but the legend. Unknown keys are kept and ignored.                                                                                                                                   |
| `initialSize`            | `LineChartSize`                                                                 | `"{ width: 640, height: 320 }"` | Layout size for server rendering and the first client render, before the plot is measured.                                                                                                                                                                                             |
| `interactiveLegend`      | `boolean`                                                                       | `false`                         | Turns the legend into a toolbar with a toggle button for each series.                                                                                                                                                                                                                  |
| `label`                  | `string`                                                                        | Required                        | Accessible name of the grid and the base of the table caption. Use the visible chart title.                                                                                                                                                                                            |
| `locale`                 | `string`                                                                        | —                               | Locale of the default formatters. A fixed default keeps server and client text equal.                                                                                                                                                                                                  |
| `messages`               | `Partial<GhostScatterChartMessages>`                                            | —                               | Overrides for labels and announcements, merged over the English defaults.                                                                                                                                                                                                              |
| `openedPoint`            | `GhostScatterChartRef`                                                          | —                               | The point whose record the application is showing. Marks its cell and table button with `aria-current="true"` and `data-opened`. An unknown point is ignored.                                                                                                                          |
| `series`                 | `readonly TSeries[]`                                                            | Required                        | Groups of points, in legend and table order.                                                                                                                                                                                                                                           |
| `sizeLabel`              | `string`                                                                        | —                               | What `size` means. Without it sizes are ignored and all marks are equal.                                                                                                                                                                                                               |
| `valuesTable`            | `'none' \| 'toggle' \| 'visible'`                                               | `"toggle"`                      | `toggle` renders a disclosure button for the values table; `visible` always renders the table and no button.                                                                                                                                                                           |
| `valuesTableOpen`        | `boolean`                                                                       | —                               | Open state of the values table in `toggle` mode (`v-model:valuesTableOpen`). Omit for uncontrolled. Ignored in `visible` mode.                                                                                                                                                         |
| `xDomain`                | `readonly [number, number]`                                                     | —                               | Fixed x range. Automatic when omitted: it fits the shown points, with round ends, and need not include 0. A point outside a fixed range is drawn at the edge.                                                                                                                          |
| `xLabel`                 | `string`                                                                        | Required                        | Title of the x axis. Also in cell names, the readout and the table header.                                                                                                                                                                                                             |
| `yDomain`                | `readonly [number, number]`                                                     | —                               | Fixed y range, with the rules of `xDomain`.                                                                                                                                                                                                                                            |
| `yLabel`                 | `string`                                                                        | Required                        | Title of the y axis. Also in cell names, the readout and the table header.                                                                                                                                                                                                             |

| Event      | Payload                                | Description                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `activate` | `GhostScatterChartActivation<TSeries>` | Once per activation of an activatable point: Enter on its cell, a mouse or pen press inside its cell, a touch tap on the already focused point, a bare click on a cell (screen reader, voice control, element.click()), or a table button. A link in the table (getValueHref) emits nothing. Emitted after focus is on the cell or button. A point that is not activatable announces messages.notOpenable instead. |

| Slot      | Slot props                                                                                                                                                                                                               | Description                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `empty`   | —                                                                                                                                                                                                                        | Replaces the empty-state content (`messages.empty` by default).                      |
| `readout` | `marker: LineChartMarker`, `measures: readonly GhostScatterChartMeasure[]`, `overlapping: number`, `point: TSeries['points'][number]`, `pointKey: string`, `series: TSeries`, `seriesIndex: number`, `seriesKey: string` | Replaces the readout content. Must be non-interactive; the readout is `aria-hidden`. |

<!-- @generated docs-api:vue/ghost-scatter-chart end -->
