/*
 * Framework-neutral navigation helpers for GhostDataGrid
 * (docs/components/data-grid-spec.md, "Keyboard interaction: navigation mode"
 * and "Page size"). Positions are indexes into the current display order
 * (rows) and reading order (columns); identity stays with the row and column
 * IDs in the edit model, so these helpers never see an ID.
 */

/** A cell position in display order (row) and reading order (column). */
export interface DataGridPosition {
  row: number
  column: number
}

/** The modifier and key fields of a keydown that navigation reads. */
export interface DataGridNavigationKeyEvent {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  shiftKey: boolean
}

export interface DataGridNavigationContext {
  rowCount: number
  columnCount: number
  /** The top row that `ArrowUp` reaches: `-1` when the header takes part. */
  firstRow: 0 | -1
  /** Whether `ArrowDown` reaches a total below the last row, at `rowCount`. */
  hasTotal: boolean
  /** The grid's computed inline direction, read at keypress. */
  direction: 'ltr' | 'rtl'
  /** Rows a `Page Up` / `Page Down` press moves; see {@link getDataGridPageStep}. */
  pageStep: number
}

const clamp = (value: number, max: number) =>
  Math.min(Math.max(value, 0), Math.max(max, 0))

/**
 * The target of a navigation-mode key, or `null` when the grid leaves the key
 * to the browser. At every boundary the target is the current position, so the
 * key is still handled (no wrap, no page scroll) but focus does not move.
 * Row `-1` is the header, and the row after the last one is the total. Without
 * data rows, row `0` is the empty grid.
 *
 * Only the documented keys are handled. `Shift`, `Alt`, and `Meta` chords stay
 * with the browser and assistive technology (G1, G3); `Ctrl` is accepted only
 * for `Ctrl+Home` / `Ctrl+End`, on every platform including macOS.
 */
export function getDataGridNavigationTarget(
  event: DataGridNavigationKeyEvent,
  position: DataGridPosition,
  context: DataGridNavigationContext,
): DataGridPosition | null {
  if (event.altKey || event.metaKey || event.shiftKey) return null
  const { firstRow } = context
  const lastRow = context.rowCount - 1
  const lastColumn = context.columnCount - 1
  if (lastRow < firstRow || lastColumn < 0) return null
  const { row, column } = position

  if (event.ctrlKey) {
    if (event.key === 'Home') return { row: 0, column: 0 }
    if (event.key === 'End')
      return { row: clamp(lastRow, lastRow), column: lastColumn }
    return null
  }

  // Physical arrows: in RTL the right-hand neighbor is the previous cell in
  // reading order. Home / End always follow reading order.
  const rightStep = context.direction === 'rtl' ? -1 : 1
  switch (event.key) {
    case 'ArrowRight':
      return { row, column: clamp(column + rightStep, lastColumn) }
    case 'ArrowLeft':
      return { row, column: clamp(column - rightStep, lastColumn) }
    case 'ArrowDown':
      return {
        row: clamp(row + 1, lastRow + Number(context.hasTotal)),
        column,
      }
    case 'ArrowUp':
      return { row: Math.max(row - 1, firstRow), column }
    case 'Home':
      return { row, column: 0 }
    case 'End':
      return { row, column: lastColumn }
    case 'PageDown':
      // Stays among the data rows, and on the total when it starts there.
      return {
        row: Math.max(row, clamp(row + context.pageStep, lastRow)),
        column,
      }
    case 'PageUp':
      // Stays among the data rows, and on the header when it starts there.
      return {
        row: Math.min(row, clamp(row - context.pageStep, lastRow)),
        column,
      }
    default:
      return null
  }
}

/**
 * G2: a page is `max(1, count − 1)` rows, where `count` is the number of fully
 * visible data rows. A row taller than the visible area (count 0) still moves
 * one row, so the key always makes progress until the boundary.
 */
export function getDataGridPageStep(fullyVisibleRowCount: number): number {
  return Math.max(1, fullyVisibleRowCount - 1)
}

/** The vertical extent of a box in viewport coordinates. */
export interface DataGridVerticalRange {
  top: number
  bottom: number
}

/**
 * Narrows `range` by each clip in turn: the grid's scroll container, every
 * enclosing scroll container, and the document viewport. An empty result has
 * `bottom <= top`.
 */
export function intersectDataGridRanges(
  range: DataGridVerticalRange,
  clips: readonly DataGridVerticalRange[],
): DataGridVerticalRange {
  let { top, bottom } = range
  for (const clip of clips) {
    top = Math.max(top, clip.top)
    bottom = Math.min(bottom, clip.bottom)
  }
  return { top, bottom }
}

/*
 * Sub-pixel layout can leave a fully visible row a fraction of a pixel past
 * a clip edge; a real sliver is at least a pixel tall.
 */
const EDGE_TOLERANCE = 0.5

/**
 * Counts rows that lie entirely inside `visible`. `rows` are the data rows in
 * display order (header rows are never passed), so their boxes are ordered
 * top to bottom. Partly visible rows and slivers at either edge are not
 * counted. A binary search finds the first row that can be visible, so only
 * rows near the visible area are measured.
 */
export function countFullyVisibleDataGridRows(
  rowCount: number,
  measure: (index: number) => DataGridVerticalRange,
  visible: DataGridVerticalRange,
): number {
  if (visible.bottom - visible.top <= 0) return 0
  let low = 0
  let high = rowCount
  while (low < high) {
    const middle = (low + high) >> 1
    if (measure(middle).bottom <= visible.top + EDGE_TOLERANCE) low = middle + 1
    else high = middle
  }
  let count = 0
  for (let index = low; index < rowCount; index += 1) {
    const box = measure(index)
    if (box.top >= visible.bottom - EDGE_TOLERANCE) break
    if (
      box.top >= visible.top - EDGE_TOLERANCE &&
      box.bottom <= visible.bottom + EDGE_TOLERANCE
    ) {
      count += 1
    }
  }
  return count
}
