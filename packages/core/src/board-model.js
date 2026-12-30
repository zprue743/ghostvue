/*
 * Vue-free board model (docs/components/board-spec.md): the records and
 * requests of a board, grouping, 1-based positions and the check of a move.
 * Nothing here clones, sorts or mutates a record; every list holds the app's
 * own objects in the app's own order.
 */
/** The first record of each ID, in order, and the IDs that came again. */
function uniqueById(records) {
    const byId = new Map();
    const duplicates = [];
    for (const record of records) {
        if (byId.has(record.id))
            duplicates.push(record.id);
        else
            byId.set(record.id, record);
    }
    return { byId, list: [...byId.values()], duplicates };
}
/**
 * O(columns × lanes + cards). Called once per change of `columns`, `cards` or
 * the lanes.
 */
export function indexBoard(columns, cards, laneSource) {
    const unique = uniqueById(columns);
    const columnLists = () => new Map(unique.list.map(({ id }) => [id, []]));
    const lists = columnLists();
    const lanes = laneSource && uniqueById(laneSource.lanes);
    const cardsByLane = lanes && new Map(lanes.list.map(({ id }) => [id, columnLists()]));
    const entryById = new Map();
    const seen = new Set();
    const duplicateCardIds = [];
    const unknownColumns = [];
    const unknownLanes = [];
    for (const card of cards) {
        if (seen.has(card.id)) {
            duplicateCardIds.push(card.id);
            continue;
        }
        seen.add(card.id);
        const column = unique.byId.get(card.columnId);
        const list = lists.get(card.columnId);
        if (!column || !list) {
            unknownColumns.push({ id: card.id, columnId: card.columnId });
            continue;
        }
        if (laneSource) {
            const laneId = laneSource.cardLane(card);
            const lane = laneId === undefined ? undefined : lanes?.byId.get(laneId);
            const cell = lane && cardsByLane?.get(lane.id)?.get(column.id);
            if (!cell) {
                unknownLanes.push({ id: card.id, laneId });
                continue;
            }
            entryById.set(card.id, { card, column, lane, index: cell.length });
            cell.push(card);
        }
        else {
            entryById.set(card.id, { card, column, index: list.length });
        }
        list.push(card);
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
    };
}
/**
 * The cards of a column, or of a column in one lane when the board has lanes.
 * `undefined` for an unknown column or lane, and for a lane that is missing
 * or not expected. `end` of a move means after the last of these cards.
 */
export function boardCards(index, columnId, laneId) {
    if (!index.cardsByLane) {
        return laneId === undefined ? index.cardsByColumn.get(columnId) : undefined;
    }
    return laneId === undefined
        ? undefined
        : index.cardsByLane.get(laneId)?.get(columnId);
}
const cardsBeside = (index, entry) => boardCards(index, entry.column.id, entry.lane?.id);
/** The card's 1-based position, or `undefined` when it is not rendered. */
export function boardPosition(index, cardId) {
    const entry = index.entryById.get(cardId);
    if (!entry)
        return undefined;
    return {
        column: entry.column,
        ...(entry.lane && { lane: entry.lane }),
        index: entry.index + 1,
        count: cardsBeside(index, entry)?.length ?? 0,
    };
}
/** Where the card is now, in placement terms: before the card after it, or the end. */
export function currentBoardPlacement(index, cardId) {
    const entry = index.entryById.get(cardId);
    if (!entry)
        return undefined;
    const next = cardsBeside(index, entry)?.[entry.index + 1];
    return next ? { kind: 'before', cardId: next.id } : { kind: 'end' };
}
export function sameBoardPlacement(a, b) {
    if (!a || !b)
        return a === b;
    if (a.kind === 'end')
        return b.kind === 'end';
    return b.kind === 'before' && a.cardId === b.cardId;
}
/**
 * Whether moving the card to `toColumnId` at `placement` leaves it where it
 * is. `before` the card that already follows it and `end` for the last card
 * are unchanged ([B7]). With lanes, pass the request's `toLaneId` too: another
 * lane is always a change.
 */
export function isUnchangedBoardMove(index, cardId, toColumnId, placement, toLaneId) {
    const entry = index.entryById.get(cardId);
    if (entry?.column.id !== toColumnId || entry.lane?.id !== toLaneId) {
        return false;
    }
    return sameBoardPlacement(currentBoardPlacement(index, cardId), placement);
}
/**
 * A placement is valid when it is `end`, or `before` a card that is in the
 * column now and is not the moving card. It does not check that the moving card
 * exists: look that up in `index.entryById`. With lanes, pass the request's
 * `toLaneId` too: the anchor must be in that lane, and a missing or unknown
 * lane is never valid.
 */
export function isValidBoardPlacement(index, cardId, columnId, placement, laneId) {
    if (!placement || !boardCards(index, columnId, laneId))
        return false;
    // Widened: a suggestion comes from app code and may not match the type.
    const kind = placement.kind;
    if (kind === 'end')
        return true;
    if (kind !== 'before' || placement.kind !== 'before')
        return false;
    if (placement.cardId === cardId)
        return false;
    const anchor = index.entryById.get(placement.cardId);
    return anchor?.column.id === columnId && anchor.lane?.id === laneId;
}
