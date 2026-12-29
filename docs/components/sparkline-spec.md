---
schemaVersion: 1.0.0
component: GhostSparkline
components:
  - GhostSparkline
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-25, accepting each of the decisions P1–P4 as written, after an independent review; the specification merged in PR #1099: https://github.com/zprue743/ghostvue/pull/1099. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-sparkline.manifest.json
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

# GhostSparkline specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` and implemented as `experimental`. The maintainer approved this
> specification on 2026-12-25, accepting each of the [decisions](#sparkline-decisions) as
> written; see [Approval](#approval).

> **Amendment (approved 2026-12-29 and implemented for 0.10.0):** an opt-in stylesheet, `recipes/sparkline.css`, in place
> of the example CSS to copy. See
> [Recipes for the other six charts](/specs/line-chart#chart-recipes-amendment) in the
> line chart. With it a sparkline has the first series color, not the color of the text
> around it.

## Purpose and user problems

A tile, a table row or a sentence says "18 closed this week". The reader also
wants to know which way that has been heading. `GhostSparkline` draws that
trend at the size of a word: one line, no axes, no Tab stop, and a text summary
for people who cannot see it.

[`GhostLineChart`](/specs/line-chart) can be made small, but it always brings a
legend, axes and a values table, and by default two Tab stops. Twenty table rows would add
forty Tab stops. App builders have asked for a small component that takes a
plain list of numbers.

## Non-goals

- **Reading one value.** There is no hover, focus or activation. Exact values
  live next to the sparkline, or in the line chart or table it leads to.
- **Several series, axes, labels, reference lines and bars.** Those are the
  line and bar charts.
- **A KPI tile.** The app puts the sparkline in its own layout. A sparkline
  never says whether a change is good.

## Public API

Exports from `@ghostvue/vue`: `GhostSparkline` and the types
`GhostSparklineProps`, `GhostSparklineSummary` and `GhostSparklineMessages`.

```vue
<GhostSparkline label="Platform closures" :values="[4, 5, null, 6]" />
```

### Props and configuration

| Prop          | Type                                       | Default                     | Contract                                                                                                                                       |
| ------------- | ------------------------------------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`       | `string`                                   | required                    | What the trend shows. Starts the accessible name.                                                                                              |
| `values`      | `readonly (number \| null \| undefined)[]` | required                    | In order, evenly spaced. `null` and `undefined` are missing values: a gap in the line.                                                         |
| `valueDomain` | `readonly [number, number]`                | automatic                   | Bottom and top of the drawing. Automatic is the smallest and largest value, extended to include 0. Pass it to compare several sparklines.      |
| `formatValue` | `(value: number) => string`                | `Intl.NumberFormat(locale)` | Text for the values in the summary.                                                                                                            |
| `locale`      | `string`                                   | `'en-US'`                   | Locale of the default formatter.                                                                                                               |
| `dir`         | `'ltr' \| 'rtl'`                           | `undefined`                 | The first value is on the left, or on the right in `rtl`. When omitted, read from the computed `direction` once after mount, as in the charts. |
| `messages`    | `Partial<GhostSparklineMessages>`          | English defaults            | Text overrides, merged over the defaults.                                                                                                      |

```ts
export interface GhostSparklineSummary {
  readonly label: string
  /** Positions in `values`, measured and missing. */
  readonly count: number
  readonly missing: number
  /** Formatted. `undefined` when nothing is measured. */
  readonly first: string | undefined
  readonly last: string | undefined
  readonly lowest: string | undefined
  readonly highest: string | undefined
  /** The last position has no value, so `last` is older than the end. */
  readonly endsMissing: boolean
}

export interface GhostSparklineMessages {
  /**
   * "Platform closures: from 4 to 6, lowest 4, highest 6, 1 of 4 values
   * missing." When the last position is missing: "…, 1 of 4 values missing,
   * including the latest." One measured value and
   * none missing: "Platform closures: 4." One of several: "Platform closures: 4,
   * 3 of 4 values missing, including the latest." Nothing
   * measured: "Platform closures: No data."
   */
  summary: (summary: GhostSparklineSummary) => string
}
```

Native attributes, `class` and `style` fall through to the root. When the text
beside the sparkline already says the same, the app adds `aria-hidden="true"`.

### v-model contracts

None.

### Events, callbacks, slots, and exposed methods

None.

## State model

A pure function of the props, except the direction read after mount.

### Loading, empty, disabled, read-only, and error states

- **A gap stays a gap.** The line breaks at a missing value, also at the start
  and the end, so the drawing keeps its full width for positions with no data.
- **A lone value is a dot.** A measured value with no measured neighbor has no
  line, so it is drawn as a dot as wide as the line is thick, but at least 4
  pixels.
- **Nothing measured** renders the root with its name and no line. An app
  that wants visible text shows "No data" itself.
- **Invalid values.** A value that is not finite is treated as missing, with a
  development warning. A `valueDomain` that is not finite and ascending is
  ignored, with a warning. A value outside a given domain is drawn at the edge,
  and the summary still states it.
- **A flat series** draws a straight line. All zeros draw it at the bottom.

### Async behavior

None. The app shows its own skeleton while it loads.

## Consumer data

A plain array, read by reference and never changed. A `GhostLineChart` series is
sparse, so the documentation shows the one line that turns `points` and `values`
into this array.

## Accessibility contract

### Semantics and relationships

```html
<span
  data-part="root"
  role="img"
  aria-label="Platform closures: from 4 to 6, lowest 4, highest 6, 1 of 4 values missing."
>
  <svg data-part="drawing" aria-hidden="true" width="96" height="24">…</svg>
</span>
```

The summary is the name, so it is read wherever the image is reached. It
describes the data and does not call it "up" or "down": the first and last value
say that without a judgment.

### Keyboard interaction

None.

### Focus behavior

None. The root is never focusable.

### Assistive technology expectations

A screen reader reads one image with the summary. A change is not announced.

## Rendering and customization

`data-part`: `root`, `drawing`, `line` (one path per run of values) and `point`
(a lone value). `data-empty` on the root when nothing is measured.

The drawing uses a fixed `viewBox` stretched to the box, with a stroke that does
not scale. So it needs no measurement, and CSS sets its size; without CSS it is
96 by 24 pixels. Everything is drawn in `currentColor` with a 2-pixel line. The
drawing has `overflow: visible`, so the line's thickness at the highest and lowest
values is not cut off. It can reach 1 pixel past the box.

There is no themed wrapper. In a theme it takes the text color around it, and an
app that wants a series color sets `color: var(--ghost-chart-series-0)`. In
forced colors `currentColor` follows the text color.

## Environment behavior

### SSR and hydration

The same markup on server and client. Without `dir`, a right-to-left page
mirrors the line right after mount; pass `dir` to have it right in the server
markup.

### Mobile and touch

Not a target. A sparkline inside a link or button is part of its name.

## Performance

At most one element per run of values plus three. No observers and no listeners,
because a table may hold hundreds. The supported length is 366 values. The size
entry must not exceed 2,000 bytes gzip, and the whole package may grow by at most
1,500 bytes.

## Composition

Reuses the line chart's scale, gap and path helpers, so a missing week looks the
same in both. The line chart does not change.

## Decisions {#sparkline-decisions}

| Id  | Decision                                                  | Alternative not taken                                                                                |
| --- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| P1  | A plain array with `null` for missing.                    | `points` and `series` as in the charts, which is a lot to write for a line without labels.           |
| P2  | The generated summary is the accessible name.             | A name from the app only, which usually ends up as "chart".                                          |
| P3  | Zero is on the scale unless `valueDomain` says otherwise. | Fitting the line to its values, which makes a change of 1% look like a collapse.                     |
| P4  | No interaction at all.                                    | A hover value, which a keyboard or touch reader would not get without a Tab stop for each sparkline. |

## Test plan

| Invariant                                                | A violation                                             | Evidence                                                                            |
| -------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A missing value is never drawn as 0 or bridged.          | `[4, 5, null, 6]` as one path.                          | Unit test of the paths; Vue test of one `line` and one `point`.                     |
| The summary counts missing values and names an old last. | "to 6" when the latest week has no data.                | Unit table: gap, lone value, missing start and end, one value, none, all zeros.     |
| It is not a Tab stop.                                    | Focus lands on a tile.                                  | Browser test that tabs past three sparklines.                                       |
| It is visible at any size.                               | A lone value that disappears or is stretched to a line. | Browser test of the dot's box at 48 and 480 pixels in Chromium, Firefox and WebKit. |
| Many can be on one page.                                 | One observer for each.                                  | Vue test that no `ResizeObserver` is created.                                       |

Also: negative values, a fixed domain, both directions, SSR and hydration, an
override of `messages.summary`, type tests for `null` in `values`, forced colors
and axe. Manual before `stable`: NVDA with Firefox and VoiceOver with Safari read
the image once, in a tile and in a table cell.

## Documentation plan

`docs/components/sparkline.md` with a tile, a table column that shares one
`valueDomain`, missing values, and when to use the line chart instead. The line
chart guide's "Small charts" section links to it.

## Compatibility and release impact

Additive and `experimental`, with a minor Changeset for `@ghostvue/vue`. Unlike
the chart types, its names start with `Ghost`, as the shared conventions ask of
new families. The other new charts do the same.

The conventions also ask new components not to copy a `label` that names their own
root. This one does it because the name is composed: the label starts a sentence that
the component finishes. Review it with the promotion to `stable`.

## Open architectural questions

None.

## Approval {#approval}

Approved by @zprue743 on 2026-12-25, as merged in [PR #1099](https://github.com/zprue743/ghostvue/pull/1099), after an
independent review whose blocking findings were all applied. Decisions P1 to P4 are
accepted as written. This is design approval of the public API only. It is not
merge approval of any implementation.
