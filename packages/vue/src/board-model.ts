import {
  currentBoardPlacement,
  isValidBoardPlacement,
  sameBoardPlacement,
  type BoardCard,
  type BoardCardId,
  type BoardColumnId,
  type BoardIndex,
  type BoardMoveOutcome,
  type BoardPlacement,
} from '@ghostvue/core/board'
import type { BoardMessages, BoardMoveInitial } from './ghost-board'

/*
 * Framework-neutral GhostBoard model (docs/components/board-spec.md). Pure
 * functions for the Move to… dialog and focus: messages, the Position field's
 * options, suggestion fallbacks and recovery. Grouping and the check of a move
 * are in `@ghostvue/core/board`.
 */

export const defaultBoardMessages: BoardMessages = {
  columnToggle: 'Cards',
  columnToggleContext: (column) => `in ${column.title}`,
  moveButton: 'Move to…',
  moveButtonContext: (card) => card.title,
  dialogTitle: (card) => `Move ${card.title}`,
  currentPosition: (position) =>
    `Currently in ${position.column.title}, ${String(position.index)} of ${String(position.count)}.`,
  columnField: 'Column',
  positionField: 'Position',
  beforeOption: (anchor) => `Before ${anchor.title}`,
  endOption: 'End of column',
  currentOption: (label) => `${label} (current position)`,
  confirm: 'Move',
  cancel: 'Cancel',
  close: 'Close',
  pending: (toColumn) => `Moving to ${toColumn.title}…`,
  chooseColumn: 'Choose a column.',
  choosePosition: 'Choose a position.',
  anchorLeft: (anchorTitle, column) =>
    `${anchorTitle} is no longer in ${column.title}. Choose a new position.`,
  columnLeft: (columnTitle) =>
    `${columnTitle} is no longer shown. Choose a column.`,
  moved: (card, position) =>
    `${card.title} moved to ${position.column.title}, ${String(position.index)} of ${String(position.count)}.`,
  movedOutOfView: (title) => `${title} moved. It is no longer shown.`,
  moveFailed: (card) => `${card.title} was not moved. Try again.`,
  noLongerShown: (title) => `${title} is no longer shown.`,
  moveCanceled: 'Move canceled.',
  noLongerMovable: (title) => `${title} can no longer be moved.`,
  movedElsewhere: (card, position) =>
    `${card.title} is now in ${position.column.title}, ${String(position.index)} of ${String(position.count)}.`,
  emptyColumn: 'No cards',
  columnCount: (count) => (count === 1 ? '1 card' : `${String(count)} cards`),
}

export function resolveBoardMessages(
  overrides: Partial<BoardMessages> | undefined,
): BoardMessages {
  return overrides
    ? { ...defaultBoardMessages, ...overrides }
    : defaultBoardMessages
}

/**
 * The silent fallback for a missing or invalid suggestion: the card's
 * current position in its own column, and the end of any other column.
 */
export function fallbackPlacement(
  index: BoardIndex,
  cardId: BoardCardId,
  columnId: BoardColumnId,
): BoardPlacement {
  if (index.entryById.get(cardId)?.column.id === columnId) {
    return currentBoardPlacement(index, cardId) ?? { kind: 'end' }
  }
  return { kind: 'end' }
}

/** Uses `suggestion` when valid now, otherwise the fallback. */
export function resolvePlacement(
  index: BoardIndex,
  cardId: BoardCardId,
  columnId: BoardColumnId,
  suggestion: BoardPlacement | undefined,
): BoardPlacement {
  return isValidBoardPlacement(index, cardId, columnId, suggestion)
    ? suggestion
    : fallbackPlacement(index, cardId, columnId)
}

/**
 * The destination column a Move to… action opens on: `initial.toColumnId`
 * when it names a rendered column, otherwise the card's own column.
 */
export function initialColumnId(
  index: BoardIndex,
  cardId: BoardCardId,
  initial: BoardMoveInitial | undefined,
): BoardColumnId | undefined {
  if (initial && index.columnById.has(initial.toColumnId)) {
    return initial.toColumnId
  }
  return index.entryById.get(cardId)?.column.id
}

/** One option of the Position field. */
export interface BoardPositionOption<TCard extends BoardCard = BoardCard> {
  /** Select value; see `placementValue`. */
  readonly value: string
  readonly placement: BoardPlacement
  /** The card a `before` option names. */
  readonly anchor: TCard | undefined
  /** Whether this option is where the card already is. */
  readonly current: boolean
}

/**
 * Position options for `columnId`: **Before** each card in the column except
 * the moving card, in column order, then **End of column**. O(cards in the
 * column); computed only while the dialog is open.
 */
export function positionOptions<TCard extends BoardCard>(
  index: BoardIndex<TCard>,
  cardId: BoardCardId,
  columnId: BoardColumnId,
): BoardPositionOption<TCard>[] {
  const list = index.cardsByColumn.get(columnId)
  if (!list) return []
  const here = currentBoardPlacement(index, cardId)
  const own = index.entryById.get(cardId)?.column.id === columnId
  const options: BoardPositionOption<TCard>[] = []
  for (const card of list) {
    if (card.id === cardId) continue
    const placement: BoardPlacement = { kind: 'before', cardId: card.id }
    options.push({
      value: placementValue(placement),
      placement,
      anchor: card,
      current: own && sameBoardPlacement(here, placement),
    })
  }
  const end: BoardPlacement = { kind: 'end' }
  options.push({
    value: placementValue(end),
    placement: end,
    anchor: undefined,
    current: own && sameBoardPlacement(here, end),
  })
  return options
}

/**
 * Select value of a placement. Card IDs are arbitrary strings, so `before`
 * values carry a prefix that `end` can never collide with.
 */
export function placementValue(placement: BoardPlacement): string {
  return placement.kind === 'end' ? 'end' : `before:${placement.cardId}`
}

export function placementFromValue(value: string): BoardPlacement | undefined {
  if (value === 'end') return { kind: 'end' }
  if (value.startsWith('before:')) {
    return { kind: 'before', cardId: value.slice('before:'.length) }
  }
  return undefined
}

/**
 * Accepts only a well-formed outcome. Anything else, including a missing or
 * empty rejection message, is reported as invalid so the board can treat it
 * as `moveFailed` ([B2]).
 */
export function isBoardMoveOutcome(value: unknown): value is BoardMoveOutcome {
  if (typeof value !== 'object' || value === null) return false
  const status = (value as { status?: unknown }).status
  if (status === 'accepted') return true
  if (status !== 'rejected') return false
  const message = (value as { message?: unknown }).message
  return typeof message === 'string' && message.length > 0
}

/**
 * Focus recovery after a card leaves (spec "Recovery after removal"),
 * against the order before the update: the next card of its former column
 * that is still in that column, else the previous one, else the column
 * itself. `undefined` column means the column is gone too.
 */
export type BoardRecoveryTarget =
  | { readonly kind: 'card'; readonly id: BoardCardId }
  | { readonly kind: 'column'; readonly id: BoardColumnId }
  | { readonly kind: 'region' }

export function recoveryTarget(
  previous: BoardIndex,
  current: BoardIndex,
  removedId: BoardCardId,
): BoardRecoveryTarget {
  const entry = previous.entryById.get(removedId)
  if (!entry || !current.columnById.has(entry.column.id)) {
    return { kind: 'region' }
  }
  const columnId = entry.column.id
  const before = previous.cardsByColumn.get(columnId) ?? []
  const stillThere = (card: BoardCard) =>
    current.entryById.get(card.id)?.column.id === columnId
  for (let i = entry.index + 1; i < before.length; i += 1) {
    const card = before[i]
    if (card && stillThere(card)) return { kind: 'card', id: card.id }
  }
  for (let i = entry.index - 1; i >= 0; i -= 1) {
    const card = before[i]
    if (card && stillThere(card)) return { kind: 'card', id: card.id }
  }
  return { kind: 'column', id: columnId }
}
