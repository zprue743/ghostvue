import { dataTableSpacerKeys } from './data-table-spacer-keys'
import type {
  DataTableRow,
  DataTableRowId,
  DataTableSlotRow,
  DataTableVirtualItem,
  DataTableVirtualRange,
  DataTableVirtualSpacerItem,
} from './ghost-data-table'
import type { VirtualSpacer, VirtualWindow } from './virtual-window'

/*
 * DataTable layer over the generic windowing math in `virtual-window.ts`
 * (virtualization spec "Row count and row index" and "Window computation").
 * It maps display positions to ARIA row positions and turns a window into
 * the `virtualItems` the renderers iterate. Internal: the root's slot
 * bindings and `GhostDataTableViewport` share it, so the root's and the
 * viewport's bindings cannot drift apart.
 */

/**
 * Row positions of a registered viewport. They depend on the row model,
 * expansion, and `footerRowCount` only, never on the scroll offset, so they
 * match between the server and the first client render.
 */
export interface DataTableVirtualPositions {
  /** Rows in the windowed set. */
  readonly count: number
  /**
   * `aria-rowcount`: header row, data rows, open detail rows, and footer
   * rows. `undefined` when the set is empty (every row is in the DOM).
   */
  readonly rowCount: number | undefined
  /** Display index of a row id in the set, or `undefined`. */
  displayIndexOf: (rowId: DataTableRowId) => number | undefined
  /** `aria-rowindex` of the data row at `displayIndex` (1-based). */
  dataRowIndex: (displayIndex: number) => number
  /**
   * `aria-rowindex` of the `k`-th footer row, or `undefined` when `k` is
   * outside `[0, footerRowCount)` or the set is empty.
   */
  footerRowIndex: (k: number) => number | undefined
}

/** A registered viewport's current window, in display positions. */
export interface DataTableVirtualWindowState {
  readonly window: VirtualWindow
  readonly range: DataTableVirtualRange
}

/**
 * Builds row positions in O(n) once per change to the row model or
 * expansion; every lookup afterwards is O(1) (spec: "The expanded-before
 * prefix count is computed once per change … and read in O(1)").
 */
export function createDataTableVirtualPositions(
  rows: readonly { rowId: DataTableRowId; isExpanded: boolean }[],
  footerRowCount: number,
): DataTableVirtualPositions {
  const count = rows.length
  const displayIndexById = new Map<DataTableRowId, number>()
  // expandedBefore[i] = open detail rows at display indices below i.
  const expandedBefore = new Int32Array(count + 1)
  for (let index = 0; index < count; index += 1) {
    const row = rows[index]
    if (row === undefined) continue
    displayIndexById.set(row.rowId, index)
    expandedBefore[index + 1] =
      (expandedBefore[index] ?? 0) + (row.isExpanded ? 1 : 0)
  }
  const openDetailRows = expandedBefore[count] ?? 0
  const headerRows = 1
  const rowCount =
    count === 0
      ? undefined
      : headerRows + count + openDetailRows + footerRowCount

  return {
    count,
    rowCount,
    displayIndexOf: (rowId) => displayIndexById.get(rowId),
    dataRowIndex: (displayIndex) =>
      headerRows + 1 + displayIndex + (expandedBefore[displayIndex] ?? 0),
    footerRowIndex: (k) => {
      if (count === 0 || !Number.isInteger(k) || k < 0 || k >= footerRowCount) {
        return undefined
      }
      return headerRows + count + openDetailRows + 1 + k
    },
  }
}

/** The no-viewport range: the whole set is mounted. */
export function fullDataTableVirtualRange(
  count: number,
): DataTableVirtualRange {
  return {
    start: 0,
    end: count,
    pinned: [],
    visibleStart: 0,
    visibleEnd: count,
    count,
  }
}

/** Public range view of a computed window. */
export function toDataTableVirtualRange(
  window: VirtualWindow,
): DataTableVirtualRange {
  return {
    start: window.start,
    end: window.end,
    pinned: window.pinned,
    visibleStart: window.visibleStart,
    visibleEnd: window.visibleEnd,
    count: window.count,
  }
}

function spacerItem(spacer: VirtualSpacer): DataTableVirtualSpacerItem {
  return {
    type: 'spacer',
    key: dataTableSpacerKeys[spacer.position],
    position: spacer.position,
    size: spacer.size,
    spacerProps: {
      'aria-hidden': 'true',
      'data-virtual-spacer': 'true',
      style: { blockSize: `${String(spacer.size)}px` },
    },
  }
}

/**
 * `virtualItems` in DOM order. Without a window, every row and no spacers,
 * so renderers outside a viewport produce phase-one output. With a window,
 * the rows of `[start, end)` and the pinned row in display order, with one
 * spacer per non-empty gap (spec "Window computation", step 5).
 */
export function buildDataTableVirtualItems<
  TData,
  TRow extends DataTableRow<TData> = DataTableSlotRow<TData>,
>(
  rows: readonly TRow[],
  window: VirtualWindow | undefined,
): DataTableVirtualItem<TData, TRow>[] {
  type Item = DataTableVirtualItem<TData, TRow>
  const rowItem = (displayIndex: number): Item[] => {
    const row = rows[displayIndex]
    return row === undefined
      ? []
      : [{ type: 'row', key: row.rowId, displayIndex, row }]
  }
  if (!window) {
    return rows.map((row, displayIndex) => ({
      type: 'row',
      key: row.rowId,
      displayIndex,
      row,
    }))
  }

  const spacerAt = (position: VirtualSpacer['position']): Item[] => {
    const spacer = window.spacers.find((entry) => entry.position === position)
    return spacer ? [spacerItem(spacer)] : []
  }
  const windowRows: Item[] = []
  const end = Math.min(window.end, rows.length)
  for (let index = window.start; index < end; index += 1) {
    windowRows.push(...rowItem(index))
  }
  const pinned = window.pinned[0]
  if (pinned === undefined) {
    return [...spacerAt('before'), ...windowRows, ...spacerAt('after')]
  }
  return pinned < window.start
    ? [
        ...spacerAt('before'),
        ...rowItem(pinned),
        ...spacerAt('between'),
        ...windowRows,
        ...spacerAt('after'),
      ]
    : [
        ...spacerAt('before'),
        ...windowRows,
        ...spacerAt('between'),
        ...rowItem(pinned),
        ...spacerAt('after'),
      ]
}
