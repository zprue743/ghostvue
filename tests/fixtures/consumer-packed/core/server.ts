import {
  indexBoard,
  isValidBoardPlacement,
  type BoardCard,
  type BoardColumn,
  type BoardMoveRequest,
} from '@ghostvue/core/board'
import {
  computeLineDiff,
  toLineDiffRows,
  type GhostLineDiffRow,
} from '@ghostvue/core/diff'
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
