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

/** Stable lane identity. Never an array index or DOM position. */
export type BoardLaneId = string

/** One app-owned lane, such as a team or a priority. */
export interface BoardLane {
  readonly id: BoardLaneId
  /** Plain text. The lane's heading and its name in announcements. */
  readonly title: string
}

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
  /** The card's lane when the request was made. Both lanes are present when `lanes` is supplied. */
  readonly fromLaneId?: BoardLaneId
  readonly toLaneId?: BoardLaneId
}

/** The application's answer to one request. */
export type BoardMoveOutcome =
  | { readonly status: 'accepted' }
  | {
      readonly status: 'rejected'
      /** Complete, localized sentence. Shown visibly and announced. */
      readonly message: string
    }

/**
 * A card's position, 1-based, among the cards supplied for its column, or for
 * its column in its lane.
 */
export interface BoardPosition {
  readonly column: BoardColumn
  /** With lanes, `index` and `count` are those of the column in this lane. */
  readonly lane?: BoardLane
  readonly index: number
  readonly count: number
}

/** One card's place in the rendered board, 0-based for internal use. */
export interface BoardCardEntry<TCard extends BoardCard = BoardCard> {
  readonly card: TCard
  readonly column: BoardColumn
  /** Present when the board has lanes. */
  readonly lane?: BoardLane
  /** 0-based index among the cards rendered in `column`, or in it and `lane`. */
  readonly index: number
}

export interface BoardIndexProblems {
  readonly duplicateColumnIds: readonly BoardColumnId[]
  readonly duplicateCardIds: readonly BoardCardId[]
  readonly unknownColumns: readonly {
    readonly id: BoardCardId
    readonly columnId: BoardColumnId
  }[]
  /** Present when the board has lanes. */
  readonly duplicateLaneIds?: readonly BoardLaneId[]
  /** Cards in a known column whose lane is `undefined` or not in `lanes`. */
  readonly unknownLanes?: readonly {
    readonly id: BoardCardId
    readonly laneId: BoardLaneId | undefined
  }[]
}

/** The lanes of a board and the lane of each card, as `GhostBoard` takes them. */
export interface BoardLanes<TCard extends BoardCard = BoardCard> {
  readonly lanes: readonly BoardLane[]
  readonly cardLane: (card: TCard) => BoardLaneId | undefined
}

/**
 * The rendered board: columns in `columns` order with the first occurrence
 * of each ID, and each column's cards in `cards` array order. Cards whose
 * `columnId` names no column, and later duplicates, are not rendered. With
 * lanes, neither are cards without a known lane.
 */
export interface BoardIndex<TCard extends BoardCard = BoardCard> {
  readonly columns: readonly BoardColumn[]
  readonly columnById: ReadonlyMap<BoardColumnId, BoardColumn>
  readonly cardsByColumn: ReadonlyMap<BoardColumnId, readonly TCard[]>
  readonly entryById: ReadonlyMap<BoardCardId, BoardCardEntry<TCard>>
  /** `lanes` order with the first occurrence of each ID. Present with lanes. */
  readonly lanes?: readonly BoardLane[]
  /** Each lane's cards by column, for every lane and column. Present with lanes. */
  readonly cardsByLane?: ReadonlyMap<
    BoardLaneId,
    ReadonlyMap<BoardColumnId, readonly TCard[]>
  >
  readonly problems: BoardIndexProblems
}

/** The first record of each ID, in order, and the IDs that came again. */
function uniqueById<T extends { readonly id: string }>(records: readonly T[]) {
  const byId = new Map<string, T>()
  const duplicates: string[] = []
  for (const record of records) {
    if (byId.has(record.id)) duplicates.push(record.id)
    else byId.set(record.id, record)
  }
  return { byId, list: [...byId.values()], duplicates }
}

/**
 * O(columns × lanes + cards). Called once per change of `columns`, `cards` or
 * the lanes.
 */
export function indexBoard<TCard extends BoardCard>(
  columns: readonly BoardColumn[],
  cards: readonly TCard[],
  laneSource?: BoardLanes<TCard>,
): BoardIndex<TCard> {
  const unique = uniqueById(columns)
  const columnLists = () =>
    new Map<BoardColumnId, TCard[]>(unique.list.map(({ id }) => [id, []]))
  const lists = columnLists()
  const lanes = laneSource && uniqueById(laneSource.lanes)
  const cardsByLane =
    lanes && new Map(lanes.list.map(({ id }) => [id, columnLists()] as const))

  const entryById = new Map<BoardCardId, BoardCardEntry<TCard>>()
  const seen = new Set<BoardCardId>()
  const duplicateCardIds: BoardCardId[] = []
  const unknownColumns: { id: BoardCardId; columnId: BoardColumnId }[] = []
  const unknownLanes: { id: BoardCardId; laneId: BoardLaneId | undefined }[] =
    []
  for (const card of cards) {
    if (seen.has(card.id)) {
      duplicateCardIds.push(card.id)
      continue
    }
    seen.add(card.id)
    const column = unique.byId.get(card.columnId)
    const list = lists.get(card.columnId)
    if (!column || !list) {
      unknownColumns.push({ id: card.id, columnId: card.columnId })
      continue
    }
    if (laneSource) {
      const laneId = laneSource.cardLane(card)
      const lane = laneId === undefined ? undefined : lanes?.byId.get(laneId)
      const cell = lane && cardsByLane?.get(lane.id)?.get(column.id)
      if (!cell) {
        unknownLanes.push({ id: card.id, laneId })
        continue
      }
      entryById.set(card.id, { card, column, lane, index: cell.length })
      cell.push(card)
    } else {
      entryById.set(card.id, { card, column, index: list.length })
    }
    list.push(card)
  }

  return {
    columns: unique.list,
    columnById: unique.byId,
    cardsByColumn: lists,
    entryById,
    ...(lanes && cardsByLane && { lanes: lanes.list, cardsByLane }),
    problems: {
      duplicateColumnIds: unique.duplicates,
      duplicateCardIds,
      unknownColumns,
      ...(lanes && { duplicateLaneIds: lanes.duplicates, unknownLanes }),
    },
  }
}

/**
 * The cards of a column, or of a column in one lane when the board has lanes.
 * `undefined` for an unknown column or lane, and for a lane that is missing
 * or not expected. `end` of a move means after the last of these cards.
 */
export function boardCards<TCard extends BoardCard>(
  index: BoardIndex<TCard>,
  columnId: BoardColumnId,
  laneId?: BoardLaneId,
): readonly TCard[] | undefined {
  if (!index.cardsByLane) {
    return laneId === undefined ? index.cardsByColumn.get(columnId) : undefined
  }
  return laneId === undefined
    ? undefined
    : index.cardsByLane.get(laneId)?.get(columnId)
}

const cardsBeside = (index: BoardIndex, entry: BoardCardEntry) =>
  boardCards(index, entry.column.id, entry.lane?.id)

/** The card's 1-based position, or `undefined` when it is not rendered. */
export function boardPosition(
  index: BoardIndex,
  cardId: BoardCardId,
): BoardPosition | undefined {
  const entry = index.entryById.get(cardId)
  if (!entry) return undefined
  return {
    column: entry.column,
    ...(entry.lane && { lane: entry.lane }),
    index: entry.index + 1,
    count: cardsBeside(index, entry)?.length ?? 0,
  }
}

/** Where the card is now, in placement terms: before the card after it, or the end. */
export function currentBoardPlacement(
  index: BoardIndex,
  cardId: BoardCardId,
): BoardPlacement | undefined {
  const entry = index.entryById.get(cardId)
  if (!entry) return undefined
  const next = cardsBeside(index, entry)?.[entry.index + 1]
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
 * are unchanged ([B7]). With lanes, pass the request's `toLaneId` too: another
 * lane is always a change.
 */
export function isUnchangedBoardMove(
  index: BoardIndex,
  cardId: BoardCardId,
  toColumnId: BoardColumnId,
  placement: BoardPlacement,
  toLaneId?: BoardLaneId,
): boolean {
  const entry = index.entryById.get(cardId)
  if (entry?.column.id !== toColumnId || entry.lane?.id !== toLaneId) {
    return false
  }
  return sameBoardPlacement(currentBoardPlacement(index, cardId), placement)
}

/**
 * A placement is valid when it is `end`, or `before` a card that is in the
 * column now and is not the moving card. It does not check that the moving card
 * exists: look that up in `index.entryById`. With lanes, pass the request's
 * `toLaneId` too: the anchor must be in that lane, and a missing or unknown
 * lane is never valid.
 */
export function isValidBoardPlacement(
  index: BoardIndex,
  cardId: BoardCardId,
  columnId: BoardColumnId,
  placement: BoardPlacement | undefined,
  laneId?: BoardLaneId,
): placement is BoardPlacement {
  if (!placement || !boardCards(index, columnId, laneId)) return false
  // Widened: a suggestion comes from app code and may not match the type.
  const kind: string = placement.kind
  if (kind === 'end') return true
  if (kind !== 'before' || placement.kind !== 'before') return false
  if (placement.cardId === cardId) return false
  const anchor = index.entryById.get(placement.cardId)
  return anchor?.column.id === columnId && anchor.lane?.id === laneId
}
