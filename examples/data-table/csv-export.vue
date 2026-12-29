<script lang="ts">
/*
 * CSV export recipe. Everything in this block is plain TypeScript with no Vue
 * API, exported by name so the example's tests can check the file rules
 * without rendering a table. The rules are the approved CSV export note:
 * columns (section 2), cell text (section 3), file format (section 4),
 * requests and status texts (section 5).
 */
import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTableColumnSort,
  DataTableQueryState,
  DataTableRowId,
} from '@ghostvue/themes'

/** Per-column export settings, kept beside the column definitions. */
export interface CsvColumnOption<TData> {
  /** `false` leaves an accessor column out of the file. */
  include?: boolean
  /** Header cell. Defaults to the column's `header`, then its `id`. */
  header?: string
  /** Cell text, replacing the accessor value. */
  text?: (row: TData) => string
}

/** Export options keyed by root column id. */
export type CsvColumnOptions<TData> = Readonly<
  Record<string, CsvColumnOption<TData> | undefined>
>

/** One column of the file: its header and how a row becomes its cell. */
export interface CsvColumn<TData> {
  header: string
  cell: (row: TData, index: number) => string
}

/*
 * The full OWASP prefix list, including the full-width forms some
 * spreadsheets also read as formula starters.
 */
const FORMULA_START = new Set([
  '=',
  '+',
  '-',
  '@',
  '\t',
  '\r',
  '\n',
  '＝',
  '＋',
  '－',
  '＠',
])

/** Applies to text from strings only: numbers such as `-3` are data. */
function guardFormula(text: string): string {
  return FORMULA_START.has(text.charAt(0)) ? `'${text}` : text
}

/** RFC 4180 quoting, only when a field needs it. */
function quoteField(field: string): string {
  return /[",\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field
}

/**
 * The raw accessor value as cell text (not the formatted screen text), so a
 * spreadsheet can sort and sum it. Objects throw instead of writing
 * `[object Object]`: give such a column a `text` option.
 */
function cellText(value: unknown, columnId: string): string {
  if (value === undefined || value === null) return ''
  if (typeof value === 'string') return guardFormula(value)
  if (typeof value === 'number')
    return Number.isFinite(value) ? String(value) : ''
  if (typeof value === 'bigint' || typeof value === 'boolean') {
    return String(value)
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString()
  }
  throw new TypeError(
    `CSV export: column "${columnId}" has a value with no text form. Give it a \`text\` export option.`,
  )
}

function nonEmpty(text: string | undefined): string | undefined {
  return text === '' ? undefined : text
}

/**
 * The file's columns, in the renderer's order. `rendered` is the same array
 * the app passes to the renderer's `columns` prop, or `undefined` when the
 * renderer has none (every root column, in root order). Columns without an
 * accessor are left out unless their option gives `text`.
 *
 * @throws When an option key names no root column, so a renamed column fails
 * the app's tests instead of silently leaving the file, or when
 * `include: true` is set on a column with nothing to write.
 */
export function csvColumns<TData>(
  rootColumns: readonly DataTableColumnDef<TData>[],
  rendered: readonly { readonly id: string }[] | undefined,
  options: CsvColumnOptions<TData> = {},
): CsvColumn<TData>[] {
  // The last definition wins for a repeated id, as in the renderer's lookup.
  const byId = new Map(rootColumns.map((column) => [column.id, column]))
  for (const key of Object.keys(options)) {
    if (!byId.has(key)) {
      throw new Error(`CSV export: the option "${key}" names no column.`)
    }
  }
  const files: CsvColumn<TData>[] = []
  for (const { id } of rendered ?? rootColumns) {
    // Skipped, as the renderer skips an id it cannot find.
    const column = byId.get(id)
    if (!column) continue
    const option = options[id]
    if (option?.include === false) continue
    // An empty header falls through to the next default, as on screen.
    const header =
      nonEmpty(option?.header) ?? nonEmpty(column.header) ?? column.id
    const { text } = option ?? {}
    if (text) {
      files.push({ header, cell: (row) => guardFormula(text(row)) })
      continue
    }
    const { accessorFn, accessorKey } = column
    if (accessorFn) {
      files.push({
        header,
        cell: (row, index) => cellText(accessorFn(row, index), id),
      })
    } else if (accessorKey !== undefined) {
      files.push({ header, cell: (row) => cellText(row[accessorKey], id) })
    } else if (option?.include === true) {
      throw new Error(
        `CSV export: the column "${id}" has no accessor and no \`text\` option, so it has nothing to write.`,
      )
    }
  }
  return files
}

/**
 * A header record plus one record per row, every record ending in CRLF
 * (including the last). The download step adds the UTF-8 byte order mark.
 */
export function toCsv<TData>(
  rows: readonly TData[],
  columns: readonly CsvColumn<TData>[],
): string {
  const record = (fields: readonly string[]) =>
    `${fields.map(quoteField).join(',')}\r\n`
  return (
    record(columns.map((column) => guardFormula(column.header))) +
    rows
      .map((row, index) =>
        record(columns.map((column) => column.cell(row, index))),
      )
      .join('')
  )
}

/* ---------------------------------------------------------------------------
 * Requests, responses and the status text.
 * ------------------------------------------------------------------------- */

/** The filter both scopes send, normalized like `DataTableSelectionQuery`. */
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
      /** Correlation only; never changes which records are exported. */
      queryKey?: string
      sorting: readonly DataTableColumnSort[]
    }

export type ExportResponse<TData> =
  | { ok: true; records: readonly TData[]; omitted: number }
  | { ok: false; reason: string }

function records(count: number): string {
  return count === 1 ? 'record' : 'records'
}

/**
 * The polite status after an export. Checked from the most specific case
 * down: refusal, drift in a query selection, a partial `ids` result, an
 * empty file, then success.
 */
export function exportStatusText<TData>(
  request: ExportRequest,
  response: ExportResponse<TData>,
): string {
  if (!response.ok) return `Export failed: ${response.reason}`
  const exported = response.records.length
  if ('excludeIds' in request && request.expectedCountExact) {
    // The counts are a drift check only: the file is written either way.
    const expected = request.expectedCount - request.excludeIds.length
    if (exported !== expected) {
      return `Exported ${String(exported)} ${records(exported)}. ${String(expected)} ${expected === 1 ? 'was' : 'were'} selected when you chose all matching.`
    }
  }
  if ('ids' in request && response.omitted > 0) {
    const sent = request.ids.length
    const { omitted } = response
    return `Exported ${String(exported)} of ${String(sent)} selected ${records(sent)}. ${String(omitted)} ${omitted === 1 ? 'is' : 'are'} no longer available.`
  }
  if (exported === 0) return 'Exported 0 records. The file has only the header.'
  return `Exported ${String(exported)} ${records(exported)}.`
}

/* ---------------------------------------------------------------------------
 * Demo server. A real app calls its API instead; the server, not the table,
 * resolves which records an export holds.
 * ------------------------------------------------------------------------- */

export interface Issue {
  number: number
  owner: string | null
  title: string
  status: 'open' | 'closed'
  internalNotes: string
}

const OWNERS = ['Avery', 'Bo', 'Chen', 'Dia', 'Eli'] as const

/** Records that exercise quoting, the formula guard, line feeds and UTF-8. */
const SPECIAL: Readonly<Record<number, Partial<Issue>>> = {
  7: { owner: 'Avery', title: 'Fix export, then retry' },
  31: { owner: 'Bo', title: 'Review "Open issues" label' },
  58: { owner: 'Chen', title: 'Follow up on print preview' },
  92: { owner: 'Dia', title: 'Check date headings' },
  120: { owner: 'Zoe', title: '=HYPERLINK("http://example.test","Open")' },
  121: { title: '-1 day offset in due dates' },
  122: { title: 'Line one\nline two' },
  124: { owner: null, title: 'Triage unowned import — batch 2' },
}

function createIssues(): Issue[] {
  return Array.from({ length: 260 }, (_, index) => {
    const number = index + 1
    return {
      number,
      owner: OWNERS[index % OWNERS.length] ?? null,
      title: `Issue ${String(number)}`,
      status: number <= 240 ? 'open' : 'closed',
      internalNotes: `note ${String(number)}`,
      ...SPECIAL[number],
    }
  })
}

function matchesFilter(issue: Issue, filter: ExportFilter): boolean {
  for (const { id, value } of filter.columnFilters) {
    if (id === 'status' && issue.status !== value) return false
  }
  const search =
    typeof filter.globalFilter === 'string'
      ? filter.globalFilter.trim().toLowerCase()
      : ''
  if (!search) return true
  return [issue.owner ?? '', issue.title].some((text) =>
    text.toLowerCase().includes(search),
  )
}

function sortValue(issue: Issue, id: string): string | number | null {
  if (id === 'owner') return issue.owner
  if (id === 'title') return issue.title
  if (id === 'status') return issue.status
  return issue.number
}

/**
 * Table pages and exports share one order: the sort in priority order, then
 * `number` ascending as the tiebreaker. Strings compare by UTF-16 code unit
 * (not locale) and `null` sorts last.
 */
function sortIssues(
  issues: readonly Issue[],
  sorting: readonly DataTableColumnSort[],
): Issue[] {
  return [...issues].sort((a, b) => {
    for (const { id, desc } of sorting) {
      const left = sortValue(a, id)
      const right = sortValue(b, id)
      if (left === right) continue
      if (left === null) return 1
      if (right === null) return -1
      const order = left < right ? -1 : 1
      return desc ? -order : order
    }
    return a.number - b.number
  })
}

export interface IssueServerOptions {
  /** Response delay in milliseconds. @default 0 */
  latency?: number
  /** Exports with more matching records are refused. @default Infinity */
  maxRecords?: number
}

/**
 * A new in-memory server with its own 260 records, so a deletion never
 * leaks into another example instance or test.
 */
export interface IssueServer {
  /** One table page for the table's committed query. */
  fetchPage: (
    query: DataTableQueryState,
  ) => Promise<{ rows: Issue[]; total: number }>
  /** Every record the request names, in the request's sort order. */
  exportRecords: (request: ExportRequest) => Promise<ExportResponse<Issue>>
  deleteIssue: (number: number) => Promise<void>
}

export function createIssueServer(
  options: IssueServerOptions = {},
): IssueServer {
  const { latency = 0, maxRecords = Number.POSITIVE_INFINITY } = options
  let issues = createIssues()

  function respond<T>(answer: () => T): Promise<T> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(answer())
      }, latency)
    })
  }

  return {
    fetchPage(query: DataTableQueryState) {
      return respond(() => {
        const matching = sortIssues(
          issues.filter((issue) =>
            matchesFilter(issue, {
              columnFilters: query.columnFilters,
              globalFilter: query.globalFilter,
            }),
          ),
          query.sorting,
        )
        const { pageIndex, pageSize } = query.pagination
        const start = (pageIndex - 1) * pageSize
        return {
          rows: matching.slice(start, start + pageSize),
          total: matching.length,
        }
      })
    },

    exportRecords(request: ExportRequest) {
      return respond((): ExportResponse<Issue> => {
        let found: Issue[]
        let omitted = 0
        if ('ids' in request) {
          // Wherever each listed id is in the table's pages. Ids that no
          // longer exist are counted, not reported one by one.
          const wanted = new Set(request.ids)
          found = issues.filter((issue) => wanted.has(issue.number))
          omitted = wanted.size - found.length
        } else {
          // A filtered export has no exclusions.
          const excluded = new Set<DataTableRowId>(
            'excludeIds' in request ? request.excludeIds : [],
          )
          const { filter } = request
          found = issues.filter(
            (issue) =>
              matchesFilter(issue, filter) && !excluded.has(issue.number),
          )
        }
        if (found.length > maxRecords) {
          return {
            ok: false,
            reason: `More than ${String(maxRecords)} records match. Narrow the filter.`,
          }
        }
        // Copies, so the page can never edit the server's records.
        const sorted = sortIssues(found, request.sorting).map((issue) => ({
          ...issue,
        }))
        return { ok: true, records: sorted, omitted }
      })
    },

    deleteIssue(number: number) {
      return respond(() => {
        issues = issues.filter((issue) => issue.number !== number)
      })
    },
  }
}
</script>

<script setup lang="ts">
import { computed, h, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import {
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  GhostPagination,
  defineDataTableColumns,
  useGhostDataTableServerRequest,
  type DataTableSelection,
  type DataTableSelectionCountKind,
  type DataTableStateChangePayload,
  type GhostDataTableThemedExposed,
} from '@ghostvue/themes'

const props = withDefaults(
  defineProps<{
    /** Demo server latency in milliseconds. Tests pass `0`. */
    latency?: number
  }>(),
  { latency: 300 },
)

// One server per instance: deleting issue 58 here touches no other demo.
const server = createIssueServer({ latency: props.latency })

const helper = defineDataTableColumns<Issue>()
const ownerColumn = helper.accessorKey('owner', { header: 'Owner' })
const titleColumn = helper.accessorKey('title', { header: 'Title' })
/*
 * The app's full column set. This view renders only Owner and Title, and the
 * file follows the rendered array: Number, Status and Internal notes are
 * hidden here, and Actions has no accessor, so none of them are exported.
 */
const columns: DataTableColumnDef<Issue>[] = [
  helper.accessorKey('number', { header: 'Number' }),
  ownerColumn,
  titleColumn,
  helper.accessorKey('status', { header: 'Status' }),
  helper.accessorKey('internalNotes', { header: 'Internal notes' }),
  {
    id: 'actions',
    header: 'Actions',
    cell: ({ row }) =>
      h('button', { type: 'button' }, `Open issue ${String(row.number)}`),
  },
]
const rendered = [ownerColumn, titleColumn]
const fileColumns = csvColumns(columns, rendered)

const table = useTemplateRef<GhostDataTableThemedExposed<Issue>>('issueTable')
const request = useGhostDataTableServerRequest()
const data = shallowRef<Issue[]>([])
const rowCount = ref(0)
const rowCountExact = ref(true)
const loading = ref(true)
const sorting = ref<DataTableColumnSort[]>([{ id: 'number', desc: false }])
const columnFilters = ref<DataTableColumnFilter[]>([
  { id: 'status', value: 'open' },
])
const globalFilter = ref<unknown>('')
const selection = ref<DataTableSelection>({ mode: 'ids', ids: [] })
const exporting = ref<'filtered' | 'selected' | null>(null)
const exportStatus = ref('')
const deleted = ref(false)

async function onStateChange({
  requestId,
  query,
}: DataTableStateChangePayload): Promise<void> {
  request.begin(requestId)
  loading.value = true
  const page = await server.fetchPage(query)
  if (!request.isLatest(requestId)) return
  data.value = page.rows
  rowCount.value = page.total
  loading.value = false
}

onMounted(() => {
  // The first page loads through stateChange, so a query is committed before
  // the first export.
  table.value?.retry()
})

function countPrefix(kind: DataTableSelectionCountKind): string {
  if (kind === 'atLeast') return 'at least '
  if (kind === 'estimate') return 'about '
  return ''
}

const filteredLabel = computed(
  () =>
    `Export filtered (${rowCountExact.value ? '' : 'about '}${String(rowCount.value)})`,
)

/*
 * The live count from the table, never the frozen `matchCount`. Before the
 * template ref is set (first render, server rendering) nothing is selected.
 */
const selectedLabel = computed(() => {
  const count = table.value?.selectedCount ?? 0
  const kind = table.value?.selectedCountKind ?? 'exact'
  return `Export selected (${countPrefix(kind)}${String(count)})`
})

/*
 * A query selection is never empty here: its count is a lower bound or an
 * estimate, so the server's answer decides (an empty answer downloads a
 * header-only file).
 */
const nothingSelected = computed(
  () => selection.value.mode === 'ids' && selection.value.ids.length === 0,
)

/** Active filters only, dates as ISO strings, an empty search as `null`. */
function exportFilter(): ExportFilter {
  const search = globalFilter.value
  return {
    columnFilters: columnFilters.value
      .filter(
        ({ value }) => value !== undefined && value !== null && value !== '',
      )
      .map(({ id, value }) => ({
        id,
        value: value instanceof Date ? value.toISOString() : value,
      })),
    globalFilter: search === undefined || search === '' ? null : search,
  }
}

function selectedRequest(current: DataTableSelection): ExportRequest {
  const order = [...sorting.value]
  // Branch on the mode: a query selection is a description, never a list.
  if (current.mode === 'ids') {
    return { scope: 'selected', ids: [...current.ids], sorting: order }
  }
  return {
    scope: 'selected',
    filter: current.query,
    excludeIds: [...current.excludedIds],
    expectedCount: current.matchCount,
    expectedCountExact: current.matchCountExact,
    ...(current.queryKey === undefined ? {} : { queryKey: current.queryKey }),
    sorting: order,
  }
}

/*
 * Runs only in a click handler, so server rendering never touches `document`
 * or `URL`. The byte order mark lets spreadsheet apps that guess the encoding
 * read UTF-8 text such as an em dash.
 */
function download(fileName: string, csv: string): void {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  // Some browsers read the URL after `click()` returns; revoke it later.
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 10_000)
}

async function runExport(scope: 'filtered' | 'selected'): Promise<void> {
  if (exporting.value) return
  // Read when the action is pressed: the committed sort, filters and selection.
  const body: ExportRequest =
    scope === 'filtered'
      ? {
          scope: 'filtered',
          filter: exportFilter(),
          sorting: [...sorting.value],
        }
      : selectedRequest(selection.value)
  exporting.value = scope
  exportStatus.value = ''
  try {
    const response = await server.exportRecords(body)
    exportStatus.value = exportStatusText(body, response)
    if (response.ok) {
      download(`issues-${scope}.csv`, toCsv(response.records, fileColumns))
    }
  } finally {
    exporting.value = null
  }
}

async function deleteIssue58(): Promise<void> {
  if (deleted.value) return
  deleted.value = true
  await server.deleteIssue(58)
  // The selection is kept: issue 58 stays selected but no longer exists.
  table.value?.retry()
}
</script>

<template>
  <div class="issue-export">
    <!-- aria-disabled, not disabled: a disabled button would lose keyboard focus. -->
    <GhostButton
      size="sm"
      tone="neutral"
      variant="outline"
      :aria-disabled="deleted ? 'true' : undefined"
      :data-state="deleted ? 'disabled' : undefined"
      @click="deleteIssue58"
    >
      Delete issue 58 on the server
    </GhostButton>

    <GhostDataTable
      ref="issueTable"
      v-model:sorting="sorting"
      v-model:column-filters="columnFilters"
      v-model:global-filter="globalFilter"
      v-model:selection="selection"
      :data="data"
      :columns="columns"
      :get-row-id="(row) => row.number"
      :row-count="rowCount"
      :row-count-exact="rowCountExact"
      :default-pagination="{ pageIndex: 1, pageSize: 25 }"
      :loading="loading"
      manual-pagination
      manual-filtering
      manual-sorting
      enable-row-selection
      enable-query-selection
      size="sm"
      variant="card"
      aria-label="Open issues"
      @state-change="onStateChange"
    >
      <GhostDataTablePreset
        :columns="rendered"
        :layout-slots="['toolbarEnd', 'bulkActions', 'footer']"
        search-label="Search issues"
        contain-horizontal
        scroll-label="Open issues table"
        empty-title="No issues"
        :empty-heading-level="2"
        select-all-label="Select all issues on this page"
        :row-selection-label="(rowId) => `Select issue ${String(rowId)}`"
      >
        <!--
          The export actions live in #toolbarEnd, which stays mounted, not in
          #bulkActions, which unmounts while nothing is selected.
        -->
        <template #toolbarEnd>
          <div class="issue-export__actions">
            <GhostButton
              size="sm"
              variant="outline"
              :loading="exporting === 'filtered'"
              :disabled="exporting === 'selected'"
              @click="runExport('filtered')"
            >
              {{ filteredLabel }}
            </GhostButton>
            <GhostButton
              size="sm"
              variant="outline"
              :loading="exporting === 'selected'"
              :disabled="exporting === 'filtered' || nothingSelected"
              @click="runExport('selected')"
            >
              {{ selectedLabel }}
            </GhostButton>
            <span
              role="status"
              class="issue-export__status"
              data-testid="export-status"
              >{{ exportStatus }}</span
            >
          </div>
        </template>
        <template
          #bulkActions="{
            selection: current,
            selectedCount,
            selectedCountKind,
            canSelectAllMatching,
            selectAllMatching,
            clearSelection,
          }"
        >
          <span data-testid="selected-count"
            >{{ countPrefix(selectedCountKind)
            }}{{ selectedCount }} selected</span
          >
          <!-- One mounted button that switches label, so focus never moves. -->
          <GhostButton
            size="sm"
            tone="neutral"
            variant="outline"
            data-testid="selection-scope"
            @click="
              current.mode === 'ids' && canSelectAllMatching
                ? selectAllMatching()
                : clearSelection()
            "
          >
            {{
              current.mode === 'ids' && canSelectAllMatching
                ? `Select all ${String(rowCount)} open issues`
                : 'Clear selection'
            }}
          </GhostButton>
        </template>
        <template
          #footer="{
            pagination: page,
            pageCount,
            rowCount: total,
            setPageIndex,
          }"
        >
          <span>{{ total }} {{ total === 1 ? 'issue' : 'issues' }}</span>
          <GhostPagination
            size="sm"
            :model-value="page.pageIndex"
            :page-count="pageCount"
            aria-label="Open issues pages"
            @update:model-value="setPageIndex"
          />
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>
  </div>
</template>

<style scoped>
.issue-export {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  justify-items: start;
}

.issue-export > .ghost-data-table {
  justify-self: stretch;
}

.issue-export__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

/* Short texts; an empty status takes no room but stays in the tree. */
.issue-export__status {
  font-size: var(--ghost-type-size-sm, 0.875rem);
}
</style>
