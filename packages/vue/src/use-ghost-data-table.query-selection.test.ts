import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import {
  effectScope,
  nextTick,
  reactive,
  ref,
  shallowRef,
  type EffectScope,
  type Ref,
} from 'vue'

import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTableRowId,
  DataTableSelection,
  DataTableStateChangePayload,
  UseGhostDataTableReturn,
} from './ghost-data-table'
import {
  useGhostDataTable,
  useGhostDataTableServerRequest,
} from './use-ghost-data-table'

/*
 * Query-wide server selection (DataTable spec "Query-wide server selection
 * amendment", acceptance cases 2-8). The composable is driven the way a
 * server table is: `data` holds one page, `rowCount` the query-wide total,
 * and every page change arrives as a new `data` array after `stateChange`.
 */

interface Invoice {
  id: DataTableRowId
  status: string
}

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'id', header: 'Invoice', accessorKey: 'id' },
  { id: 'status', header: 'Status', accessorKey: 'status' },
]

/** Page `pageIndex` (1-based) of `total` invoices numbered INV-0001… */
function page(pageIndex: number, pageSize = 25, total = 2300): Invoice[] {
  const start = (pageIndex - 1) * pageSize
  const end = Math.min(total, start + pageSize)
  return Array.from({ length: Math.max(0, end - start) }, (_, index) => ({
    id: `INV-${String(start + index + 1).padStart(4, '0')}`,
    status: 'unpaid',
  }))
}

interface HarnessOptions {
  enableQuerySelection?: boolean | Ref<boolean>
  manualFiltering?: boolean
  manualPagination?: boolean
  rowCount?: number
  rowCountExact?: boolean
  pageCount?: number
  data?: Invoice[]
  columnFilters?: DataTableColumnFilter[]
  globalFilter?: unknown
  controlledFilters?: boolean
  selectedRowIds?: DataTableRowId[]
  controlledSelection?: boolean
}

let scope: EffectScope | undefined
let warn: MockInstance<typeof console.warn>

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => {
  scope?.stop()
  scope = undefined
  warn.mockRestore()
})

function harness(options: HarnessOptions = {}) {
  const data = shallowRef<Invoice[]>(options.data ?? page(1))
  const rowCount = ref(options.rowCount ?? 2300)
  const rowCountExact = ref(options.rowCountExact ?? true)
  const columnFilters = shallowRef<DataTableColumnFilter[] | undefined>(
    options.controlledFilters
      ? (options.columnFilters ?? [{ id: 'status', value: 'unpaid' }])
      : undefined,
  )
  const globalFilter = shallowRef<unknown>(options.globalFilter)
  const selection = shallowRef<DataTableSelection | undefined>(
    options.controlledSelection ? { mode: 'ids', ids: [] } : undefined,
  )
  const selectionEvents: DataTableSelection[] = []
  const selectedRowIdEvents: DataTableRowId[][] = []
  const stateChanges: {
    payload: DataTableStateChangePayload
    selectionMode: DataTableSelection['mode']
  }[] = []

  scope = effectScope()
  const table = scope.run(() => {
    const instance: UseGhostDataTableReturn<Invoice> = useGhostDataTable({
      data,
      columns,
      getRowId: (row) => row.id,
      manualPagination: options.manualPagination ?? true,
      manualFiltering: options.manualFiltering ?? true,
      manualSorting: true,
      rowCount,
      rowCountExact,
      pageCount: options.pageCount,
      enableRowSelection: true,
      enableQuerySelection: options.enableQuerySelection ?? true,
      defaultPagination: { pageIndex: 1, pageSize: 25 },
      columnFilters,
      defaultColumnFilters: options.controlledFilters
        ? undefined
        : (options.columnFilters ?? [{ id: 'status', value: 'unpaid' }]),
      globalFilter,
      selection,
      selectedRowIds: options.selectedRowIds,
      onColumnFiltersChange: (next) => {
        if (options.controlledFilters) columnFilters.value = next
      },
      onSelectionChange: (next) => {
        selectionEvents.push(next)
        if (options.controlledSelection) selection.value = next
      },
      onSelectedRowIdsChange: (next) => {
        selectedRowIdEvents.push(next)
      },
      onStateChange: (payload) => {
        stateChanges.push({
          payload,
          selectionMode: instance.selection.value.mode,
        })
      },
    })
    return instance
  })
  if (!table) throw new Error('scope did not run')

  /** Simulates the app answering the latest stateChange. */
  function load(pageIndex: number, pageSize = 25, total = rowCount.value) {
    data.value = page(pageIndex, pageSize, total)
  }

  return {
    table,
    data,
    rowCount,
    rowCountExact,
    columnFilters,
    globalFilter,
    selection,
    selectionEvents,
    selectedRowIdEvents,
    stateChanges,
    load,
  }
}

function ghostWarnings(): string[] {
  return warn.mock.calls
    .map((call) => String(call[0]))
    .filter((message) => message.includes('GHOST044'))
}

/** Page 1 fully selected, then the opt-in. */
function optIn(h: ReturnType<typeof harness>, queryKey?: string) {
  h.table.toggleAllRowsSelected(true)
  expect(h.table.canSelectAllMatching.value).toBe(true)
  h.table.selectAllMatching(queryKey === undefined ? undefined : { queryKey })
  const selection = h.table.selection.value
  if (selection.mode !== 'query') throw new Error('expected a query selection')
  return selection
}

describe('useGhostDataTable query selection: opt-out parity', () => {
  it('keeps the selectedRowIds path and never writes or announces a selection', async () => {
    const h = harness({ enableQuerySelection: false })
    h.table.toggleAllRowsSelected(true)
    await nextTick()
    expect(h.table.selectedRowIds.value).toHaveLength(25)
    expect(h.table.selection.value).toEqual({
      mode: 'ids',
      ids: h.table.selectedRowIds.value,
    })
    expect(h.table.canSelectAllMatching.value).toBe(false)
    h.table.selectAllMatching()
    expect(h.table.selection.value.mode).toBe('ids')
    expect(h.selectionEvents).toEqual([])
    expect(h.table.selectionAnnouncement.value).toBe('')
    expect(h.selectedRowIdEvents).toHaveLength(1)
    h.table.resetRowSelection()
    expect(h.table.selectionAnnouncement.value).toBe('')
    expect(ghostWarnings()).toEqual([])
  })
})

describe('useGhostDataTable query selection: mode guard', () => {
  it.each([
    ['manualFiltering', { manualFiltering: false }],
    ['manualPagination', { manualPagination: false, data: page(1, 25, 60) }],
  ] as const)(
    'stays inert and names %s when it is missing',
    (missing, options) => {
      const h = harness(options)
      h.table.toggleAllRowsSelected(true)
      expect(h.table.canSelectAllMatching.value).toBe(false)
      h.table.selectAllMatching()
      expect(h.table.selection.value.mode).toBe('ids')
      const warnings = ghostWarnings()
      expect(warnings).toHaveLength(1)
      expect(warnings[0]).toContain(`requires ${missing}`)
    },
  )
})

describe('useGhostDataTable query selection: worked trace', () => {
  it('selects 2,300 matches, excludes two rows on different pages, and clears', async () => {
    const h = harness()
    // Step 1: the page checkbox.
    h.table.toggleAllRowsSelected()
    expect(h.table.selection.value).toEqual({
      mode: 'ids',
      ids: page(1).map((row) => row.id),
    })
    expect(h.table.selectedCount.value).toBe(25)
    expect(h.table.headerSelectionState.value.allSelected).toBe(true)
    expect(h.table.selectionAnnouncement.value).toBe(
      '25 rows selected. All 2,300 matching rows can be selected.',
    )

    // Step 2: the opt-in.
    h.table.selectAllMatching()
    expect(h.table.selection.value).toEqual({
      mode: 'query',
      query: {
        columnFilters: [{ id: 'status', value: 'unpaid' }],
        globalFilter: null,
      },
      excludedIds: [],
      matchCount: 2300,
      matchCountExact: true,
    })
    expect(h.table.selectedRowIds.value).toEqual([])
    expect(h.table.selectedCount.value).toBe(2300)
    expect(h.table.selectedCountKind.value).toBe('exact')
    expect(h.table.selectionAnnouncement.value).toBe(
      'All 2,300 matching rows selected.',
    )

    // Step 3: page 3. One stateChange for the page, none for the selection.
    h.table.setPageIndex(3)
    expect(h.stateChanges.map((entry) => entry.payload.trigger)).toEqual([
      'pagination',
    ])
    h.load(3)
    expect(h.table.isRowSelected('INV-0061')).toBe(true)
    expect(h.table.headerSelectionState.value).toEqual({
      allSelected: true,
      someSelected: false,
    })

    // Step 4: uncheck INV-0061.
    h.table.toggleRowSelected('INV-0061')
    await nextTick()
    expect(h.table.selectedCount.value).toBe(2299)
    expect(h.table.selectedCountKind.value).toBe('atLeast')
    expect(h.table.headerSelectionState.value).toEqual({
      allSelected: false,
      someSelected: true,
    })
    // The region empties once the selection no longer matches the announcement.
    expect(h.table.selectionAnnouncement.value).toBe('')

    // Step 5: page 40, uncheck INV-0987.
    h.table.setPageIndex(40)
    h.load(40)
    h.table.toggleRowSelected('INV-0987', false)
    expect(h.table.selectedCount.value).toBe(2298)

    // Step 6: back to page 3; INV-0061 stays unchecked.
    h.table.setPageIndex(3)
    h.load(3)
    expect(h.table.isRowSelected('INV-0061')).toBe(false)
    expect(h.table.isRowSelected('INV-0062')).toBe(true)
    expect(
      h.table.getSelectedRowModel().map((entry) => entry.rowId),
    ).not.toContain('INV-0061')

    // Step 7: the app sends the description, never 2,298 ids.
    const selection = h.table.selection.value
    expect(selection.mode).toBe('query')
    if (selection.mode !== 'query') return
    expect(JSON.parse(JSON.stringify(selection))).toEqual({
      mode: 'query',
      query: {
        columnFilters: [{ id: 'status', value: 'unpaid' }],
        globalFilter: null,
      },
      excludedIds: ['INV-0061', 'INV-0987'],
      matchCount: 2300,
      matchCountExact: true,
    })
    expect(h.table.selectedRowIds.value).toEqual([])

    // Step 8: Clear selection.
    h.table.resetRowSelection()
    expect(h.table.selection.value).toEqual({ mode: 'ids', ids: [] })
    expect(h.table.selectedCount.value).toBe(0)
    expect(h.table.selectionAnnouncement.value).toBe('Selection cleared.')

    // No step emitted a selection-driven stateChange.
    expect(
      h.stateChanges.every((entry) => entry.payload.trigger === 'pagination'),
    ).toBe(true)
    expect(h.stateChanges).toHaveLength(3)
  })

  it('announces page-selected once, when row-by-row checks complete the page', () => {
    const h = harness({ data: page(1, 3), rowCount: 9 })
    h.table.toggleRowSelected('INV-0001')
    expect(h.table.selectionAnnouncement.value).toBe('')
    h.table.toggleRowSelected('INV-0002')
    expect(h.table.selectionAnnouncement.value).toBe('')
    h.table.toggleRowSelected('INV-0003')
    expect(h.table.selectionAnnouncement.value).toBe(
      '3 rows selected. All 9 matching rows can be selected.',
    )
  })

  it('announces a repeated transition again after the state changed in between', async () => {
    const h = harness({ data: page(1, 3), rowCount: 9 })
    h.table.toggleAllRowsSelected(true)
    const first = h.table.selectionAnnouncement.value
    expect(first).toContain('3 rows selected')
    h.table.toggleRowSelected('INV-0002', false)
    await nextTick()
    expect(h.table.selectionAnnouncement.value).toBe('')
    h.table.toggleRowSelected('INV-0002', true)
    expect(h.table.selectionAnnouncement.value).toBe(first)

    h.table.resetRowSelection()
    expect(h.table.selectionAnnouncement.value).toBe('Selection cleared.')
    h.table.toggleRowSelected('INV-0001', true)
    await nextTick()
    expect(h.table.selectionAnnouncement.value).toBe('')
    h.table.resetRowSelection()
    expect(h.table.selectionAnnouncement.value).toBe('Selection cleared.')
  })

  it('drops the announcement when the option turns off and stays silent when it returns', async () => {
    const enabled = ref(true)
    const h = harness({
      data: page(1, 3),
      rowCount: 9,
      enableQuerySelection: enabled,
    })
    h.table.toggleAllRowsSelected(true)
    h.table.resetRowSelection()
    expect(h.table.selectionAnnouncement.value).toBe('Selection cleared.')
    enabled.value = false
    await nextTick()
    expect(h.table.selectionAnnouncement.value).toBe('')
    enabled.value = true
    await nextTick()
    expect(h.table.selectionAnnouncement.value).toBe('')
  })

  it('stores queryKey as opaque metadata', () => {
    const h = harness()
    const selection = optIn(h, 'audit-42')
    expect(selection.queryKey).toBe('audit-42')
  })

  it('discards explicit ids from other pages when opting in', () => {
    const h = harness()
    h.table.toggleRowSelected('INV-9999', true)
    h.table.toggleAllRowsSelected(true)
    h.table.selectAllMatching()
    const selection = h.table.selection.value
    expect(selection.mode).toBe('query')
    expect(h.table.selectedCount.value).toBe(2300)
  })
})

describe('useGhostDataTable query selection: transitions', () => {
  it('keeps the selection through sort, page size, data, retry, and rowCount drift', () => {
    const h = harness()
    const selection = optIn(h)
    h.table.toggleSorting('id')
    h.table.setPageSize(50)
    h.load(1, 50)
    h.table.retry()
    expect(h.table.selection.value).toBe(selection)
    h.rowCount.value = 2310
    expect(h.table.selectedCount.value).toBe(2310)
    h.table.toggleRowSelected('INV-0002', false)
    expect(h.table.selectedCount.value).toBe(2309)
    expect(h.table.selection.value.mode).toBe('query')
    const current = h.table.selection.value
    if (current.mode === 'query') expect(current.matchCount).toBe(2300)
    expect(
      h.stateChanges.every((entry) => entry.selectionMode === 'query'),
    ).toBe(true)
  })

  it('clears and announces before emitting a filter committed through the table', () => {
    const h = harness()
    optIn(h)
    h.table.setColumnFilter('status', 'overdue')
    expect(h.stateChanges).toHaveLength(1)
    expect(h.stateChanges[0]?.selectionMode).toBe('ids')
    expect(h.table.selection.value).toEqual({ mode: 'ids', ids: [] })
    expect(h.table.selectionAnnouncement.value).toBe(
      'Selection cleared because the filter changed.',
    )
  })

  it('clears a query selection silently when a filter prop changes', async () => {
    const h = harness({ controlledFilters: true })
    optIn(h)
    h.columnFilters.value = [{ id: 'status', value: 'overdue' }]
    await nextTick()
    expect(h.table.selection.value).toEqual({ mode: 'ids', ids: [] })
    expect(h.table.selectionAnnouncement.value).toBe('')
  })

  it('clears silently when the global filter prop changes', async () => {
    const h = harness()
    optIn(h)
    h.globalFilter.value = 'acme'
    await nextTick()
    expect(h.table.selection.value.mode).toBe('ids')
    expect(h.table.selectionAnnouncement.value).toBe('')
  })

  it('keeps the selection for a same-content filter value such as an equal Date', async () => {
    const due = new Date('2026-12-01T00:00:00.000Z')
    const h = harness({
      controlledFilters: true,
      columnFilters: [{ id: 'due', value: due }],
    })
    const selection = optIn(h)
    h.columnFilters.value = [{ id: 'due', value: new Date(due.getTime()) }]
    await nextTick()
    expect(h.table.selection.value).toBe(selection)
    // An ISO string sends the same request as the Date it replaces.
    h.table.setColumnFilter('due', due.toISOString())
    expect(h.table.selection.value).toBe(selection)
  })

  it('refuses the opt-in after an in-place edit of a nested filter object', () => {
    const meta = reactive({ region: 'emea' })
    const h = harness({ columnFilters: [{ id: 'meta', value: meta }] })
    h.table.toggleAllRowsSelected(true)
    expect(h.table.canSelectAllMatching.value).toBe(true)
    meta.region = 'apac'
    h.table.selectAllMatching()
    expect(h.table.selection.value.mode).toBe('ids')
  })

  it('refuses the opt-in after a nested filter edit made while the page was partly selected, in production', () => {
    // Production drops the development-only watchers, so nothing reads the
    // filters until the page is fully selected. The offered query must still
    // be the one the visible rows were loaded for.
    vi.stubEnv('NODE_ENV', 'production')
    try {
      const meta = reactive({ region: 'emea' })
      const h = harness({ columnFilters: [{ id: 'meta', value: meta }] })
      h.table.toggleRowSelected('INV-0001')
      expect(h.table.canSelectAllMatching.value).toBe(false)
      meta.region = 'apac'
      h.table.toggleAllRowsSelected(true)
      h.table.selectAllMatching()
      expect(h.table.selection.value.mode).toBe('ids')
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('snapshots filters so in-place edits never change the stored query', () => {
    const due = new Date('2026-12-01T00:00:00.000Z')
    const range = [100, 500]
    const meta = reactive({ region: 'emea', tags: ['a'] })
    const h = harness({
      columnFilters: [
        { id: 'due', value: due },
        { id: 'amount', value: range },
        { id: 'meta', value: meta },
      ],
    })
    const selection = optIn(h)
    const stored = JSON.stringify(selection.query)
    due.setTime(0)
    range[0] = 0
    meta.region = 'apac'
    meta.tags.push('b')
    expect(JSON.stringify(selection.query)).toBe(stored)

    // The next request carries the edited filters, so it clears first.
    h.table.setPageIndex(2)
    expect(h.stateChanges).toHaveLength(1)
    expect(h.stateChanges[0]?.selectionMode).toBe('ids')
    expect(h.table.selectionAnnouncement.value).toBe(
      'Selection cleared because the filter changed.',
    )
  })

  it('stores a deep frozen, Date-free, JSON round-tripping snapshot', () => {
    const due = new Date('2026-12-01T08:30:00.000Z')
    const h = harness({
      columnFilters: [
        { id: 'due', value: due },
        { id: 'amount', value: [-0, 5] },
        { id: 'meta', value: { nested: { on: true, none: null } } },
        { id: 'cleared', value: '' },
      ],
      globalFilter: '',
    })
    const selection = optIn(h)
    const { query } = selection
    expect(query.globalFilter).toBeNull()
    expect(query.columnFilters.map((entry) => entry.id)).toEqual([
      'due',
      'amount',
      'meta',
    ])
    const [dueEntry, amountEntry, metaEntry] = query.columnFilters
    expect(typeof dueEntry?.value).toBe('string')
    expect(new Date(String(dueEntry?.value)).getTime()).toBe(due.getTime())
    expect(Object.is((amountEntry?.value as number[])[0], 0)).toBe(true)
    expect(Object.isFrozen(query)).toBe(true)
    expect(Object.isFrozen(query.columnFilters)).toBe(true)
    expect(Object.isFrozen(amountEntry?.value)).toBe(true)
    expect(Object.isFrozen(metaEntry?.value)).toBe(true)
    expect(
      Object.isFrozen((metaEntry?.value as { nested: object }).nested),
    ).toBe(true)
    expect(JSON.parse(JSON.stringify(query))).toEqual(query)

    // A live -0 equals the stored 0: paging keeps the selection.
    h.table.setPageIndex(2)
    expect(h.table.selection.value).toBe(selection)
  })

  it.each([
    ['function', () => true],
    ['class instance', new Map()],
    ['invalid Date', new Date(Number.NaN)],
    ['bigint', 1n],
    ['symbol', Symbol('x')],
    ['nested undefined', { from: undefined }],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    // A hole, built without a sparse literal.
    ['sparse array', Object.assign(new Array<number>(3), { 0: 1, 2: 3 })],
  ])('refuses the opt-in for a %s filter value', (_name, value) => {
    const h = harness({ columnFilters: [{ id: 'status', value }] })
    h.table.toggleAllRowsSelected(true)
    expect(h.table.canSelectAllMatching.value).toBe(false)
    h.table.selectAllMatching()
    expect(h.table.selection.value.mode).toBe('ids')
    expect(ghostWarnings()[0]).toContain('column "status"')
  })

  it('keeps an own __proto__ filter key in the snapshot', () => {
    const value: unknown = JSON.parse('{"__proto__":{"tenant":"other"}}')
    const h = harness({ columnFilters: [{ id: 'status', value }] })
    const { query } = optIn(h)
    const stored = query.columnFilters[0]?.value as object
    expect(Object.getPrototypeOf(stored)).toBe(Object.prototype)
    expect(Object.keys(stored)).toEqual(['__proto__'])
    expect(JSON.stringify(stored)).toBe('{"__proto__":{"tenant":"other"}}')
  })

  it('refuses a cyclic filter value without overflowing the stack', () => {
    const cyclic: Record<string, unknown> = { a: 1 }
    cyclic['self'] = { parent: cyclic }
    const h = harness({ columnFilters: [{ id: 'status', value: cyclic }] })
    h.table.toggleAllRowsSelected(true)
    expect(h.table.canSelectAllMatching.value).toBe(false)
    expect(ghostWarnings()[0]).toContain('cyclic value')
  })

  it('makes a non-finite numeric row id refuse the opt-in, and later rows inert', () => {
    const bad: Invoice[] = [
      { id: 1, status: 'unpaid' },
      { id: Number.NaN, status: 'unpaid' },
    ]
    const h = harness({ data: bad, rowCount: 10 })
    h.table.toggleAllRowsSelected(true)
    expect(h.table.canSelectAllMatching.value).toBe(false)
    expect(ghostWarnings()[0]).toContain('non-finite numeric id')

    const ok = harness({ data: page(1, 2), rowCount: 10 })
    optIn(ok)
    ok.data.value = [
      { id: Number.POSITIVE_INFINITY, status: 'unpaid' },
      { id: 'INV-0004', status: 'unpaid' },
    ]
    ok.table.toggleRowSelected(Number.POSITIVE_INFINITY, false)
    ok.table.toggleAllRowsSelected(false)
    const selection = ok.table.selection.value
    expect(selection.mode === 'query' && selection.excludedIds).toEqual([])
  })
})

describe('useGhostDataTable query selection: select-all and counts', () => {
  it('reports both header flags false with no visible rows, even with ids kept', () => {
    const h = harness()
    h.table.toggleRowSelected('INV-0001', true)
    h.data.value = []
    expect(h.table.headerSelectionState.value).toEqual({
      allSelected: false,
      someSelected: false,
    })
    expect(h.table.canSelectAllMatching.value).toBe(false)

    const q = harness()
    optIn(q)
    q.data.value = []
    expect(q.table.headerSelectionState.value).toEqual({
      allSelected: false,
      someSelected: false,
    })
  })

  it('excludes and restores only the visible rows', () => {
    const h = harness()
    optIn(h)
    h.table.setPageIndex(3)
    h.load(3)
    h.table.toggleRowSelected('INV-0061', false)
    h.table.toggleAllRowsSelected(false)
    let selection = h.table.selection.value
    expect(selection.mode === 'query' && selection.excludedIds).toHaveLength(25)
    expect(h.table.selectedCount.value).toBe(2275)
    expect(h.table.headerSelectionState.value.allSelected).toBe(false)
    expect(h.table.headerSelectionState.value.someSelected).toBe(false)

    h.table.setPageIndex(1)
    h.load(1)
    expect(h.table.headerSelectionState.value.allSelected).toBe(true)
    h.table.setPageIndex(3)
    h.load(3)
    h.table.toggleAllRowsSelected(true)
    selection = h.table.selection.value
    expect(selection.mode === 'query' && selection.excludedIds).toEqual([])
  })

  it('uses estimate wording and lets an estimate offer the opt-in', () => {
    const h = harness({
      data: page(1, 25, 25),
      rowCount: 25,
      rowCountExact: false,
    })
    h.table.toggleAllRowsSelected(true)
    expect(h.table.selectionAnnouncement.value).toBe(
      '25 rows selected. About 25 matching rows can be selected.',
    )
    expect(h.table.selectedCountKind.value).toBe('exact')
    h.table.selectAllMatching()
    expect(h.table.selectedCountKind.value).toBe('estimate')
    expect(h.table.selectionAnnouncement.value).toBe(
      'About 25 matching rows selected.',
    )
    const selection = h.table.selection.value
    expect(selection.mode === 'query' && selection.matchCountExact).toBe(false)
    // Excluding every row keeps the query selection at a zero count.
    h.table.toggleAllRowsSelected(false)
    expect(h.table.selectedCount.value).toBe(0)
    expect(h.table.selection.value.mode).toBe('query')
  })

  it('ignores a pageCount override with an estimated total, with a warning', () => {
    const h = harness({ rowCount: 26, rowCountExact: false, pageCount: 1 })
    expect(h.table.pageCount.value).toBe(2)
    expect(ghostWarnings().join('\n')).toContain('pageCount is ignored')
    h.rowCountExact.value = true
    expect(h.table.pageCount.value).toBe(1)
  })

  it('needs more rows than are visible when the total is exact', () => {
    const h = harness({ data: page(1, 25, 25), rowCount: 25 })
    h.table.toggleAllRowsSelected(true)
    expect(h.table.canSelectAllMatching.value).toBe(false)
    expect(h.table.selectionAnnouncement.value).toBe('')
  })

  it('reports atLeast after an excluded row leaves the query', () => {
    const h = harness()
    optIn(h)
    h.table.toggleRowSelected('INV-0003', false)
    h.rowCount.value = 2299
    h.load(1, 25, 2299)
    expect(h.table.selectedCount.value).toBe(2298)
    expect(h.table.selectedCountKind.value).toBe('atLeast')
  })

  it('reports exact for an ids selection with an estimated total', () => {
    const h = harness({ rowCountExact: false })
    h.table.toggleRowSelected('INV-0001', true)
    expect(h.table.selectedCountKind.value).toBe('exact')
  })
})

describe('useGhostDataTable query selection: compatibility', () => {
  it('projects selectedRowIds from the selection and emits when it changes', () => {
    const h = harness()
    h.table.toggleRowSelected('INV-0001', true)
    expect(h.table.selectedRowIds.value).toEqual(['INV-0001'])
    expect(h.selectedRowIdEvents).toEqual([['INV-0001']])
    h.table.toggleAllRowsSelected(true)
    h.table.selectAllMatching()
    expect(h.table.selectedRowIds.value).toEqual([])
    expect(h.selectedRowIdEvents.at(-1)).toEqual([])
  })

  it('ignores a bound selectedRowIds prop with a warning', () => {
    const h = harness({ selectedRowIds: ['INV-0001'] })
    expect(h.table.selectedRowIds.value).toEqual([])
    expect(h.table.isRowSelected('INV-0001')).toBe(false)
    expect(ghostWarnings().join('\n')).toContain(
      'selectedRowIds and defaultSelectedRowIds are ignored',
    )
  })

  it('reads a controlled selection and keeps the announcement on its echo', async () => {
    const h = harness({ controlledSelection: true })
    h.table.toggleAllRowsSelected(true)
    h.table.selectAllMatching()
    await nextTick()
    expect(h.selection.value?.mode).toBe('query')
    expect(h.table.selectionAnnouncement.value).toBe(
      'All 2,300 matching rows selected.',
    )
    // An app-controlled update replaces the selection without an announcement.
    h.selection.value = { mode: 'ids', ids: ['INV-0004'] }
    await nextTick()
    expect(h.table.isRowSelected('INV-0004')).toBe(true)
    expect(h.table.selectionAnnouncement.value).toBe('')
  })
})

describe('useGhostDataTable query selection: async', () => {
  it('drops a stale page for the old query after a filter change', async () => {
    const h = harness()
    const request = useGhostDataTableServerRequest()
    optIn(h)
    h.table.setPageIndex(2)
    const stale = h.stateChanges.at(-1)?.payload.requestId ?? 0
    request.begin(stale)
    h.table.setColumnFilter('status', 'overdue')
    const latest = h.stateChanges.at(-1)?.payload.requestId ?? 0
    request.begin(latest)
    // The old query's page resolves late and is ignored by the guard.
    if (request.isLatest(stale)) h.load(2)
    await nextTick()
    expect(h.table.selection.value).toEqual({ mode: 'ids', ids: [] })
    expect(h.table.isRowSelected('INV-0026')).toBe(false)
    h.load(1, 25, 40)
    expect(h.table.getSelectedRowModel()).toEqual([])
  })
})

describe('useGhostDataTable query selection: rows that answer another filter', () => {
  it('refuses the opt-in until a response answers the new filter', async () => {
    const h = harness()
    h.table.toggleAllRowsSelected(true)
    expect(h.table.canSelectAllMatching.value).toBe(true)

    // The page still shows 25 unpaid rows and their total of 2,300.
    h.table.setColumnFilter('status', 'disputed')
    expect(h.table.canSelectAllMatching.value).toBe(false)
    await nextTick()
    h.table.selectAllMatching()
    expect(h.table.selection.value.mode).toBe('ids')

    h.rowCount.value = 140
    h.load(1)
    await nextTick()
    h.table.toggleAllRowsSelected(true)
    h.table.selectAllMatching()
    expect(h.table.selection.value).toMatchObject({
      mode: 'query',
      query: { columnFilters: [{ id: 'status', value: 'disputed' }] },
      matchCount: 140,
      matchCountExact: true,
    })
  })

  it('stays refused while nothing loads, and allows the filter the rows answer', async () => {
    const h = harness()
    h.table.toggleAllRowsSelected(true)
    h.table.setColumnFilter('status', 'disputed')
    await nextTick()
    // A failed request leaves rows and total alone, and so does its retry.
    h.table.retry()
    await nextTick()
    expect(h.table.canSelectAllMatching.value).toBe(false)
    // Back to the filter that the rows on screen were loaded for.
    h.table.setColumnFilter('status', 'unpaid')
    expect(h.table.canSelectAllMatching.value).toBe(true)
  })

  it('stays available through paging and sorting under one filter', async () => {
    const h = harness()
    h.table.toggleAllRowsSelected(true)
    h.table.setPageIndex(2)
    h.table.toggleSorting('id')
    await nextTick()
    expect(h.table.canSelectAllMatching.value).toBe(true)
  })

  it('accepts filters and rows that arrive in one update, in either order', async () => {
    const h = harness({ controlledFilters: true })
    h.load(1)
    h.columnFilters.value = [{ id: 'status', value: 'disputed' }]
    await nextTick()
    h.table.toggleAllRowsSelected(true)
    expect(h.table.canSelectAllMatching.value).toBe(true)
  })

  it('accepts an answer written into the same reactive array', async () => {
    const h = harness()
    const rows = reactive(page(1))
    h.data.value = rows
    await nextTick()
    h.table.setColumnFilter('status', 'disputed')
    rows.splice(0, rows.length, ...page(2))
    await nextTick()
    h.table.toggleAllRowsSelected(true)
    expect(h.table.canSelectAllMatching.value).toBe(true)
  })
})
