import { toRaw, type ComputedRef, type Ref } from 'vue'

import type { DataGridPlace } from './data-grid-edit-model'
import type {
  DataGridNavigationKeyEvent,
  DataGridPosition,
  DataGridVerticalRange,
} from './data-grid-navigation'
import type {
  DataGridCellKey,
  DataGridEditRequest,
  GhostDataGridProps,
  UseGhostDataGridRangesReturn,
  UseGhostDataGridRowWindowReturn,
} from './ghost-data-grid'
import type { DataTableRowId } from './ghost-data-table'
import type { VirtualList } from './use-virtual-list'

/*
 * How a grid meets the composables that an app passes to it. Each composable
 * registers here what the grid needs from it, so its public result does not show
 * these members, and a grid without it does not load its code. Not exported from
 * the package.
 */

/** A control in a cell or header. A `label` passes its press on to one. */
export const CONTROL =
  'a[href],button,input:not([type=hidden]),select,textarea,label,[tabindex]'

/** What `useGhostDataGridRanges` uses of the grid it is passed to. */
export interface DataGridRangesHost {
  rowIds: ComputedRef<readonly DataTableRowId[]>
  columnIds: ComputedRef<readonly string[]>
  /**
   * Stays set while a header or total is active, and can then be far out of view.
   */
  activeCell: Readonly<Ref<DataGridCellKey | null>>
  /** The header or total that is active in place of `activeCell`, or `null`. */
  activeEdge: Readonly<Ref<DataGridPlace | null>>
  /** Changes when another cell, header, total, editor or control takes over. */
  readPlace: () => unknown
  isEditable: (cell: DataGridCellKey) => boolean
  /** The text that the cell's editor would open with. */
  getText: (cell: DataGridCellKey) => string
  /** The request for a new text, or `null` when it changes nothing. */
  getRequest: (
    cell: DataGridCellKey,
    text: string,
  ) => DataGridEditRequest | null
  /** Makes a cell active. Focus follows only if it is in the grid. */
  setActive: (cell: DataGridCellKey) => boolean
  /** Makes a cell active, focuses it and scrolls it into view. */
  activate: (cell: DataGridCellKey) => void
  /** Where a key leads, or `null` for a key that does not move. */
  getTarget: (
    event: DataGridNavigationKeyEvent,
    row: number,
    column: number,
  ) => DataGridPosition | null
  /** Moves as a key does. Headers are row -1, totals the one after the last. */
  navigate: (
    event: DataGridNavigationKeyEvent & Pick<Event, 'preventDefault'>,
    row: number,
    column: number,
  ) => void
  rowElements: ReadonlyMap<DataTableRowId, HTMLElement>
  getCellElement: (cell: DataGridPlace) => HTMLElement | null
  /** Speaks through the grid's status element. */
  announce: (message: string) => void
  statusMessage: Readonly<Ref<string>>
}

/** What a grid uses of `useGhostDataGridRanges`. */
export interface DataGridRangesHooks {
  /** Serves this grid until the returned function is called. */
  connect: (host: DataGridRangesHost) => () => void
  /** Attributes and listeners for the grid element. */
  gridProps: Readonly<Record<string, unknown>>
  isSelected: (cell: DataGridCellKey) => boolean
}

/** What `useGhostDataGridRowWindow` uses of the grid it is passed to. */
export interface DataGridRowWindowHost {
  rowIds: ComputedRef<readonly DataTableRowId[]>
  columnIds: ComputedRef<readonly string[]>
  /** Its row is always mounted. `null` in an empty grid. */
  activeCell: Readonly<Ref<DataGridCellKey | null>>
  hasCell: (cell: DataGridPlace) => boolean
  hasTotal: ComputedRef<boolean>
  /** The mounted rows. */
  rowElements: ReadonlyMap<DataTableRowId, HTMLElement>
}

/**
 * What a grid renders and does while only some of its rows are mounted. As much of
 * it as possible is here, because every grid pays for what is in the grid.
 */
export interface DataGridMountedRows extends Pick<
  VirtualList<DataTableRowId>,
  'rows' | 'setElement'
> {
  /** For the element around the table, which scrolls. */
  getViewportProps: (
    gridAttrs: Readonly<Record<string, unknown>>,
    viewportAttrs: GhostDataGridProps<unknown>['viewportAttrs'],
  ) => Record<string, unknown>
  /** For a row that stands for rows that are not mounted. */
  getSpaceProps: (index: number) => Record<string, unknown>
  /** For the only cell of such a row. */
  getSpaceCellProps: (size: number) => Record<string, unknown>
  /** The number of rows, with header and total. Nothing for an empty grid. */
  getGridProps: () => Record<string, unknown>
  /** The position of a row, the header (`null`) or the total (`false`). */
  getRowProps: (rowId: DataGridPlace['rowId']) => Record<string, unknown>
  /** For the cells of the total row, which stays at the bottom. */
  totalCellProps: Record<string, unknown>
  /** Scrolls the least distance that shows a cell's row, below a sticky header. */
  reveal: (cell: DataGridPlace | null) => void
  /**
   * Whether an update that puts focus back also scrolls to it. New data keeps the
   * reader's place, so only a cell that takes over from one in view is shown.
   */
  revealsFocus: (
    active: DataGridPlace | null,
    previous: DataGridPlace | null,
  ) => boolean
  /** Where the row at an index is on the screen, mounted or not. */
  getRowRange: (index: number) => DataGridVerticalRange
}

/** What a grid uses of `useGhostDataGridRowWindow`. */
export interface DataGridRowWindowHooks {
  /** Serves this grid until it unmounts. Called in its setup. */
  connect: (grid: DataGridRowWindowHost) => DataGridMountedRows
}

const extensions = new WeakMap<object, unknown>()

export function registerDataGridExtension(
  extension: UseGhostDataGridRangesReturn,
  hooks: DataGridRangesHooks,
): void
export function registerDataGridExtension(
  extension: UseGhostDataGridRowWindowReturn,
  hooks: DataGridRowWindowHooks,
): void
export function registerDataGridExtension(
  extension: object,
  hooks: object,
): void {
  extensions.set(extension, hooks)
}

/** Also finds the hooks of an object that the app keeps in reactive state. */
export function getDataGridExtension(
  extension: UseGhostDataGridRangesReturn | undefined,
): DataGridRangesHooks | undefined
export function getDataGridExtension(
  extension: UseGhostDataGridRowWindowReturn | undefined,
): DataGridRowWindowHooks | undefined
export function getDataGridExtension(extension: object | undefined): unknown {
  return extension && extensions.get(toRaw(extension))
}
