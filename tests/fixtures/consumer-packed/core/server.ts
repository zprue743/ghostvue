import {
  indexBoard,
  isValidBoardPlacement,
  type BoardCard,
  type BoardColumn,
  type BoardMoveRequest,
} from '@ghostvue/core/board'
import {
  layoutBarChart,
  layoutLineChart,
  type LineChartSeries,
} from '@ghostvue/core/chart'
import { computeScale, linePath } from '@ghostvue/core/chart-parts'
import {
  computeLineDiff,
  toLineDiffRows,
  type GhostLineDiffRow,
} from '@ghostvue/core/diff'
import {
  deriveGanttEditIntent,
  effectiveGanttSchedule,
  parseDate,
  pushGanttSuccessors,
  type GanttDependency,
  type GanttEditIntent,
  type GanttScheduleChange,
  type GanttTask,
} from '@ghostvue/core/gantt'
import {
  defineQueryFields,
  matchQueryExpression,
  validateQueryExpression,
  type GhostQueryIssue,
} from '@ghostvue/core/query'
import {
  findScheduleOverlaps,
  layoutSchedule,
  parseZonedDateTime,
  type SchedulerEvent,
} from '@ghostvue/core/scheduler'
import {
  filterDataTableRows,
  mapDataTableRows,
  resolveDataTablePage,
  sortDataTableRows,
  type DataTableDataColumn,
  type DataTableQueryState,
} from '@ghostvue/core/table'
import {
  createDateTimeline,
  type CalendarDate,
  type TimelineTick,
} from '@ghostvue/core/timeline'

interface Issue {
  title: string
  estimate: number | null
}

const fields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'estimate', label: 'Estimate', type: 'number' },
] as const)

/** What an API route does with a filter it receives. */
export function search(
  issues: readonly Issue[],
  body: unknown,
): readonly Issue[] | readonly GhostQueryIssue[] {
  const result = validateQueryExpression(body, fields)
  if (result.status === 'malformed') return []
  if (result.status === 'needs-repair') return result.issues
  return issues.filter((issue) =>
    matchQueryExpression(result.expression, issue),
  )
}

// @ts-expect-error `status` is not a field of this schema.
export const unknownField: (typeof fields)[number]['id'] = 'status'

/** What a review tool does with two versions of a file. */
export function changedRows(before: string, after: string): GhostLineDiffRow[] {
  return toLineDiffRows(computeLineDiff(before, after).lines)
}

/** What a server does with a board move before it saves it. */
export function canMove(
  columns: readonly BoardColumn[],
  cards: readonly BoardCard[],
  { cardId, toColumnId, placement }: BoardMoveRequest,
): boolean {
  const board = indexBoard(columns, cards)
  return (
    board.entryById.has(cardId) &&
    isValidBoardPlacement(board, cardId, toColumnId, placement)
  )
}

/** What a planning server does with new dates for a task. */
export function editIntent(
  task: GanttTask,
  start: string,
  finish: string,
): GanttEditIntent | undefined {
  return deriveGanttEditIntent(effectiveGanttSchedule(task), {
    kind: 'span',
    start: parseDate(start),
    finish: parseDate(finish),
  })
}

/** What a planning server does with a late task. */
export function cascade(
  tasks: readonly GanttTask[],
  dependencies: readonly GanttDependency[],
  late: string,
): readonly GanttScheduleChange[] {
  return pushGanttSuccessors(tasks, dependencies, { from: [late] }).changes
}

/** What a booking server does with a proposed time. */
export function conflicts(
  events: readonly SchedulerEvent[],
  moved: SchedulerEvent,
  start: string,
  end: string,
): readonly SchedulerEvent[] {
  const proposed = {
    start: parseZonedDateTime(start),
    end: parseZonedDateTime(end),
  }
  return findScheduleOverlaps(
    layoutSchedule(events, proposed, 'UTC'),
    moved,
    proposed,
  )
}

const issueColumns: DataTableDataColumn<Issue>[] = [
  { id: 'title', accessorKey: 'title' },
  { id: 'estimate', accessorKey: 'estimate', enableColumnFilter: false },
]

/** What an API route does with the query of a table. */
export function issuePage(
  issues: readonly Issue[],
  query: DataTableQueryState,
): { rows: Issue[]; total: number } {
  const matching = filterDataTableRows(
    mapDataTableRows(issues, (issue) => issue.title),
    issueColumns,
    query,
  )
  const page = resolveDataTablePage(query.pagination, matching.length)
  const rows = sortDataTableRows(
    matching,
    issueColumns,
    query.sorting,
    new Intl.Collator('en').compare,
  )
    .slice(page.start, page.end)
    .map((entry) => entry.row)
  return { rows, total: matching.length }
}

// @ts-expect-error The language of the order is never taken from the machine.
sortDataTableRows([], issueColumns, [])

/** What a report writer does to draw its numbers. */
export function chartPaths(
  weeks: readonly string[],
  series: readonly LineChartSeries[],
): readonly string[] {
  const options = {
    points: weeks.map((week) => ({ key: week, label: week })),
    series,
    width: 640,
    height: 320,
    formatValue: new Intl.NumberFormat('en-US').format,
  }
  return [
    ...layoutLineChart(options).series.flatMap(({ lines }) => lines),
    ...layoutBarChart(options).series.flatMap(({ bars }) =>
      bars.map(({ d }) => d),
    ),
  ]
}

/** A small chart of its own, from the parts. */
export function trend(values: readonly number[]): string {
  const { domain } = computeScale(
    { min: Math.min(...values), max: Math.max(...values), integers: true },
    undefined,
    20,
    10,
  )
  return linePath(
    values.map((value, x) => ({ x, y: (domain[1] - value) / domain[1] })),
    false,
  )
}

/** What a report writer does to draw the months of a plan. */
export function months(
  start: string,
  finish: string,
): readonly TimelineTick<CalendarDate>[] {
  const timeline = createDateTimeline({
    start: parseDate(start),
    finish: parseDate(finish),
  })
  return timeline.ticks('month', 0, timeline.length)
}
