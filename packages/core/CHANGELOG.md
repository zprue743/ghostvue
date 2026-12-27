# @ghostvue/core

## 0.9.0

### Minor Changes

- 1140a35: `@ghostvue/core/board` checks a `GhostBoard` move without Vue. A server can group its records with `indexBoard`, reject a request whose column or neighbor has changed with `isValidBoardPlacement`, and skip one that changes nothing with `isUnchangedBoardMove`.
- 83bb226: `@ghostvue/core/chart` lays out a line or bar chart without Vue. `layoutLineChart` and `layoutBarChart` return the positions, texts and SVG paths that `GhostLineChart` and `GhostBarChart` draw for the same data and size, so a server can put a chart into an email or a PDF. `@ghostvue/core/chart-parts` has the scales, markers and patterns that the GhostVue charts share, for a chart of your own in the same style.
- 1140a35: `@ghostvue/core/gantt` has the date, hierarchy and dependency rules of `GhostGantt` without Vue. A server can tell what a date change did with `deriveGanttEditIntent`, find missing parents and loops with `buildGanttHierarchy`, and find dependencies that the chart cannot draw with `checkGanttDependencies`.
- 1140a35: `@ghostvue/core/diff` compares two texts line by line without Vue. `computeLineDiff` returns the lines and the numbers of added and removed lines that `GhostDiff` shows, and `toLineDiffRows` leaves out the unchanged parts, so a server can list changed files or write a diff into an email. Each changed line carries its `counterpart`, the text it replaces or is replaced by.
- 1140a35: New package `@ghostvue/core`: the rules behind GhostVue components as plain functions, without Vue. Each part has its own import: `query`, `table`, `board`, `scheduler`, `gantt`, `diff` and `chart`. With `@ghostvue/core/query`, an API route can check a `GhostQueryBuilder` filter with `validateQueryExpression` and filter records with `matchQueryExpression`, and give the same answer as the screen. `@ghostvue/vue` now depends on this package and still exports everything it did.
- 1140a35: `@ghostvue/core/scheduler` has the times and overlap rules of `GhostScheduler` without Vue. A server can find what a proposed time overlaps with `layoutSchedule` and `findScheduleOverlaps`, check a local time that a clock change skips or repeats with `classifyTypedTime`, and move an event without changing its length with `buildSchedulerRequest`.
- 1140a35: `@ghostvue/core/table` answers a `GhostDataTable` query without Vue. A server can filter, sort and page its rows by the table's rules with `filterDataTableRows`, `sortDataTableRows` and `resolveDataTablePage`, and find the rows of a "select every matching row" request.

### Patch Changes

- f2e772f: Two chart fixes for phones and large text:

  - `GhostLineChart`: a first or last point without a value no longer reaches past the plot, which could make a narrow page scroll sideways.
  - `GhostLineChart` and `GhostBarChart`: a short chart with a fixed domain always has two ticks. When its height leaves no room for two regular ones, an end of the domain is a tick too. It could show one tick, or none.
