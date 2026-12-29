import { toRaw, type ComputedRef, type Ref } from 'vue'

import type { DataGridPlace } from './data-grid-edit-model'
import type {
  DataGridNavigationKeyEvent,
  DataGridPosition,
} from './data-grid-navigation'
import type {
  DataGridCellKey,
  DataGridEditRequest,
  UseGhostDataGridRangesReturn,
} from './ghost-data-grid'
import type { DataTableRowId } from './ghost-data-table'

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
  /** Stays set while a header is active, and can then be far out of view. */
  activeCell: Readonly<Ref<DataGridCellKey | null>>
  /** Column whose header is active in place of `activeCell`, or `null`. */
  activeHeader: Readonly<Ref<string | null>>
  /** Changes when another cell, a header, an editor or a control takes over. */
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
  /** Moves as a key does. Headers are row -1. */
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

const rangesHooks = new WeakMap<object, DataGridRangesHooks>()

export function registerDataGridRanges(
  ranges: UseGhostDataGridRangesReturn,
  hooks: DataGridRangesHooks,
): void {
  rangesHooks.set(ranges, hooks)
}

/** Also finds the hooks of an object that the app keeps in reactive state. */
export function getDataGridRangesHooks(
  ranges: UseGhostDataGridRangesReturn | undefined,
): DataGridRangesHooks | undefined {
  return ranges && rangesHooks.get(toRaw(ranges))
}
