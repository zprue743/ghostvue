import { boardCards, currentBoardPlacement, isValidBoardPlacement, sameBoardPlacement, } from '@ghostvue/core/board';
/*
 * Framework-neutral GhostBoard model (docs/components/board-spec.md). Pure
 * functions for the Move to… dialog and focus: messages, the Position field's
 * options, suggestion fallbacks and recovery. Grouping and the check of a move
 * are in `@ghostvue/core/board`.
 */
/* "Done", or "Done in Team B" with lanes. */
const placeName = (column, lane) => lane ? `${column.title} in ${lane.title}` : column.title;
/* "Done in Team B, 1 of 2". */
const positionName = ({ column, lane, index, count }) => `${placeName(column, lane)}, ${String(index)} of ${String(count)}`;
export const defaultBoardMessages = {
    columnToggle: 'Cards',
    columnToggleContext: (column, lane) => `in ${placeName(column, lane)}`,
    moveButton: 'Move to…',
    moveButtonContext: (card) => card.title,
    dialogTitle: (card) => `Move ${card.title}`,
    currentPosition: (position) => `Currently in ${positionName(position)}.`,
    laneField: 'Lane',
    columnField: 'Column',
    positionField: 'Position',
    beforeOption: (anchor) => `Before ${anchor.title}`,
    endOption: 'End of column',
    currentOption: (label) => `${label} (current position)`,
    confirm: 'Move',
    cancel: 'Cancel',
    close: 'Close',
    pending: (toColumn, toLane) => `Moving to ${placeName(toColumn, toLane)}…`,
    chooseLane: 'Choose a lane.',
    chooseColumn: 'Choose a column.',
    choosePosition: 'Choose a position.',
    anchorLeft: (anchorTitle, column, lane) => `${anchorTitle} is no longer in ${placeName(column, lane)}. Choose a new position.`,
    laneLeft: (laneTitle) => `${laneTitle} is no longer shown. Choose a lane.`,
    columnLeft: (columnTitle) => `${columnTitle} is no longer shown. Choose a column.`,
    moved: (card, position) => `${card.title} moved to ${positionName(position)}.`,
    movedOutOfView: (title) => `${title} moved. It is no longer shown.`,
    moveFailed: (card) => `${card.title} was not moved. Try again.`,
    noLongerShown: (title) => `${title} is no longer shown.`,
    moveCanceled: 'Move canceled.',
    noLongerMovable: (title) => `${title} can no longer be moved.`,
    movedElsewhere: (card, position) => `${card.title} is now in ${positionName(position)}.`,
    emptyColumn: 'No cards',
    columnCount: (count) => (count === 1 ? '1 card' : `${String(count)} cards`),
};
export function resolveBoardMessages(overrides) {
    return overrides
        ? { ...defaultBoardMessages, ...overrides }
        : defaultBoardMessages;
}
/** The lane with this ID; `undefined` without lanes. */
export function findLane(index, id) {
    return index.lanes?.find((lane) => lane.id === id);
}
/** Whether both are in the same column and, with lanes, the same lane. */
export function sameCell(a, b) {
    return a?.column.id === b?.column.id && a?.lane?.id === b?.lane?.id;
}
/** The one shape of a request, from the dialog and from a drop. */
export function moveRequest(entry, toColumnId, toLaneId, placement) {
    return {
        cardId: entry.card.id,
        fromColumnId: entry.column.id,
        toColumnId,
        placement,
        // Without lanes the members are left out, not `undefined`.
        ...(entry.lane &&
            toLaneId !== undefined && { fromLaneId: entry.lane.id, toLaneId }),
    };
}
/**
 * The silent fallback for a missing or invalid suggestion: the card's
 * current position in its own column (and lane), and the end of any other.
 */
export function fallbackPlacement(index, cardId, columnId, laneId) {
    const entry = index.entryById.get(cardId);
    if (entry?.column.id === columnId && entry.lane?.id === laneId) {
        return currentBoardPlacement(index, cardId) ?? { kind: 'end' };
    }
    return { kind: 'end' };
}
/** Uses `suggestion` when valid now, otherwise the fallback. */
export function resolvePlacement(index, cardId, columnId, suggestion, laneId) {
    return isValidBoardPlacement(index, cardId, columnId, suggestion, laneId)
        ? suggestion
        : fallbackPlacement(index, cardId, columnId, laneId);
}
/**
 * The destination column a Move to… action opens on: `initial.toColumnId`
 * when it names a rendered column, otherwise the card's own column.
 */
export function initialColumnId(index, cardId, initial) {
    if (initial && index.columnById.has(initial.toColumnId)) {
        return initial.toColumnId;
    }
    return index.entryById.get(cardId)?.column.id;
}
/**
 * Position options for `columnId`: **Before** each card in the column except
 * the moving card, in column order, then **End of column**. O(cards in the
 * column); computed only while the dialog is open.
 */
export function positionOptions(index, cardId, columnId, laneId) {
    const list = boardCards(index, columnId, laneId);
    if (!list)
        return [];
    const here = currentBoardPlacement(index, cardId);
    const entry = index.entryById.get(cardId);
    const own = entry?.column.id === columnId && entry.lane?.id === laneId;
    const options = [];
    for (const card of list) {
        if (card.id === cardId)
            continue;
        const placement = { kind: 'before', cardId: card.id };
        options.push({
            value: placementValue(placement),
            placement,
            anchor: card,
            current: own && sameBoardPlacement(here, placement),
        });
    }
    const end = { kind: 'end' };
    options.push({
        value: placementValue(end),
        placement: end,
        anchor: undefined,
        current: own && sameBoardPlacement(here, end),
    });
    return options;
}
/**
 * Select value of a placement. Card IDs are arbitrary strings, so `before`
 * values carry a prefix that `end` can never collide with.
 */
export function placementValue(placement) {
    return placement.kind === 'end' ? 'end' : `before:${placement.cardId}`;
}
export function placementFromValue(value) {
    if (value === 'end')
        return { kind: 'end' };
    if (value.startsWith('before:')) {
        return { kind: 'before', cardId: value.slice('before:'.length) };
    }
    return undefined;
}
/**
 * Accepts only a well-formed outcome. Anything else, including a missing or
 * empty rejection message, is reported as invalid so the board can treat it
 * as `moveFailed` ([B2]).
 */
export function isBoardMoveOutcome(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const status = value.status;
    if (status === 'accepted')
        return true;
    if (status !== 'rejected')
        return false;
    const message = value.message;
    return typeof message === 'string' && message.length > 0;
}
export function recoveryTarget(previous, current, removedId) {
    const entry = previous.entryById.get(removedId);
    const id = entry?.column.id;
    const laneId = entry?.lane?.id;
    if (!entry || id === undefined || !boardCards(current, id, laneId)) {
        return { kind: 'region' };
    }
    const before = boardCards(previous, id, laneId) ?? [];
    const stillThere = (card) => sameCell(current.entryById.get(card.id), entry);
    for (let i = entry.index + 1; i < before.length; i += 1) {
        const card = before[i];
        if (card && stillThere(card))
            return { kind: 'card', id: card.id };
    }
    for (let i = entry.index - 1; i >= 0; i -= 1) {
        const card = before[i];
        if (card && stillThere(card))
            return { kind: 'card', id: card.id };
    }
    return { kind: 'column', id, laneId };
}
