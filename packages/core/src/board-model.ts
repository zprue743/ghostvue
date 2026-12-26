/*
 * Vue-free board model (docs/components/board-spec.md): the records and
 * requests of a board, grouping, 1-based positions and the check of a move.
 * Nothing here clones, sorts or mutates a record; every list holds the app's
 * own objects in the app's own order.
 */

/** Stable column identity. Never an array index or DOM position. */
export type BoardColumnId = string

/** Stable card identity. Never an array index or DOM position. */
export type BoardCardId = string

/** One app-owned column. Read by reference; never cloned or mutated. */
export interface BoardColumn {
  readonly id: BoardColumnId
  /** Plain text. The column heading and the name used in announcements. */
  readonly title: string
}

/**
 * The fields the board reads from a card. Application records extend this
 * type; the board passes the whole record to slots and callbacks unchanged.
 */
export interface BoardCard {
  readonly id: BoardCardId
  /** The column the card is in. Order within a column is `cards` array order. */
  readonly columnId: BoardColumnId
  /** Plain text. Used in the Move to… name, the dialog and announcements. */
  readonly title: string
  /** Whether Move to… is offered for this card. @default true */
  readonly movable?: boolean
}

/** Where the card goes in the destination column. */
export type BoardPlacement =
  | { readonly kind: 'before'; readonly cardId: BoardCardId }
  | { readonly kind: 'end' }

/** The single request made for a confirmed, changed move. */
export interface BoardMoveRequest {
  readonly cardId: BoardCardId
  /** The card's column when the request was made. */
  readonly fromColumnId: BoardColumnId
  readonly toColumnId: BoardColumnId
  /** `before` never names the moving card itself. */
  readonly placement: BoardPlacement
}

/** The application's answer to one request. */
export type BoardMoveOutcome =
  | { readonly status: 'accepted' }
  | {
      readonly status: 'rejected'
      /** Complete, localized sentence. Shown visibly and announced. */
      readonly message: string
    }

/** A card's position, 1-based, among the cards supplied for its column. */
export interface BoardPosition {
  readonly column: BoardColumn
  readonly index: number
  readonly count: number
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
export function currentBoardPlacement(
  index: BoardIndex,
  cardId: BoardCardId,
): BoardPlacement | undefined {
  const entry = index.entryById.get(cardId)
  if (!entry) return undefined
  const next = index.cardsByColumn.get(entry.column.id)?.[entry.index + 1]
  return next ? { kind: 'before', cardId: next.id } : { kind: 'end' }
}

export function sameBoardPlacement(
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
export function isUnchangedBoardMove(
  index: BoardIndex,
  cardId: BoardCardId,
  toColumnId: BoardColumnId,
  placement: BoardPlacement,
): boolean {
  const entry = index.entryById.get(cardId)
  if (entry?.column.id !== toColumnId) return false
  return sameBoardPlacement(currentBoardPlacement(index, cardId), placement)
}

/**
 * A placement is valid when it is `end`, or `before` a card that is in the
 * column now and is not the moving card. It does not check that the moving card
 * exists: look that up in `index.entryById`.
 */
export function isValidBoardPlacement(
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
