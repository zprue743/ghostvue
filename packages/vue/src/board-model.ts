import type {
  BoardCard,
  BoardCardId,
  BoardColumn,
  BoardColumnId,
  BoardMessages,
  BoardMoveInitial,
  BoardMoveOutcome,
  BoardPlacement,
  BoardPosition,
} from './ghost-board'

/*
 * Framework-neutral GhostBoard model (docs/components/board-spec.md). Pure
 * functions over the app's `columns` and `cards`: grouping, 1-based
 * positions, the Position field's options, "unchanged" detection and
 * suggestion validation. Nothing here clones, sorts or mutates a record;
 * every list holds the app's own objects in the app's own order.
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

/** One card's place in the rendered board, 0-based for internal use. */
export interface BoardCardEntry<TCard extends BoardCard = BoardCard> {
  readonly card: TCard
  readonly column: BoardColumn
  /** 0-based index among the cards rendered in `column`. */
  readonly index: number
}

export interface BoardIndexProblems {
  readonly duplicateColumnIds: readonly BoardColumnId[]
  readonly duplicateCardIds: readonly BoardCardId[]
  readonly unknownColumns: readonly {
    readonly id: BoardCardId
    readonly columnId: BoardColumnId
  }[]
}

/**
 * The rendered board: columns in `columns` order with the first occurrence
 * of each ID, and each column's cards in `cards` array order. Cards whose
 * `columnId` names no column, and later duplicates, are not rendered.
 */
export interface BoardIndex<TCard extends BoardCard = BoardCard> {
  readonly columns: readonly BoardColumn[]
  readonly columnById: ReadonlyMap<BoardColumnId, BoardColumn>
  readonly cardsByColumn: ReadonlyMap<BoardColumnId, readonly TCard[]>
  readonly entryById: ReadonlyMap<BoardCardId, BoardCardEntry<TCard>>
  readonly problems: BoardIndexProblems
}

/** O(columns + cards). Called once per change of `columns` or `cards`. */
export function indexBoard<TCard extends BoardCard>(
  columns: readonly BoardColumn[],
  cards: readonly TCard[],
): BoardIndex<TCard> {
  const columnById = new Map<BoardColumnId, BoardColumn>()
  const orderedColumns: BoardColumn[] = []
  const duplicateColumnIds: BoardColumnId[] = []
  for (const column of columns) {
    if (columnById.has(column.id)) {
      duplicateColumnIds.push(column.id)
      continue
    }
    columnById.set(column.id, column)
    orderedColumns.push(column)
  }

  const lists = new Map<BoardColumnId, TCard[]>()
  for (const column of orderedColumns) lists.set(column.id, [])
  const entryById = new Map<BoardCardId, BoardCardEntry<TCard>>()
  const seen = new Set<BoardCardId>()
  const duplicateCardIds: BoardCardId[] = []
  const unknownColumns: { id: BoardCardId; columnId: BoardColumnId }[] = []
  for (const card of cards) {
    if (seen.has(card.id)) {
      duplicateCardIds.push(card.id)
      continue
    }
    seen.add(card.id)
    const column = columnById.get(card.columnId)
    const list = lists.get(card.columnId)
    if (!column || !list) {
      unknownColumns.push({ id: card.id, columnId: card.columnId })
      continue
    }
    entryById.set(card.id, { card, column, index: list.length })
    list.push(card)
  }

  return {
    columns: orderedColumns,
    columnById,
    cardsByColumn: lists,
    entryById,
    problems: { duplicateColumnIds, duplicateCardIds, unknownColumns },
  }
}

/** The card's 1-based position, or `undefined` when it is not rendered. */
export function boardPosition(
  index: BoardIndex,
  cardId: BoardCardId,
): BoardPosition | undefined {
  const entry = index.entryById.get(cardId)
  if (!entry) return undefined
  return {
    column: entry.column,
    index: entry.index + 1,
    count: index.cardsByColumn.get(entry.column.id)?.length ?? 0,
  }
}

/** Where the card is now, in placement terms: before the card after it, or the end. */
export function currentPlacement(
  index: BoardIndex,
  cardId: BoardCardId,
): BoardPlacement | undefined {
  const entry = index.entryById.get(cardId)
  if (!entry) return undefined
  const next = index.cardsByColumn.get(entry.column.id)?.[entry.index + 1]
  return next ? { kind: 'before', cardId: next.id } : { kind: 'end' }
}

export function samePlacement(
  a: BoardPlacement | undefined,
  b: BoardPlacement | undefined,
): boolean {
  if (!a || !b) return a === b
  if (a.kind === 'end') return b.kind === 'end'
  return b.kind === 'before' && a.cardId === b.cardId
}

/**
 * Whether moving the card to `toColumnId` at `placement` leaves it where it
 * is. `before` the card that already follows it and `end` for the last card
 * are unchanged ([B7]).
 */
export function isUnchangedMove(
  index: BoardIndex,
  cardId: BoardCardId,
  toColumnId: BoardColumnId,
  placement: BoardPlacement,
): boolean {
  const entry = index.entryById.get(cardId)
  if (entry?.column.id !== toColumnId) return false
  return samePlacement(currentPlacement(index, cardId), placement)
}

/**
 * A placement is valid when it is `end`, or `before` a card that is in the
 * column now and is not the moving card.
 */
export function isValidPlacement(
  index: BoardIndex,
  cardId: BoardCardId,
  columnId: BoardColumnId,
  placement: BoardPlacement | undefined,
): placement is BoardPlacement {
  if (!placement || !index.columnById.has(columnId)) return false
  // Widened: a suggestion comes from app code and may not match the type.
  const kind: string = placement.kind
  if (kind === 'end') return true
  if (kind !== 'before' || placement.kind !== 'before') return false
  if (placement.cardId === cardId) return false
  return index.entryById.get(placement.cardId)?.column.id === columnId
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
    return currentPlacement(index, cardId) ?? { kind: 'end' }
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
  return isValidPlacement(index, cardId, columnId, suggestion)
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
  const here = currentPlacement(index, cardId)
  const own = index.entryById.get(cardId)?.column.id === columnId
  const options: BoardPositionOption<TCard>[] = []
  for (const card of list) {
    if (card.id === cardId) continue
    const placement: BoardPlacement = { kind: 'before', cardId: card.id }
    options.push({
      value: placementValue(placement),
      placement,
      anchor: card,
      current: own && samePlacement(here, placement),
    })
  }
  const end: BoardPlacement = { kind: 'end' }
  options.push({
    value: placementValue(end),
    placement: end,
    anchor: undefined,
    current: own && samePlacement(here, end),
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
