# GhostPieChart

`GhostPieChart` draws one whole split into a few parts, as a donut or a full pie. The
table next to it names every part with its value and share. The table is always there: it
is the legend, the exact values and the accessible version in one.

Import it from `@ghostvue/vue`. The full contract is the
[GhostPieChart specification](/specs/pie-chart). The component is `beta`.

<GhostExample id="pie-chart/spending" />

```vue
<GhostPieChart
  label="Spending in November"
  :slices="[
    { key: 'rent', label: 'Rent', value: 1200 },
    { key: 'food', label: 'Food', value: 540 },
    { key: 'fun', label: 'Fun', value: 0 },
  ]"
/>
```

## Pie or bars? {#pie-or-bars}

Use a pie for two to six parts of one whole, when the question is "about how much of it
is this?". Lengths are easier to compare than angles, so use something else for these:

| The reader needs to                                | Use                                                               |
| -------------------------------------------------- | ----------------------------------------------------------------- |
| Rank parts, or compare parts of similar size       | [`GhostBarChart`](./bar-chart.md) with `orientation="horizontal"` |
| Compare several wholes, such as one for each month | [`GhostBarChart`](./bar-chart.md) with `layout="percent"`         |
| See more than about six parts                      | [`GhostBarChart`](./bar-chart.md), one row for each part          |
| See how far the parts are from a target            | [`GhostBulletChart`](./bullet-chart.md)                           |

The same data, both ways:

<GhostExample id="pie-chart/or-bars" />

There are six fill patterns. With more slices they repeat, and development builds warn
([GHOST237](../warnings.md#ghost237)). The chart does not sort slices or make an "Other"
part. Your app decides both.

## Slices {#data}

Slices run clockwise from the top, and from top to bottom in the table. Each has a `key`,
a `label` and a `value`. Your own records can have more fields. The chart adds up the
total and works out the shares, so they always match the values.

### Zero and missing parts {#missing}

A 0 has a row and no slice. `null` and `undefined` are missing values: the row says "No
data", the total says "incomplete" and the outline is dashed, so a full circle does not
pass for the whole. The other shares are then of what was measured.

<GhostExample id="pie-chart/missing-parts" />

Development builds warn about a value that is not a finite number, which counts as
missing, and about a repeated `key` ([GHOST235](../warnings.md#ghost235)). Without slices,
the chart shows the `empty` slot, or "No data to chart".

### Shares {#shares}

Shares are whole percents. Each is rounded on its own, so they may add up to 99% or 101%.
A small part never reads "0%": it says "<1%". The largest one says ">99%" as long as there
is anything else.

A part of a whole cannot be negative. With a negative value
([GHOST236](../warnings.md#ghost236)), and when every value is 0, the chart draws no slices
and each share reads "No share". The table still has the values.

## Donut or full pie {#shape}

The default is a donut with the total in the middle. `shape="pie"` draws a full circle:

<GhostExample id="pie-chart/full" />

The `center` slot replaces the text in the ring. Keep it short, and keep controls out of
it: it is hidden from assistive technology, because the table already has the total.

```vue
<GhostPieChart label="Hours by team" :slices="slices">
  <template #center="{ total }">{{ total.value }} hours</template>
</GhostPieChart>
```

## Text {#text}

`formatValue` or `locale` changes how numbers are written. Shares follow `locale`.
`messages` changes the column headers and the other words.

## Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` don't need the CSS below. Import the recipe once, next to
the theme, and put the chart inside a theme scope: `.ghost-theme` on the app, or a
`.ghost-themed-scope` wrapper as in the examples on this page.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/pie-chart.css'
```

The recipe is opt-in: neither `default.css` nor any import from `@ghostvue/themes` loads it.
Your own CSS always wins over it.

- **Colors.** The slices
  take the [chart colors](../architecture/tokens.md#chart-colors) of the palette in turn. Set
  `--ghost-chart-series-0` to `--ghost-chart-series-3` on the chart to use your own.
- **Size.** The drawing is `13rem` wide, and square. Set `--ghost-pie-chart-size` on the chart
  or any ancestor to change it. The table is beside it, or below it when there is no room.

```css
.my-chart {
  --ghost-pie-chart-size: 10rem;
  --ghost-chart-series-0: var(--ghost-text-primary);
}
```

## Styling {#styling}

The drawing is 200 pixels wide until your CSS sets the `inline-size` of
`[data-part='drawing']`. It always stays square. The table comes after it, so a wrapping
flex row on the root puts it beside the drawing, or below it when there is no room:

```css
.chart {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 2rem;
}
.chart [data-part='drawing'] {
  inline-size: 13rem;
}
.chart [data-series-index='0'] {
  color: var(--ghost-chart-series-0);
}
```

Slices are drawn in `currentColor` with the fill patterns of the bar chart, so the same
color rules work for both.

<!-- @generated docs-api:styling/ghost-pie-chart begin -->

<!-- Source: styling in packages/vue/manifests/ghost-pie-chart.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                                                                                     | Description                                                                                                             |
| --------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `GhostPieChart` | `data-part="root"`                                                                       | The whole chart.                                                                                                        |
| `GhostPieChart` | `data-part="drawing"`                                                                    | The square with the circle, hidden from assistive technology. 200 pixels wide until CSS sets its `inline-size`.         |
| `GhostPieChart` | `data-part="outline"`                                                                    | A circle just outside the slices.                                                                                       |
| `GhostPieChart` | `data-part="slice"`                                                                      | One part above 0.                                                                                                       |
| `GhostPieChart` | `data-part="center"`                                                                     | The text inside the ring of a donut.                                                                                    |
| `GhostPieChart` | `data-part="table"`                                                                      | The table with every part.                                                                                              |
| `GhostPieChart` | `data-part="row"`                                                                        | The table row of a part.                                                                                                |
| `GhostPieChart` | `data-part="sample"`                                                                     | The swatch next to a part’s name, with its fill pattern.                                                                |
| `GhostPieChart` | `data-part="value"`                                                                      | A cell with a value, also in the total row.                                                                             |
| `GhostPieChart` | `data-part="share"`                                                                      | A cell with a share. Empty in the total row.                                                                            |
| `GhostPieChart` | `data-part="total"`                                                                      | The last row, with the sum of the values.                                                                               |
| `GhostPieChart` | `data-part="empty"`                                                                      | Shown instead of the drawing and the table when there are no slices.                                                    |
| `GhostPieChart` | `data-shape`: `donut`, `pie`                                                             | On the root: `donut` or `pie`.                                                                                          |
| `GhostPieChart` | `data-series-index`: `0`, `1`, `2`                                                       | On a slice and its sample: its position, from 0. Any index; the first three are listed.                                 |
| `GhostPieChart` | `data-pattern`: `solid`, `diagonal`, `dots`, `crosshatch`, `reverse-diagonal`, `stripes` | On a slice and its sample: the name of the fill pattern.                                                                |
| `GhostPieChart` | `data-highlighted` (presence)                                                            | On a slice and its row while the mouse is over either one.                                                              |
| `GhostPieChart` | `data-missing` (presence)                                                                | On the row of a part without a value.                                                                                   |
| `GhostPieChart` | `data-incomplete` (presence)                                                             | On the total row and the outline, which is then dashed: at least one part has no value.                                 |
| `GhostPieChart` | `data-ghost-pie-chart` (presence)                                                        | Present on the root. The recipe starts at it.                                                                           |
| `GhostPieChart` | `--ghost-pie-chart-size`                                                                 | Set by your stylesheet, for the recipes/pie-chart.css recipe: the width of the drawing, which is square. Default 13rem. |

<!-- @generated docs-api:styling/ghost-pie-chart end -->

## Accessibility {#accessibility}

The drawing is hidden from assistive technology. A screen reader reads a native table with
a caption and row headers, with rows such as "Rent, 1,200, 69%". There is nothing to focus
and nothing to tap, and changes are not announced. The mark on the slice or row under the
mouse adds nothing that is not on screen already.

Slices run clockwise in both text directions. Server and client markup are the same, and
nothing is measured.

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider.

<!-- @generated docs-api:vue/ghost-pie-chart begin -->

<!-- Source: packages/vue/manifests/ghost-pie-chart.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                    | Default   | Description                                                                         |
| ------------- | --------------------------------------- | --------- | ----------------------------------------------------------------------------------- |
| `formatValue` | `((value: number) => string)`           | —         | Text for the values and the total. When omitted, `Intl.NumberFormat` with `locale`. |
| `label`       | `string`                                | Required  | The title. Rendered as the table's caption.                                         |
| `locale`      | `string`                                | —         | Locale of the default formatter and of the shares.                                  |
| `messages`    | `Partial<GhostPieChartMessages>`        | —         | Text overrides, merged over the English defaults.                                   |
| `shape`       | `GhostPieChartShape` `'donut' \| 'pie'` | `"donut"` | `donut` is a ring with room for the total, `pie` a full circle.                     |
| `slices`      | `readonly GhostPieChartSlice[]`         | Required  | The parts, clockwise from the top, and top to bottom in the table.                  |

| Slot     | Slot props                  | Description                                                                                                                              |
| -------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `center` | `total: GhostPieChartTotal` | Text inside the ring, by default the total. Hidden from assistive technology, so it must not hold controls. Not used by the `pie` shape. |
| `empty`  | —                           | Replaces the text shown when there are no slices.                                                                                        |

<!-- @generated docs-api:vue/ghost-pie-chart end -->
