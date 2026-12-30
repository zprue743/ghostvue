# @ghostvue/core

## 0.11.0

No changes in this release.

## 0.10.0

### Minor Changes

- 4a693cd: Show which values a prop accepts when its type has a name. Component manifests (schema 1.4.0) list them in a new `values` field, for example `end`, `start`, `top` and `bottom` for `GhostDrawerSide`. MCP `get_component` answers show them in place of the type name, and the full answer has both. The ESLint rule `no-invalid-literals` now also checks props such as the `placement` of an overlay, so it can report a wrong value that it skipped before.
- dcf7bda: `requestReschedule` of `GhostScheduler` can answer `{ status: 'canceled' }`, for an app
  that asks something first, such as "This one or all?", and gets "never mind". An open
  editor keeps its draft, a dragged event shows its saved times again, and nothing is shown
  as an error or announced.

  `SchedulerOutcome` has one more member. A `switch` over its `status` that must cover
  every case no longer compiles until you add `'canceled'`.

- 4435ae5: **Filters can say how many rows each choice has.** `getDataTableFilterChoices` from `@ghostvue/core/table` lists the values of one table column with their number of rows, such as "Paid, 48 rows". It counts what the other filters leave, and also gives the number of rows without a value and the range of the numbers. It works in the browser and on a server. The data table guide shows it in a column header.
- b28dd84: `@ghostvue/core/gantt` has three functions for plans with links. `pushGanttSuccessors`
  finds the later tasks that must move after a delay, `rollUpGanttParents` the dates of
  parents from the tasks below them, and `findGanttSlack` how many working days each task
  can slip. They skip the days off that you name, report circles and links they could not
  count, and change none of your data. New types: `GanttPlanOptions`,
  `GanttScheduleChange` and `GanttPlanProblem`.
- fef54cb: `GhostScheduler` shows rooms, people or machines side by side. Pass `resources` and
  `eventResource`, and the timeline has one column for each, with its title above it. Events
  of different resources no longer count as overlapping, and day columns and the agenda name
  the resource as text. Shaded and selected intervals can belong to one resource with
  `resourceId`, and `startCreate` gets the column that a span was drawn in.

  With `reassignable`, a drag sideways or the new Resource field in the editor moves an
  event to another resource. The request then has `resource: { original, proposed }`: save
  `resource.proposed` with the times, or the event goes back to its old one. It is off
  unless you set it, and without `resources` nothing changes.

  Your CSS meets one new part, `resource`, and the editor's new field has
  `data-scheduler-part="resource-field"`.

- 2eeff54: `GhostBoard` can show lanes, such as one for each team. Pass `lanes` and `cardLane`,
  and every lane shows every column. **Move to…** starts with a Lane field, and a card can
  be dragged to another lane. Each request then has `fromLaneId` and `toLaneId`, and your
  app must save `toLaneId`. The `laneHeading` slot replaces a lane's heading. Nothing
  changes without `lanes`. If you translate all messages, add `laneField`, `chooseLane` and
  `laneLeft`. The board recipe lays out the lanes and keeps their columns in line, also
  with a long lane name, and `@ghostvue/core/board` checks moves between them on a server
  (`boardCards` is new).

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
