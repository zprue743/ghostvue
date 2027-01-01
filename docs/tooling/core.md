# Rules on a server

`@ghostvue/core` holds the rules behind GhostVue components as plain
functions. It has no Vue in it, so an API route, a worker or a script gives the
same answer as the screen.

```bash
pnpm add @ghostvue/core
```

`@ghostvue/vue` is built on it and exports the functions that a component
needs. Install it by name where you do not use Vue, or when you import from it
yourself, as for the [planning functions](#gantt-planning) of the Gantt chart.
Keep both packages on the same version.

Each part has its own entry point, so a server loads only what it imports.
There is no `@ghostvue/core` root import.

| Entry point                  | What it does                                                                                                                | Component                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `@ghostvue/core/board`       | Groups cards into columns and checks a move                                                                                 | [GhostBoard](../components/board.md)                                                       |
| `@ghostvue/core/chart`       | Places the axes, lines, bars and labels of a chart                                                                          | [GhostLineChart](../components/line-chart.md), [GhostBarChart](../components/bar-chart.md) |
| `@ghostvue/core/chart-parts` | Building blocks for a chart of your own                                                                                     | All charts                                                                                 |
| `@ghostvue/core/diff`        | Compares two texts line by line                                                                                             | [GhostDiff](../components/diff.md)                                                         |
| `@ghostvue/core/gantt`       | Checks a date change, the task tree and dependencies; plans with links, limits and working days; applies and undoes changes | [GhostGantt](../components/gantt.md)                                                       |
| `@ghostvue/core/query`       | Checks a filter, and tells whether a record matches it                                                                      | [GhostQueryBuilder](../components/query-builder.md)                                        |
| `@ghostvue/core/scheduler`   | Finds overlaps, lays out a day, and checks typed times across clock changes                                                 | [GhostScheduler](../components/scheduler.md)                                               |
| `@ghostvue/core/table`       | Filters, sorts and pages rows for the query of a table                                                                      | [GhostDataTable](../components/data-table.md)                                              |
| `@ghostvue/core/timeline`    | Places dates on a time axis and lists its header cells                                                                      | [useGhostTimeline](../timeline.md)                                                         |

The functions take plain data and return plain data. They keep no state and do
not read the clock, the time zone or the language of the machine.

## Filter records with a query {#query}

A browser sends the expression that `GhostQueryBuilder` applied. Check it
against your own field list first, because a request can contain anything:

```ts
import {
  defineQueryFields,
  matchQueryExpression,
  validateQueryExpression,
} from '@ghostvue/core/query'

export const issueFields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'estimate', label: 'Estimate', type: 'number', min: 0 },
  { id: 'dueDate', label: 'Due date', type: 'date' },
] as const)

export async function searchIssues(request: Request): Promise<Response> {
  const result = validateQueryExpression(await request.json(), issueFields)
  if (result.status !== 'valid') {
    return Response.json(result, { status: 400 })
  }
  const issues = await loadIssues()
  return Response.json(
    issues.filter((issue) => matchQueryExpression(result.expression, issue)),
  )
}
```

- `valid` gives an expression that is safe to run.
- `needs-repair` lists each problem with the id of its condition, for example a
  field that no longer exists.
- `malformed` means that the input is not a filter at all.

Put the field list in a file that both the server and the screen import, so
they cannot disagree. [Match records](../components/query-builder.md#matching)
explains how each comparison treats missing and wrong-typed values. For a
database, see
[Translate for a server](../components/query-builder.md#server-translation).

A filter with a relative date, such as "this week", needs to know which day it
is. Pass `resolvePeriod` with
[`resolveQueryPeriod`](../components/query-builder.md#periods) and the user's date.

The entry point also exports the functions that the builder uses to edit a
draft, such as `updateQueryNode`. A script can use them to change a stored
filter, for example to remove a condition on a deleted field.

## Compare two texts {#diff}

`computeLineDiff` gives the lines and counts that `GhostDiff` shows. Use it to
list changed files with their counts, or to write a diff into an email or a log,
without rendering a component:

```ts
import { computeLineDiff, toLineDiffRows } from '@ghostvue/core/diff'

const diff = computeLineDiff(file.before, file.after)
const summary = `${file.path} +${String(diff.added)} -${String(diff.removed)}`

const signs = { added: '+', removed: '-', unchanged: ' ' }
const text = toLineDiffRows(diff.lines).map((row) =>
  row.kind === 'gap'
    ? `(${String(row.count)} unchanged lines)`
    : `${signs[row.line.change]} ${row.line.text}`,
)
```

`toLineDiffRows` keeps three unchanged lines around each change, like the
component. Pass another number, or `Infinity` for every line, as its second
argument. [How lines are compared](../components/diff.md#comparison) applies here
too: `lineEndingChanges` counts the lines that differ only in their line ending.
The `counterpart` of a changed line is the text it replaces or is replaced by,
or `null`.

## Check a board move {#board}

`GhostBoard` sends one `BoardMoveRequest` per move. By the time it reaches your
server, someone else may have moved a card, so check it against the records you
have now:

```ts
import {
  indexBoard,
  isUnchangedBoardMove,
  isValidBoardPlacement,
  type BoardMoveOutcome,
  type BoardMoveRequest,
} from '@ghostvue/core/board'

export async function moveCard(
  request: BoardMoveRequest,
): Promise<BoardMoveOutcome> {
  const { cardId, toColumnId, placement } = request
  const board = indexBoard(await loadColumns(), await loadCards())
  if (!board.entryById.has(cardId)) {
    return { status: 'rejected', message: 'This card no longer exists.' }
  }
  if (!isValidBoardPlacement(board, cardId, toColumnId, placement)) {
    return { status: 'rejected', message: 'The column has changed. Try again.' }
  }
  if (!isUnchangedBoardMove(board, cardId, toColumnId, placement)) {
    await saveMove(request)
  }
  return { status: 'accepted' }
}
```

- `isValidBoardPlacement` accepts the end of a column, or a place before a card
  that is in that column now. It says nothing about who may move the card, so
  check that yourself.
- `indexBoard` groups the cards in array order, like the component, and lists
  duplicate ids and unknown columns in `problems`. Pass the cards that the
  person saw if the board shows a filtered list.
- `boardPosition` gives the place of a card, for example "2 of 5".
- For a board with [lanes](../components/board.md#lanes), pass
  `{ lanes, cardLane }` to `indexBoard` as the third argument, and `request.toLaneId` as the
  last argument of both checks. A placement in a lane that is missing or gone is then not
  valid. `boardCards(board, toColumnId, toLaneId)` gives the cards beside which the card goes.

## Check a new event time {#scheduler}

`GhostScheduler` proposes a time and your application books it. A server can
use the same overlap rules before it saves. Times travel as text in JSON, so
turn them into `ZonedDateTime` values first:

```ts
import {
  findScheduleOverlaps,
  layoutSchedule,
  parseZonedDateTime,
  type SchedulerOutcome,
} from '@ghostvue/core/scheduler'

const sameRoom = (a: Meeting, b: Meeting) => a.room === b.room

export async function reschedule(
  id: string,
  body: { start: string; end: string },
): Promise<SchedulerOutcome> {
  const proposed = {
    start: parseZonedDateTime(body.start),
    end: parseZonedDateTime(body.end),
  }
  if (proposed.end.compare(proposed.start) <= 0) {
    return { status: 'rejected', message: 'The end must be after the start.' }
  }
  const meeting = await loadMeeting(id)
  const day = layoutSchedule(await loadMeetings(proposed), proposed, 'UTC')
  const [conflict] = findScheduleOverlaps(day, meeting, proposed, sameRoom)
  if (conflict) {
    return { status: 'rejected', message: `${conflict.title} is in that room.` }
  }
  await saveMeeting(id, proposed)
  return { status: 'accepted' }
}
```

- `toString()` writes a `ZonedDateTime` with its offset and zone, and
  `parseZonedDateTime` reads it back. The offset tells the two passes through a
  repeated hour apart, so `01:30-05:00` and `01:30-06:00` do not overlap on the
  day the clocks go back.
- Check the order of the two times yourself, as above. For a range that ends
  before it starts, `layoutSchedule` lists no events, so nothing overlaps.
- `layoutSchedule` leaves out events outside its range, duplicates and events
  that end before they start, and lists the last two in `problems`. The zone you
  pass decides only which local day an event is listed under.
- `classifyTypedTime` tells whether a local date and time happens once, twice or
  not at all in a zone. Use it when a form or an import sends a time without an
  offset.
- `buildSchedulerRequest` moves an event to a new start and keeps its elapsed
  length, also across a clock change. Pass a number of milliseconds as its last
  argument for a new length.

## Check a Gantt edit {#gantt}

`GhostGantt` proposes new dates for one task, and your application saves them. A
server can check the request against the task as it is now. Dates travel as
`YYYY-MM-DD` text in JSON, so turn them into `CalendarDate` values first:

```ts
import {
  deriveGanttEditIntent,
  effectiveGanttSchedule,
  isValidGanttRange,
  parseDate,
  type GanttSpan,
} from '@ghostvue/core/gantt'

export async function changeDates(
  taskId: string,
  body: { start: string; finish: string },
): Promise<{ status: 'saved' | 'unchanged' | 'rejected' }> {
  const proposed: GanttSpan = {
    kind: 'span',
    start: parseDate(body.start),
    finish: parseDate(body.finish),
  }
  const task = await loadTask(taskId)
  if (!task?.editable || !isValidGanttRange(proposed)) {
    return { status: 'rejected' }
  }
  const intent = deriveGanttEditIntent(effectiveGanttSchedule(task), proposed)
  if (!intent) return { status: 'unchanged' }
  await saveDates(taskId, proposed, intent)
  return { status: 'saved' }
}
```

- `finish` is inclusive: June 1 to June 3 is three days. `parseDate` throws for
  text that is not a calendar date.
- `deriveGanttEditIntent` tells what the edit did, for example `move` or
  `change-finish`. Work it out on the server instead of trusting the request,
  because the task may have changed in the meantime.
- `buildGanttHierarchy` puts the tasks in display order and lists repeated ids,
  missing parents and loops in `problems`. Use it to find the parents whose
  dates you roll up.
- `checkGanttDependencies` lists repeated ids, unknown types and lags that are
  not whole days. It does not check dates or loops, and neither does the chart:
  `GANTT_DEPENDENCY_EDGES` tells which edges a type links, so that you can apply
  your own rule.
- `numberGanttTasks` gives each task its number in the tree, for example `1.2`, by
  its place in `tasks`.

### Plan with links {#gantt-planning}

Three functions work out dates from the links between tasks, for example in a
nightly check:

```ts
import {
  findGanttSlack,
  pushGanttSuccessors,
  rollUpGanttParents,
} from '@ghostvue/core/gantt'

const { changes, problems } = pushGanttSuccessors(tasks, dependencies, {
  isNonWorkingDay,
  from: ['design'],
})
const { slack } = findGanttSlack(tasks, dependencies, { isNonWorkingDay })
const parents = rollUpGanttParents(tasks)
```

- `changes` and `parents` hold new dates by task id. Nothing is saved, and `tasks`
  stays as it was.
- `slack` is a `Map` with the working days that each task can slip.
- `problems` lists the links that were not counted, for example in a circle.

The [Gantt guide](../components/gantt.md#planning) explains the rules and shows
them in a chart.

### Plan with limits, working days and float {#gantt-plan}

`planGantt` works out a whole project in one call. Besides links it knows the
length of a task in working days, its limits and deadline, its own calendar, and
tasks that are planned by hand:

```ts
import {
  applyGanttChanges,
  createGanttWorkWeek,
  parseDate,
  planGantt,
  type GanttDependency,
  type GanttProject,
  type GanttTask,
} from '@ghostvue/core/gantt'

const june = (day: number) =>
  parseDate(`2027-06-${String(day).padStart(2, '0')}`)

const tasks: GanttTask[] = [
  {
    id: 'design',
    title: 'Design',
    schedule: { kind: 'span', start: june(1), finish: june(4) },
  },
  {
    id: 'build',
    title: 'Build',
    schedule: { kind: 'span', start: june(3), finish: june(4) },
    duration: 2,
    deadline: june(8),
  },
]
const dependencies: GanttDependency[] = [
  {
    id: 'design-build',
    type: 'finish-to-start',
    predecessorId: 'design',
    successorId: 'build',
  },
]
const project: GanttProject = {
  tasks,
  dependencies,
  isNonWorkingDay: createGanttWorkWeek({
    workdays: [1, 2, 3, 4, 5],
    exceptions: [{ start: june(7), finish: june(7), working: false }],
  }),
}

const plan = planGantt(project)
// Build moves to June 8 and 9, because of the link from Design.
plan.moves
// One working day after its deadline, so its total float is -1.
plan.tasks.get('build')?.daysLate
const next = applyGanttChanges(project, plan.changes)
```

- **What moves.** Name the tasks that someone changed in `changed`, and only they
  and what follows from them can move. Without it, all tasks can. With
  `changed: []` nothing moves, and the answer describes the dates as they are.
- **Why.** Each entry of `moves` has `because`: the link that asked for the new
  date, a limit, a working day, or the tasks below a parent.
- **Gaps.** A later task moves only when its link would break. With
  `gaps: 'close'` it also moves back to the first date that its links and limits
  allow.
- **Limits win over links.** A task that may not start after June 11 goes no
  later than that, and `conflicts` names the link that no longer holds. It also
  names the links and limits that a plan breaks before anyone replans it, and the
  tasks without a working day near their dates.
- **Float.** `totalFloat` counts the working days that a task can slip before the
  plan ends later or a deadline or limit breaks, and `freeFloat` those before
  another task has to move. `critical` marks the tasks without total float.
- **Circles.** Links in a circle are not counted. `problems` names them with the
  tasks of the circle, and everything else is still planned.
- **Limits are fields of a task.** Set `constraints`, `deadline`, `manual` or
  `calendarId`. A parent takes its dates from the tasks below it, and only its
  `deadline` counts.

It saves nothing and never changes `project`. The same call on a server and in a
browser gives the same plan.

### Apply and undo changes {#gantt-changes}

A `GanttChange` describes one edit of a plan as data: new values of a task, a
task that is added, removed or moved, a link, or the people on a task. So a
server can save an edit, and a script can take it back:

```ts
import {
  applyGanttChanges,
  invertGanttChanges,
  setGanttTask,
  type GanttProject,
  type GanttTask,
} from '@ghostvue/core/gantt'

export async function finishTask(
  project: GanttProject,
  task: GanttTask,
): Promise<GanttProject> {
  const changes = [setGanttTask(task, { progress: 100, deadline: null })]
  const next = applyGanttChanges(project, changes)
  const isSaved = await savePlan(next)
  return isSaved ? next : applyGanttChanges(next, invertGanttChanges(changes))
}
```

- `GanttProject` holds the tasks, links, people and calendars of a plan. Only
  `tasks` is required.
- `setGanttTask` notes the values that the task had before. `null` removes a
  field. Don't use `undefined` for that, because JSON leaves it out.
- `applyGanttChanges` returns a new project and never changes the old one. Tasks
  that did not change are the same objects as before. A moved task takes the
  tasks below it along.
- A change that no longer fits is skipped, for example when its task was deleted
  in the meantime. Check who may change what before you apply a change from a
  browser.
- When your database gives new tasks and links their IDs, pass them as `ids`:
  `applyGanttChanges(project, changes, { ids: { draft1: '987' } })`. Parents,
  places, links and people in `changes` that name `draft1` then name `987`.
- `invertGanttChanges` gives the changes that take others back.

Dates are `CalendarDate` values here. To send changes as JSON, write each date with
`toString()` and read it with `parseDate`:

```ts
const body = JSON.stringify(changes, (_, value: unknown) =>
  value instanceof CalendarDate ? value.toString() : value,
)
```

`CalendarDate` is a class from `@internationalized/date`.

## Draw a chart {#chart}

`layoutLineChart` and `layoutBarChart` compute what `GhostLineChart` and
`GhostBarChart` draw, for the same data and size: numbers and SVG paths, in
pixels. Use them to put a chart into an email or a PDF, or to draw one with
something other than Vue:

```ts
import { layoutLineChart, type LineChartSeries } from '@ghostvue/core/chart'

const colors = ['#2563eb', '#c2410c']
const escapeText = (text: string) =>
  text.replace(/[&<>]/g, (char) => `&#${String(char.charCodeAt(0))};`)

export function weeklySvg(
  weeks: readonly string[],
  series: readonly LineChartSeries[],
): string {
  const chart = layoutLineChart({
    points: weeks.map((week) => ({ key: week, label: week })),
    series,
    width: 640,
    height: 320,
    formatValue: new Intl.NumberFormat('en-US').format,
  })
  const label = (x: number, y: number, anchor: string, text: string) =>
    `<text x="${String(x)}" y="${String(y)}" text-anchor="${anchor}" dominant-baseline="middle">${escapeText(text)}</text>`

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${chart.viewBox}" font-size="12">`,
    ...chart.yTicks.map(({ y, text }) =>
      label(chart.yTickX, y, chart.yTickAnchor, text),
    ),
    ...chart.xTicks.map(({ x, text }) =>
      label(x, chart.xTickY, 'middle', text),
    ),
    ...chart.series.map(({ seriesIndex, lines, points }) => {
      const color = colors[seriesIndex % colors.length] ?? 'black'
      const paths = [...lines, ...points.map(({ d }) => d)]
      return `<path d="${paths.join(' ')}" fill="none" stroke="${color}" stroke-width="2"/>`
    }),
    ...chart.directLabels.map(({ x, y, label: text }) =>
      label(x, y, chart.labelAnchor, text),
    ),
    '</svg>',
  ].join('')
}
```

- The options have the names of the component's props: `yDomain`, `curve`,
  `area` and `referencePoints` for lines, `orientation`, `layout` and
  `valueDomain` for bars, and `referenceLines` and `referenceBands` for both.
- `formatValue` is required, so that a chart never takes the language of the
  server.
- Colors and fonts are yours to choose. `geometry` changes the sizes that a
  stylesheet sets on a page, such as the width of the y axis.
- A server cannot measure text. Pass `measureText` if you have font metrics:
  without it, the labels of marked points can overlap and a bar chart has no
  value labels. For the same reason the value axis beside the plot keeps its default
  of 40 pixels, while the components make room for longer labels. For values such as
  `3,000,000`, pass `geometry: { yAxisWidth: 66 }` for lines or
  `geometry: { valueAxisSize: 66 }` for bars.
- An image needs a text alternative. Put the numbers next to it, or write them
  into its `alt` text.

A page that uses Vue does not need this: the components render on a server too,
and [save themselves as an image](../components/line-chart.md#export).

### Building blocks for other charts {#chart-parts}

`@ghostvue/core/chart-parts` has the functions that the GhostVue charts share.
Take them for a chart of your own that should look and round like the others:

- `indexChart` turns sparse series into rows with one slot per point.
  `findChartInputIssues` lists what it leaves out: repeated and unknown keys,
  and values that are not finite numbers.
- `computeScale` chooses the domain and round ticks for a range of values.
- `linePath`, `markerPath`, `seriesCues` and `patternTile` give the lines,
  markers, dashes and bar patterns.
- `drawLineChart` and `drawBarChart` are the layouts above, with the frame that
  finds the value under a pointer.

## Answer a table query {#table}

With `manualSorting`, `manualFiltering` and `manualPagination`,
`GhostDataTable` leaves the work to your server and sends its query. For rows
that fit in memory, these functions give the page that a local table would show:

```ts
import {
  filterDataTableRows,
  mapDataTableRows,
  resolveDataTablePage,
  sortDataTableRows,
  type DataTableDataColumn,
  type DataTableQueryState,
} from '@ghostvue/core/table'

const columns: DataTableDataColumn<Invoice>[] = [
  { id: 'customer', accessorKey: 'customer' },
  { id: 'amount', accessorKey: 'amount' },
]
const compareText = new Intl.Collator('en').compare

export async function findInvoices(
  query: DataTableQueryState,
): Promise<{ rows: Invoice[]; total: number }> {
  const all = mapDataTableRows(await loadInvoices(), (invoice) => invoice.id)
  const matching = filterDataTableRows(all, columns, query)
  const page = resolveDataTablePage(query.pagination, matching.length)
  const rows = sortDataTableRows(matching, columns, query.sorting, compareText)
    .slice(page.start, page.end)
    .map((entry) => entry.row)
  return { rows, total: matching.length }
}
```

- Check the shape of a request before you use it, and limit `pageSize`: a
  request can ask for every row. Entries for a column that is not in your list
  are ignored.
- `sortDataTableRows` needs a function that compares two texts, because the
  order of names depends on the language. A table that sorts in the browser uses
  the reader's language, so pass that language if both have to agree.
- A `DataTableColumnDef` list from `@ghostvue/vue` works here too. Keep `cell`
  render functions out of a list that a server imports, because they need Vue.
- A filter value that is a `Date` in the browser arrives as text. Turn it back
  into a date in the `filterFn` of the column.
- Your rows are not copied or changed. Each function returns a new list, or the
  same list if there is nothing to do.

### Count the choices of a filter {#table-filter-choices}

`getDataTableFilterChoices` lists the values of one column with their number of rows, for a
filter that says "Paid 48". It takes your rows as they are:

```ts
import { getDataTableFilterChoices } from '@ghostvue/core/table'

const { values, missing, range } = getDataTableFilterChoices(
  await loadInvoices(),
  columns,
  'status',
  query,
)
```

- `values` has each value once, with its `count`, in the order in which the table sorts
  them. Two dates are the same value when they are the same moment.
- `missing` counts the rows whose value is `null` or `undefined`.
- `range` holds the smallest and the largest number, and is left out without numbers.
- Only rows that match the global filter and the filters of the _other_ columns count.
- A column that is not in your list gives no values.

[Filter by values with counts](../components/data-table.md#filter-choices) shows it in a
column header.

### Resolve a selection {#table-selection}

For [Select every matching row](../components/data-table.md#select-all-matching),
filter with the query of the selection and leave out the excluded ids:

```ts
import {
  filterDataTableRows,
  type DataTableRow,
  type DataTableRowId,
  type DataTableSelection,
} from '@ghostvue/core/table'

function selectedIds(
  all: readonly DataTableRow<Invoice>[],
  selection: DataTableSelection,
): DataTableRowId[] {
  if (selection.mode === 'ids') return [...selection.ids]
  const excluded = new Set(selection.excludedIds)
  return filterDataTableRows(all, columns, selection.query)
    .map((entry) => entry.rowId)
    .filter((id) => !excluded.has(id))
}
```

Check that the person may act on each of these rows. The rules say nothing about
permissions.
