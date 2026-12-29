---
schemaVersion: 1.0.0
component: GhostBulletChart
components:
  - GhostBulletChart
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-25, accepting each of the decisions U1–U4 as written, after an independent review; the specification merged in PR #1099: https://github.com/zprue743/ghostvue/pull/1099. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-bullet-chart.manifest.json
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

# GhostBulletChart specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` and implemented as `experimental`. The maintainer approved this
> specification on 2026-12-25, accepting each of the [decisions](#bullet-chart-decisions) as
> written; see [Approval](#approval).

> **Amendment (approved 2026-12-29 and implemented for 0.10.0):** an opt-in stylesheet, `recipes/bullet-chart.css`, in place
> of the example CSS to copy. See
> [Recipes for the other six charts](/specs/line-chart#chart-recipes-amendment) in the
> line chart.

## Purpose and user problems

"27 of 40 closed, and who got us there?" is one amount, made of parts, against a
target. `GhostBulletChart` draws it as one horizontal bar with a mark for the
target and, if wanted, shaded ranges such as "Poor" and "Good". A small table
below says every number.

It covers two things app builders ask for by different names: a **bullet chart**
(one part and a target) and a **stacked meter** (several parts of a total). Today
apps fake both with stacked `GhostProgress` bars, which announce a running task.

| To show                                             | Use                                 |
| --------------------------------------------------- | ----------------------------------- |
| One measurement in a fixed range, such as a battery | A meter                             |
| An amount against a target, whole or in parts       | `GhostBulletChart`                  |
| How a few parts share one whole                     | [`GhostPieChart`](/specs/pie-chart) |
| The same amounts for several categories or periods  | [`GhostBarChart`](/specs/bar-chart) |

## Non-goals

- **Several bars on one scale.** Use the bar chart in rows with a reference line,
  or give several bullet charts the same `max`.
- **Interaction, a vertical form, and motion between updates.**
- **Judging the result.** The chart says "3 over Goal". Whether that is good is
  for the app to say.
- **Negative amounts.**

## Public API

Exports from `@ghostvue/vue`: `GhostBulletChart` and the types
`GhostBulletChartProps`, `GhostBulletChartSegment`, `GhostBulletChartTarget`,
`GhostBulletChartRange`, `GhostBulletChartMessages` and `GhostBulletChartSlots`.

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

### Props and configuration

| Prop          | Type                                 | Default                     | Contract                                                                                                                                                                              |
| ------------- | ------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`       | `string`                             | required                    | The title. Rendered as the table's caption.                                                                                                                                           |
| `segments`    | `readonly GhostBulletChartSegment[]` | required                    | The parts, from the start of the bar. One segment gives a plain bullet chart.                                                                                                         |
| `target`      | `GhostBulletChartTarget`             | omitted                     | A mark across the bar, and a "Goal" row.                                                                                                                                              |
| `ranges`      | `readonly GhostBulletChartRange[]`   | `[]`                        | Shaded areas behind the bar, each up to its `to`. Ascending, three at most.                                                                                                           |
| `max`         | `number`                             | automatic                   | End of the scale, which starts at 0. It is not a limit and has no row: pass a capacity as `target`. Automatic is the largest of the total, the target and the last range, rounded up. |
| `details`     | `'visible' \| 'hidden'`              | `'visible'`                 | `hidden` hides the table from view and keeps it for assistive technology. Only for an app that shows the same numbers itself.                                                         |
| `formatValue` | `(value: number) => string`          | `Intl.NumberFormat(locale)` | Text for every number.                                                                                                                                                                |
| `locale`      | `string`                             | `'en-US'`                   | Locale of the default formatter.                                                                                                                                                      |
| `messages`    | `Partial<GhostBulletChartMessages>`  | English defaults            | Text overrides, merged over the defaults.                                                                                                                                             |

```ts
export interface GhostBulletChartSegment {
  readonly key: string
  readonly label: string
  /** `undefined` or `null` is missing: "No data". 0 is a value. */
  readonly value: number | null | undefined
  /** Overrides the fill pattern assigned by position. */
  readonly pattern?: BarChartPattern
}

export interface GhostBulletChartTarget {
  readonly value: number
  /** "Goal" */
  readonly label: string
}

export interface GhostBulletChartRange {
  /** Upper end. The range starts where the one before it ends, or at 0. */
  readonly to: number
  /** "Good" */
  readonly label: string
}

export interface GhostBulletChartMessages {
  /** "No data" */
  noData: string
  /** Column headers. "Part", "Value" */
  partColumn: string
  valueColumn: string
  /** Row name of the sum, shown with two or more segments. "Total" */
  total: string
  /** "27, incomplete" */
  incompleteTotal: (valueText: string) => string
  /** Row name of the comparison. "Compared with Goal" */
  comparison: (target: GhostBulletChartTarget) => string
  /** "13 remaining", "3 over", "Reached" */
  remaining: (valueText: string) => string
  over: (valueText: string) => string
  reached: string
  /** Value text of a range's row. "30 to 40", or "30 to 40, total is here" */
  rangeText: (from: string, to: string, holdsTotal: boolean) => string
  /** Total text when the bar is cut off. "55, beyond the scale of 50" */
  beyondScale: (valueText: string, maxText: string) => string
  /** "No data to chart" */
  empty: string
}
```

### v-model contracts

None.

### Events, callbacks, slots, and exposed methods

No events and no exposed methods. Slot: `empty`.

## State model

A pure function of the props.

- **Total.** The sum of the measured segments, by the bar chart's rules, marked
  incomplete when one is missing. Segment lengths are on the scale from 0 to
  `max`, so they add up to the total's length.
- **Comparison.** With a target and a measured total: the difference, in words. An
  incomplete total is compared too, and the total's own text says that it is
  incomplete.
- **Ranges.** Every range has a row, so each shaded area is named. The one that holds
  the total says so. A total exactly on a boundary belongs to the lower range, because
  `to` is included. A total above the last range is in none.

### Loading, empty, disabled, read-only, and error states

| Input                                      | Drawing                                                                         | Text                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Every segment is 0                         | No bar. The target and ranges stay.                                             | "0" for each, total "0", "40 remaining"                                              |
| A segment is missing                       | The other segments, then a dashed end mark                                      | "No data", total "18, incomplete"                                                    |
| Nothing is measured                        | Target and ranges only                                                          | "No data" everywhere, no comparison, and no range holds the total                    |
| The total or target is above a given `max` | The bar is cut at the end with `data-clipped`. A target beyond it is not drawn. | The real numbers, and "55, beyond the scale of 50" for the total. Development warns. |
| A segment is negative                      | No bar, because lengths would no longer add up                                  | Every value as given, and the total. No comparison, and no range holds it            |
| No segments                                | The `empty` slot only                                                           | —                                                                                    |

A value that is not finite is missing. A target that is not finite is ignored,
and so is a `max` or a range that is not finite and above 0. Ranges that are not
ascending are all ignored. Each case logs a development warning. Without a usable
number the automatic scale is 0 to 1.

### Async behavior

None.

## Consumer data

Read by reference, never changed or cloned. The first of two equal keys wins, with
a development warning.

## Accessibility contract

### Semantics and relationships

- The bar is `aria-hidden="true"`. `role="meter"` holds one value and cannot name
  parts or a target, so the numbers are a table instead.
- A native `<table>` with a caption, column headers and one `<th scope="row">`
  for each segment, with a decorative sample of its fill. A `<tfoot>` has the
  total (with two or more segments), the target, the comparison and one row for each
  range, each only when it applies. With one segment, that segment's text takes the
  part of the total's.

### Keyboard interaction

None.

### Focus behavior

None.

### Assistive technology expectations

A screen reader reads a table: "Platform, 18", "Design, 9", "Total, 27", "Goal,
40", "Compared with Goal, 13 remaining". Changes are not announced.

## Rendering and customization

`data-part`: `root`, `bar`, `range`, `segment`, `incomplete-mark`, `target`,
`table`, `row`, `sample`, `total`, `comparison` and `empty`. State:
`data-series-index` and `data-pattern` on `segment` and its `sample`, not on `row`, so
a series color never reaches the text;
`data-range-index` on `range` and its `row`; `data-current` on the row of the range
that holds the total; `data-missing` on `row`; `data-incomplete` on
`total`; `data-clipped` on `bar`; `data-comparison="remaining | over | reached"`
on the root, for an app that colors the result and says it in its own words.

- Patterns and colors follow the bar chart. Neighboring segments have a 1-pixel
  gap.
- The target is a line taller than the bar, so it stays visible over a filled
  one, 3 pixels thick in `currentColor`, on a casing 1 pixel wider on each side in
  `Canvas`, as the [reference lines](/specs/bar-chart#bar-chart-additions-reference) of
  the bar chart have.
- Ranges are fills of `currentColor` that get lighter toward the end, with a thin
  line at each boundary, so their edges show in forced colors.
- Positions are percentages from the inline start. So the bar fills from the
  right in right-to-left text and needs no measurement.

## Environment behavior

### SSR and hydration

The same markup on server and client.

### Mobile and touch

Nothing to tap.

## Performance

About three elements per segment and no observers. Meant for up to six segments,
where patterns are distinct. The size entry must not exceed 4,000 bytes gzip,
and the whole package may grow by at most 3,000 bytes.

## Composition

Uses the bar chart's patterns, total and scale helpers. It does not use the
meter: that has levels and one value, this has parts and a target.

## Decisions {#bullet-chart-decisions}

| Id  | Decision                                                  | Alternative not taken                                                                           |
| --- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| U1  | One component for the bullet chart and the stacked meter. | Two components that differ only in the number of segments.                                      |
| U2  | A table, and no `meter` role.                             | `role="meter"` for one segment only, so adding a second segment would change what is announced. |
| U3  | The table is visible by default.                          | Hidden by default, which leaves sighted readers matching patterns to nothing.                   |
| U4  | The difference in words, without a judgment or color.     | Green and red by the sign. Going over a budget and over a sales goal are not the same.          |

## Test plan

| Invariant                                                       | A violation                                                       | Evidence                                                                                    |
| --------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Segment lengths add up to the total on the scale of the target. | A full bar for 27 of 40.                                          | Unit test of offsets with and without `max`; browser test of the measured boxes.            |
| A total above the target or `max` is said, never hidden.        | 43 of 40 shown as a full bar and "Reached".                       | Unit table: below, exactly on and above the target and `max`.                               |
| Zero, missing and nothing measured read differently.            | "40 remaining" when nothing is known.                             | Vue test of every row in the table above.                                                   |
| The range is right on its boundary.                             | 30 reported in "Good, 30 to 40", or a shaded area without a name. | Unit test at each boundary; Vue test of one row for each range, also with nothing measured. |
| The target is visible without color.                            | A target hidden by the bar in forced colors.                      | Visual check in forced colors and grayscale, target inside and beyond the bar.              |

Also: one segment (no total row), 0.1 + 0.2, right-to-left, SSR and hydration, 200%
text size, type tests and axe with `details` visible and hidden. Manual before
`stable`: the table with NVDA in Firefox and VoiceOver in Safari.

## Documentation plan

`docs/components/bullet-chart.md` with a goal split by team, storage by file type
with the capacity as its target, a single amount with ranges, several charts sharing one `max`, and the table above for choosing.

## Compatibility and release impact

Additive and `experimental`, with a minor Changeset for `@ghostvue/vue`. No theme
change.

## Open architectural questions

None.

## Approval {#approval}

Approved by @zprue743 on 2026-12-25, as merged in [PR #1099](https://github.com/zprue743/ghostvue/pull/1099), after an
independent review whose blocking findings were all applied. Decisions U1 to U4 are
accepted as written. This is design approval of the public API only. It is not
merge approval of any implementation.
