---
schemaVersion: 1.0.0
component: GhostPieChart
components:
  - GhostPieChart
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-25, accepting each of the decisions Q1–Q5 as written, including Q1, that the library has this chart, after an independent review; the specification merged in PR #1099: https://github.com/zprue743/ghostvue/pull/1099. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-pie-chart.manifest.json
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

# GhostPieChart specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` and implemented as `experimental`. The maintainer approved this
> specification on 2026-12-25, accepting each of the [decisions](#pie-chart-decisions) as
> written; see [Approval](#approval). That includes
> the first one, that the library has this chart.

> **Amendment (approved 2026-12-29 and implemented for 0.10.0):** an opt-in stylesheet, `recipes/pie-chart.css`, in place
> of the example CSS to copy. See
> [Recipes for the other six charts](/specs/line-chart#chart-recipes-amendment) in the
> line chart.

## Purpose and user problems

"Where does the budget go?" is a question about shares of one whole. A donut
with its total in the middle is the picture most people expect for it, and app
builders who do not find one draw it by hand, usually with colors as the only
link between a slice and its name.

`GhostPieChart` draws one whole split into a few parts, as a donut or a full pie,
next to a table that names every part with its value and share. The table is
always there. It is the legend, the exact values and the accessible version in
one.

Lengths are easier to compare than angles. For more than about six parts, for
several wholes side by side, or when the reader has to rank parts of similar
size, use [`GhostBarChart`](/specs/bar-chart) in rows. For parts that add up
toward a goal, use [`GhostBulletChart`](/specs/bullet-chart).

## Non-goals

- **Interaction with slices:** activation, selection, pulling a slice out, a Tab
  stop. Every value is already visible, so there is nothing to discover. Opening
  records from a part can be added later as an opt-in, as in the other charts.
- **Labels on slices,** which collide as soon as two parts are small.
- **Nested rings, half circles and gauges.** A measurement in a range is a meter.
- **Sorting and an automatic "Other".** The app decides the order and what to
  group.

## Public API

Exports from `@ghostvue/vue`: `GhostPieChart` and the types
`GhostPieChartProps`, `GhostPieChartSlice`, `GhostPieChartTotal`, `GhostPieChartMessages` and `GhostPieChartSlots`.

```vue
<GhostPieChart
  label="Spending by area"
  :slices="[
    { key: 'rent', label: 'Rent', value: 1200 },
    { key: 'food', label: 'Food', value: 540 },
    { key: 'fun', label: 'Fun', value: 0 },
  ]"
/>
```

### Props and configuration

| Prop          | Type                             | Default                     | Contract                                                |
| ------------- | -------------------------------- | --------------------------- | ------------------------------------------------------- |
| `label`       | `string`                         | required                    | The title. Rendered as the table's caption.             |
| `slices`      | `readonly GhostPieChartSlice[]`  | required                    | Clockwise from the top, and top to bottom in the table. |
| `shape`       | `'donut' \| 'pie'`               | `'donut'`                   | A ring with room for the total, or a full circle.       |
| `formatValue` | `(value: number) => string`      | `Intl.NumberFormat(locale)` | Text for values and the total.                          |
| `locale`      | `string`                         | `'en-US'`                   | Locale of the default formatter and of the shares.      |
| `messages`    | `Partial<GhostPieChartMessages>` | English defaults            | Text overrides, merged over the defaults.               |

```ts
/** Application records may extend this type. */
export interface GhostPieChartSlice {
  readonly key: string
  readonly label: string
  /** `undefined` or `null` is missing: "No data". 0 is a value. */
  readonly value: number | null | undefined
  /** Overrides the fill pattern assigned by position. */
  readonly pattern?: BarChartPattern
}

export interface GhostPieChartTotal {
  readonly value: number | undefined
  /** At least one slice has no value. */
  readonly incomplete: boolean
  /** "1,740", "1,740, incomplete" or "No data". */
  readonly text: string
}

export interface GhostPieChartMessages {
  /** "No data" */
  noData: string
  /** Share cell when there is none to state. "No share" */
  noShare: string
  /** Column headers. "Part", "Value", "Share" */
  partColumn: string
  valueColumn: string
  shareColumn: string
  /** Name of the last row. "Total" */
  total: string
  /** "1,740, incomplete" */
  incompleteTotal: (valueText: string) => string
  /** "No data to chart" */
  empty: string
}
```

### v-model contracts

None.

### Events, callbacks, slots, and exposed methods

No events. Slots: `center` (`{ total: GhostPieChartTotal }`), text inside the
ring, by default the total's text and ignored in the `pie` shape; and `empty`.
The center repeats the table, so it is hidden from assistive technology and must
not hold controls.

## State model

### Shares {#shares}

One rule for every chart that states a share. The percent layout of
[`GhostBarChart`](/specs/bar-chart) uses it too.

- A share is a value divided by the sum of the measured values it is shown with.
- **There are no shares** when that sum is 0 or when any value is negative, since
  a part of a whole cannot be. The values are still stated, and each share reads
  "No share". Nothing is drawn, except a plain outline of the circle. A negative
  value also logs a development warning.
- **A missing value** has no share. The other shares are of the measured total,
  and that total says it is incomplete.
- Shares are shown as whole percents, each rounded on its own. A share above 0
  that would round to 0% reads "<1%", and one below 100% that would round to 100%
  reads ">99%". So shown shares may add up to 99% or 101%. The exact values are
  beside them.

### Loading, empty, disabled, read-only, and error states

- **No slices** renders the `empty` slot only.
- **Slices without any measured value** render the outline and a table of "No
  data".
- **A missing value beside measured ones** makes the outline dashed
  (`data-incomplete`), as the bar chart marks an incomplete stack, so a full circle
  does not pass for the whole.
- **A zero** has its row and no slice. A single part above 0 is a full circle.
- A duplicate key is dropped with a development warning, and the first wins. A
  value that is not finite is treated as missing, with a warning.
- Loading and errors belong to the app.

### Async behavior

None.

## Consumer data

An ordered array, read by reference and never changed or cloned. Total and shares
are computed by the chart, so they cannot disagree with the values. A sum with a
fraction is rounded to 12 significant digits, as in the bar chart.

## Accessibility contract

### Semantics and relationships

- The drawing, with its center text, is `aria-hidden="true"`.
- The table is a native `<table>`: `<caption>`, column headers, a
  `<th scope="row">` per slice with a decorative sample of its fill, and a
  `<tfoot>` row with the total. The total's share cell is empty.
- The table is always visible. Hiding it would leave color and pattern as the only
  names.

### Keyboard interaction

None.

### Focus behavior

None.

### Assistive technology expectations

A screen reader reads a table named "Spending by area" with rows such as "Rent,
1,200, 69%". Changes are not announced.

## Rendering and customization

`data-part`: `root`, `drawing`, `outline`, `slice`, `center`, `table`, `row`,
`sample`, `value`, `share`, `total` and `empty`. `data-shape` on the root;
`data-series-index` and `data-pattern` on `slice` and `sample`, not on `row`, so a
series color never reaches the text; `data-missing` on `row`; `data-incomplete` on
`total` and `outline`; `data-highlighted` on a slice and its row
while a mouse is over either one. The highlight adds no information.

- Fill patterns, their order and the colors by `data-series-index` are the bar
  chart's, so the same rules in an app's stylesheet color both. With more than six
  slices patterns repeat, and development logs a warning.
- The outline lies just outside the slices.
- Slices are outlined in `currentColor` with a gap of 1 pixel between them, so
  neighbors stay apart without color.
- The drawing has a fixed square `viewBox`. CSS sets its size and places the
  table beside or below it. Slices run clockwise in both text directions.

## Environment behavior

### SSR and hydration

The same markup on server and client, with pattern IDs from `useId()`. No
measurement.

### Mobile and touch

Nothing to tap. The example puts the table below the drawing in a narrow
container.

## Performance

Meant for up to 12 slices. Two elements per slice in the drawing. The size entry
must not exceed 4,500 bytes gzip, and the whole package may grow by at most 3,500
bytes.

## Composition

Uses the bar chart's patterns and total rules and the share rule above, which is
internal code for both. Neither chart changes for it.

## Decisions {#pie-chart-decisions}

| Id  | Decision                                                     | Alternative not taken                                                                                                                                                                                                                                                      |
| --- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Add it, for a few parts of one whole, always with its table. | Not adding it. The [analytics exploration](/plans/analytics-charts) recommended against pie charts, because lengths compare better, and bar rows with shares answer the same question. The cost is that apps which want a donut keep drawing their own, without the table. |
| Q2  | The table is always visible.                                 | A legend with a table behind a button, as in the other charts. That needs a Tab stop to say what the chart shows.                                                                                                                                                          |
| Q3  | Not interactive.                                             | The grid of the other charts. Everything it would reveal is already on screen.                                                                                                                                                                                             |
| Q4  | Shares round on their own, and may not add up to 100%.       | Adjusting shares to reach 100%, which shows equal parts with different percents.                                                                                                                                                                                           |
| Q5  | A negative value removes all shares.                         | Drawing its absolute value, which shows a refund as spending.                                                                                                                                                                                                              |

## Test plan

| Invariant                                                | A violation                                          | Evidence                                                                           |
| -------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Slices, values, shares and total agree.                  | A slice drawn at 31% beside "29%".                   | Unit test that arc angles equal the shares; Vue test of the table for the example. |
| Zero, missing, zero total and negative are four answers. | "0%" for a missing part, or a full circle for `[0]`. | Unit table of each case: value text, share text, total text and what is drawn.     |
| No part is known by color only.                          | A slice without a row or sample.                     | Vue test of samples; visual check in forced colors and grayscale.                  |
| A small share is never "0%", and never vanishes in text. | 3 of 1,000 shown as "0%".                            | Unit test around 0.5% and 99.5%, in two locales.                                   |

Also: one part, equal thirds (33% three times), duplicate keys, both shapes, SSR
and hydration with two charts on a page, type tests for `null`
values and extra fields in `slices`, 200% text size at 375 pixels and axe. Manual before `stable`: reading the
table with NVDA in Firefox and VoiceOver in Safari.

## Documentation plan

`docs/components/pie-chart.md` with a donut, a full pie, zero and missing parts,
and a comparison that shows the same data as bar rows with advice on choosing.

## Compatibility and release impact

Additive and `experimental`, with a minor Changeset for `@ghostvue/vue`. No theme
change: it reads the existing series colors.

## Open architectural questions

None. Q1, whether to have this chart, was the maintainer's product choice and is
[approved](#approval).

## Approval {#approval}

Approved by @zprue743 on 2026-12-25, as merged in [PR #1099](https://github.com/zprue743/ghostvue/pull/1099), after an
independent review whose blocking findings were all applied. Decisions Q1 to Q5 are
accepted as written. Q1 accepts a pie chart in the library, against the earlier advice of the
[analytics exploration](/plans/analytics-charts). This is design approval of the public API only. It is not
merge approval of any implementation.
