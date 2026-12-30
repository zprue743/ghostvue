import { boardCards, isUnchangedBoardMove, sameBoardPlacement, } from '@ghostvue/core/board';
/**
 * The region's padding box clipped to the viewport: the drop area and the
 * auto-scroll zone. Read on every frame, so a page scroll or a resize of the
 * region during a drag is reflected. `null` when nothing of it is visible.
 */
export function visibleBox(region, border, inner, viewport) {
    const left = Math.max(region.left + border.left, 0);
    const top = Math.max(region.top + border.top, 0);
    const right = Math.min(region.left + border.left + inner.width, viewport.width);
    const bottom = Math.min(region.top + border.top + inner.height, viewport.height);
    return right > left && bottom > top ? { left, top, right, bottom } : null;
}
const isEmpty = (box) => box.right - box.left <= 0 && box.bottom - box.top <= 0;
/* Distance from `value` to [start, end]; 0 inside. */
const gap = (value, start, end) => value < start ? start - value : value > end ? value - end : 0;
/**
 * The lane whose vertical extent contains `y`, or else the nearest one (the
 * first of two that are equally near). `undefined` when no lane has a box.
 */
export function pickLane(y, lanes) {
    let best;
    let bestDistance = Infinity;
    for (const { id, box } of lanes) {
        const distance = gap(y, box.top, box.bottom);
        if (isEmpty(box) || distance >= bestDistance)
            continue;
        best = id;
        bestDistance = distance;
    }
    return best;
}
function pickColumn(input) {
    let best;
    let bestOutside = Infinity;
    let bestDistance = Infinity;
    // A column whose horizontal extent contains x beats every other; among
    // those the vertical distance decides (0 when it contains y), and among
    // the rest the horizontal distance does. Covers side-by-side and stacked.
    for (const { id, box } of input.columns) {
        if (!box || isEmpty(box))
            continue;
        const dx = gap(input.x, box.left, box.right);
        const distance = dx > 0 ? dx : gap(input.y, box.top, box.bottom);
        const outside = dx > 0 ? 1 : 0;
        if (outside < bestOutside ||
            (outside === bestOutside && distance < bestDistance)) {
            best = id;
            bestOutside = outside;
            bestDistance = distance;
        }
    }
    return best;
}
function midpoint(box) {
    return box && !isEmpty(box) ? (box.top + box.bottom) / 2 : undefined;
}
/**
 * Before the first card, other than the dragged one, whose vertical
 * midpoint is below the pointer; otherwise the end of the column.
 */
function pickPlacement(input, cardIds, ordered) {
    const ids = cardIds.filter((id) => id !== input.draggedId);
    const below = (id) => {
        const mid = midpoint(input.cardBox(id));
        return mid !== undefined && mid > input.y;
    };
    let found;
    if (ordered) {
        // Midpoints rise with record order, so the first card below is found by
        // a binary search: O(log n) box reads on a long column.
        let low = 0;
        let high = ids.length;
        while (low < high) {
            const middle = (low + high) >> 1;
            const id = ids[middle];
            if (id !== undefined && below(id))
                high = middle;
            else
                low = middle + 1;
        }
        found = ids[low];
    }
    else {
        found = ids.find(below);
    }
    return found === undefined
        ? { kind: 'end' }
        : { kind: 'before', cardId: found };
}
/**
 * The changed drop target under the pointer, or `null`: outside the
 * region's visible box, with no rendered column, or at the card's current
 * position (an unchanged move, spec B7).
 */
export function resolveDropTarget(index, input) {
    const { zone, x, y, laneId } = input;
    if (!zone ||
        x < zone.left ||
        x > zone.right ||
        y < zone.top ||
        y > zone.bottom) {
        return null;
    }
    const columnId = pickColumn(input);
    if (columnId === undefined)
        return null;
    const cardIds = (boardCards(index, columnId, laneId) ?? []).map((card) => card.id);
    const placement = pickPlacement(input, cardIds, input.ordered(columnId));
    if (isUnchangedBoardMove(index, input.draggedId, columnId, placement, laneId))
        return null;
    return { columnId, laneId, placement };
}
export function sameDropTarget(a, b) {
    if (!a || !b)
        return a === b;
    return (a.columnId === b.columnId &&
        a.laneId === b.laneId &&
        sameBoardPlacement(a.placement, b.placement));
}
