# GhostHeatmap

`GhostHeatmap` shows a number for each pair of two things, such as a weekday and an hour,
as a table of shaded cells. The shade shows the pattern, and the exact number is in the
cell.

Import it from `@ghostvue/vue`. The full contract is the
[GhostHeatmap specification](/specs/heatmap). The component is `beta`.

<GhostExample id="heatmap/weekdays-by-hours" />

```vue
<GhostHeatmap
  label="Requests by weekday and hour"
  :points="[{ key: '9', label: '09:00' }]"
  :series="[
    { key: 'mon', label: 'Monday', values: [{ pointKey: '9', value: 251 }] },
  ]"
  series-label="Weekday"
/>
```

Write the finding in a sentence next to the heatmap, as above. It reads every number to a
screen reader, but it does not say what the pattern means.

## When a table is enough {#which-component}

A heatmap is worth it when the pattern over many numbers matters more than each of them.

| To show                                                  | Use                                     |
| -------------------------------------------------------- | --------------------------------------- |
| A pattern over two things with many values each          | `GhostHeatmap`                          |
| A few rows and columns that a reader compares one by one | A table with numbers aligned at the end |
| States, such as passed and failed                        | A table with [badges](./badge.md)       |
| One number over time                                     | [`GhostLineChart`](./line-chart.md)     |
| Numbers that people edit                                 | [`GhostDataGrid`](./data-grid.md)       |

A shade says "more", not "good" or "bad". It also has no middle: it cannot show what is
below and above a plan.

## Points and series {#data}

The data has the shape of the other charts: `points` are the columns and `series` the rows,
each with a unique `key` and a `label`. A series has `values`, each with a `pointKey` and a
finite `value`. One dataset can be shown as lines, bars or a heatmap.

Leave out a value that nobody measured. Its cell then says "No data", with a dash and a
dashed border, and has no shade. A 0 is a number and has the shade of its level.

Development builds warn about what the heatmap cannot use:

- A repeated `key` ([GHOST250](../warnings.md#ghost250)) or a second value for the same
  point ([GHOST251](../warnings.md#ghost251)). The first one stays.
- A value that is not finite or names no point ([GHOST252](../warnings.md#ghost252)). It
  counts as missing.
- More than 2,000 cells ([GHOST255](../warnings.md#ghost255)). A year of days is 371. Every
  cell is an element that the keyboard and a screen reader can reach.

Without points or series, the heatmap shows the `empty` slot, or "No data to chart".

## Levels {#levels}

The heatmap divides the range from the smallest to the largest number into two to five
equal levels with round ends, and the legend says what each one stands for. More shades
could not be told apart. A number on an end belongs to the higher level: 100 is in "100 to
under 200".

- `value-domain` fixes the range, so that two heatmaps can be compared:
  `:value-domain="[0, 400]"`. A number outside gets the first or last level, and the legend
  then says "Under 100" or "300 or more". A range that is not two finite numbers in order is
  ignored ([GHOST253](../warnings.md#ghost253)).
- `thresholds` starts a new level at each of one to four rising numbers. Use it when the
  numbers have limits of their own. It wins over `value-domain`. A list that cannot be used
  is ignored ([GHOST254](../warnings.md#ghost254)).

<GhostExample id="heatmap/own-levels" />

## Open what is behind a number {#drill-down}

With `activatable`, Enter or a click emits `activate` with the records and the value. Pass
the open one back as `opened-point`, as the example above does. `activatable` can also be a
function that decides for each value.

On a touch screen the first tap only selects a cell and the second one opens it, so a
reader with hidden numbers sees the number first. If closing your view does not return
focus by itself, call `focusPoint(activation)` on the template ref.

## Small cells {#small-cells}

When there is no room for numbers, turn them off with `:show-values="false"`. A line above
the grid then shows the cell that the pointer is on or that has focus:

<GhostExample id="heatmap/year-of-days" />

- The `readout` slot replaces its text. It gets the records, the `text` and the `level`.
- Leave no gap between `[data-part='readout-band']` and the table. The line stays while the
  pointer is on it, but a pointer that comes from a lower row crosses other cells on its way
  up. Someone who enlarges the screen can focus the cell first, which holds it.
- In forced colors there are no shades, so only the line, the names and the borders are
  left. Turn the numbers on there when the cells have room for them:

```ts
const forced = matchMedia('(forced-colors: active)').matches
```

## Text {#text}

`format-value` writes the numbers in cells, names and the legend. It gets the value's
records too, but not for the legend. `locale` sets the default format, and `messages`
changes the words. The year above changes `cellName`, so that a cell says its date:

```vue
<GhostHeatmap
  label="Deployments on each day of 2024"
  :points="weeks"
  :series="weekdays"
  :show-values="false"
  :messages="{ cellName: (cell, text) => `${dateOf(cell)}: ${text}` }"
/>
```

## Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` don't need the CSS below. Import the recipe once, next to
the theme, and put the chart inside a theme scope: `.ghost-theme` on the app, or a
`.ghost-themed-scope` wrapper as in the examples on this page.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/heatmap.css'
```

The recipe is opt-in: neither `default.css` nor any import from `@ghostvue/themes` loads it.
Your own CSS always wins over it.

- **Colors.** The levels take the five
  [heatmap shades](../architecture/tokens.md#heatmap-shades) of the palette. With fewer
  levels, they are spread so that the highest one has the strongest shade.
- **Size.** The text and the number of cells decide it. A heatmap wider than its parent
  scrolls sideways, and the row names stay in view.
- **Width.** The heatmap adapts to its own width, so give it a parent that has one: a flex
  item may need `flex: 1`.
- **Print.** The recipe asks the browser to print the shades. A heatmap that is wider than the
  page is cut off at its edge.
- **Forced colors** remove the shades. Every cell has a border there, and a dashed one when it
  has no value.

## Styling {#styling}

The component ships no colors: without a stylesheet the numbers show and the shades do not.
The themes have five [heatmap shades](../architecture/tokens.md#heatmap-shades) and a text
color for each, and the [recipe](#theme-recipe) uses them.

- The shades are blue. In a theme of your own, `chartScaleHue` gives them
  [another hue](../themes/define-theme.md#chart-scale-hue) with the same contrast.
- Put a heatmap on the page or on a card. On a muted panel the faintest shade nearly blends
  in.
- Cells are at least 24 pixels wide and high.

Without a GhostVue theme, this CSS has what the shades need. Put `class="heatmap"` on the
heatmap itself, and your own colors in place of the ones here:

```css
.heatmap {
  --shade-0: #dbeafe;
  --shade-1: #93c5fd;
  --shade-2: #3b82f6;
  --shade-3: #1d4ed8;
  --shade-4: #1e3a8a;
}
.heatmap [data-level] {
  --shade: var(--shade-0);
  --text: #0f172a;
}
.heatmap [data-level='1'] {
  --shade: var(--shade-1);
}
.heatmap [data-level='2'] {
  --shade: var(--shade-2);
}
.heatmap [data-level='3'] {
  --shade: var(--shade-3);
  --text: #ffffff;
}
.heatmap [data-level='4'] {
  --shade: var(--shade-4);
  --text: #ffffff;
}

/* Fewer levels: spread them, so that the highest one has the strongest shade. */
.heatmap[data-level-count='3'] [data-level='1'] {
  --shade: var(--shade-2);
}
.heatmap[data-level-count='4'] [data-level='2'] {
  --shade: var(--shade-3);
  --text: #ffffff;
}
.heatmap[data-level-count='1'] [data-level='0'],
.heatmap[data-level-count='2'] [data-level='1'],
.heatmap[data-level-count='3'] [data-level='2'],
.heatmap[data-level-count='4'] [data-level='3'] {
  --shade: var(--shade-4);
  --text: #ffffff;
}

.heatmap [data-part='legend-sample'],
.heatmap [data-part='cell'] {
  background: var(--shade);
  color: var(--text);
  print-color-adjust: exact;
}
.heatmap [data-part='legend-sample'] {
  block-size: 1rem;
  display: inline-block;
  inline-size: 1rem;
}
.heatmap [data-part='cell'][data-missing] {
  border: 1px dashed;
  color: inherit;
}

/* The names stay in view. A cell that gets focus scrolls until it is clear of them. */
.heatmap [data-part='row-header'] {
  background: #ffffff;
  inset-inline-start: 0;
  position: sticky;
}

/* The browser removes the shades. */
@media (forced-colors: active) {
  .heatmap [data-part='cell'] {
    border: 1px solid CanvasText;
    color: CanvasText;
  }
  .heatmap [data-part='cell'][data-missing] {
    border-style: dashed;
  }
}
```

<!-- @generated docs-api:styling/ghost-heatmap begin -->

<!-- Source: styling in packages/vue/manifests/ghost-heatmap.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component      | Hook                                             | Description                                                                                                                                                              |
| -------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GhostHeatmap` | `data-part="root"`                               | Outer element. Native attributes, class and style land here. Carries data-values, data-level-count and the dir prop.                                                     |
| `GhostHeatmap` | `data-part="summary"`                            | Visually hidden summary before the grid, referenced by the grid's aria-describedby.                                                                                      |
| `GhostHeatmap` | `data-part="legend"`                             | The &lt;ul&gt; of the levels, from the lowest, named by messages.legendLabel. Left out when nothing is measured.                                                         |
| `GhostHeatmap` | `data-part="legend-item"`                        | One level: a sample and its range as text.                                                                                                                               |
| `GhostHeatmap` | `data-part="legend-sample"`                      | aria-hidden, empty element for the shade of the level.                                                                                                                   |
| `GhostHeatmap` | `data-part="readout-band"`                       | Space above the grid that holds the readout, with showValues off. Reserve its height in CSS, and leave no gap to the scroller. A pointer inside it keeps the inspection. |
| `GhostHeatmap` | `data-part="readout"`                            | aria-hidden text of the inspected cell. Holds the readout slot.                                                                                                          |
| `GhostHeatmap` | `data-part="scroller"`                           | Region around the table that scrolls sideways, named by label. A focused cell is scrolled into view, clear of headers that stay in place.                                |
| `GhostHeatmap` | `data-part="grid"`                               | The &lt;table role="grid"&gt;. Receives every pointer, click and key event.                                                                                              |
| `GhostHeatmap` | `data-part="column-header"`                      | Header of one point. The first one is the corner: a header with seriesLabel, and an empty cell without it.                                                               |
| `GhostHeatmap` | `data-part="row"`                                | One series, as a &lt;tr&gt;.                                                                                                                                             |
| `GhostHeatmap` | `data-part="row-header"`                         | Header of one series.                                                                                                                                                    |
| `GhostHeatmap` | `data-part="cell"`                               | One value, as a &lt;td role="gridcell"&gt;, at least 24 by 24 pixels. The roving focus target.                                                                           |
| `GhostHeatmap` | `data-part="value"`                              | The number in a cell, or an em dash for a missing one. Rendered with showValues.                                                                                         |
| `GhostHeatmap` | `data-part="status"`                             | Visually hidden live region for messages.noDataToOpen and messages.notOpenable.                                                                                          |
| `GhostHeatmap` | `data-part="empty"`                              | Focusable container of the empty slot, without points or series.                                                                                                         |
| `GhostHeatmap` | `data-values`: `shown`, `hidden`                 | On the root: shown or hidden, from showValues.                                                                                                                           |
| `GhostHeatmap` | `data-level-count`: `0`, `1`, `2`, `3`, `4`, `5` | On the root: how many levels there are, 0 to 5. Spread them over the shades by it.                                                                                       |
| `GhostHeatmap` | `data-level`: `0`, `1`, `2`, `3`, `4`            | On cell and legend-item: the level, from 0 for the lowest. Not on a missing value.                                                                                       |
| `GhostHeatmap` | `data-missing` (presence)                        | On cell: there is no value.                                                                                                                                              |
| `GhostHeatmap` | `data-activatable` (presence)                    | On cell: the value can be activated.                                                                                                                                     |
| `GhostHeatmap` | `data-opened` (presence)                         | On cell: the value in openedPoint.                                                                                                                                       |
| `GhostHeatmap` | `data-inspected` (presence)                      | On cell: the pointer is on it, or it has focus.                                                                                                                          |
| `GhostHeatmap` | `data-focus-visible` (presence)                  | On cell: focused by keyboard, so it needs a focus indicator.                                                                                                             |
| `GhostHeatmap` | `data-press-activates` (presence)                | On grid: a click where the pointer is would activate a value.                                                                                                            |
| `GhostHeatmap` | `data-ghost-heatmap` (presence)                  | Present on the root. The recipe starts at it.                                                                                                                            |

The components on this page also set `[aria-readonly]`, `[aria-current]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-heatmap end -->

## Accessibility {#accessibility}

The heatmap is a real table with `role="grid"`, so there is no second table of exact
values. Every cell has a name with its row, its column and its number, such as "Monday,
09:00: 251". The grid is one Tab stop:

| Key                  | Result                                                  |
| -------------------- | ------------------------------------------------------- |
| Arrow keys           | The next cell in that direction                         |
| Home / End           | First / last cell of the row                            |
| Ctrl+Home / Ctrl+End | First cell of the first row / last cell of the last row |
| Enter                | Open the number, or say that it cannot be opened        |
| Escape               | Hide the line above the grid, with the numbers off      |

When the page reads right to left, the columns start at the right, and Left and Right
follow the screen. A wide table scrolls in its own region, which has the heatmap's `label`
as its name, and the page does not scroll.

A shade is never the only place where a number is: it is in the cell or in the line above
the grid, and always in the name.

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider.
The columns and the arrow keys follow the direction of the page, or `dir`.

<!-- @generated docs-api:vue/ghost-heatmap begin -->

<!-- Source: packages/vue/manifests/ghost-heatmap.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                                                                       | Default  | Description                                                                                                                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activatable` | `((observation: LineChartMeasuredObservation<TSeries, TPoint>) => boolean) \| boolean`     | `false`  | Which measured values can be activated. Missing ones never are. Called during render: keep it synchronous and side-effect free.                                                                                                 |
| `dir`         | `LineChartDirection` `'ltr' \| 'rtl'`                                                      | —        | Direction of the columns and the arrow keys. When omitted, read from the root's computed `direction` in the browser.                                                                                                            |
| `formatValue` | `((value: number, observation?: LineChartMeasuredObservation<TSeries, TPoint>) => string)` | —        | Text for cells, names, readout and legend. `observation` is `undefined` for the legend and the summary. Defaults to `Intl.NumberFormat(locale)`.                                                                                |
| `label`       | `string`                                                                                   | Required | Accessible name of the grid. Use the visible title.                                                                                                                                                                             |
| `locale`      | `string`                                                                                   | —        | Locale of the default formatter. A fixed default keeps server and client text equal. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                                                   |
| `messages`    | `Partial<GhostHeatmapMessages>`                                                            | —        | Text overrides, merged over the English defaults.                                                                                                                                                                               |
| `openedPoint` | `LineChartPointRef`                                                                        | —        | The value whose records the application is showing. Marks its cell with `aria-current="true"` and `data-opened`. Unknown refs are ignored.                                                                                      |
| `points`      | `readonly TPoint[]`                                                                        | Required | Columns, in order.                                                                                                                                                                                                              |
| `series`      | `readonly TSeries[]`                                                                       | Required | Rows, in order. `marker` and `dash` are ignored.                                                                                                                                                                                |
| `seriesLabel` | `string`                                                                                   | —        | Text of the corner cell, above the row names.                                                                                                                                                                                   |
| `showValues`  | `boolean`                                                                                  | `true`   | Prints each number in its cell. When `false`, a readout above the grid shows the inspected one.                                                                                                                                 |
| `thresholds`  | `readonly number[]`                                                                        | —        | One to four rising numbers where a new level starts. Replaces the even steps, and wins over `valueDomain`.                                                                                                                      |
| `valueDomain` | `readonly [number, number]`                                                                | —        | Range that the levels divide, so that two heatmaps can be compared. Automatic when omitted: the smallest and largest value, with round ends. A value outside gets the first or last level, which the legend then shows as open. |

| Event      | Payload                                   | Description                                                                                                                                                                                                                                                     |
| ---------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activate` | `GhostHeatmapActivation<TSeries, TPoint>` | Once per activation of an activatable value, after focus is on its cell: Enter, a mouse or pen click, a touch tap on the cell that already has focus, or a click from assistive technology. The payload holds the records and the value; origin is always plot. |

| Slot      | Slot props                                                                                                                                                                                                      | Description                                                                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `empty`   | —                                                                                                                                                                                                               | Replaces the empty-state content (messages.empty by default).                                                                                             |
| `readout` | `level: GhostHeatmapLevel \| undefined`, `point: TPoint`, `pointIndex: number`, `pointKey: string`, `series: TSeries`, `seriesIndex: number`, `seriesKey: string`, `text: string`, `value: number \| undefined` | Replaces the readout content, with showValues off. Receives the observation, its text and its level. Must be non-interactive; the readout is aria-hidden. |

<!-- @generated docs-api:vue/ghost-heatmap end -->
