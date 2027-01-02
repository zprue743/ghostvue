# GhostLineChart

`GhostLineChart` is a headless, native SVG line chart for a few series over an
ordered set of points, such as weekly issue closures by team. Every value can
be inspected with a keyboard, a pointer, touch or a screen reader, and, when
your app opts in, **activated**: the chart hands back the series key, the
point key and the value it showed, and your app opens the matching records.
The chart never fetches, filters or counts records.

Import it from `@ghostvue/vue`. It is headless, so it ships structure, ARIA
and positions but no colors: import the ready-made
[theme recipe](#theme-recipe), or bring your own CSS through the
[styling hooks](#styling). The full contract is the
[GhostLineChart specification](/specs/line-chart). The component is
`beta`.

<GhostExample id="line-chart/read-only" />

Tab into the plot and move with the arrow keys. Each cell reads its series,
point and value, such as "Design, Week 4: 0". Platform has no value in week 3:
the line has a gap, and the cell says "No data".

## Data: points, series and sparse values {#data}

```ts
import type { LineChartPoint, LineChartSeries } from '@ghostvue/vue'

const points: LineChartPoint[] = [
  { key: '2027-W03', label: 'Week 3', description: 'Jan 18 to Jan 24' },
  { key: '2027-W04', label: 'Week 4', description: 'Jan 25 to Jan 31' },
]

const series: LineChartSeries[] = [
  // No entry for 2027-W03: a missing observation.
  {
    key: 'platform',
    label: 'Platform',
    values: [{ pointKey: '2027-W04', value: 6 }],
  },
  // A 0 is a measurement and sits on the baseline.
  {
    key: 'design',
    label: 'Design',
    values: [
      { pointKey: '2027-W03', value: 3 },
      { pointKey: '2027-W04', value: 0 },
    ],
  },
]
```

- `points` are drawn in array order, evenly spaced unless you
  [place them by date](#irregular-dates). `label` is the tick, the readout
  heading and the table row header; the optional `description` is added to
  cell names and the row header.
- Each series lists sparse `values` keyed by `pointKey`, in any order. **Missing
  means no entry.** There is no `null` placeholder, so a missing week and a
  zero can never be confused.
- Keys are your stable identities, never array indexes. Your records may carry
  extra fields (a team ID, ISO week bounds): the chart is generic over them,
  never clones or mutates them, and hands them back in `activate`,
  `activatable`, `formatValue` and the `readout` slot without casts.
- Duplicate keys, a second value for the same point, a value for an unknown
  point and a value that is not finite are dropped, the first occurrence
  wins, and development builds warn ([GHOST112–GHOST114](../warnings.md)).

The y axis starts at `min(0, smallest value)` and ends on a rounded tick above
the largest value, so zero is always on the scale. Pass `yDomain` to fix it;
values outside a fixed domain are drawn at the plot edge with `data-clipped`,
and their names and table text still state the value. Lines are straight
segments between adjacent measured points.

An automatic axis also covers every [reference line](#reference-lines).

## Points at irregular dates {#irregular-dates}

<GhostExample id="line-chart/irregular-dates" />

By default every point is as far from the next as any other. That is right for
weeks and wrong for releases or check-ins, where four days and six weeks would
look the same. Pass `pointPosition` to space the points by a number of your own:

```vue
<GhostLineChart
  label="Open bugs at each release"
  :points="releases"
  :series="series"
  :point-position="(release) => Date.parse(release.date)"
/>
```

Only the drawing changes. The arrow keys, cell names, readout and values table
still go from one point to the next.

- **The numbers must be finite and grow from each point to the next.** Any unit
  works. When one does not grow, the whole chart is evenly spaced, and
  development builds name the first such point
  ([GHOST119](../warnings.md#ghost119)).
- **Ticks are your labels.** The chart writes no dates of its own, so there is
  no time zone or calendar to configure. The first label is always drawn, then
  each one that is far enough from the last. A long period without points is a
  long empty axis.
- **A line joins two neighboring points however far apart they are.** When a
  measurement was expected and did not come, add a point without a value: the
  line then has a gap.
- **Points can end up very close together.** Each value is still one arrow key
  away and in the values table, but a pointer can only pick the nearest one.
  For many readings in a short time, chart a daily or weekly value instead.

## Area and step {#area-and-step}

<GhostExample id="line-chart/area-and-step" />

`area` fills between each line and zero. Use it when the amount matters as much
as the trend, such as storage or open work:

```vue
<GhostLineChart label="Storage used" :points="days" :series="storage" area />
```

- **A gap stays empty** from top to bottom, and a single value between two gaps
  has a marker and no fill.
- **Areas overlap; they do not add up.** Each one starts at zero. To show parts
  of a total, use stacked columns in [GhostBarChart](./bar-chart.md).
- **Zero has to be on the scale**, because the fill says how far a value is from
  it. The automatic y axis always includes zero. With a fixed `yDomain` that
  leaves it out there is no fill, and development builds warn
  ([GHOST120](../warnings.md#ghost120)).

`curve="step"` holds each value until the next measured point and then jumps. Use
it for numbers that change at once, such as a price, a quota or a plan size:

```vue
<GhostLineChart
  label="Seats by month"
  :points="months"
  :series="plan"
  curve="step"
/>
```

A step ends at its last measured point. It is not held into a gap or past the
end, because nothing was measured there. There are no smooth curves: they would
draw values that nobody measured.

Both change the drawing only and can be used together. The fill is the series
color at 15% opacity; style it through `[data-part='area']`.

## Reference lines {#reference-lines}

<GhostExample id="line-chart/limit-line" />

Pass `referenceLines` to draw a horizontal line at a y value, such as a limit
or a target:

```vue
<GhostLineChart
  label="Weekly issue closures by team"
  :points="points"
  :series="series"
  :reference-lines="[{ value: 8, label: 'Capacity' }]"
/>
```

A reference line is not data. It is drawn behind the series as a thin line
with long dashes, with its label in front of them, and it cannot be focused or activated. It is
not in the legend, the readout or the rows and columns of the values table, so
a keyboard or screen reader user never steps through copies of the limit. Its
text, "Reference line: Capacity at 8.", is stated twice: at the end of the
summary that describes the plot, and in the caption of the values table.

- **Use few lines, well apart, with short labels.** Labels are not truncated
  and stay visible in narrow layouts. When lines are less than 20 pixels
  apart, a label can cross a neighboring line.
- **A label has an outline**, so it stays readable where a series runs through
  it. The outline is `Canvas`, the color of the page. The [theme recipe](#theme-recipe)
  sets it to the theme's surface; for any other background, see
  [Label outlines](#label-outlines).
- **The automatic y axis grows to include every line**, so a limit that was
  never reached is still visible. A limit far above the data flattens the
  series. When the shape of the data matters more, set `yDomain`.
- **A line outside a fixed `yDomain` is not drawn**, because a line at the
  plot edge would show a limit at the wrong value. The summary and the caption
  still state it, and development builds warn
  ([GHOST118](../warnings.md#ghost118)).
- An entry whose `value` is not finite or whose `label` is empty is dropped
  with a warning ([GHOST117](../warnings.md#ghost117)).

Values are written with `formatValue`, called without an observation, as for y
ticks. If a tick text is too short for a sentence, or to translate the text,
format `line.value` yourself in `messages.referenceLineSummary`:

```ts
import type { LineChartMessages } from '@ghostvue/vue'

const messages: Partial<LineChartMessages> = {
  referenceLineSummary: (lines) =>
    lines
      .map(({ line }) => `${line.label}: ${line.value} issues a week.`)
      .join(' '),
}
```

## Bands and marked points {#bands-and-marks}

<GhostExample id="line-chart/bands-and-marks" />

`referenceBands` draws a band between two y values, such as a normal range.
`referencePoints` draws a vertical line at a point, such as an incident or a
release:

```vue
<GhostLineChart
  label="Response time, in milliseconds"
  :points="points"
  :series="series"
  :reference-bands="[{ from: 100, to: 250, label: 'Normal' }]"
  :reference-points="[{ pointKey: 'week-5', label: 'Outage' }]"
/>
```

Both follow the rules of a [reference line](#reference-lines). They are drawn
behind the series, with their labels in front, and are not data: they are not in the legend, the readout, the
keyboard path or the table body. Their texts, "Reference band: Normal from 100 to
250." and "Marked point: Outage at Week 5.", are stated once in the chart's
summary and once in the table caption, after the reference lines.

- **A mark says when, not why.** A person who steps through the values does not
  hear it on the way. When it explains a value, put it in that point's
  `description` too, which is read with every value of the point.
- **The automatic y axis grows to include both ends of a band.** A fixed
  `yDomain` cuts the band to the part inside it, without a line at the cut. A band
  that is entirely outside is not drawn, but the texts still state it.
- **A band is faint, and its two end lines are not.** They keep it visible in
  forced colors and on a grayscale print.
- **Labels of marks sit at the top of the plot**, after their line. A label that
  would leave the plot changes side, and one that would touch an earlier label
  moves down a line. Keep them short. They can still cross the label of a
  reference line or band near the top.
- An entry that cannot be used is dropped with a warning
  ([GHOST121](../warnings.md#ghost121)): an empty label, a band whose ends are not
  finite numbers in rising order, or a mark with an unknown point key.

To translate the texts, override `messages.referenceBandSummary` and
`messages.referencePointSummary`.

## Hide and show series {#hide-series}

With many series, or one far larger than the rest, let readers choose. Set
`interactive-legend` and every legend item becomes a button that hides or shows
its series.

<GhostExample id="line-chart/show-and-hide" />

```vue
<script setup lang="ts">
const hidden = ref<string[]>([])
</script>

<template>
  <GhostLineChart
    v-model:hidden-series="hidden"
    label="Tickets answered by team"
    :points="months"
    :series="teams"
    interactive-legend
  />
</template>
```

- **A hidden series leaves everything but the legend:** the drawing, the cells, the
  readout, the table and the automatic y range. So the chart, the table and a screen
  reader never disagree about what is shown. Set `yDomain` to keep the scale still.
- **It keeps its identity.** The other series keep their `data-series-index`, marker
  and dash, so nothing changes color.
- **The legend is a toolbar** with one `Tab` stop before the plot. `ArrowLeft` and
  `ArrowRight` move between the buttons, `Home` and `End` go to the ends, and `Enter`
  or `Space` hides or shows. The summary of the chart ends with the hidden names.
- **One series keeps its button.** Without `interactive-legend` it has no legend.
- **With every series hidden** the plot says "No series shown". Change the text with
  `messages.allHidden`.

`hiddenSeries` is a list of series keys. Bind it to save the choice or to change it
from your own controls, also without `interactive-legend`. Keys that name no series
are kept, so a series that is missing during a refresh comes back hidden. Without a
binding, `defaultHiddenSeries` is the starting value.

**Showing one series alone** has no hidden gesture such as a double click. The "Show
only" menu of the example is a few lines in the app:

```ts
hidden.value = teams.map(({ key }) => key).filter((key) => key !== only)
```

The colors of a [`readout` slot](#readout) come from `seriesIndex` in each row, which
is the position in the full list. While a legend button has the pointer or keyboard
focus, what is drawn of the other series has `data-dimmed`, so your CSS can fade it.

## Linked charts {#linked-charts}

Two units need two scales. Draw two charts, one above the other, and link them: the
point that a reader inspects in one is shown in both.

<GhostExample id="line-chart/linked-charts" />

```vue
<GhostLineChart … :linked-point="week" @inspect="week = $event?.pointKey" />
<GhostBarChart … :linked-point="week" @inspect="week = $event?.pointKey" />
```

`inspect` reports the value that the reader points at or moves to in this chart, and
`undefined` when they stop. `linkedPoint` shows the guide and the readout for a point.
It never moves focus, and `inspect` is never emitted for it, so charts cannot answer
each other. Links work between line and bar charts with the same point keys. Set the
key in the handler itself, not later.

- The latest change wins, wherever it came from. When the key becomes `undefined`,
  every linked readout hides.
- One `Escape` closes them all.
- A key that a chart does not have shows nothing there.
- Each chart makes room for [its own value labels](#long-value-labels), so the plots can
  start at different places. To line them up, set `--ghost-line-chart-y-axis-width` and
  `--ghost-bar-chart-value-axis-size` to the same length.
- Screen readers hear only the chart they are in. The other one has its own cells
  and table.

## Zoom into a period {#zoom}

The chart draws the points it gets. To zoom, pass fewer: the part of `points` that the
reader chose, and the values that belong to it. A [`GhostSlider`](./slider.md) with
`range` is the control.

<GhostExample id="line-chart/zoom" />

```vue
<script setup lang="ts">
// Keys, not positions. `null` shows everything.
const chosen = ref<{ first: string; last: string } | null>(null)

const shown = computed<readonly [number, number]>({
  get() {
    const last = weeks.value.length - 1
    const period = chosen.value
    if (!period) return [0, last]
    // ISO dates sort as text, so a missing week gives the nearest one inside.
    const from = weeks.value.findIndex((week) => week.key >= period.first)
    const after = weeks.value.findIndex((week) => week.key > period.last)
    return [from === -1 ? last : from, after === -1 ? last : after - 1]
  },
  set([from, to]) {
    const first = weeks.value[from]
    const last = weeks.value[to]
    const all = from === 0 && to === weeks.value.length - 1
    chosen.value =
      all || !first || !last ? null : { first: first.key, last: last.key }
  },
})

const points = computed(() =>
  weeks.value.slice(shown.value[0], shown.value[1] + 1),
)
const series = computed(() =>
  orders.value.map((entry) => ({
    ...entry,
    values: entry.values.slice(shown.value[0], shown.value[1] + 1),
  })),
)
</script>

<template>
  <GhostLineChart
    label="Orders by week"
    :points="points"
    :series="series"
    :y-domain="[0, 600]"
  />
  <GhostSlider
    v-model="shown"
    range
    :max="weeks.length - 1"
    :format-value="(position) => weeks[position]?.label ?? ''"
    aria-label="Week"
  />
</template>
```

- **Set `yDomain`.** Otherwise the scale follows the largest value shown, and a line
  changes its height although its numbers did not change.
- **Say which period is shown**, in text next to the slider. The example also says it to
  screen readers after a button is pressed. The slider needs no such message, because
  `format-value` makes each handle read out its week.
- **Add buttons for whole steps.** "Earlier" and "Later" move by one period, which is
  slow with two handles. Use `aria-disabled` at the ends, not `disabled`, so a pressed
  button keeps focus.
- **Keep the period as keys when data can change.** Two positions point at other weeks
  as soon as a week is added or removed at the start. With the keys of the first and
  last week, the same dates stay on screen. When a chosen week is gone, take the
  nearest one that is left, and keep the shortest period. Store "everything" as its
  own state, so new weeks join it. Try **Add a week at each end** and **Remove the
  first week shown** with a period chosen.
- **Show the whole range too.** The example has a small
  [`GhostSparkline`](./sparkline.md) of all weeks above the slider, with a frame
  around the chosen part. The frame is only a picture, because the slider and the text
  already say the same.
- **Keep the keys of the points.** The chart finds its `Tab` stop, the readout and the
  table rows by key, so they stay on the same week while others come and go. The table
  and the summary hold only the shown period.
- [Keep the handles apart](./slider.md#range-mode) when a very short period makes no
  sense. The example shows at least four weeks.

Dragging in the plot does not select a period. On a touch screen that gesture already
moves the readout, and it would need a second way for the keyboard.

## Save as an image or CSV {#export}

`chartToSvg` and `chartToPng` turn a line, bar, combo or scatter chart into a file.
They are functions, so an app that never exports a chart does not download them.

<GhostExample id="line-chart/export" />

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { chartToPng, chartToSvg, type LineChartExposed } from '@ghostvue/vue'

const chart = useTemplateRef<LineChartExposed>('chart')

async function save() {
  if (!chart.value) return
  const svg = chartToSvg(chart.value, { title: 'Tickets by week' }) // a string
  const png = await chartToPng(chart.value, { scale: 3 }) // a Blob
}
</script>
```

Both take the chart's template ref or its root element. The picture is the chart as it
looks now: its size, theme, shown series, bands and marks. The guide line, the readout,
focus and opened rings and the dimming of other series are left out.

| Option       | Default                          |                                                                             |
| ------------ | -------------------------------- | --------------------------------------------------------------------------- |
| `title`      | none                             | Drawn above the chart, in several lines when it is long.                    |
| `legend`     | `true`                           | Draws the legend of the shown series, if the chart has one. It adds height. |
| `background` | the first opaque color behind it | Any CSS color.                                                              |
| `scale`      | `2`, only for `chartToPng`       | Pixels per CSS pixel. A larger number gives a sharper picture.              |

- **The SVG needs nothing from the page.** Colors and text styles are written into it.
  Fonts are named, not embedded, so a machine without your font shows another one.
- **A PNG never has your web font.** Browsers do not load fonts for such a picture.
- **Both throw when there is nothing to draw:** without points, with every series
  hidden, before the chart is mounted or while it is not displayed, and on the server.
  `chartToPng` also rejects when the browser cannot make a picture that large.
- **The file is a picture.** Its name is the title, or the chart's `label`. Give it
  alternative text, or the numbers beside it, where you use it.
- The functions return data and start no download. The example shows how to save it.
- With a Content Security Policy, `chartToPng` needs `data:` in `img-src`.

**For CSV you need no function of the library.** Your app has `points` and `series`
already. The example writes one row per point and one column per series, leaves the
cell of a missing value empty, and follows the
[rules of the data table's export](/plans/csv-export#serializer) for quotes and for
labels that a spreadsheet would run as a formula.

## Zero versus missing {#zero-and-missing}

A measured `0` has a marker on the baseline, a cell named "Design, Week 4: 0",
and can be activated. A missing observation breaks the line, its cell is a
full-height column band named "Platform, Week 3: No data", and `Enter` there
announces "No data for Platform, Week 3. There is nothing to open." Missing
cells are ordinary stops for every movement key, so a keyboard or screen
reader user finds a gap where it is.

## Keyboard {#keyboard}

The plot is one `Tab` stop. In `toggle` mode the "Show exact values" button is
the next one; table buttons are never in the Tab order. An
[interactive legend](#hide-series) is one more stop, before the plot.

| Key                        | Action                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------ |
| `Tab` / `Shift+Tab`        | Enter the plot at its Tab stop (first series, first point the first time), or leave it.                |
| `ArrowRight` / `ArrowLeft` | Next or previous point in the same series. Stops at the ends.                                          |
| `ArrowDown` / `ArrowUp`    | Same point, next or previous series in `series` order. Stops at the ends.                              |
| `Home` / `End`             | First or last point in the same series.                                                                |
| `Ctrl+Home` / `Ctrl+End`   | First point of the first series, or last point of the last series.                                     |
| `Enter`                    | Activate an activatable value; otherwise announce why there is nothing to open.                        |
| `Escape`                   | Hide the readout while it shows. Otherwise not handled, so an enclosing dialog or drawer still closes. |

Up and Down follow series order, not the order of the lines at that point, so
the same key always reaches the same team even where lines cross. In
right-to-left layouts the plot mirrors and `ArrowRight` and `ArrowLeft` swap;
`Home` and `End` stay the first and last point.

## Activation and drill-down {#activation}

<GhostExample id="line-chart/weekly-closures" />

Set `activatable` to `true`, or to a function of the measured observation, and
listen for `activate`:

```ts
interface LineChartActivation<TSeries, TPoint> {
  seriesKey: string
  pointKey: string
  series: TSeries
  point: TPoint
  /** The value the chart showed. Never missing. */
  value: number
  /** Pass it back to focusPoint to return there. */
  origin: 'plot' | 'table'
}
```

`activate` is emitted after focus is on the activated cell or table button,
so your handler can move focus. Missing and non-activatable values never emit;
they announce instead. Every destination follows the same three steps: read
the keys, resolve the records under your own filters, and return focus.

- **An inline table**, as in the example: set `openedPoint` (the cell and
  table button get `aria-current="true"`), render the results and move focus
  to their heading, once, right away. Give each request a number and ignore a
  response that is not the latest. "Back to chart" calls
  `focusPoint(activation, { origin: activation.origin })`.
- **A route**: encode the keys and the origin in the URL. When the chart view
  is restored and has rendered its data, `await nextTick()` and call
  `focusPoint`, falling back to `focusPlot()` when it returns `false`.
- **A `GhostDialog`**: the dialog restores focus to the originating cell or
  table button by itself, because both are elements that keep their identity
  across relayouts and data refreshes with the same keys. If the data changed
  so that the cell is gone, call `focusPoint` after `update:open(false)` and
  `nextTick()`.

`focusPoint` resolves against the data the chart has rendered: after changing
props, call it after `nextTick()`. It returns `false`, without moving focus,
when the keys are not rendered.

### Charted versus current counts {#charted-vs-current}

The activation carries the value the chart showed. Your records may have
changed since the chart was loaded: the example closes GV-1047 after charting,
so the results read "7 now · 6 when charted". Keep the charted value from the
activation and the current count from your own response; neither changes the
chart until you reload its data.

## Recipe: KPI tiles above the chart {#kpi-tiles}

The chart answers "which team" and the drill-down answers "which records". A
row of KPI tiles answers "did it change?". GhostVue has no stat tile
component. The [analytics charts note](../plans/analytics-charts.md#recommendation)
recommends composing one from shipped parts first: a themed `GhostCard`, a
heading, text, and a `GhostBadge` whose tone the app chooses. The example
above shows Week 4, the latest complete week, for each team and for both
teams together:

| Tile       | Value | Delta                                      |
| ---------- | ----- | ------------------------------------------ |
| Platform   | 6     | Not comparable: Week 3 has no data         |
| Design     | 0     | Down 3 from Week 3                         |
| Both teams | 6     | Not comparable: Week 3 is missing Platform |

```vue
<script setup lang="ts">
import '@ghostvue/themes/recipes/layout.css'
import { GhostBadge, GhostCard } from '@ghostvue/themes'
</script>

<template>
  <div data-layout="grid" data-layout-gap="sm">
    <GhostCard v-for="tile in tiles" :key="tile.key">
      <h3>{{ tile.label }}</h3>
      <p>
        <span>{{ tile.value }}</span>
        <span v-if="tile.unit">{{ ` ${tile.unit}` }}</span>
      </p>
      <p v-if="tile.delta">
        <GhostBadge :tone="tile.delta.tone">
          <span v-if="tile.delta.arrow" aria-hidden="true">{{
            tile.delta.arrow
          }}</span>
          {{ tile.delta.text }}
        </GhostBadge>
      </p>
    </GhostCard>
  </div>
</template>
```

Follow these rules when you build tiles:

- **Read the charted data.** Compute tiles from the same series you pass to
  the chart, so the tiles and the chart never disagree. In the example, both
  change only when the chart reloads.
- **Reading order is label, value, delta.** Keep that order in the DOM. Each
  tile is an `article` with a heading, so screen reader users can move from
  tile to tile by heading.
- **Write the delta in words.** State the direction and the comparison
  period, for example "Down 3 from Week 3" or "No change from Week 3". The
  badge color and the arrow only repeat the text. Hide the arrow with
  `aria-hidden="true"`.
- **Missing is not zero.** A missing current value reads "No data", never 0,
  and has no delta. A measured zero stays 0, as Design's Week 4 does. When
  the previous period is missing, the delta reads "Not comparable" and says
  what is missing. A total needs every series in both periods, so the
  example's total names the team that has no Week 3 value.
- **The app chooses the tone.** The sign does not say whether a change is
  good: more closed bugs is good, more opened bugs is bad. Decide the good
  direction for each metric, then map it to a `GhostBadge` tone (`success`,
  `warning`, or `neutral` for no change and for "Not comparable").
- **Add no Tab stops.** Tiles hold text only. `Tab` goes from the controls
  above the tiles straight to the plot.
- **Let the grid wrap.** `data-layout="grid"` from
  `@ghostvue/themes/recipes/layout.css` puts three tiles in a row and stacks
  them in one column on narrow screens. Set `--ghost-layout-min` on the grid
  to choose where they wrap. The badge does not wrap by default; the example
  sets `white-space: normal` on it so a long delta wraps inside a narrow tile.

With an empty response, the chart renders its `empty` slot and every tile
reads "No data". Check **Chart an empty response** in the example to see
this.

## Small charts {#small-charts}

<GhostExample id="line-chart/small" />

For a trend beside a number, use the same component at a smaller size. A small
chart keeps its Tab stop, arrow keys, readout and values table, so nothing is
lost with the space:

- Give `plot` a height of about 10rem, and less room to the axes and the
  readout with the lengths under [styling hooks](#styling). The readout band
  still needs one line of text.
- Set `direct-labels="never"`. With one series, the title names it, and the chart
  has no legend.
- Show the latest value as text next to the title. Readers should not have to
  read it off the line.

Keep the chart at least 12rem wide, so two point labels fit. For a line inside
a tile, a sentence or a table cell, use a [sparkline](./sparkline.md): it has no
axes and no Tab stop.

## Pointer, touch and screen readers {#pointer}

- **Hover** inspects the point nearest the pointer and, among series measured
  there, the nearest line. The guide line and readout follow; focus does not
  move.
- **Mouse and pen.** A press focuses the observation it resolves to. It also
  activates when it lands inside that value's 24×24 marker box, so a stray
  click in empty space never opens records. The grid has
  `data-press-activates` while a press would activate: use it for
  `cursor: pointer`.
- **Touch.** The plot keeps `touch-action: pan-y`, so vertical swipes scroll
  the page and a horizontal drag scrubs the inspection. A first tap focuses;
  a tap on the already focused value activates it. At 52 points on a phone,
  points are about five pixels apart, so the focused value keeps a second tap
  that lands a few pixels off.
- **Ties.** Where two series share a value, a press with neither focused
  reaches the earlier series. Focus the later one with `ArrowDown` and the
  press keeps it, or use its table button.
- **Screen readers and voice control.** A bare `click` on a cell, as screen
  readers and `element.click()` send, acts on exactly that cell. The values
  table's buttons are the exact path for assistive technology that sends a
  real pointer press instead.

### Testing note {#testing}

Playwright's `getByRole('gridcell').click()` performs a real pointer press at
the cell's center, which goes through press resolution like a mouse.
`dispatchEvent('click')` is a bare click and acts on that cell exactly.

## The readout {#readout}

The readout lists every series at the inspected point ("Week 4 · Platform 6
· Design 0"). It sits in a band above the plotting region whose height is
reserved whether or not it shows, so it never covers the plot or the pointer's
path, and showing it never moves the plot. A mouse or pen pointer can move
straight up from any point into the band and the readout stays. `Escape`
hides it until the inspected observation changes. Replace its content with the
`readout` slot; it must stay non-interactive, because the readout is
`aria-hidden` and repeats what the focused cell already says.

## The values table {#values-table}

The chart renders an exact-values `<table>`: rows are points, columns are
series, so a row reads as "every team in Week 4". Missing values say "No
data". Each activatable value is a native button named like "6, Platform,
Week 4" with `tabindex="-1"`: pointer, touch and screen reader users press it
directly, and keyboard users activate the same value from the plot. It can also be
[a link](#value-links).

By default the table sits behind a disclosure button (`valuesTable="toggle"`).
Set `default-values-table-open` to start with it open, or bind
`v-model:values-table-open` to control it. `valuesTable="visible"` always shows
it, without a button.

### Links to each value's page {#value-links}

When every value leads to a page, give the table links instead of buttons. People can
then open two values in new tabs, copy an address and see where a press goes.
`getValueHref` gets what `activatable` gets and returns the address:

<GhostExample id="line-chart/value-links" />

```vue
<script setup lang="ts">
const weekHref = (seriesKey: string, pointKey: string) =>
  `/findings?team=${seriesKey}&week=${pointKey}`
</script>

<template>
  <GhostLineChart
    label="Findings closed by week"
    :points="points"
    :series="series"
    activatable
    default-values-table-open
    :get-value-href="({ series, point }) => weekHref(series.key, point.key)"
    @activate="
      ({ seriesKey, pointKey }) => router.push(weekHref(seriesKey, pointKey))
    "
  />
</template>
```

- **Go to the same address in `activate`.** The plot has no links: Enter and a press
  there still emit `activate`. A link in the table emits nothing, so one press never
  navigates twice.
- **Only values that are `activatable` get a link.** For `undefined` or an empty string
  the value keeps its button, which emits `activate`.
- **With a router,** set `resolveLink` on [`GhostConfigProvider`](./config-provider.md).
  The table then renders the router's link.
- **Each link is a Tab stop** while the table is open, so that a keyboard can open a
  new tab too. For a chart with very many values, such as a year of days, keep the
  buttons: Enter in the plot opens the same values.
- **To work before the scripts have loaded,** the table has to be in the server's
  markup: use `default-values-table-open` or `values-table="visible"`.
- **The address is used as given.** Check an address that comes from user data, because
  `javascript:` addresses run code.

A link has the same `data-part="table-button"` and the same name as the button. The
theme recipes style both. If your own CSS sets a minimum size there, add
`display: inline-flex`, because a size has no effect on an inline link. The same option
exists in the bar, combo and scatter charts.

### When the page has its own table {#page-table}

A report often shows a chart above its own table of the same numbers, with sorting
and more columns. `values-table="none"` leaves out the chart's table and its button.

<GhostExample id="line-chart/page-table" />

```vue
<template>
  <p>All values are in the table below.</p>
  <GhostLineChart
    label="Findings by week"
    :points="points"
    :series="series"
    values-table="none"
  />
  <FindingsTable :weeks="weeks" />
</template>
```

The arrow keys, the cells and the summary stay. The table is what some readers use
instead of the plot, so leave it out only when all of this is true:

- **The page shows every value of the chart as text**, close to the chart and without
  a press. A table behind a button, on another tab or on a later page of results does
  not count.
- **Text beside the chart says where**, for example "All values are in the table below".
- **If values can be opened, the page's table can open them too.** Points that are less
  than 24px apart have no touch target of their own size in the plot, so on touch the
  table is the way to open them.
- **The page's table names the limits** that `referenceLines`, `referenceBands` and
  `referencePoints` draw. The chart's own table does that in its caption.

The chart cannot check any of this, so it does not warn. Do not hide the button with
CSS instead: the next person who reads the code cannot tell that the page has to give
the values itself. The same option and the same rules apply to the bar, combo and
scatter charts.

## Non-color cues and theming series {#series-cues}

Each series has a marker shape (circle, square, triangle, diamond, cross,
ring) and a dash pattern (solid, dashed, dotted, dash-dot), assigned by index
and cycling independently unless the series sets `marker` or `dash`. The
legend is rendered with two or more series, hidden ones included, or when
`interactiveLegend` is set. One series has no legend: its name is in the summary,
the readout and the table, so put it in the chart's title. When the plot is at least
`narrowBelow` wide (`480` pixels by default), labels sit at the end of each line.

Lines and markers are drawn with `currentColor`, so an unstyled chart is
legible. Color series by `data-series-index`, which is on the series group,
its legend item, readout row and direct label, and keep marker and dash as
the redundant cue:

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
```

The themes define four series colors, `chart.series.0` to `chart.series.3`.
They are the same in every built-in palette and change only with the color mode. Each
has at least 4.5:1 contrast against `surface.bg`, so a label colored like its
line stays readable, and at least 3:1 against the next series, counting from
the fourth back to the first. A fifth series reuses the first color. Its
marker differs, so keep the marker shape and dash pattern.

To use your app's own colors, set `--ghost-chart-series-0` to
`--ghost-chart-series-3` on the chart or any element around it, and keep the
same minimums. A theme made with `defineTheme` can
[set them for every chart](../themes/define-theme.md#override-tokens). See [chart colors](../architecture/tokens.md#chart-colors) for
the tokens to use for grid lines, labels and status.

In forced colors (such as a Windows contrast theme), the browser does not
replace colors set on the chart's SVG parts. The palettes map their own tokens
to system colors there, but a color your app sets, a fixed fallback on an
unthemed page or a muted `fill` on the axis text stays as it is on the forced
background and can lose its contrast. If you color these parts, set them to
the forced text color too; marker shape and dash then tell the series apart.
The examples do this:

```css
@media (forced-colors: active) {
  .my-chart [data-series-index] {
    color: CanvasText;
  }
  .my-chart [data-part='tick'],
  .my-chart [data-part='axis-title'] {
    fill: CanvasText;
  }
}
```

### Label outlines {#label-outlines}

The labels of reference lines, bands and marked points are drawn over the series
with an outline. Set its color to the surface behind the chart when that is not the
color of the page, for example in a raised card, also with the theme recipe:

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

Here `.my-chart` is an element around the chart. On a gradient or an image,
`stroke: none` removes the outline.

## Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` can skip writing chart CSS. Import the line chart
recipe once, next to the theme, and put the chart inside a theme scope:
`.ghost-theme` on the app, or a `.ghost-themed-scope` wrapper as here.

<GhostExample id="line-chart/themed" />

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/line-chart.css'
```

The recipe is opt-in: neither `default.css` nor any import from
`@ghostvue/themes` loads it. Your own CSS always wins over it, so an app that copied
the CSS of an example can add the import and keep its look.

In 0.9.0 and earlier, import it after
`@ghostvue/themes/default.css`. Later versions take [any order](../themes/default.md#opt-in-recipe-order).

- **Colors.** Series 1 to 4 take the [chart colors](../architecture/tokens.md#chart-colors)
  of the palette, and a fifth series starts again. Set `--ghost-chart-series-0` to
  `--ghost-chart-series-3` on the chart to use your own. Direct labels
  and the readout use the series color for text, so yours need 4.5:1 contrast against the
  surface.
- **Height.** The plot is `20rem` high, and `16rem` in the narrow layout. Set
  `--ghost-line-chart-plot-height` on the chart or any ancestor to change it.
- **Print.** The button that shows the table is left out. Open the table with
  `values-table="visible"` when a printed page needs the numbers.

```css
.my-chart {
  --ghost-line-chart-plot-height: 14rem;
  --ghost-chart-series-0: var(--ghost-text-primary);
}
```

## Long value labels {#long-value-labels}

The value axis makes room for its longest label, so `3,000,000` stays inside the chart. It
takes at most half of the width that axis titles and direct labels leave. For longer
values, or for a wider plot on a phone, use a short format:

```ts
const compact = new Intl.NumberFormat('en-US', { notation: 'compact' })
const formatValue = (value: number) => compact.format(value) // 3M
```

`formatValue` also writes the readout, the table and what screen readers hear. It gets
the observation as its second argument for a value, and nothing for a tick, so ticks can
be shorter than values.

Set `--ghost-line-chart-y-axis-width` for a size of your own. It is used as written, also
when the labels need more.

## Height and printing {#height-and-printing}

Give the plot a height of at least `10rem`, or `12rem` with axis titles. The axis labels
and the readout take a fixed part of it, so in a lower plot the values run together.

On paper the plot is at most as large as on the screen, so a page printed from a phone
has a small chart with clear labels. For a larger one, add a chart that only paper shows.
The page never measures it, so it is printed at its `initial-size`. Choose a width that fits the sheet, and the height that your CSS gives the plot. It keeps the default sizes: `--ghost-line-chart-*` lengths for the axes and larger text do not apply, so give long values a short format:

```vue
<template>
  <GhostLineChart class="on-screen" label="Requests" :points :series />
  <GhostLineChart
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

`data-part` values: `root`, `legend`, `legend-item`, `legend-sample`,
`summary`, `plot`, `drawing`, `axis-x`, `axis-y`, `axis-title`, `tick`,
`gridline`, `baseline`, `reference-band`, `reference-band-label`, `area`,
`reference-line`, `reference-label`, `reference-point`,
`reference-point-label`, `series`, `line`, `marker`, `guide`, `direct-label`,
`grid`, `row`, `cell`, `readout-band`, `readout`, `readout-heading`,
`readout-row`, `status`, `table-toggle`, `table`, `caption-reference-lines`,
`caption-reference-bands`, `caption-reference-points`, `table-button`,
`all-hidden` and `empty`. The reference parts of the drawing carry `data-reference-index`, the
entry's position in its own list after dropped entries.

State attributes: `data-layout="wide|narrow"` and `data-dir` on the root;
`data-hidden` on legend items; `data-dimmed` on `series`, `area` and
`direct-label`;
`data-missing`, `data-activatable`, `data-opened`, `data-inspected` and
`data-focus-visible` on cells; `data-activatable`, `data-isolated` and
`data-clipped` on markers; `data-press-activates` on the grid; `data-side` on
the readout; `data-open` on the table toggle; `data-opened` on table buttons.

The focused cell's own box is the focus indicator: style
`[data-part='cell'][data-focus-visible]` as a ring around the marker (or a
column band for a missing value) with at least 3:1 contrast. Forced colors
removes box-shadows and replaces backgrounds, so if the ring is a box-shadow,
draw it as an outline under `@media (forced-colors: active)`; the examples use
a `Highlight` outline. The same applies to a box-shadow ring on
`[data-part='cell'][data-opened]`; the examples draw a `CanvasText` outline
there, which the focus outline replaces while the opened cell has focus.
Give `plot` a height in CSS; the chart measures it. The examples carry a
complete stylesheet to copy.

The chart reads these lengths from the root once per measurement, in `px` or
`rem`: `--ghost-line-chart-y-axis-width` (40px, or what [long labels](#long-value-labels) need),
`--ghost-line-chart-x-axis-height` (28px),
`--ghost-line-chart-direct-label-width` (96px),
`--ghost-line-chart-tick-spacing` (56px) and
`--ghost-line-chart-readout-band-height` (40px; raise it when more series must
fit in the readout). The readout sets `--ghost-line-chart-readout-x`, the guide
line's position as a percentage of the plot width.

The defaults fit 12-pixel labels and grow with the tick labels' font size, so
labels keep their room when a reader enlarges text. A length you set is used as
written: set it in `rem` to make it grow too. Give axis titles and direct labels
the same font size as the ticks.

The labels below the plot are centered on their points. When the first or last one
is long, the points move inwards so that it stays inside the chart.

<!-- @generated docs-api:styling/ghost-line-chart begin -->

<!-- Source: styling in packages/vue/manifests/ghost-line-chart.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component        | Hook                                                                      | Description                                                                                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostLineChart` | `data-part="root"`                                                        | Outer element. Native attributes, class and style land here. Carries data-layout and data-dir.                                                                                                                                            |
| `GhostLineChart` | `data-part="legend"`                                                      | The series legend, named by messages.legendLabel: a &lt;ul&gt;, or a role="toolbar" with interactiveLegend. Rendered with two or more series, hidden ones included, or with interactiveLegend.                                            |
| `GhostLineChart` | `data-part="legend-item"`                                                 | One legend entry: a decorative sample and the series label. With interactiveLegend a &lt;button aria-pressed&gt;, pressed while the series is shown.                                                                                      |
| `GhostLineChart` | `data-part="legend-sample"`                                               | aria-hidden SVG sample of the series marker and dash pattern.                                                                                                                                                                             |
| `GhostLineChart` | `data-part="summary"`                                                     | Visually hidden summary before the grid, referenced by the grid's aria-describedby.                                                                                                                                                       |
| `GhostLineChart` | `data-part="plot"`                                                        | Plot frame holding the drawing, the readout band and the grid layer. Give it a height in CSS (for example aspect-ratio with a minimum height); the chart measures it.                                                                     |
| `GhostLineChart` | `data-part="drawing"`                                                     | The decorative, aria-hidden &lt;svg&gt;. Lines and markers use currentColor.                                                                                                                                                              |
| `GhostLineChart` | `data-part="axis-x"`                                                      | Group of x ticks and the x-axis title.                                                                                                                                                                                                    |
| `GhostLineChart` | `data-part="axis-y"`                                                      | Group of y ticks, grid lines and the y-axis title.                                                                                                                                                                                        |
| `GhostLineChart` | `data-part="axis-title"`                                                  | xLabel or yLabel text inside its axis group.                                                                                                                                                                                              |
| `GhostLineChart` | `data-part="tick"`                                                        | One tick label. Y ticks use formatValue; x ticks use point labels, thinned to the tick spacing.                                                                                                                                           |
| `GhostLineChart` | `data-part="gridline"`                                                    | Horizontal line at a y tick.                                                                                                                                                                                                              |
| `GhostLineChart` | `data-part="baseline"`                                                    | Horizontal line at zero, or at the domain bottom when zero is outside a fixed yDomain.                                                                                                                                                    |
| `GhostLineChart` | `data-part="reference-line"`                                              | Horizontal dashed line at a referenceLines value, behind the series. Carries data-reference-index. Not drawn when the value is outside a fixed yDomain.                                                                                   |
| `GhostLineChart` | `data-part="reference-label"`                                             | The reference line's label, at the start side of the plot next to its line. Drawn over the series with an outline: set stroke to the surface behind the chart, Canvas by default. Rendered in every layout. Carries data-reference-index. |
| `GhostLineChart` | `data-part="reference-band"`                                              | Group of one referenceBands entry: a faint fill and a line at each end. A fixed yDomain cuts it to the part inside. Carries data-reference-index.                                                                                         |
| `GhostLineChart` | `data-part="reference-band-label"`                                        | The band's label, placed and outlined as the label of a reference line at the band's upper end. Carries data-reference-index.                                                                                                             |
| `GhostLineChart` | `data-part="reference-point"`                                             | Vertical dotted line at a referencePoints entry, behind the series. Carries data-reference-index.                                                                                                                                         |
| `GhostLineChart` | `data-part="reference-point-label"`                                       | The marked point's label, at the top of the plot beside its line, outlined as the label of a reference line. Carries data-reference-index.                                                                                                |
| `GhostLineChart` | `data-part="area"`                                                        | Fill between one line run and zero, before every series. Rendered only with area, and not when a fixed yDomain leaves zero out. Carries data-series-index.                                                                                |
| `GhostLineChart` | `data-part="series"`                                                      | Group of one series' line runs and markers.                                                                                                                                                                                               |
| `GhostLineChart` | `data-part="line"`                                                        | One run of consecutive measured values. A missing observation ends a run, so gaps are visible.                                                                                                                                            |
| `GhostLineChart` | `data-part="marker"`                                                      | Marker on a measured value, in the series' marker shape.                                                                                                                                                                                  |
| `GhostLineChart` | `data-part="guide"`                                                       | Vertical line at the inspected point.                                                                                                                                                                                                     |
| `GhostLineChart` | `data-part="direct-label"`                                                | Series label after its last measured value, when direct labels are shown.                                                                                                                                                                 |
| `GhostLineChart` | `data-part="grid"`                                                        | The role="grid" layer over the plotting region. Receives every pointer, click and key event; touch-action is pan-y.                                                                                                                       |
| `GhostLineChart` | `data-part="row"`                                                         | One series (role="row").                                                                                                                                                                                                                  |
| `GhostLineChart` | `data-part="cell"`                                                        | One observation (role="gridcell"): a 24×24 box on a measured marker, or a full-height column band for a missing one. The roving focus target and its own focus indicator.                                                                 |
| `GhostLineChart` | `data-part="readout-band"`                                                | Band above the plotting region that holds the readout. Its height is reserved whether or not the readout shows, and a mouse or pen pointer inside it keeps the inspection.                                                                |
| `GhostLineChart` | `data-part="readout"`                                                     | aria-hidden readout listing every series at the inspected point. Holds the readout slot.                                                                                                                                                  |
| `GhostLineChart` | `data-part="readout-heading"`                                             | Default readout heading: the point label.                                                                                                                                                                                                 |
| `GhostLineChart` | `data-part="readout-row"`                                                 | Default readout row: a series label and its value or "No data".                                                                                                                                                                           |
| `GhostLineChart` | `data-part="status"`                                                      | Visually hidden role="status" element that carries announcements.                                                                                                                                                                         |
| `GhostLineChart` | `data-part="table-toggle"`                                                | Native disclosure button for the values table in toggle mode.                                                                                                                                                                             |
| `GhostLineChart` | `data-part="table"`                                                       | The exact-values &lt;table&gt;: rows are points, columns are series.                                                                                                                                                                      |
| `GhostLineChart` | `data-part="caption-reference-lines"`                                     | Reference line text (messages.referenceLineSummary) after the table caption. Rendered only with reference lines.                                                                                                                          |
| `GhostLineChart` | `data-part="caption-reference-bands"`                                     | Reference band text (messages.referenceBandSummary) after the table caption. Rendered only with reference bands.                                                                                                                          |
| `GhostLineChart` | `data-part="caption-reference-points"`                                    | Marked point text (messages.referencePointSummary) after the table caption. Rendered only with marked points.                                                                                                                             |
| `GhostLineChart` | `data-part="table-button"`                                                | Native button (tabindex="-1") on an activatable value in the table. With an address from getValueHref it is a link instead, and a Tab stop. Name: the value, then visually hidden messages.tableButtonContext.                            |
| `GhostLineChart` | `data-part="all-hidden"`                                                  | Focusable (tabindex="-1") text in place of the plot and the table while every series is hidden. Holds messages.allHidden.                                                                                                                 |
| `GhostLineChart` | `data-part="empty"`                                                       | Focusable (tabindex="-1") empty state when points or series are empty. Holds the empty slot.                                                                                                                                              |
| `GhostLineChart` | `data-layout`: `wide`, `narrow`                                           | On root: wide, or narrow when the plot is narrower than narrowBelow.                                                                                                                                                                      |
| `GhostLineChart` | `data-dir`: `ltr`, `rtl`                                                  | On root: ltr or rtl, the plot and arrow direction.                                                                                                                                                                                        |
| `GhostLineChart` | `data-series-index`: `0`, `1`, `2`                                        | On series, area, legend-item, readout-row, direct-label and row: 0-based position in the full series list, also while others are hidden, for coloring series. Any index; the first three are listed.                                      |
| `GhostLineChart` | `data-hidden` (presence)                                                  | On legend-item: the series is hidden. Show it by more than a color.                                                                                                                                                                       |
| `GhostLineChart` | `data-dimmed` (presence)                                                  | On series, area and direct-label: a legend button of another shown series has the pointer or visible focus. Fade it.                                                                                                                      |
| `GhostLineChart` | `data-marker`: `circle`, `square`, `triangle`, `diamond`, `cross`, `ring` | On series, legend-item, readout-row and direct-label: the series marker shape.                                                                                                                                                            |
| `GhostLineChart` | `data-dash`: `solid`, `dashed`, `dotted`, `dash-dot`                      | On series, legend-item, readout-row and direct-label: the series dash pattern.                                                                                                                                                            |
| `GhostLineChart` | `data-reference-index`: `0`, `1`, `2`                                     | On the reference parts of the drawing: 0-based position in referenceLines, referenceBands or referencePoints after dropped entries. Any index; the first three are listed.                                                                |
| `GhostLineChart` | `data-missing` (presence)                                                 | On cell: the observation has no value.                                                                                                                                                                                                    |
| `GhostLineChart` | `data-activatable` (presence)                                             | On cell and marker: the value can be activated.                                                                                                                                                                                           |
| `GhostLineChart` | `data-opened` (presence)                                                  | On cell and table-button: the observation is openedPoint (also aria-current="true").                                                                                                                                                      |
| `GhostLineChart` | `data-inspected` (presence)                                               | On cell: the observation shown in the readout.                                                                                                                                                                                            |
| `GhostLineChart` | `data-focus-visible` (presence)                                           | On cell: focused and the browser reports :focus-visible.                                                                                                                                                                                  |
| `GhostLineChart` | `data-isolated` (presence)                                                | On marker: a measured value between gaps, drawn without a segment.                                                                                                                                                                        |
| `GhostLineChart` | `data-clipped` (presence)                                                 | On marker: the value is outside a fixed yDomain and is drawn at the plot edge.                                                                                                                                                            |
| `GhostLineChart` | `data-press-activates` (presence)                                         | On grid: a mouse press at the pointer would activate the inspected value. Use it for cursor: pointer.                                                                                                                                     |
| `GhostLineChart` | `data-side`: `start`, `end`                                               | On readout: start or end, the half of the plot the guide line is in.                                                                                                                                                                      |
| `GhostLineChart` | `data-open` (presence)                                                    | On table-toggle: the table is open.                                                                                                                                                                                                       |
| `GhostLineChart` | `data-ghost-line-chart` (presence)                                        | Present on the root. The recipe starts at it.                                                                                                                                                                                             |
| `GhostLineChart` | `--ghost-line-chart-y-axis-width`                                         | Read by the chart: width reserved for y ticks. Without it, as wide as the longest label needs: at least 40px, at most half of the width.                                                                                                  |
| `GhostLineChart` | `--ghost-line-chart-x-axis-height`                                        | Read by the chart: height reserved for x ticks. Default 28px.                                                                                                                                                                             |
| `GhostLineChart` | `--ghost-line-chart-direct-label-width`                                   | Read by the chart: width reserved for direct labels when they show. Default 96px.                                                                                                                                                         |
| `GhostLineChart` | `--ghost-line-chart-tick-spacing`                                         | Read by the chart: minimum distance between x tick labels. Default 56px.                                                                                                                                                                  |
| `GhostLineChart` | `--ghost-line-chart-readout-band-height`                                  | Read by the chart: height of the readout band above the plotting region. Default 40px; raise it for more series.                                                                                                                          |
| `GhostLineChart` | `--ghost-line-chart-readout-x`                                            | Set on the readout: the guide line position as a percentage of the plot width.                                                                                                                                                            |
| `GhostLineChart` | `--ghost-line-chart-plot-height`                                          | Set by your stylesheet, for the recipes/line-chart.css recipe: the height of the plot.                                                                                                                                                    |

The components on this page also set `[aria-readonly]`, `[aria-current]`, `[aria-expanded]`, `[aria-pressed]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-line-chart end -->

## RTL and server rendering {#rtl-ssr}

With `dir="rtl"` the plot mirrors: the first point and the y axis are at the
right, direct labels sit to the left of the line ends, and the arrows swap.
The legend and the table follow the document direction. Without `dir`, the
chart reads the root's computed direction after mount and follows later changes
of a `dir` attribute above it.

Server rendering lays out at `initialSize` (`640 × 320` by default) with the
default geometry, and the first client render matches it, so markup hydrates
without mismatches. After mount a `ResizeObserver` measures the plot and the
measured layout replaces the initial one in the next frame; until then the
server layout scales into the real box. Server markup is LTR unless you pass
`dir` or a [config provider](./config-provider.md) sets it, and default text
uses `locale` (`'en-US'`), never the runtime default.

To draw the same chart without Vue, for example into an email, use
[`@ghostvue/core/chart`](../tooling/core.md#chart).

## Performance {#performance}

The chart supports up to 8 series × 260 points. Layout work is linear in
series × points and runs once per data or size change, never per frame or per
key press. It adds one `ResizeObserver` and delegated listeners on the grid.

This is what 8 series cost at half the supported size, at it and at double, with the
CPU slowed down 4 times (median of 12 runs):

| Points | Elements | First render | One arrow key |
| ------ | -------- | ------------ | ------------- |
| 130    | 2,199    | 310 ms       | 21 ms         |
| 260    | 4,280    | 569 ms       | 33 ms         |
| 520    | 8,441    | 1,123 ms     | 63 ms         |

Above 8 × 260 values the chart still draws and lists every one of them, and warns once
in development (`GHOST256`). It never drops or averages values itself, because only
your app knows whether a sum, a mean or a maximum is right. Pass weekly or monthly
values instead of daily ones, or a part of the period.

`pnpm bench:line-chart` measures these sizes, and the two-series, 52-week fixture in a
960-pixel container in Playwright Chromium with 4× CPU throttling (100 runs
after 5 warm-up runs). Local results on a 4 vCPU cloud container, Chromium
158:

| Measurement               | Median       | p95        | Budget                        |
| ------------------------- | ------------ | ---------- | ----------------------------- |
| Render                    | 27.6 ms      | 45.6 ms    | 35 / 55 ms                    |
| Render to measured layout | 38.0 ms      | 51.1 ms    | 65 / 100 ms                   |
| Resize relayout           | 14.2 ms      | 18.3 ms    | 20 / 32 ms                    |
| Keyboard handler          | 2.7 ms       | 6.4 ms     | 8 / 12 ms                     |
| Keyboard frames           | p95 1        | max 1      | p95 2, max 3                  |
| DOM elements              | 258 (closed) | 680 (open) | 600 / 1,400                   |
| Bundle (gzip)             | 12,378 bytes | —          | review threshold 10,000 bytes |

The budgets are provisional until the script is re-run on the reference
runner (GitHub-hosted `ubuntu-latest`), as the specification describes. CI
enforces the element counts and the `@ghostvue/vue:GhostLineChart` bundle
budget in `pnpm size`.

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider,
and so does the direction until the chart mounts.

<!-- @generated docs-api:vue/ghost-line-chart begin -->

<!-- Source: packages/vue/manifests/ghost-line-chart.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                     | Type                                                                                       | Default                         | Description                                                                                                                                                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activatable`            | `((observation: LineChartMeasuredObservation<TSeries, TPoint>) => boolean) \| boolean`     | `false`                         | Which measured values can be activated. Missing observations never are. Called during render: keep it synchronous and side-effect free.                                                                                                                                                |
| `area`                   | `boolean`                                                                                  | `false`                         | Fills between each line and zero. Areas of several series overlap; they do not add up. Not drawn when a fixed `yDomain` leaves zero out.                                                                                                                                               |
| `curve`                  | `'linear' \| 'step'`                                                                       | `"linear"`                      | How a line goes from one measured point to the next. `step` holds each value until the next point and then jumps, as a price or a quota does.                                                                                                                                          |
| `defaultHiddenSeries`    | `readonly string[]`                                                                        | `"[]"`                          | Hidden series to start with when `hiddenSeries` is not bound.                                                                                                                                                                                                                          |
| `defaultValuesTableOpen` | `boolean`                                                                                  | `false`                         | Whether the values table starts open when `valuesTableOpen` is not bound. Read once, and only in `toggle` mode.                                                                                                                                                                        |
| `dir`                    | `LineChartDirection` `'ltr' \| 'rtl'`                                                      | —                               | Plot and arrow direction. When omitted, read from the root's computed `direction` in the browser; server markup is LTR.                                                                                                                                                                |
| `directLabels`           | `'always' \| 'auto' \| 'never'`                                                            | `"auto"`                        | `auto` draws series labels at the line ends when the plot is at least `narrowBelow` wide.                                                                                                                                                                                              |
| `formatValue`            | `((value: number, observation?: LineChartMeasuredObservation<TSeries, TPoint>) => string)` | —                               | Text for cells, readout, table and y ticks. `observation` is `undefined` for ticks. Defaults to `Intl.NumberFormat(locale)`.                                                                                                                                                           |
| `getValueHref`           | `((observation: LineChartMeasuredObservation<TSeries, TPoint>) => string \| undefined)`    | —                               | The address of a value. In the values table it is then a link, with the name of its button. Called for activatable values only, while the table is rendered; `undefined` or an empty string keeps the button. A link emits no `activate`, and is a Tab stop. The plot does not change. |
| `hiddenSeries`           | `readonly string[]`                                                                        | —                               | Keys of the series that are not shown (`v-model:hiddenSeries`). A hidden series leaves everything but the legend. Unknown keys are kept and ignored.                                                                                                                                   |
| `initialSize`            | `LineChartSize`                                                                            | `"{ width: 640, height: 320 }"` | Layout size for server rendering and the first client render, before the plot is measured.                                                                                                                                                                                             |
| `interactiveLegend`      | `boolean`                                                                                  | `false`                         | Turns the legend into a toolbar with a toggle button for each series.                                                                                                                                                                                                                  |
| `label`                  | `string`                                                                                   | Required                        | Accessible name of the grid and the base of the table caption. Use the visible chart title.                                                                                                                                                                                            |
| `linkedPoint`            | `string`                                                                                   | —                               | The point inspected in another chart. Shows its guide and readout here, and moves no focus. Set it from the other chart's `inspect`.                                                                                                                                                   |
| `locale`                 | `string`                                                                                   | —                               | Locale of the default formatter. A fixed default keeps server and client text equal. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                                                                                                          |
| `messages`               | `Partial<LineChartMessages>`                                                               | —                               | Overrides for labels and announcements, merged over the English defaults.                                                                                                                                                                                                              |
| `narrowBelow`            | `number`                                                                                   | `480`                           | CSS pixels. Below this plot width the root has `data-layout="narrow"` and `auto` hides direct labels.                                                                                                                                                                                  |
| `openedPoint`            | `LineChartPointRef`                                                                        | —                               | The observation whose records the application is showing. Marks its cell and table button with `aria-current="true"` and `data-opened`. Unknown refs are ignored.                                                                                                                      |
| `pointPosition`          | `((point: TPoint) => number)`                                                              | —                               | Where a point sits on the x axis, for points at irregular dates: `(point) => point.date.getTime()`. Any unit works. The numbers must be finite and grow from each point to the next; otherwise the points are evenly spaced, as they are without it. Ticks stay the points' labels.    |
| `points`                 | `readonly TPoint[]`                                                                        | Required                        | Ordered x positions shared by every series.                                                                                                                                                                                                                                            |
| `referenceBands`         | `readonly LineChartReferenceBand[]`                                                        | `"[]"`                          | Horizontal bands between two y values, such as a normal range. Drawn behind the reference lines and named in the same places. A fixed `yDomain` cuts a band to the part inside it.                                                                                                     |
| `referenceLines`         | `readonly LineChartReferenceLine[]`                                                        | `"[]"`                          | Horizontal lines at y values, such as a limit, in array order. Drawn behind the series and named in the summary and the table caption only; they are not data. A line outside a fixed `yDomain` is not drawn.                                                                          |
| `referencePoints`        | `readonly LineChartReferencePoint[]`                                                       | `"[]"`                          | Vertical lines at points, such as an incident, by point key. Drawn behind the series and named in the summary and the table caption only.                                                                                                                                              |
| `series`                 | `readonly TSeries[]`                                                                       | Required                        | App-owned series. Order is legend, Up/Down, readout and table column order.                                                                                                                                                                                                            |
| `valuesTable`            | `'none' \| 'toggle' \| 'visible'`                                                          | `"toggle"`                      | `toggle` renders a disclosure button for the values table; `visible` always renders the table and no button.                                                                                                                                                                           |
| `valuesTableOpen`        | `boolean`                                                                                  | —                               | Open state of the values table in `toggle` mode (`v-model:valuesTableOpen`). Omit for uncontrolled, starting closed. Ignored in `visible` mode.                                                                                                                                        |
| `xLabel`                 | `string`                                                                                   | —                               | Visible x-axis title and the table's first column header (`messages.pointColumn` when unset).                                                                                                                                                                                          |
| `yDomain`                | `readonly [number, number]`                                                                | —                               | Fixed y range. Automatic when omitted: from `min(0, smallest value)` to a rounded top tick above the largest value, so zero is always on the scale.                                                                                                                                    |
| `yLabel`                 | `string`                                                                                   | —                               | Visible y-axis title. Not part of cell names; put units in `formatValue`.                                                                                                                                                                                                              |

| Event      | Payload                                | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activate` | `LineChartActivation<TSeries, TPoint>` | Once per activation of a measured, activatable observation: Enter on a plot cell, a mouse or pen press inside its 24×24 marker box, a touch tap on the already focused value, a bare click on a cell (screen reader, voice control, element.click()), or a table button. A link in the table (getValueHref) emits nothing. Emitted after focus is on the activated cell or button. Never emitted for a missing or non-activatable observation; those announce messages.noDataToOpen or messages.notOpenable. Repeated activations emit again. |
| `inspect`  | `LineChartPointRef \| undefined`       | The user pointed at or moved focus to another observation in this chart, or stopped (undefined). When the pointer leaves a plot that has focus, that is the focused observation. Never emitted for linkedPoint, and not when a point that a newer link replaced loses focus or the pointer. Set another chart's linkedPoint from it, in the handler itself.                                                                                                                                                                                   |

| Slot      | Slot props                                                                                  | Description                                                                          |
| --------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `empty`   | —                                                                                           | Replaces the empty-state content (`messages.empty` by default).                      |
| `readout` | `activeSeriesKey: string`, `point: TPoint`, `rows: readonly LineChartReadoutRow<TSeries>[]` | Replaces the readout content. Must be non-interactive; the readout is `aria-hidden`. |

<!-- @generated docs-api:vue/ghost-line-chart end -->

### Template ref {#template-ref}

- `focusPoint(ref, { origin })` focuses an observation's plot cell, or its
  table button with `origin: 'table'` while the table is open, and makes it
  the plot's Tab stop. Missing observations can be focused. Returns `false`
  when the keys are not rendered.
- `focusPlot()` focuses the plot's current Tab stop, or returns `false` when
  nothing is charted.

## Not in this release {#not-yet}

Date ticks that the chart computes itself, selecting a range by dragging in the
plot (a [slider](#zoom) picks a period instead), downsampling, smooth curves, stacked areas, live value announcements, dual or
logarithmic axes, thresholds that recolor or flag values, and a themed
`GhostLineChart` in `@ghostvue/themes`. See the specification's non-goals. For bars, use
[GhostBarChart](./bar-chart.md).
