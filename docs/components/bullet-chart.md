# GhostBulletChart

`GhostBulletChart` shows one amount against a target: "27 of 40 closed". The amount can
be made of parts, so it is also a stacked meter. It draws one horizontal bar with a mark
for the target, and a small table below says every number.

Import it from `@ghostvue/vue`. The full contract is the
[GhostBulletChart specification](/specs/bullet-chart). The component is `beta`.

<GhostExample id="bullet-chart/goal" />

```vue
<GhostBulletChart
  label="Closed toward the six-week goal"
  :segments="[
    { key: 'platform', label: 'Platform', value: 18 },
    { key: 'design', label: 'Design', value: 9 },
  ]"
  :target="{ label: 'Goal', value: 40 }"
/>
```

## Which component? {#which-component}

| To show                                             | Use                                                                               |
| --------------------------------------------------- | --------------------------------------------------------------------------------- |
| An amount against a target, whole or in parts       | `GhostBulletChart`                                                                |
| The same amounts for several categories or periods  | [`GhostBarChart`](./bar-chart.md)                                                 |
| How far a running task is                           | [`GhostProgress`](./progress.md)                                                  |
| One measurement in a fixed range, such as a battery | The native [`<meter>`](https://developer.mozilla.org/docs/Web/HTML/Element/meter) |

Do not stack progress bars to show parts of a total. Each one is announced as a running
task.

## Parts {#data}

Each segment has a `key`, a `label` and a `value`. The total is their sum, and it has a
row of its own when there are two or more.

`null` and `undefined` are missing values. The row says "No data", the bar ends in a
dashed line and the total says "incomplete". Never pass 0 for a team that has not
reported yet: 0 is a measurement.

Development builds warn about what the chart cannot use:

- A value or target that is not a finite number, a `max` or range that is not above 0,
  ranges that are not ascending, more than three ranges, and a repeated `key`
  ([GHOST232](../warnings.md#ghost232)). The rest of the chart still works.
- A negative value ([GHOST234](../warnings.md#ghost234)). Lengths would no longer add up,
  so there is no bar and no comparison. The table still has every value.

Without segments, the chart shows the `empty` slot, or "No data to chart".

## Target {#target}

The target is a line across the bar, and the table compares the total with it: "13
remaining", "3 over" or "Reached". The chart does not say whether that is good, because
going over a sales goal and over a budget are not the same. To color the result, use
`data-comparison` on the root, and say what the color means in your own words.

A limit is a target too. Here the capacity is 100 GB:

<GhostExample id="bullet-chart/storage" />

## Ranges {#ranges}

Up to three shaded areas behind the bar give an amount some context. Each has a label
and ends at its `to`, which is included. Each also has a row in the table, and the one
that holds the total says so.

<GhostExample id="bullet-chart/ranges" />

## Scale {#scale}

The bar starts at 0. It ends at the largest of the total, the target and the last range,
rounded up. To compare several charts, give them the same `max`:

<GhostExample id="bullet-chart/shared-scale" />

`max` is only the end of the scale. When the total is above it, the bar is cut off there,
the bar has `data-clipped` and the table says "55, beyond the scale of 50". A target
above it is not drawn. Development builds warn about both
([GHOST233](../warnings.md#ghost233)).

## Hide the table {#details}

The table is visible because the bar alone has no numbers and no names. If your app shows
the same numbers itself, `details="hidden"` hides the table from view. Assistive
technology still reads it.

## Text {#text}

`formatValue` or `locale` changes how numbers are written, and `messages` changes the
words:

```vue
<GhostBulletChart
  label="Storage"
  :segments="segments"
  :target="{ label: 'Capacity', value: 100 }"
  :format-value="(value) => `${value} GB`"
  :messages="{ remaining: (value) => `${value} free` }"
/>
```

## Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` don't need the CSS below. Import the recipe once, next to
the theme, and put the chart inside a theme scope: `.ghost-theme` on the app, or a
`.ghost-themed-scope` wrapper as in the examples on this page.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/bullet-chart.css'
```

The recipe is opt-in: neither `default.css` nor any import from `@ghostvue/themes` loads it.
Your own CSS always wins over it.

- **Colors.** The segments
  take the [chart colors](../architecture/tokens.md#chart-colors) of the palette in turn. Set
  `--ghost-chart-series-0` to `--ghost-chart-series-3` on the chart to use your own.
- **Height.** The bar is `1.75rem` high. Set `--ghost-bullet-chart-bar-height` on the chart or
  any ancestor to change it.

```css
.my-chart {
  --ghost-bullet-chart-bar-height: 1rem;
  --ghost-chart-series-0: var(--ghost-text-primary);
}
```

## Styling {#styling}

The bar is 24 pixels high until your CSS sets the `block-size` of `[data-part='bar']`. The
target reaches 4 pixels past it at the top and bottom. Everything is drawn in
`currentColor`, and each segment has a fill pattern, so parts can be told apart without
color. The target's `stroke` sets it off from the bar. Set it to your background color:

```css
.chart [data-part='target'] {
  stroke: var(--ghost-surface-bg, Canvas);
}
.chart [data-series-index='0'] {
  color: var(--ghost-chart-series-0);
}
```

<!-- @generated docs-api:styling/ghost-bullet-chart begin -->

<!-- Source: styling in packages/vue/manifests/ghost-bullet-chart.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component          | Hook                                                                                     | Description                                                                                              |
| ------------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GhostBulletChart` | `data-part="root"`                                                                       | The whole chart.                                                                                         |
| `GhostBulletChart` | `data-part="bar"`                                                                        | The drawing, hidden from assistive technology. 24 pixels high until CSS sets its `block-size`.           |
| `GhostBulletChart` | `data-part="range"`                                                                      | A shaded area behind the bar.                                                                            |
| `GhostBulletChart` | `data-part="segment"`                                                                    | The bar of one segment that is above 0.                                                                  |
| `GhostBulletChart` | `data-part="incomplete-mark"`                                                            | A dashed line at the end of the bar when a segment is missing.                                           |
| `GhostBulletChart` | `data-part="target"`                                                                     | The svg of the target mark. Its `stroke` is the casing that sets it off from the bar.                    |
| `GhostBulletChart` | `data-part="table"`                                                                      | The table with every number.                                                                             |
| `GhostBulletChart` | `data-part="row"`                                                                        | The table row of a segment, the target or a range.                                                       |
| `GhostBulletChart` | `data-part="sample"`                                                                     | The swatch next to a segment’s name, with its fill pattern.                                              |
| `GhostBulletChart` | `data-part="total"`                                                                      | The row of the total, with two or more segments.                                                         |
| `GhostBulletChart` | `data-part="comparison"`                                                                 | The row that compares the total with the target.                                                         |
| `GhostBulletChart` | `data-part="empty"`                                                                      | Shown instead of the bar and the table when there are no segments.                                       |
| `GhostBulletChart` | `data-comparison`: `remaining`, `over`, `reached`                                        | On the root: `remaining`, `over` or `reached`, when there is a target to compare with.                   |
| `GhostBulletChart` | `data-clipped` (presence)                                                                | On the bar: the total is above a given `max`, so the bar is cut off.                                     |
| `GhostBulletChart` | `data-series-index`: `0`, `1`, `2`                                                       | On a segment and its sample: its position, from 0. Any index; the first three are listed.                |
| `GhostBulletChart` | `data-pattern`: `solid`, `diagonal`, `dots`, `crosshatch`, `reverse-diagonal`, `stripes` | On a segment and its sample: the name of the fill pattern.                                               |
| `GhostBulletChart` | `data-range-index`: `0`, `1`, `2`                                                        | On a range and its row: its position, from 0. Any index; the first three are listed.                     |
| `GhostBulletChart` | `data-current` (presence)                                                                | On the row of the range that holds the total.                                                            |
| `GhostBulletChart` | `data-missing` (presence)                                                                | On the row of a segment without a value.                                                                 |
| `GhostBulletChart` | `data-incomplete` (presence)                                                             | On the total row: at least one segment has no value.                                                     |
| `GhostBulletChart` | `data-ghost-bullet-chart` (presence)                                                     | Present on the root. The recipe starts at it.                                                            |
| `GhostBulletChart` | `--ghost-bullet-chart-bar-height`                                                        | Set by your stylesheet, for the recipes/bullet-chart.css recipe: the height of the bar. Default 1.75rem. |

<!-- @generated docs-api:styling/ghost-bullet-chart end -->

## Accessibility {#accessibility}

The bar is hidden from assistive technology, and the table is a native one with a caption
and row headers. A screen reader reads "Goal, 40" and "Compared with Goal, 13 remaining".
There is nothing to focus, and changes are not announced.

The bar fills from the right when the page reads right to left. Server and client markup
are the same, and there is no observer.

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider.

<!-- @generated docs-api:vue/ghost-bullet-chart begin -->

<!-- Source: packages/vue/manifests/ghost-bullet-chart.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                 | Default     | Description                                                                                                                                                                            |
| ------------- | ------------------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `details`     | `'hidden' \| 'visible'`              | `"visible"` | `hidden` hides the table from view and keeps it for assistive technology. Only for an app that shows the same numbers itself.                                                          |
| `formatValue` | `((value: number) => string)`        | —           | Text for every number. When omitted, `Intl.NumberFormat` with `locale`.                                                                                                                |
| `label`       | `string`                             | Required    | The title. Rendered as the table's caption.                                                                                                                                            |
| `locale`      | `string`                             | —           | Locale of the default formatter.                                                                                                                                                       |
| `max`         | `number`                             | —           | End of the scale, which starts at 0. It is not a limit and has no row: pass a capacity as `target`. When omitted, the largest of the total, the target and the last range, rounded up. |
| `messages`    | `Partial<GhostBulletChartMessages>`  | —           | Text overrides, merged over the English defaults.                                                                                                                                      |
| `ranges`      | `readonly GhostBulletChartRange[]`   | `"[]"`      | Shaded areas behind the bar, each up to its `to`. Ascending, three at most.                                                                                                            |
| `segments`    | `readonly GhostBulletChartSegment[]` | Required    | The parts, from the start of the bar. One segment gives a plain bullet chart.                                                                                                          |
| `target`      | `GhostBulletChartTarget`             | —           | A mark across the bar, and a row that compares the total with it.                                                                                                                      |

| Slot    | Slot props | Description                                         |
| ------- | ---------- | --------------------------------------------------- |
| `empty` | —          | Replaces the text shown when there are no segments. |

<!-- @generated docs-api:vue/ghost-bullet-chart end -->
