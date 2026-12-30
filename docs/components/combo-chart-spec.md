---
schemaVersion: 1.0.0
component: GhostComboChart
components:
  - GhostComboChart
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-25, accepting each of the decisions O1–O5 as written, after an independent review; the specification merged in PR #1099: https://github.com/zprue743/ghostvue/pull/1099, with a correction in PR #1102: https://github.com/zprue743/ghostvue/pull/1102. Design approval only; not merge approval of any implementation. zprue743 approved the values table, links and legend amendment on 2026-12-27, as written in PR #1327: https://github.com/zprue743/ghostvue/pull/1327. Implemented in PR #1333: https://github.com/zprue743/ghostvue/pull/1333 and, for links in the table, PR #1341: https://github.com/zprue743/ghostvue/pull/1341.'
manifests:
  - packages/vue/manifests/ghost-combo-chart.manifest.json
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

# GhostComboChart specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` and implemented as `experimental`. The maintainer approved this
> specification on 2026-12-25, accepting each of the [decisions](#combo-chart-decisions) as
> written; see [Approval](#approval). It builds
> on the [line](/specs/line-chart#line-chart-additions) and
> [bar chart additions](/specs/bar-chart#bar-chart-additions) and is built after them.

> **Amendment (approved 2026-12-27, implemented):** `valuesTable="none"`, links in the
> table, and a legend for one series when it is interactive. See
> [Values table, links and legend](/specs/line-chart#values-table-amendment) in the line
> chart, which covers this chart too.

> **Amendment (approved 2026-12-29 and implemented for 0.10.0):** an opt-in stylesheet, `recipes/combo-chart.css`, in place
> of the example CSS to copy. See
> [Recipes for the other six charts](/specs/line-chart#chart-recipes-amendment) in the
> line chart.

> **Amendment (approved 2026-12-30 and implemented for 0.11.0):** each value axis makes room for its longest label. See
> [Room for long value labels](/specs/line-chart#value-label-room) in the line chart.

## Purpose and user problems

"We shipped more this month. Did the error rate go up with it?" compares an amount
with a rate over the same periods. `GhostComboChart` draws bars and lines over one
row of points, with one keyboard model, one readout and one table. The lines can
have their own axis when the units differ.

**First consider two charts.** A bar chart above a line chart, [linked](/specs/line-chart#line-chart-additions-linked)
by point, answers the same question and cannot suggest a connection that comes only
from how two scales were chosen. This chart is for when both must share one plot,
as in a tile, or when bars and lines have the same unit, such as sales and their
plan.

## Non-goals

- **Horizontal bars, percent stacks and irregular dates.** The bars and the line
  would need different axes for the points.
- **More than two value axes,** a choice of side for each series, and lines without
  bars. For two lines with different units, link two line charts.
- **Areas, steps, reference lines, bands, marked points and value labels.** They can
  be added later with the names they have in the other charts.

## Public API

Exports from `@ghostvue/vue`: `GhostComboChart` and the types below, plus
`GhostComboChartProps`, `GhostComboChartReadoutSlotProps`, `GhostComboChartMessages`
and `GhostComboChartExposed` (the bar chart's). Series, points and values are the types of the bar and
line charts, so existing records fit.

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

### Props and configuration

| Prop        | Type                                       | Default          | Contract                                                                                |
| ----------- | ------------------------------------------ | ---------------- | --------------------------------------------------------------------------------------- |
| `label`     | `string`                                   | required         | Accessible name of the grid and base of the table caption.                              |
| `points`    | `readonly TPoint[]`                        | required         | Ordered, evenly spaced columns.                                                         |
| `bars`      | `readonly TBar[]`                          | required         | `BarChartSeries` records.                                                               |
| `lines`     | `readonly TLine[]`                         | required         | `LineChartSeries` records. Keys are unique across `bars` and `lines`.                   |
| `barLayout` | `'stacked' \| 'grouped'`                   | `'stacked'`      | As `layout` in the bar chart, with its rules for `totals`.                              |
| `valueAxis` | `GhostComboChartAxis<TBar, TLine, TPoint>` | `{}`             | Axis at the start side. For the bars, and for the lines too unless `lineAxis` is given. |
| `lineAxis`  | `GhostComboChartAxis<TBar, TLine, TPoint>` | omitted          | Giving it, also as `{}`, puts the lines on their own axis at the end side.              |
| `messages`  | `Partial<GhostComboChartMessages>`         | English defaults | Text overrides, merged over the defaults.                                               |

Also, with the types, defaults and meaning of the bar chart: `totals` (for the bars
only), `pointLabel`, `locale`, `dir`, `activatable`, `openedPoint`, `valuesTable`,
`valuesTableOpen`, `initialSize`, `interactiveLegend`, `hiddenSeries`,
`defaultHiddenSeries` and `linkedPoint`. New here is `defaultValuesTableOpen`
(`false`), because the shared conventions ask for a default for every model.

```ts
export interface GhostComboChartAxis<
  TBar extends BarChartSeries = BarChartSeries,
  TLine extends LineChartSeries = LineChartSeries,
  TPoint extends BarChartPoint = BarChartPoint,
> {
  /** Visible axis title. With two axes both need one. */
  readonly label?: string
  /** Fixed range. Must include 0. */
  readonly domain?: readonly [number, number]
  /**
   * Text for the values and ticks of this axis, with their unit. Without an
   * observation for ticks and totals. Default: `Intl.NumberFormat(locale)`.
   */
  readonly formatValue?: (
    value: number,
    observation?: GhostComboChartMeasuredObservation<TBar, TLine, TPoint>,
  ) => string
}

export type GhostComboChartKind = 'bar' | 'line'

// The three unions below take the type parameters of `GhostComboChartAxis`,
// with the same constraints and defaults.

/** `kind` tells which list the series is from, and narrows `series`. */
export type GhostComboChartObservation<TBar, TLine, TPoint> =
  | ({ readonly kind: 'bar' } & BarChartObservation<TBar, TPoint>)
  | ({ readonly kind: 'line' } & LineChartObservation<TLine, TPoint>)

/** An observation with a value. */
export type GhostComboChartMeasuredObservation<TBar, TLine, TPoint> =
  | ({ readonly kind: 'bar' } & BarChartMeasuredObservation<TBar, TPoint>)
  | ({ readonly kind: 'line' } & LineChartMeasuredObservation<TLine, TPoint>)

/** Keys, records, `value` and `origin`. */
export type GhostComboChartActivation<TBar, TLine, TPoint> =
  | ({ readonly kind: 'bar' } & BarChartActivation<TBar, TPoint>)
  | ({ readonly kind: 'line' } & LineChartActivation<TLine, TPoint>)
```

`seriesIndex` counts through the bars and then the lines.

`GhostComboChartMessages` has these members of the bar chart, with observations of the
union above: `noData`, `cellName`, `activateHint`, `noDataToOpen`, `notOpenable`,
`showTable`, `hideTable`, `tableCaption`, `pointColumn`, `tableButtonContext`, `total`,
`incompleteTotal`, `legendLabel`, `hiddenSummary`, `allHidden` and `empty`. For a line,
the `total` that `cellName` gets is `undefined`. Two members are its own:

```ts
/**
 * "Combined chart. 1 bar series: Deployments. 1 line series: Error rate. 12
 * points from Week 1 to Week 12. Use the arrow keys to inspect values."
 */
summary: (context: {
  readonly bars: readonly BarChartSeries[]
  readonly lines: readonly LineChartSeries[]
  readonly points: readonly BarChartPoint[]
}) => string
/** Legend text when the lines have their own axis. "Error rate (Errors per 1,000 requests)" */
legendItem: (seriesLabel: string, axisLabel: string) => string
```

### v-model contracts

`v-model:valuesTableOpen` and `v-model:hiddenSeries`, as in the bar chart.

### Events, callbacks, slots, and exposed methods

`activate`, `inspect` and the two model updates; slots `readout` and `empty`;
exposed `focusPoint` and `focusPlot`. All as in the bar chart. Readout rows carry
`kind` and `seriesIndex`, and `pattern` for a bar or `marker` and `dash` for a line.

## State model

As the [bar chart](/specs/bar-chart#state-model).

### Two axes {#combo-chart-axes}

- **Zero is one line.** Both axes include 0, and both zeros are at the same height.
  Each axis starts from the domain it would have alone. Its longer side, above or
  below zero, counts as 1 and its shorter side as a share of that. Both axes then get
  the larger share of the two on each side, times their own longer side. So a domain
  is only ever extended, and the units do not matter:

  | Bars alone | Lines alone | Bars' axis  | Lines' axis | Zero          |
  | ---------- | ----------- | ----------- | ----------- | ------------- |
  | 0 to 100   | 0 to 10     | 0 to 100    | 0 to 10     | At the bottom |
  | −20 to 100 | 0 to 10     | −20 to 100  | −2 to 10    | One sixth up  |
  | 0 to 100   | −10 to 10   | −100 to 100 | −10 to 10   | In the middle |
  | −100 to 0  | 0 to 10     | −100 to 100 | −10 to 10   | In the middle |

  The room this leaves empty is the price of not showing a positive rate below the
  bars' baseline. Ticks are then chosen for the extended range, at multiples of
  their step, so 0 always has one. In a plot so short that only the 0 would be left,
  the end farthest from it has one too.

- A `domain` without 0 is ignored with a development warning, as in the bar chart. A
  fixed `domain` is extended too when the zeros cannot line up otherwise, with a
  warning.
- **Hidden or missing series.** An axis stays, with its title, while all its series are
  hidden. Without a `domain`, an axis that has no shown values, or only zeros, does
  not move the zero of the other: its longer side is 1 and it takes the other's
  shares. When that is true of both, both run from 0 to 1.
- Each axis has its own ticks. Only the axis of the bars draws grid lines.
- **The reader can tell which axis a line uses:** the axis has a title, the legend
  item repeats it, and each value's text has its unit from `formatValue`. A missing
  axis `label` with two axes logs a development warning.
- Without `lineAxis` there is one scale and one format for both.

### Loading, empty, disabled, read-only, and error states

As the bar chart. The chart is empty without points, or when `bars` and `lines` are
both empty. With only one of them empty it still works, and the guide points to the
bar or line chart instead. A key used in both lists is dropped from `lines`, with a
development warning.

### Async behavior

None.

## Consumer data

As the bar chart: read by reference, missing means no entry, and records come back
unchanged and typed.

## Accessibility contract

### Semantics and relationships

The bar chart's grid, readout, status and table. Grid rows are the bar series and
then the line series, and columns are the points. The table has the same order, with
"Total" after the bars and before the lines, so it is not taken for a sum of
everything.

### Keyboard interaction

The [keys](/specs/bar-chart#bar-chart-keyboard) of the bar chart in `vertical`. Down
from the last bar series goes to the first line series. One Tab stop.

### Focus behavior

As the bar chart.

### Assistive technology expectations

As the bar chart. The unit is in the value text, so "Error rate, Week 4: 2.1 per
1,000" needs no knowledge of an axis.

## Rendering and customization

- Lines and markers are drawn over the bars, at the middle of each column, on a
  casing (`line-casing` and `marker-casing`), 1 pixel wider on each side and in
  `Canvas`. Without it a line would vanish on a solid bar, unstyled and in forced
  colors. A theme sets it to its surface color. A line
  has the line chart's gaps, dashes, markers and lone points.
- **Color by one count.** `data-series-index` runs on from the bars to the lines, so
  with up to three bar series the first line has a color of its own. After that the
  four colors repeat, and shape and casing tell a line from a bar. Markers, dashes and patterns
  count within their own list, so the first bar series is solid and the first line
  is a solid line with circles.
- Parts and state attributes are those of the two charts, with `data-kind` on
  `series`, `legend-item` and `readout-row`, and `axis-line-value` for the second
  axis.
- Geometry variables are the bar chart's under `--ghost-combo-chart-*`, and
  `--ghost-combo-chart-line-axis-size` (40 pixels, or what [long
  labels](/specs/line-chart#value-label-room) need, as for the other value axis). They follow the
  [text size](/specs/bar-chart#bar-chart-text-size) in the same way.

**Pointer.** The point is the nearest column. Within it, a marker whose 24-pixel box
holds the pointer comes first, then the bar segment under it, then the nearest
marker or segment. A press activates inside the box of the value it takes. Touch and
assistive clicks follow the bar chart.

## Environment behavior

### SSR and hydration

As the bar chart.

### Mobile and touch

As the bar chart. Two axes take room on a phone, so the example drops the axis
titles there and keeps the units in the values.

## Performance

Up to 8 series together × 60 points. The size entry must not exceed 18,000 bytes
gzip, and adding this chart must cost the whole package at most 7,000 bytes, since
nearly all of it is shared code.

## Composition

Built on the model, interaction and drawing helpers that the bar and line charts
share. It does not render those two components, because one grid must cover both.
Their public API does not change for it.

## Decisions {#combo-chart-decisions}

| Id  | Decision                                             | Alternative not taken                                                                       |
| --- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| O1  | A component of its own.                              | A `kind` on each series of the bar chart, so every bar chart would download the line code.  |
| O2  | `bars` and `lines` as two lists.                     | One mixed list, which loses the types and mixes the stacking order with the lines.          |
| O3  | A second axis appears only when the app asks for it. | Choosing it when values differ a lot, which would change the picture when the data changes. |
| O4  | Zeros of both axes always line up.                   | Free axes, where moving one makes any two series seem to cross or follow each other.        |
| O5  | The guide recommends two linked charts first.        | Presenting this as the normal way to compare two units.                                     |

## Test plan

| Invariant                                               | A violation                                    | Evidence                                                                                                                             |
| ------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Bars and markers of a point share one x position.       | A line shifted by half a column.               | Unit test of positions for one and several grouped bars; browser test at 375 and 960 pixels.                                         |
| Zero is at one height on both axes.                     | −5 on the line drawn above the bars' baseline. | Unit table with the four rows of [two axes](#combo-chart-axes), one and two fixed domains, only zeros, one axis hidden, both hidden. |
| Every value is tied to its own unit.                    | A rate read with the bars' format.             | Vue test of cell names, readout, table, ticks and legend, with one and two axes.                                                     |
| Totals add up bars only.                                | "Total" that includes the error rate.          | Vue test with a hidden bar series and a missing value.                                                                               |
| The arrow keys pass every series once.                  | Down skips the lines.                          | Browser test of every key, with a missing value on each side, in both directions.                                                    |
| `kind` narrows `series` in events, callbacks and slots. | A cast is needed to read a line's own fields.  | Type test with two extended records in `activate`, `activatable`, both `formatValue` callbacks and the readout.                      |

Also: a line across a solid bar, compared by pixels unstyled and in forced colors; legend, links and image export as in the bar chart, server rendering and
hydration, 200% text size, forced colors and axe. Manual before `stable`: the bar
chart's checks, and whether the unit is heard with each value.

## Documentation plan

`docs/components/combo-chart.md` with one axis (sales and plan), two axes, and first
of all the same data as two linked charts with advice on choosing.

## Compatibility and release impact

Additive and `experimental`, with a minor Changeset for `@ghostvue/vue`. It reuses
exported types of the bar and line charts, so a change to those reaches it.

## Open architectural questions

None.

## Approval {#approval}

Approved by @zprue743 on 2026-12-25, as merged in [PR #1099](https://github.com/zprue743/ghostvue/pull/1099), with a correction in [PR #1102](https://github.com/zprue743/ghostvue/pull/1102), after an
independent review whose blocking findings were all applied. Decisions O1 to O5 are
accepted as written. This is design approval of the public API only. It is not
merge approval of any implementation.
