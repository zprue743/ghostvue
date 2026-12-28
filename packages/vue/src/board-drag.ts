import {
  boardCards,
  isUnchangedBoardMove,
  sameBoardPlacement,
  type BoardCardId,
  type BoardColumnId,
  type BoardIndex,
  type BoardLaneId,
  type BoardPlacement,
} from '@ghostvue/core/board'
import type { PointerDragZone } from './pointer-drag-session'

/*
 * Pure drop target rules of a GhostBoard pointer drag
 * (docs/components/board-spec.md, "Drop target" and "Edge auto-scroll").
 * Everything here works on boxes the caller read from the rendered layout,
 * in client coordinates, so it needs no DOM and no direction handling:
 * `dir="rtl"` and any column order only change the boxes.
 */

/** A rendered box in client coordinates. */
export type BoardDragBox = PointerDragZone

export interface BoardDropTarget {
  readonly columnId: BoardColumnId
  /** The lane under the pointer; `undefined` without lanes. */
  readonly laneId?: BoardLaneId | undefined
  readonly placement: BoardPlacement
}

export interface BoardDropInput {
  readonly x: number
  readonly y: number
  /** The region's visible box; `null` when none of it is on screen. */
  readonly zone: BoardDragBox | null
  /** The lane that `columns` are in, from `pickLane`. */
  readonly laneId?: BoardLaneId | undefined
  /** Rendered columns in `columns` order; `null` for a column with no box. */
  readonly columns: readonly {
    readonly id: BoardColumnId
    readonly box: BoardDragBox | null
  }[]
  readonly draggedId: BoardCardId
  /** The card's rendered box, read only when placement needs it. */
  readonly cardBox: (id: BoardCardId) => BoardDragBox | null
  /**
   * Whether the column's rendered card midpoints follow record order. False
   * while a `moveTransition` reorder runs in it: placement then scans every
   * card in record order instead of a binary search over the boxes.
   */
  readonly ordered: (columnId: BoardColumnId) => boolean
}

/**
 * The region's padding box clipped to the viewport: the drop area and the
 * auto-scroll zone. Read on every frame, so a page scroll or a resize of the
 * region during a drag is reflected. `null` when nothing of it is visible.
 */
export function visibleBox(
  region: BoardDragBox,
  border: { readonly left: number; readonly top: number },
  inner: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
): BoardDragBox | null {
  const left = Math.max(region.left + border.left, 0)
  const top = Math.max(region.top + border.top, 0)
  const right = Math.min(
    region.left + border.left + inner.width,
    viewport.width,
  )
  const bottom = Math.min(
    region.top + border.top + inner.height,
    viewport.height,
  )
  return right > left && bottom > top ? { left, top, right, bottom } : null
}

const isEmpty = (box: BoardDragBox) =>
  box.right - box.left <= 0 && box.bottom - box.top <= 0

/* Distance from `value` to [start, end]; 0 inside. */
const gap = (value: number, start: number, end: number) =>
  value < start ? start - value : value > end ? value - end : 0

/**
 * The lane whose vertical extent contains `y`, or else the nearest one (the
 * first of two that are equally near). `undefined` when no lane has a box.
 */
export function pickLane(
  y: number,
  lanes: readonly {
    readonly id: BoardLaneId
    readonly box: BoardDragBox
  }[],
): BoardLaneId | undefined {
  let best: BoardLaneId | undefined
  let bestDistance = Infinity
  for (const { id, box } of lanes) {
    const distance = gap(y, box.top, box.bottom)
    if (isEmpty(box) || distance >= bestDistance) continue
    best = id
    bestDistance = distance
  }
  return best
}

function pickColumn(input: BoardDropInput): BoardColumnId | undefined {
  let best: BoardColumnId | undefined
  let bestOutside = Infinity
  let bestDistance = Infinity
  // A column whose horizontal extent contains x beats every other; among
  // those the vertical distance decides (0 when it contains y), and among
  // the rest the horizontal distance does. Covers side-by-side and stacked.
  for (const { id, box } of input.columns) {
    if (!box || isEmpty(box)) continue
    const dx = gap(input.x, box.left, box.right)
    const distance = dx > 0 ? dx : gap(input.y, box.top, box.bottom)
    const outside = dx > 0 ? 1 : 0
    if (
      outside < bestOutside ||
      (outside === bestOutside && distance < bestDistance)
    ) {
      best = id
      bestOutside = outside
      bestDistance = distance
    }
  }
  return best
}

function midpoint(box: BoardDragBox | null): number | undefined {
  return box && !isEmpty(box) ? (box.top + box.bottom) / 2 : undefined
}

/**
 * Before the first card, other than the dragged one, whose vertical
 * midpoint is below the pointer; otherwise the end of the column.
 */
function pickPlacement(
  input: BoardDropInput,
  cardIds: readonly BoardCardId[],
  ordered: boolean,
): BoardPlacement {
  const ids = cardIds.filter((id) => id !== input.draggedId)
  const below = (id: BoardCardId) => {
    const mid = midpoint(input.cardBox(id))
    return mid !== undefined && mid > input.y
  }
  let found: BoardCardId | undefined
  if (ordered) {
    // Midpoints rise with record order, so the first card below is found by
    // a binary search: O(log n) box reads on a long column.
    let low = 0
    let high = ids.length
    while (low < high) {
      const middle = (low + high) >> 1
      const id = ids[middle]
      if (id !== undefined && below(id)) high = middle
      else low = middle + 1
    }
    found = ids[low]
  } else {
    found = ids.find(below)
  }
  return found === undefined
    ? { kind: 'end' }
    : { kind: 'before', cardId: found }
}

/**
 * The changed drop target under the pointer, or `null`: outside the
 * region's visible box, with no rendered column, or at the card's current
 * position (an unchanged move, spec B7).
 */
export function resolveDropTarget(
  index: BoardIndex,
  input: BoardDropInput,
): BoardDropTarget | null {
  const { zone, x, y, laneId } = input
  if (
    !zone ||
    x < zone.left ||
    x > zone.right ||
    y < zone.top ||
    y > zone.bottom
  ) {
    return null
  }
  const columnId = pickColumn(input)
  if (columnId === undefined) return null
  const cardIds = (boardCards(index, columnId, laneId) ?? []).map(
    (card) => card.id,
  )
  const placement = pickPlacement(input, cardIds, input.ordered(columnId))
  if (isUnchangedBoardMove(index, input.draggedId, columnId, placement, laneId))
    return null
  return { columnId, laneId, placement }
}

export function sameDropTarget(
  a: BoardDropTarget | null,
  b: BoardDropTarget | null,
): boolean {
  if (!a || !b) return a === b
  return (
    a.columnId === b.columnId &&
    a.laneId === b.laneId &&
    sameBoardPlacement(a.placement, b.placement)
  )
}
