/*
 * Types of the named exports in csv-export.vue's plain `<script lang="ts">`
 * block, for TypeScript programs that do not compile SFCs (the root project
 * that type-aware lint uses for tests). There, every other `.vue` import is
 * the default-only shim, so the example's integration test would see none of
 * these names. vue-tsc resolves the SFC itself and never reads this file.
 *
 * Keep it in step with the SFC: the integration test runs the real
 * functions, so a changed signature fails there at run time.
 */
import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTableColumnSort,
  DataTableQueryState,
  DataTableRowId,
} from '@ghostvue/themes'

export interface CsvColumnOption<TData> {
  include?: boolean
  header?: string
  text?: (row: TData) => string
}

export type CsvColumnOptions<TData> = Readonly<
  Record<string, CsvColumnOption<TData> | undefined>
>

export interface CsvColumn<TData> {
  header: string
  cell: (row: TData, index: number) => string
}

export declare function csvColumns<TData>(
  rootColumns: readonly DataTableColumnDef<TData>[],
  rendered: readonly { readonly id: string }[] | undefined,
  options?: CsvColumnOptions<TData>,
): CsvColumn<TData>[]

export declare function toCsv<TData>(
  rows: readonly TData[],
  columns: readonly CsvColumn<TData>[],
): string

export interface ExportFilter {
  readonly columnFilters: readonly DataTableColumnFilter[]
  readonly globalFilter: unknown
}

export type ExportRequest =
  | {
      scope: 'filtered'
      filter: ExportFilter
      sorting: readonly DataTableColumnSort[]
    }
  | {
      scope: 'selected'
      ids: readonly DataTableRowId[]
      sorting: readonly DataTableColumnSort[]
    }
  | {
      scope: 'selected'
      filter: ExportFilter
      excludeIds: readonly DataTableRowId[]
      expectedCount: number
      expectedCountExact: boolean
      queryKey?: string
      sorting: readonly DataTableColumnSort[]
    }

export type ExportResponse<TData> =
  | { ok: true; records: readonly TData[]; omitted: number }
  | { ok: false; reason: string }

export declare function exportStatusText<TData>(
  request: ExportRequest,
  response: ExportResponse<TData>,
): string

export interface Issue {
  number: number
  owner: string | null
  title: string
  status: 'open' | 'closed'
  internalNotes: string
}

export interface IssueServerOptions {
  latency?: number
  maxRecords?: number
}

export interface IssueServer {
  fetchPage: (
    query: DataTableQueryState,
  ) => Promise<{ rows: Issue[]; total: number }>
  exportRecords: (request: ExportRequest) => Promise<ExportResponse<Issue>>
  deleteIssue: (number: number) => Promise<void>
}

export declare function createIssueServer(
  options?: IssueServerOptions,
): IssueServer
