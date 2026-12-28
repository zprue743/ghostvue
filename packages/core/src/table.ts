/**
 * `@ghostvue/core/table`: the data table's order, matches and pages without
 * Vue.
 *
 * Every export is public and follows semantic versioning.
 */

// Answer the query of a table: wrap the rows, filter, sort, take one page.
export {
  filterDataTableRows,
  getDataTableFilterChoices,
  mapDataTableRows,
  resolveDataTablePage,
  sortDataTableRows,
} from './table-model.js'

// The rules behind them, which `useGhostDataTable` and the data grid in
// `@ghostvue/vue` are built on.
export {
  clampDataTablePageIndex,
  DEFAULT_DATA_TABLE_PAGE_SIZE,
  getDataTableCellValue,
  isActiveDataTableFilter,
  isDataTableColumnSortable,
  isGlobalFilterColumn,
  normalizeDataTablePageSize,
} from './table-model.js'

export type {
  CompareDataTableText,
  DataTableAccessorColumn,
  DataTableColumnFilter,
  DataTableColumnSort,
  DataTableDataColumn,
  DataTableFilterChoices,
  DataTableGetRowId,
  DataTableIdSelection,
  DataTablePage,
  DataTablePaginationState,
  DataTableQuerySelection,
  DataTableQueryState,
  DataTableRow,
  DataTableRowId,
  DataTableSelection,
  DataTableSelectionQuery,
} from './table-model.js'
