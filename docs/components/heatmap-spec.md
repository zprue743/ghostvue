---
schemaVersion: 1.0.0
component: GhostHeatmap
components:
  - GhostHeatmap
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-25, accepting each of the decisions H1–H5 as written, after an independent review; the specification merged in PR #1099: https://github.com/zprue743/ghostvue/pull/1099. zprue743 approved the values of the themed color tokens on the same day. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-heatmap.manifest.json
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

# GhostHeatmap specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` and implemented as `experimental`. The maintainer approved this
> specification on 2026-12-25, accepting each of the [decisions](#heatmap-decisions) as
> written, and the values of the new [color tokens](#heatmap-colors); see
> [Approval](#approval).

> **Amendment (approved 2026-12-29 and implemented for 0.10.0):** an opt-in stylesheet, `recipes/heatmap.css`, in place
> of the example CSS to copy. See
> [Recipes for the other six charts](/specs/line-chart#chart-recipes-amendment) in the
> line chart.

## Purpose and user problems

"When do requests come in?" has two answers at once: the day and the hour.
`GhostHeatmap` shows a number for each pair as a grid of shaded cells. The shade
shows the pattern, and the number itself is in the cell, or one key press away when
the cells are too small for it.

A heatmap made by hand from a table has either a Tab stop for each of 168 cells or
none, and usually no way to get a number without a mouse.

## Non-goals

- **Scales with a middle,** such as below and above a plan, and scales that are not
  even steps by default. An app can pass its own [`thresholds`](#heatmap-levels).
- **States instead of numbers,** such as passed and failed. A shade says "more", not
  "different". Use a table with badges.
- **Sorting, totals, clustering, merged cells and editing.** Use the data grid to edit.
- **A calendar layout** with month borders. A year of days works as weeks by weekdays.
- **Virtualization.**

## Public API

Exports from `@ghostvue/vue`: `GhostHeatmap` and the types `GhostHeatmapProps`,
`GhostHeatmapLevel`, `GhostHeatmapMessages`, `GhostHeatmapActivation`,
`GhostHeatmapReadoutSlotProps` and `GhostHeatmapExposed`.

Data has the shape of the other charts: `points` are the columns and `series` the
rows. One dataset can be shown as lines, bars or a heatmap.

```vue
<GhostHeatmap
  label="Requests by weekday and hour"
  :points="hours"
  :series="weekdays"
  series-label="Weekday"
/>
```

### Props and configuration

| Prop          | Type                                                                                     | Default                     | Contract                                                                                        |
| ------------- | ---------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------- |
| `label`       | `string`                                                                                 | required                    | Accessible name of the grid. Use the visible title.                                             |
| `points`      | `readonly TPoint[]`                                                                      | required                    | Columns, `LineChartPoint` records.                                                              |
| `series`      | `readonly TSeries[]`                                                                     | required                    | Rows, `LineChartSeries` records. `marker` and `dash` are ignored.                               |
| `seriesLabel` | `string`                                                                                 | omitted                     | Text of the corner cell, above the row names.                                                   |
| `showValues`  | `boolean`                                                                                | `true`                      | Prints each number in its cell. When `false`, a readout above the grid shows the inspected one. |
| `valueDomain` | `readonly [number, number]`                                                              | automatic                   | Range that the levels divide. Automatic is the smallest and largest value, with round ends.     |
| `thresholds`  | `readonly number[]`                                                                      | automatic                   | One to four rising numbers where a new level starts. Replaces the even steps.                   |
| `formatValue` | `(value: number, observation?: LineChartMeasuredObservation<TSeries, TPoint>) => string` | `Intl.NumberFormat(locale)` | Text for cells, names, readout and legend. Without an observation for the legend.               |
| `messages`    | `Partial<GhostHeatmapMessages>`                                                          | English defaults            | Text overrides, merged over the defaults.                                                       |

Also `locale`, `dir`, `activatable` and `openedPoint`, as in the
[line chart](/specs/line-chart#props-and-configuration).

```ts
/** One shade and the numbers it stands for. */
export interface GhostHeatmapLevel {
  /** 0 for the lowest. */
  readonly index: number
  /** Included. `undefined` when the first level is open below. */
  readonly from: number | undefined
  /** `undefined` when the last level is open above. */
  readonly to: number | undefined
  /** The last level of a scale with an end includes it. */
  readonly includesTo: boolean
}

export interface GhostHeatmapMessages {
  /** "Monday, 09:00: 42", or "Monday, 09:00: No data" */
  cellName: (observation: LineChartObservation, valueText: string) => string
  /**
   * "Heatmap, 7 rows: Monday to Sunday. 24 columns: 00:00 to 23:00. Values
   * from 0 to 310. Use the arrow keys to inspect values."
   */
  summary: (context: {
    readonly series: readonly LineChartSeries[]
    readonly points: readonly LineChartPoint[]
    /** Formatted. `undefined` when nothing is measured. */
    readonly lowest: string | undefined
    readonly highest: string | undefined
  }) => string
  /**
   * Legend text of a level. "0 to under 100", "Under 50", "300 or more",
   * "200 to 300" with `includesTo`, and "42" when `from` equals `to`.
   */
  level: (
    level: GhostHeatmapLevel,
    fromText: string | undefined,
    toText: string | undefined,
  ) => string
  /** Legend name. "Scale" */
  legendLabel: string
  // noData, activateHint, noDataToOpen, notOpenable and empty, with the line
  // chart's texts
}

/** Keys, records and value, as in the line chart. `origin` is always 'plot'. */
export type GhostHeatmapActivation<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> = LineChartActivation<TSeries, TPoint>

export interface GhostHeatmapReadoutSlotProps<
  TSeries extends LineChartSeries = LineChartSeries,
  TPoint extends LineChartPoint = LineChartPoint,
> extends LineChartObservation<TSeries, TPoint> {
  /** `formatValue` output, or `messages.noData`. */
  readonly text: string
  /** `undefined` for a missing value. */
  readonly level: GhostHeatmapLevel | undefined
}
```

### v-model contracts

None.

### Events, callbacks, slots, and exposed methods

- `activate(activation)`, once for each activation of a measured, activatable cell.
- Slot `readout` (`GhostHeatmapReadoutSlotProps<TSeries, TPoint>`) with `showValues`
  off, and slot `empty`.
- Exposed `focusPoint(ref)` and `focusPlot()`, as in the line chart.

## State model

The Tab stop follows the [line chart](/specs/line-chart#state-model): kept by keys,
moved to the same place when its row or column is gone, and followed by focus.

### Levels {#heatmap-levels}

- **Automatic.** Two to five equal steps of 1, 2 or 5 times a power of ten that
  cover the range from the smallest to the largest value. Zero is not forced into
  it. When all values are equal there is one level,
  whose `from` and `to` are that value.
- **Fixed.** With `valueDomain` the levels cover exactly that range, so two heatmaps can
  be compared. They use the smallest such step that needs at most five levels, and the
  first and last level are cut at the ends of the range: `[0, 70]` gives 0, 20, 40, 60
  and 70. A value outside gets the first or last level, and the legend then shows that
  level as open: "Under 20" or "60 or more".
- **`thresholds`** win over `valueDomain`. The first level is open below and the last
  is open above. A list that is empty, too long, not finite or not rising is ignored,
  with a development warning.
- A value on a boundary belongs to the higher level, except the end of the last one.
- Five shades at most, because more cannot be matched to a legend by eye.

### Loading, empty, disabled, read-only, and error states

- **Missing is not low.** A missing value has no level. Its cell says "No data" to
  assistive technology, shows an em dash when values are shown, and has a dashed
  border. A zero has its level and "0".
- **Empty** (no points or no series) renders the `empty` slot only. A grid without any
  value shows cells without data and no legend.
- Wrong input follows the line chart's
  [invariants](/specs/line-chart#props-and-configuration).

### Async behavior

None.

## Consumer data

As the [line chart](/specs/line-chart#consumer-data).

## Accessibility contract

### Semantics and relationships

- A native `<table role="grid" aria-readonly="true">` named by `label` and described
  by the hidden summary. Point labels are column headers and series labels are row
  headers. The heatmap **is** the table of exact values, so there is no second one.
- Every value is a `<td role="gridcell">` whose `aria-label` is `messages.cellName`.
  The name has the row and the column, because not every screen reader reads headers
  while arrow keys move the focus.
- With `showValues` off, the readout is `aria-hidden` and repeats the focused cell.
- The legend is a list of the levels with their ranges as text.
- The table scrolls sideways in its own region when it is too wide. When a cell
  gets focus, the component scrolls that region until the cell is clear of the row
  headers. It reads the boxes at that moment, because a stylesheet decides whether the
  headers are sticky.

### Keyboard interaction

One Tab stop. In LTR:

| Key                  | Behavior                                                |
| -------------------- | ------------------------------------------------------- |
| Arrow keys           | The next cell in that direction. Stops at the edges.    |
| Home / End           | First / last cell of the row                            |
| Ctrl+Home / Ctrl+End | First cell of the first row / last cell of the last row |
| Enter                | Activate; or announce `noDataToOpen` or `notOpenable`   |
| Escape               | Hide the readout while it shows; otherwise not handled  |

Headers are not stops. In RTL the columns run from the right, and Left and Right
follow the screen.

### Focus behavior

As the line chart: real focus on the cell, `data-focus-visible`, and focus on the
activated cell before `activate` is emitted.

### Assistive technology expectations

Moving through cells reads "Monday, 09:00: 42". Some screen readers may read the
headers as well as the name. That is one of the manual checks.

## Rendering and customization

`data-part`: `root`, `summary`, `legend`, `legend-item`, `legend-sample`,
`readout-band`, `readout`, `scroller`, `grid`, `column-header`, `row-header`, `row`,
`cell`, `value`, `status` and `empty`. State on `cell`: `data-level`, `data-missing`,
`data-activatable`, `data-opened`, `data-inspected` and `data-focus-visible`;
`data-level` on `legend-item`; `data-values="shown | hidden"` and
`data-level-count` on the root.

Cells are HTML and not SVG, so the image export of the other charts does not cover
the heatmap. Cells are at least 24 pixels in both directions. Without a stylesheet
the numbers show and the shades do not.

### Colors {#heatmap-colors}

The headless component ships no colors. The themes have five tokens,
`chart.scale.0` to `chart.scale.4`, and a text color for each, in the shared palette
sheet as the [series colors](../plans/series-color-tokens.md) are. This contract sets
what they must meet, in every flagship palette and mode:

- text on its level has at least 4.5:1;
- the shades change in lightness in one direction only, so the order survives any
  color vision and a grayscale print;
- neighboring levels can be told apart side by side, with a contrast of at least 1.7:1.

These are the values, approved on 2026-12-25 and in the themes since `0.9.0`:

| Token           | Light shade | Its text  | Dark shade | Its text  |
| --------------- | ----------- | --------- | ---------- | --------- |
| `chart.scale.0` | `#d7e8fa`   | `#0f172a` | `#12283e`  | `#f8fafc` |
| `chart.scale.1` | `#88b3e0`   | `#0f172a` | `#204f7b`  | `#f8fafc` |
| `chart.scale.2` | `#3d86cc`   | `#0f172a` | `#1e74bf`  | `#f8fafc` |
| `chart.scale.3` | `#005ea4`   | `#f8fafc` | `#5d9fe2`  | `#0f172a` |
| `chart.scale.4` | `#003967`   | `#f8fafc` | `#aad1f9`  | `#0f172a` |

One blue, from faint to strong: strong is dark on a light page and bright on a dark
page. The text tokens are `chart.scale.0.text` to `chart.scale.4.text`
(`--ghost-chart-scale-0-text`), and both text colors are the values of `text.default`.

Measured with `culori`: WCAG 2 contrast, lightness in OKLCH, and CIEDE2000 after
full-strength protanopia, deuteranopia and tritanopia filters.

| Requirement                               | Light                              | Dark                               |
| ----------------------------------------- | ---------------------------------- | ---------------------------------- |
| Text on its shade, at least 4.5:1         | 14.29 / 8.14 / 4.66 / 6.40 / 11.27 | 14.35 / 8.14 / 4.66 / 6.40 / 11.22 |
| Lightness goes one way                    | .92 / .75 / .61 / .47 / .34        | .27 / .42 / .55 / .69 / .85        |
| Contrast between neighbors                | 1.75 to 1.76                       | 1.75 to 1.76                       |
| Neighbors in the worst vision, dE00       | 11.4 or more                       | 12.5 or more                       |
| Contrast of the faintest and `surface.bg` | 1.25                               | 1.25                               |

- **Every palette has the same shades,** like the series colors and the status tones.
  Shades made from `primary` were not chosen: mono has no hue, and a new brand color
  would change every heatmap and need its own check.
- **On a muted panel** the faintest shade nearly blends in, at 1.07:1 to 1.08:1. It
  keeps its number, and a cell without data has a dashed border, so the two are not
  confused. The guide says to put a heatmap on the page or card background.
- **Fewer than five levels** are spread over the tokens by `data-level-count`, so that
  the highest level always has the strongest shade: 4 alone; 0 and 4; 0, 2 and 4;
  0, 1, 3 and 4.
- **`pnpm contrast` checks three rules,** so that a custom palette which breaks them
  fails: text on its shade at 4.5:1, neighbors at 1.7:1, and shades in one direction.
- **An app overrides** the custom properties, as with the series colors. `defineTheme`
  gets no new input.
  An amendment approved for `0.10.0` adds one:
  [`chartScaleHue`](../adr/0008-define-theme.md#chart-scale-hue-amendment) gives the shades
  another hue and keeps their contrast steps. The rules above don't change, and the built-in
  themes keep these values.

In forced colors a stylesheet maps the shades to `Canvas` and their text to
`CanvasText`.

A shade alone never carries a number. **In forced colors** shades are gone. With
`showValues` the numbers remain. Without it only the readout and the names do, so the
example turns values on there where cells have room, and the guide states the limit
where they do not.

**Pointer.** Hover inspects the cell. A mouse or pen click on a cell focuses and
activates it. The first tap focuses, and a tap on the focused cell activates it, so a
reader with hidden values sees the number before anything opens. A bare click from
assistive technology activates its cell.

The readout is in a reserved band above the grid, as in the line chart. It names the
row, the column and the value, stays while the pointer is in the band, and closes with
Escape. A pointer on its way up from a lower row crosses other cells. So the
readout of a lower row cannot be reached by hovering alone. Keyboard focus holds a cell's
readout while the pointer is in the band, and so does a press on a cell that is not
activatable. This is a narrower guarantee under [WCAG
1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) than
the line chart's. As for [horizontal bars](/specs/bar-chart#bar-chart-readout), a check
with a screen magnifier at 400% is due before the component leaves `experimental`. With
values shown there is no readout and no such limit.

## Environment behavior

### SSR and hydration

The full table is in the server markup. Layout needs no
measurement.

### Mobile and touch

The table scrolls inside its region in both layouts; the page does not. Row headers
stay in view in the example.

## Performance

Up to 2,000 cells (a year of days is 371). Above that, development logs a warning.
A key press updates two cells and not the table. Listeners are on the grid. The size
entry must not exceed 8,000 bytes gzip, and the whole package may grow by at most 6,000
bytes.

## Composition

Shares indexing, moves, Tab stop repair, activation and the Escape handling of the
readout with the other charts. It does not use `GhostTable` or `GhostDataGrid`: the
first has no cell focus, and the second is for editing and has columns of different
kinds.

## Decisions {#heatmap-decisions}

| Id  | Decision                                          | Alternative not taken                                                                                  |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| H1  | A real table with shaded cells.                   | An SVG with a grid over it and a second table, as in the other charts. Here rows and columns are real. |
| H2  | `points` and `series`, as in the other charts.    | `columns` and `rows`, which read better here and make the same data need a second shape.               |
| H3  | Numbers are shown by default.                     | Hidden by default, which looks calmer and leaves the reader guessing from a shade.                     |
| H4  | Up to five steps, with a legend that has numbers. | A continuous gradient, from which nobody can read a value.                                             |
| H5  | Missing cells look and read different from zero.  | The lowest shade for both.                                                                             |

## Test plan

| Invariant                                        | A violation                                     | Evidence                                                                                                                                           |
| ------------------------------------------------ | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every cell states row, column and exact value.   | A name such as "level 3".                       | Browser test of role and name in Chromium, Firefox and WebKit, with values shown and hidden.                                                       |
| One Tab stop, and every cell is reachable.       | 168 Tab stops, or arrows that stop at a gap.    | Browser test of every key in both directions, with real focus.                                                                                     |
| Missing is not zero.                             | An empty cell with the lowest shade.            | Vue test of both, in cell, name, readout and legend.                                                                                               |
| Legend and cells agree.                          | 100 shaded as "0 to under 100".                 | Unit table: each boundary, equal values, negative values, fixed ranges that a step does not divide, values outside them, own and wrong thresholds. |
| A focused cell is visible.                       | Focus under the fixed row header or off screen. | Browser test at 375 pixels, moving to the last column and back.                                                                                    |
| The number can be read before it opens a record. | The first tap opens a dialog.                   | Touch test with hidden values.                                                                                                                     |

Also: rows and columns removed while focused, `focusPoint` after a dialog, server
rendering and hydration, 200% text size, forced colors, type tests with extended
records, and axe. Manual before `stable`: NVDA with Firefox and VoiceOver with Safari
for the switch to focus mode, headers read twice, "No data", and the magnifier check.

## Documentation plan

`docs/components/heatmap.md` with weekdays by hours, a year of days with hidden
values, own thresholds, drill-down, and when a table is enough.

## Compatibility and release impact

Additive and `experimental`, with a minor Changeset for `@ghostvue/vue`. The tokens
are a separate, additive change to `@ghostvue/themes`. The records are the line
chart's types, so a change to those reaches it.

## Open architectural questions

None.

## Approval {#approval}

Approved by @zprue743 on 2026-12-25, as merged in [PR #1099](https://github.com/zprue743/ghostvue/pull/1099), after an
independent review whose blocking findings were all applied. Decisions H1 to H5 are
accepted as written. @zprue743 approved the values of the
[color tokens](#heatmap-colors) separately, on the same day. This is design approval
only. It is not merge approval of any implementation.
