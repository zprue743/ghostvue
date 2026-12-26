# Analytics charts: what a first dashboard needs after the line chart (exploration)

**Status:** proposed 2026-12-16, awaiting maintainer review. This note works
the issues-per-week dashboard (two teams over 52 weeks) against the code on
`master` and recommends the next analytics slice. It changes no package code,
public API, stylesheet or specification, and it is advice only: under the
[pre-1.0 direction](../roadmap.md#in-development), work before 1.0 improves,
polishes and hardens existing components, so any new component below still
needs the maintainer's own decision before a specification is written. Draft
follow-up issues (a specification, then an implementation) are in the pull
request that adds this note; none is filed.

**Related:** [GhostLineChart specification](/specs/line-chart)
([#808](https://github.com/zprue743/ghostvue/pull/808)),
[GhostLineChart guide](../components/line-chart.md)
([#816](https://github.com/zprue743/ghostvue/pull/816)),
[line chart themed recipe decision](/specs/line-chart#line-chart-themed-recipe-decision)
([#878](https://github.com/zprue743/ghostvue/pull/878)),
[DataTable](../components/data-table.md),
[Progress status tone amendment](/specs/progress#status-tone-amendment),
[layout utilities](../themes/layout.md),
[CSV export and print exploration](./csv-export-and-print.md) and
[planning move and resize exploration](./planning-move-resize.md) (format).

## 1. Question

A team lead opens a dashboard of issues closed per week by two teams,
Platform and Design, over the 52 weeks of 2027. They ask three things in
order:

1. **Did throughput change?** This week against last week, per team and in
   total.
2. **Which series is behind the change?** The weekly trend of each team.
3. **Which records make up a number?** The issues behind one team's week.

`GhostLineChart` was built for questions 2 and 3, and the DataTable shows the
records. This note asks what a first dashboard still lacks (a KPI with a
delta, a sparkline, grouped or stacked bars), which of the candidate chart
families should come next, and in what order.

These inputs are fixed. They are already met by the line chart, and this note
builds on them without reopening them:

1. A weekly trend can be inspected, and a point opens its current matching
   records. If the count changed since the chart was drawn, the reference
   dashboard explains the difference
   ([trace](/specs/line-chart#a-seventh-match-after-charting)).
2. The chart emits application-supplied series and point keys (team and
   reporting week). The application owns grouping and resolves the records,
   including those not loaded yet.
3. A measured zero is plotted and opens empty results. A missing week is a
   gap that says "No data" and opens nothing.
4. The plot is one Tab stop: Left/Right for weeks, Up/Down for teams in the
   same week, Enter to open. Exact values are in a table.
5. The reference dashboard shows the records in an inline DataTable, focuses
   the results heading and offers "Back to chart". Searching the rows refines
   only the table.
6. A multi-series line chart ships first. Grouped bars and other chart
   families are future candidates.
7. Weekly dashboards use native SVG, measured on two teams × 52 weeks. Dense
   telemetry, Canvas and downsampling are deferred.

Out of scope: package code, new public API, new components, specifications
under `docs/components/`, and the Canvas, dense-telemetry and downsampling
work deferred by input 7.

## 2. Evidence

Paths are relative to the repository root, on `master` at `8ba7947`.

| Area                    | Source                                                                                                                                                                                    | Tests                                                                                                                                                                               |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Line chart              | `packages/vue/src/GhostLineChart.vue`, `packages/vue/src/ghost-line-chart.ts`                                                                                                             | `packages/vue/src/GhostLineChart.test.ts`, `packages/vue/src/line-chart-ssr.test.ts`, `tests/e2e/ghost-line-chart.spec.ts`                                                          |
| Line chart model        | `packages/core/src/chart-model.ts`, `line-chart-model.ts` and `line-chart-layout.ts` (indexing, `computeYScale`, frame, ticks, runs); `packages/vue/src/chart-model.ts` (Tab stop, moves) | `packages/core/src/line-chart-model.test.ts`, `packages/vue/src/line-chart-model.test.ts`                                                                                           |
| Fixture and measurement | `packages/vue/test-fixtures/line-chart-weekly-closures.ts`, `scripts/bench-line-chart.mjs`, `apps/playground/line-chart-bench.html`                                                       | `GhostLineChart DOM size` in `GhostLineChart.test.ts`; the `@ghostvue/vue:GhostLineChart` entry in `scripts/bundle-size-budgets.json`                                               |
| Reference dashboard     | `examples/line-chart/weekly-closures.vue`, `examples/line-chart/read-only.vue`                                                                                                            | `tests/e2e/ghost-line-chart.spec.ts` ("drill-down: a seventh match, search, zero, a late response, a failure and a filter change"; "axe: dashboard with the table closed and open") |
| DataTable               | `packages/vue/src/ghost-data-table.ts`, `packages/vue/src/use-ghost-data-table.ts`, `packages/vue/src/GhostDataTablePreset.vue`                                                           | `packages/vue/src/use-ghost-data-table.test.ts`, `packages/vue/src/GhostDataTablePreset.test.ts`                                                                                    |
| Tile building blocks    | `packages/vue/src/GhostCard.vue`, `packages/vue/src/GhostBadge.vue`, `packages/vue/src/GhostProgress.vue`, `packages/themes/src/ghost-progress.css` (status tones)                        | `packages/vue/src/GhostCard.test.ts`, `packages/vue/src/GhostBadge.test.ts`, `packages/vue/src/GhostProgress.test.ts`                                                               |
| Hand-written meter      | `examples/slider/input-level-meter.vue` (`role="meter"`)                                                                                                                                  | —                                                                                                                                                                                   |
| Dashboard layout        | `packages/themes/src/ghost-layout.css` (`data-layout="grid"`)                                                                                                                             | `tests/e2e/layout-recipe.spec.ts`, `tests/integration/ghost-layout-theme-css.test.ts`                                                                                               |
| Bundle method           | `scripts/check-bundle-size.mjs`, `scripts/lib/bundle-size.js` (minified ESM, gzip level 9), `scripts/bundle-size-budgets.json`                                                            | —                                                                                                                                                                                   |

No package draws a bar, a sparkline or a meter, and no semantic token is a
categorical or sequential chart color. The
[themed recipe decision](/specs/line-chart#line-chart-recipe-reasons)
records that the palettes have only `primary` and the four status tones.

## 3. Dashboard trace

Fixture: the line chart's
[worked fixture](/specs/line-chart#line-chart-fixture), filtered to "Bugs".
Weeks 1 to 6 are fixed: Platform 4, 5, (no entry), 6, 3, 0 and Design 2, 1,
3, 0, 3, 0. Weeks 7 to 52 are generated values from 0 to 14. The trace takes
Week 4 as the latest complete week, because it has the three hard cases at
once: Platform has no value for the week before, Design measured a zero, and
Design's change is negative.

Wide (960 pixels):

```text
Bugs closed per week                                  [filter: Bugs v]
+------------------------+------------------------+------------------------+
| Platform, Week 4       | Design, Week 4         | Both teams, Week 4     |
| 6                      | 0                      | 6                      |
| No comparison: Week 3  | Down 3 from Week 3     | Not comparable: Week 3 |
|   has no data          |                        |   is missing Platform  |
| [sparkline, weeks 1-4, | [sparkline, weeks 1-4] |                        |
|  gap at week 3]        |                        |                        |
+------------------------+------------------------+------------------------+
Closed toward the 6-week goal: 27 of 40
[==== Platform 18 ====][= Design 9 =][....... 13 remaining .......]
- Platform: 18   - Design: 9   - Remaining: 13

[GhostLineChart: 52 weeks, Platform and Design]          (ships today)

[Grouped bars: weeks 1-6, Platform and Design side by side.
 Week 3 Platform: "No data" band. Week 6: two zero marks on the baseline.]

Platform, Week 4                                 [Back to chart]
[GhostDataTablePreset: the six issues]                  (ships today)
```

Narrow (375 pixels): the tiles stack in one column through
`data-layout="grid"`, each sparkline stretches to the tile width, the meter
keeps one row with its text list below it, and the charts follow as in the
[line chart's narrow sketch](/specs/line-chart#line-chart-layouts).

Empty data: every tile says "No data" with no delta, the sparkline draws
nothing, the meter shows "0 of 40" with every team at 0, and the line chart
renders its `empty` slot.

| Panel                             | Question it answers                                 | What ships on `master`                                                                                                                                                                                                                                                                                                                                                                                                                                     | Gap                                                                                                                                                                                                                                                                                  |
| --------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| KPI tile with delta               | Did throughput change this week?                    | Parts only: `GhostCard` (an `article`), a heading, text and a `GhostBadge` for a tone. Consumer feedback reports tiles built from `GhostCard`, a paragraph and `GhostProgress`.                                                                                                                                                                                                                                                                            | No reading order for label, value and delta; no rule that the delta's direction is said in words, not only by color or an arrow; no "No data" or "not comparable" states. Tone is a judgment (more closed bugs is good, more opened bugs is bad), so it cannot follow from the sign. |
| Sparkline                         | Which way has each team been heading?               | `GhostLineChart` can draw four weeks, but it always renders a legend, axes and a values-table toggle, adds two Tab stops (plot and toggle) per tile, and measures 11,218 bytes gzip ([performance](../components/line-chart.md#performance)). Three tiles would add six Tab stops before the main chart.                                                                                                                                                   | A small, non-interactive trend with a text summary and a visible gap for Platform's Week 3.                                                                                                                                                                                          |
| Weekly trend (52 weeks × 2 teams) | Which team accounts for a change?                   | **Covered.** Gaps (`seriesRuns`: "splits lines at gaps and isolates single values"), zero on the baseline ("names zero and missing observations and marks them"), negative values ("extends below zero for negative values"), every key ("navigation keys: Tab entry and exit, …"), narrow and wide layouts, the values table, SSR (`line-chart-ssr.test.ts`) and measured budgets ([performance](../components/line-chart.md#performance)).               | None for this question. Uneven dates are a [non-goal](/specs/line-chart#non-goals): a skipped reporting week must be a point with no value, which is also what makes it a visible gap.                                                                                               |
| Exact records                     | Which issues make up Platform's Week 4?             | **Covered.** `activate` hands back the team and week keys; `examples/line-chart/weekly-closures.vue` resolves the six issues into `GhostDataTablePreset`, focuses the results heading, refines rows by search only in the table, and returns with `focusPoint`. A per-week summary table (week rows, team columns) also works today, with the app computing totals, since grouping and aggregation are DataTable [non-goals](/specs/data-table#non-goals). | None.                                                                                                                                                                                                                                                                                |
| Grouped bars                      | Which team closed more in each week or label?       | Nothing. Other chart types are a line chart [non-goal](/specs/line-chart#non-goals). The consumer workaround, stacked `GhostProgress` bars, announces each bar as task progress, which the Progress specification rules out for a measured quantity ([non-goals](/specs/progress#non-goals)).                                                                                                                                                              | An interactive bar chart that tells a zero bar (a visible baseline mark, "0") from a missing one ("No data"), draws negative bars below the baseline, and gives the same one-Tab-stop grid, values table and activation as the line chart.                                           |
| Meter (single or stacked)         | How close are we to the goal, and who got us there? | Nothing. `GhostProgress` is task progress only, and a meter is [deferred](/specs/progress#open-architectural-questions) there. `examples/slider/input-level-meter.vue` hand-writes `role="meter"`.                                                                                                                                                                                                                                                         | A bounded quantity with a total and, optionally, segments that sum to it. For weeks 1 to 6: Platform 18 and Design 9 against an app goal of 40 is "27 of 40, 13 remaining". A total over the maximum must be stated, not silently clipped.                                           |
| Tile grid                         | (layout)                                            | **Covered.** `data-layout="grid"` with `--ghost-layout-min` from `@ghostvue/themes/recipes/layout.css`.                                                                                                                                                                                                                                                                                                                                                    | None.                                                                                                                                                                                                                                                                                |

Result: the line chart and the DataTable cover the second and third questions
completely, including a missing week, a real zero and a negative value. The
first question, "did it change?", has no piece of its own, and the only way to
show a small trend or a goal today is to reuse components whose semantics or
Tab stops are wrong for it.

## 4. Candidates

**How the bundle estimates were made.** Each figure uses the method of
`scripts/lib/bundle-size.js`: an ESM bundle minified by esbuild, with Vue
external, compressed with gzip level 9. Anchors on `master`: the full line
chart measured 11,218 bytes (budget 12,400 in
`scripts/bundle-size-budgets.json`, which is the measurement plus 10%);
`GhostProgress` 800, `GhostBadge` 400 and `GhostCard` 2,000 bytes of budget.
For this note, parts of `line-chart-model.ts` were bundled on their own with
esbuild 0.28.2:

| Bundle                                                                                               | Gzip        |
| ---------------------------------------------------------------------------------------------------- | ----------- |
| The whole line chart model                                                                           | 3,536 bytes |
| Scale and path only (`computeYScale`, `seriesRuns`, `pathData`) for a sparkline                      | 840 bytes   |
| What an interactive bar chart would reuse (indexing, scale, frame, ticks, Tab stop, moves, messages) | 2,555 bytes |
| Value and signed-delta formatting with `Intl.NumberFormat`, for a stat tile                          | 216 bytes   |

So about 7.7 kB of the line chart is its component (rendering, events,
pointer handling and the table), not its model. The estimates below are
rough ranges for the headless component, without a theme recipe.

| Candidate                                  | Question                                                            | Exact-value route                                                                                                                                                                                                                                                                                                 | Reuses from the line chart                                                                                                                                                                                                                                                                                                                                                                                                                                              | Plot interaction   | Rough gzip                 |
| ------------------------------------------ | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------- |
| **Stat tile** (KPI and delta)              | Did the number change since the last period?                        | The value is text. The delta is text with its direction and comparison period ("Down 3 from Week 3"), so color and arrows are redundant cues. "No data" and "not comparable" are text too. No Tab stop.                                                                                                           | `locale` and `formatValue` conventions; the zero-versus-missing rule (a missing current value says "No data", never 0). Tone reuses the status tones of `GhostBadge` and the [Progress amendment](/specs/progress#status-tone-amendment), chosen by the app.                                                                                                                                                                                                            | None (layout only) | 0.5 to 1 kB                |
| **Sparkline**                              | Which way has this series been heading?                             | The drawing is decorative. A text summary (first and last value, range, and the number of weeks with no data) names it, and exact values live in the host: the full line chart or a table. No Tab stop.                                                                                                           | `computeYScale` (zero on the scale, per [L11](/specs/line-chart#line-chart-decisions)), `seriesRuns` for gaps, `pathData`. A single-value run (Platform's Week 4 after the Week 3 gap) draws no path, so it keeps a small dot, as `GhostLineChart` marks isolated values. Without text, a fixed `viewBox` with a non-scaling stroke can avoid the `ResizeObserver` and the [L10](/specs/line-chart#line-chart-decisions) measurement entirely, which keeps SSR trivial. | None (layout only) | 1 to 1.5 kB                |
| **Meter** (single, then stacked segments)  | How full is a bounded quantity, and what is it made of?             | Single: `role="meter"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and `aria-valuetext`. Stacked: ARIA has no multi-value meter, so the bar is decorative and a list states each segment, the total and the remainder. No Tab stop.                                                                    | The clipped-value rule (a value over the maximum is stated, like `data-clipped`); status tones; `GhostProgress`'s value clamping in `use-ghost-progress.ts` as the nearest pattern. Segments by series index need the series color tokens below.                                                                                                                                                                                                                        | None (layout only) | 0.8 to 1.5 kB              |
| **Grouped bars** (stacked as a later mode) | Which series is larger in each category?                            | As the line chart: an HTML grid layer ([L3](/specs/line-chart#line-chart-decisions)) with series rows and category cells, one Tab stop, Enter to activate, missing values as "No data" cells ([L6](/specs/line-chart#line-chart-decisions)), and the values table ([L7](/specs/line-chart#line-chart-decisions)). | Indexing, `computeYScale`, `createFrame`, `xTickIndices`, Tab stop repair and moves, messages and the activation contract (about 2.5 kB of the model). Bars must start at zero, so a fixed `yDomain` without zero needs a rule. Marker and dash cues ([L9](/specs/line-chart#line-chart-decisions)) do not apply to bars; fill patterns or direct value labels replace them.                                                                                            | Yes                | 9 to 11 kB alone           |
| Scatter (later)                            | Do two measures move together, such as issue age and time to close? | A values table with both measures and a label per point. The grid model does not fit, because points share no x positions; it needs a new one-Tab-stop order (by x, then y).                                                                                                                                      | Scale (twice), frame, ticks, press resolution and the readout band ([L17](/specs/line-chart#line-chart-decisions)).                                                                                                                                                                                                                                                                                                                                                     | Yes                | 10 to 13 kB                |
| Distribution (later)                       | How are cycle times spread?                                         | A histogram is grouped bars over bins with one series, so it has the same route. A box plot needs a text summary of quartiles.                                                                                                                                                                                    | Grouped bars, with bins supplied by the app (statistics are a [non-goal](/specs/line-chart#non-goals)).                                                                                                                                                                                                                                                                                                                                                                 | Yes                | Little over bars           |
| Heatmap (later)                            | When does work close, by team and weekday?                          | An ARIA grid is the natural shape (rows and columns are real), so the grid can be its own exact-value table. Values must be printed or named, never color only.                                                                                                                                                   | The one-Tab-stop grid and moves. Needs a sequential color scale, which no token provides.                                                                                                                                                                                                                                                                                                                                                                               | Yes                | 6 to 9 kB                  |
| Part-to-whole (later)                      | What share of the total does each part hold?                        | A list or table of parts with value and percentage, summing to the total.                                                                                                                                                                                                                                         | The single total case is the stacked meter. Across categories it is a stacked mode of grouped bars (about 1 to 2 kB more). Pie and donut charts are not recommended: angles are harder to compare than lengths.                                                                                                                                                                                                                                                         | Through bars       | Meter or bars, plus 1–2 kB |

Two prerequisites cut across the candidates:

- **Series colors.** Any themed chart with more than one series (stacked
  meter, grouped bars, part-to-whole) needs the categorical series color
  token proposal that the
  [recipe decision](/specs/line-chart#line-chart-recipe-proposal) puts first.
  The heatmap also needs a sequential scale. The stat tile, the single meter
  and the sparkline can use `currentColor` and status tones.
- **Sharing the model.** [L1](/specs/line-chart#line-chart-decisions) kept a
  chart foundation out of the line chart. A second interactive chart is the
  evidence that would justify extracting the shared model (about 2.5 kB, also
  shared on a page that shows both charts). That is a decision for the bar
  chart's specification, not for the layout-only pieces, which need only the
  scale and path helpers.

## 5. Recommendation {#recommendation}

**Order, if and when the maintainer opens analytics work:**

1. **Stat tile.** It answers the dashboard's first question, which nothing on
   `master` answers, and consumer feedback expects it to be the most reused piece.
   It is layout and typography only: no plot, no Tab stop, no chart
   decisions, and no new tokens. Under the pre-1.0 direction it can start as
   a docs recipe composed from `GhostCard`, text and `GhostBadge` in the
   weekly-closures example, with no new API, and become a component only if
   the maintainer decides so.
2. **Sparkline.** It completes the tile ("which way is it heading") at about
   a tenth of the line chart's size and with no Tab stop. It reuses the
   line chart's scale and gap rules, so a missing week looks the same in both.
3. **Meter, single then stacked.** It gives bounded quantities a correct role
   instead of misusing `GhostProgress`, which that specification already
   anticipates. The single meter needs no new tokens; the stacked meter waits
   for series colors when themed.
4. **Grouped bars.** It is the next interactive chart and the second use of
   the one-Tab-stop grid, but it needs two decisions first: the series color
   tokens and whether to share the line chart's model. Stacked bars follow as
   a mode.
5. **Later, each as its own addition:** distribution as bars over app-supplied
   bins, part-to-whole as stacked meter or stacked bars, heatmap after a
   sequential color scale, and scatter last, because it needs a new keyboard
   order.

**Why this order.** The first three answer the question the dashboard cannot
answer today, cost about 2.5 to 4 kB together against 9 to 11 kB for grouped
bars, add no Tab stops, and depend on no open decision except whether to
build them. Grouped bars answers a question the line chart already partly
answers (which team is ahead in a given week) and carries the most
specification work.

**Layout only, each specifiable on its own:** the stat tile, the sparkline
and the meter (single and stacked). None has plot interaction, so none
depends on the bar chart's decisions. Grouped bars and every later family
have plot interaction and should be specified against the line chart's
keyboard, activation and values-table contract.

### Decisions needed

- **Timing.** Whether any of this starts before 1.0 under the
  [pre-1.0 direction](../roadmap.md#in-development), or whether the
  pre-1.0 step is only the docs recipe in step 1.
- **Stat tile.** Component or recipe; whether `tone` is always chosen by the
  app (recommended, since the sign does not say whether a change is good);
  where a sparkline sits in it (a slot, not a prop).
- **Sparkline.** Standalone, or only inside the stat tile; whether its text
  summary is generated or supplied by the app.
- **Meter.** One component with optional segments, or a single meter plus a
  separate stacked part-to-whole bar.
- **Grouped bars.** Whether to extract the line chart's model (revisiting L1)
  or copy it; the series color token proposal as a prerequisite.
