import type { InjectionKey } from 'vue'

import type {
  DataTableVirtualPositions,
  DataTableVirtualWindowState,
} from './data-table-virtual'
import type { DataTableTypedCellContext } from './define-data-table-columns'
import type {
  DataTableQueryState,
  DataTableRow,
  DataTableRowId,
  DataTableSelectionAnnouncementContext,
  DataTableSortAnnouncementEntry,
  DataTableSortDescriptionContext,
  GhostDataTableSlotProps,
} from './ghost-data-table'
import type { GhostTableProps } from './ghost-table'

/*
 * GhostDataTableTable default renderer (GHO-241; spec "Default rendering
 * convenience" and example (a)). The renderer is a child of the renderless
 * `GhostDataTable` root and reads the same slot bindings the root hands to a
 * manual composition, so both paths share one header, sort, and cell
 * contract.
 */

/** Minimal column shape `GhostDataTableTable` reads from its `columns` prop. */
export interface DataTableTableColumnRef {
  readonly id: string
}

/**
 * Row type of a column definition, read from its `accessorFn` parameter
 * (present, optional, on every `DataTableColumnDef<TData>`).
 */
export type DataTableColumnRow<TColumn> = TColumn extends {
  accessorFn?: (row: infer TData, index: number) => unknown
}
  ? TData
  : unknown

/**
 * Value type of a column. Columns from `defineDataTableColumns` keep their
 * literal accessor, so this is `row[key]` or the `accessorFn` return type.
 * Hand-written `DataTableColumnDef` objects give `unknown`, matching the
 * generic `getValue(): unknown` policy.
 */
export type DataTableColumnValue<TColumn> = TColumn extends {
  accessorFn: (row: never, index: number) => infer TValue
}
  ? TValue
  : TColumn extends { accessorKey: infer K }
    ? K extends keyof DataTableColumnRow<TColumn>
      ? DataTableColumnRow<TColumn>[K]
      : unknown
    : unknown

/**
 * Props of a `#<columnId>` cell slot: the cell context plus the cell `value`
 * (read once per render) and a `getValue()` that returns it.
 */
export type GhostDataTableTableCellSlotProps<TData, TValue> =
  DataTableTypedCellContext<TData, TValue>

/** Props of the opted-in `#headerControl` slot, called once per listed column. */
export interface GhostDataTableHeaderControlSlotProps<
  TColumnId extends string = string,
> {
  /** The listed column this header belongs to. */
  columnId: TColumnId
  /**
   * The header label the sort button shows (never empty; falls back to the
   * column id). Use it to name the control, for example `Filter ${label}`.
   */
  label: string
  /** `true` while the parent `GhostDataTable` is disabled. */
  disabled: boolean
}

/**
 * One optional cell slot per column id. With a `columns` array from
 * `defineDataTableColumns`, each slot's `value` is typed from its column;
 * otherwise slot names are any string and `value` is `unknown`.
 */
type DataTableCellSlots<TColumns extends readonly DataTableTableColumnRef[]> = {
  [TColumn in TColumns[number] as TColumn['id']]?: (
    props: GhostDataTableTableCellSlotProps<
      DataTableColumnRow<TColumn>,
      DataTableColumnValue<TColumn>
    >,
  ) => unknown
}

/**
 * Slots of {@link GhostDataTableTable}: one optional cell slot per column id.
 * With a `columns` array from `defineDataTableColumns`, each slot's `value` is
 * typed from its column; otherwise slot names are any string and `value` is
 * `unknown`. Once `headerControls` lists an id, `headerControl` is no longer a
 * cell slot and gets the header props instead.
 */
export type GhostDataTableTableSlots<
  TColumns extends readonly DataTableTableColumnRef[],
  THeader extends string = never,
> = [THeader] extends [never]
  ? DataTableCellSlots<TColumns>
  : Omit<DataTableCellSlots<TColumns>, 'headerControl'> & {
      /**
       * A control in the header of each column that `headerControls` lists,
       * such as a filter button or `GhostDataTableColumnResizer`.
       */
      headerControl?: (
        props: GhostDataTableHeaderControlSlotProps<NoInfer<THeader>>,
      ) => unknown
    }

/** Props for {@link GhostDataTableTable}. */
export interface GhostDataTableTableProps<
  TColumns extends readonly DataTableTableColumnRef[],
  THeader extends string = never,
> extends GhostTableProps {
  /**
   * Columns to render, in order, matched to the parent `GhostDataTable`
   * columns by `id` (ids the parent does not have are skipped). Defaults to
   * every parent column. Pass the same array you give `GhostDataTable` to
   * type the `#<columnId>` slots.
   * @inheritedFrom GhostDataTable
   */
  columns?: TColumns
  /**
   * Ids of the columns whose header shows the `#headerControl` slot, beside
   * the label or sort button. A list that is not empty reserves that name, so
   * a column with the id `headerControl` then has no cell slot. Name the
   * control after the slot's `label`.
   */
  headerControls?: readonly THeader[]
  /**
   * Width in CSS pixels by column id, padding and border included. From the
   * first entry on, the table has a fixed layout, is as wide as its columns
   * together, and gives a column without an entry 160 pixels. The table never
   * changes this record.
   */
  columnWidths?: Readonly<Record<string, number>> | undefined
  /**
   * The edge at which a column stays in view, by column id. It does not
   * reorder columns, and it has the same effect on widths as `columnWidths`.
   * While pinned columns would cover more than half of the element that
   * scrolls, none is pinned.
   */
  pinnedColumns?: Readonly<Record<string, 'start' | 'end'>> | undefined
  /**
   * Localized rank description for each sort button while more than one
   * column is sorted (`aria-describedby`, rendered outside the table). The
   * default reads "Sorted ascending, priority 1 of 2".
   */
  sortDescriptionLabel?: (context: DataTableSortDescriptionContext) => string
  /**
   * Localized polite announcement after a user changes the sort, while the
   * parent has `enableMultiSort`. Receives the new sort in priority order.
   * The default reads "Sorted by Customer ascending (1), then Amount
   * descending (2)." or "Sorting cleared."
   */
  sortAnnouncementLabel?: (
    entries: readonly DataTableSortAnnouncementEntry[],
  ) => string
  /**
   * Localized polite announcement after a selection action, while the
   * parent has `enableQuerySelection` (rendered outside the table). The
   * default reads "25 rows selected. All 2,300 matching rows can be
   * selected.", "All 2,300 matching rows selected.", "Selection cleared.",
   * or "Selection cleared because the filter changed."
   */
  selectionAnnouncementLabel?: (
    context: DataTableSelectionAnnouncementContext,
  ) => string
}

/**
 * What `GhostDataTable` provides to its rendering children. The row type is
 * hidden behind a generic callback (an existential), so a child can read the
 * root's typed bindings without the root's `TData` and without a cast.
 * Reading inside a `computed` tracks the root's reactive bindings.
 */
export interface GhostDataTableContext {
  withBindings: <TResult>(
    read: <TData>(
      bindings: GhostDataTableSlotProps<TData>,
      /** The rows of `getPrePaginationRowModel()`, for the total row. */
      matchingRows: () => readonly DataTableRow<TData>[],
    ) => TResult,
  ) => TResult
  /*
   * Root state GhostDataTablePreset reads beyond the slot bindings. Getters,
   * so a read inside `computed` or render tracks the root.
   */
  /** Current global filter value (controlled prop or internal state). */
  globalFilter: () => unknown
  /** Commits a global filter through the root (page reset and `stateChange`). */
  setGlobalFilter: (globalFilter: unknown) => void
  /** Resolved `enableRowSelection`. */
  rowSelectionEnabled: () => boolean
  /** Authoritative selection, including off-page rows in manual pagination. */
  selectedRowIds: () => readonly DataTableRowId[]
  /** Clears the root selection. Callers that expose a UI action check disabled state. */
  resetRowSelection: () => void
  /** Resolved `enableRowExpansion`. */
  rowExpansionEnabled: () => boolean
  /** Resolved `disabled`. */
  disabled: () => boolean
  /** True when any root column takes part in the global filter. */
  hasGlobalFilterColumns: () => boolean
  /** Resolved `enableMultiSort`. */
  enableMultiSort: () => boolean
  /** Number of active sort entries. */
  sortCount: () => number
  /** Entries of the last user-made sort change; `undefined` before one. */
  sortAnnouncementEntries: () =>
    readonly DataTableSortAnnouncementEntry[] | undefined
  /** Resolved `enableQuerySelection`. */
  querySelectionEnabled: () => boolean
  /** Context of the current selection announcement; `undefined` when empty. */
  selectionAnnouncementContext: () =>
    DataTableSelectionAnnouncementContext | undefined
  /*
   * Virtualization channel (virtualization spec "Opt-in surface"). Internal:
   * only GhostDataTableViewport uses these.
   */
  /**
   * Registers a viewport; the root's bindings switch to its layout. Returns
   * the unregister function. A second registration replaces the first.
   */
  registerViewport: (registration: DataTableViewportRegistration) => () => void
  /** Rows of `getRowModel()`, read by id and reference only. */
  rowModel: () => readonly DataTableRow<unknown>[]
  /** Whether a row's detail row is open. */
  isRowExpanded: (rowId: DataTableRowId) => boolean
  /** Current query (sorting, filters, pagination). */
  query: () => DataTableQueryState
  /** The `data` prop, compared by reference only. */
  data: () => readonly unknown[]
  /** The `columns` prop, compared by reference only. */
  columns: () => readonly unknown[]
  /** Root `ariaLabel`, the viewport's fallback name. */
  ariaLabel: () => string | undefined
  /** Root `ariaLabelledby`, the viewport's first fallback name. */
  ariaLabelledby: () => string | undefined
}

/** What a viewport hands the root when it registers. */
export interface DataTableViewportRegistration {
  positions: () => DataTableVirtualPositions
  window: () => DataTableVirtualWindowState
}

export const ghostDataTableContextKey: InjectionKey<GhostDataTableContext> =
  Symbol('ghost-data-table')
