import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, effectScope, h, nextTick, toValue } from 'vue'
import { describe } from 'vitest'

import GhostTable from '../../packages/vue/src/GhostTable.vue'
import GhostTableBody from '../../packages/vue/src/GhostTableBody.vue'
import GhostTableCell from '../../packages/vue/src/GhostTableCell.vue'
import GhostTableHead from '../../packages/vue/src/GhostTableHead.vue'
import GhostTableHeaderCell from '../../packages/vue/src/GhostTableHeaderCell.vue'
import GhostTableRow from '../../packages/vue/src/GhostTableRow.vue'
import {
  filterDataTableRows,
  getDataTableCellValue,
  sortDataTableRows,
} from '../../packages/core/src/table'
import type {
  DataTableColumnDef,
  DataTableColumnSort,
  DataTableRow,
  UseGhostDataTableReturn,
} from '../../packages/vue/src/ghost-data-table'
import { useGhostDataTable } from '../../packages/vue/src/use-ghost-data-table'
import { createDataTableVirtualPositions } from '../../packages/vue/src/data-table-virtual'
import {
  computeVirtualWindow,
  createFixedSizeIndex,
  createPrefixSizeIndex,
  type VirtualSizeIndex,
} from '../../packages/vue/src/virtual-window'
import { bench } from './bench'

/*
 * GHO-240: DataTable local-processing bench (spec §Performance).
 *
 * Informational only. Not part of `pnpm verify` or CI: timings depend on the
 * host, and the spec's proposed thresholds (p95 < 25ms, heap delta < 5MB per
 * 10k-row operation) stay informational until repeated CI runs show the
 * variance (spec open question 2). Run with `pnpm bench:data-table` and
 * compare a change against `master` on the same machine. `vitest bench`
 * reports time only; the heap figure is not measured here because a stable
 * heap delta needs a forced GC (`--expose-gc`). The deterministic
 * "page change does not re-sort" and "selection does not re-run sort/filter"
 * guards are unit tests (`use-ghost-data-table.counters.test.ts`), not timings.
 *
 * Three layers, each at 1k / 5k / 10k rows:
 *
 * - "stages" calls the pure sort and filter stages, isolating the comparator
 *   and filter cost from Vue reactivity.
 * - "pipeline" drives `useGhostDataTable` through one user action and reads
 *   the paginated row model, as a render would: re-sort, filter keystroke,
 *   page change, and selection toggle.
 * - "mounted" renders a `GhostTable` in jsdom with only the current page in
 *   the DOM (O(pageSize) rows, never 10k `<tr>`s) and measures a sort or page
 *   change through to the re-render.
 *
 * A fourth layer, "window", covers row virtualization at 10k and 100k rows
 * (virtualization spec "Performance budgets", informational target: window
 * recompute p95 < 1ms at 100k rows in measured mode). It times the pure
 * per-frame math `GhostDataTableViewport` runs on a scroll frame, in fixed
 * and measured modes, plus the rebuilds that follow a measurement, an
 * expansion, or a row model change. jsdom has no layout, so scroll-to-paint
 * is left to a browser trace.
 */

const SIZES = [1000, 5000, 10_000] as const
const PAGE_SIZE = 25

interface Invoice {
  id: string
  customer: string
  amount: number
  issuedAt: Date
}

// The spec's comparison scenario: three columns (string, number, date).
const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'customer', header: 'Customer', accessorKey: 'customer' },
  { id: 'amount', header: 'Amount', accessorKey: 'amount' },
  { id: 'issuedAt', header: 'Issued', accessorKey: 'issuedAt' },
]

const compareText = new Intl.Collator().compare

const DAY = 86_400_000

/** Deterministic, scrambled rows so sorts really reorder the input. */
function invoices(count: number): Invoice[] {
  return Array.from({ length: count }, (_, index) => {
    const scrambled = (index * 7919) % count
    return {
      id: `inv-${String(index + 1)}`,
      customer: `Customer ${String(scrambled)}`,
      amount: Math.round(((scrambled * 37) % 100_000) * 1.25) / 100,
      issuedAt: new Date(Date.UTC(2026, 0, 1) + (scrambled % 365) * DAY),
    }
  })
}

const getRowId = (row: Invoice): string => row.id

function coreRows(data: Invoice[]): DataTableRow<Invoice>[] {
  return data.map((row, rowIndex) => ({ row, rowId: row.id, rowIndex }))
}

/** The rendered page must stay O(pageSize); a bench that drifted into
 * rendering everything would measure the wrong thing. */
function expectPage(rows: readonly unknown[]): void {
  if (rows.length !== PAGE_SIZE) {
    throw new Error(
      `expected ${String(PAGE_SIZE)} rows, got ${String(rows.length)}`,
    )
  }
}

describe.each(SIZES)('stages: %i rows', (count) => {
  const rows = coreRows(invoices(count))

  bench('sort by string (locale collator)', () => {
    sortDataTableRows(
      rows,
      columns,
      [{ id: 'customer', desc: false }],
      compareText,
    )
  })

  bench('sort by number', () => {
    sortDataTableRows(
      rows,
      columns,
      [{ id: 'amount', desc: true }],
      compareText,
    )
  })

  bench('sort by date', () => {
    sortDataTableRows(
      rows,
      columns,
      [{ id: 'issuedAt', desc: false }],
      compareText,
    )
  })

  // Multi-column sort decorates each row once per active column (spec
  // "Local multi-column pipeline"); compare against the single-column cases.
  bench('sort by two columns (number, then string)', () => {
    sortDataTableRows(
      rows,
      columns,
      [
        { id: 'amount', desc: true },
        { id: 'customer', desc: false },
      ],
      compareText,
    )
  })

  bench('sort by three columns (date, number, string)', () => {
    sortDataTableRows(
      rows,
      columns,
      [
        { id: 'issuedAt', desc: false },
        { id: 'amount', desc: true },
        { id: 'customer', desc: false },
      ],
      compareText,
    )
  })

  bench('global text filter (OR across columns)', () => {
    filterDataTableRows(rows, columns, {
      columnFilters: [],
      globalFilter: 'customer 12',
    })
  })

  bench('column text filter', () => {
    filterDataTableRows(rows, columns, {
      columnFilters: [{ id: 'customer', value: '99' }],
      globalFilter: undefined,
    })
  })
})

function pipelineTable(count: number): UseGhostDataTableReturn<Invoice> {
  // Never stopped: one table per size lives for the whole bench process.
  const table = effectScope().run(() =>
    useGhostDataTable({
      data: invoices(count),
      columns,
      getRowId,
      enableRowSelection: true,
      defaultSorting: [{ id: 'customer', desc: false }],
      defaultPagination: { pageIndex: 1, pageSize: PAGE_SIZE },
    }),
  )
  if (!table) throw new Error('useGhostDataTable did not run')
  expectPage(table.getRowModel())
  return table
}

describe.each(SIZES)('pipeline: %i rows', (count) => {
  const sortTable = pipelineTable(count)
  let desc = false
  bench('sort change → page model', () => {
    desc = !desc
    sortTable.setSorting([{ id: 'amount', desc }])
    expectPage(sortTable.getRowModel())
  })

  const filterTable = pipelineTable(count)
  // Alternate two keystrokes so every iteration changes the filter.
  const needles = ['customer 1', 'customer']
  let keystroke = 0
  bench('global filter keystroke (sorted) → page model', () => {
    keystroke += 1
    filterTable.setGlobalFilter(needles[keystroke % needles.length])
    expectPage(filterTable.getRowModel())
  })

  const pageTable = pipelineTable(count)
  let page = 1
  bench('page change (sorted) → page model', () => {
    page = (page % pageTable.pageCount.value) + 1
    pageTable.setPageIndex(page)
    expectPage(pageTable.getRowModel())
  })

  const selectTable = pipelineTable(count)
  bench('toggle one row selection (sorted) → header state', () => {
    const first = selectTable.getRowModel()[0]
    if (!first) throw new Error('expected a visible row')
    selectTable.toggleRowSelected(first.rowId)
    toValue(selectTable.headerSelectionState)
  })
})

interface MountedTable {
  wrapper: VueWrapper
  table: UseGhostDataTableReturn<Invoice>
}

/** Minimal consumer composition: native GhostTable, current page only. */
function mountTable(count: number): MountedTable {
  let table: UseGhostDataTableReturn<Invoice> | undefined
  const Fixture = defineComponent({
    setup() {
      const local = useGhostDataTable({
        data: invoices(count),
        columns,
        getRowId,
        defaultSorting: [{ id: 'customer', desc: false }],
        defaultPagination: { pageIndex: 1, pageSize: PAGE_SIZE },
      })
      table = local
      return () =>
        h(GhostTable, { 'aria-label': 'Invoices' }, () => [
          h(GhostTableHead, null, () =>
            h(GhostTableRow, null, () =>
              columns.map((col) =>
                h(GhostTableHeaderCell, { key: col.id }, () => col.header),
              ),
            ),
          ),
          h(GhostTableBody, null, () =>
            local
              .getRowModel()
              .map((entry) =>
                h(GhostTableRow, { key: entry.rowId }, () =>
                  columns.map((col) =>
                    h(GhostTableCell, { key: col.id }, () =>
                      String(
                        getDataTableCellValue(col, entry.row, entry.rowIndex),
                      ),
                    ),
                  ),
                ),
              ),
          ),
        ])
    },
  })
  const wrapper = mount(Fixture, { attachTo: document.body })
  if (!table) throw new Error('fixture did not create a table')
  return { wrapper, table }
}

function expectRenderedPage(wrapper: VueWrapper): void {
  expectPage(wrapper.findAll('tbody tr'))
}

describe.each(SIZES)('mounted: %i rows (25-row page)', (count) => {
  const sorted = mountTable(count)
  const sorts: DataTableColumnSort[][] = [
    [{ id: 'amount', desc: false }],
    [{ id: 'amount', desc: true }],
  ]
  let sortStep = 0
  bench('sort change → re-render page', async () => {
    sortStep += 1
    sorted.table.setSorting(sorts[sortStep % sorts.length] ?? [])
    await nextTick()
    expectRenderedPage(sorted.wrapper)
  })

  const paged = mountTable(count)
  let page = 1
  bench('page change (sorted) → re-render page', async () => {
    page = (page % paged.table.pageCount.value) + 1
    paged.table.setPageIndex(page)
    await nextTick()
    expectRenderedPage(paged.wrapper)
  })
})

/*
 * Window recompute. The viewport keeps one size index per row model and
 * size change and computes a window from it on each scroll frame, so the
 * per-frame cost is `computeVirtualWindow` alone. The settings match the
 * spec's budget row: a 400px viewport, 40px rows, overscan 5.
 */
const WINDOW_SIZES = [10_000, 100_000] as const
const WINDOW_VIEWPORT = 400
const WINDOW_ROW_HEIGHT = 40
const WINDOW_OVERSCAN = 5
/** Every 50th row has an open detail row, so fixed mode has sparse extras. */
const DETAIL_EVERY = 50
const DETAIL_HEIGHT = 120

/** Measured heights: wrapping rows of one to three lines. */
function measuredHeight(index: number): number {
  return WINDOW_ROW_HEIGHT + ((index * 7919) % 3) * 18
}

function detailExtras(count: number): Map<number, number> {
  const extras = new Map<number, number>()
  for (let index = 0; index < count; index += DETAIL_EVERY) {
    extras.set(index, DETAIL_HEIGHT)
  }
  return extras
}

function measuredIndex(count: number): VirtualSizeIndex {
  return createPrefixSizeIndex(
    count,
    (index) =>
      measuredHeight(index) + (index % DETAIL_EVERY === 0 ? DETAIL_HEIGHT : 0),
  )
}

/** The window must stay bounded; a bench that mounted everything would lie. */
function expectBoundedWindow(start: number, end: number): void {
  const budget =
    Math.ceil(WINDOW_VIEWPORT / WINDOW_ROW_HEIGHT) + 1 + 2 * WINDOW_OVERSCAN
  if (end - start > budget) {
    throw new Error(
      `expected at most ${String(budget)} rows, got ${String(end - start)}`,
    )
  }
}

/**
 * Scroll offsets walked in a fixed order across the whole range, so every
 * iteration lands somewhere new (no cache can make a frame free).
 */
function scrollWalker(index: VirtualSizeIndex): () => number {
  let step = 0
  const range = Math.max(1, index.totalSize - WINDOW_VIEWPORT)
  return () => {
    step += 1
    // A fractional, non-aligned offset, as real scrolling produces.
    return ((step * 104_729.37) % range) + 0.5
  }
}

describe.each(WINDOW_SIZES)('window: %i rows', (count) => {
  const fixed = createFixedSizeIndex(
    count,
    WINDOW_ROW_HEIGHT,
    detailExtras(count),
  )
  const nextFixedOffset = scrollWalker(fixed)
  bench('fixed mode: window recompute per scroll frame', () => {
    const window = computeVirtualWindow({
      index: fixed,
      bodyOffset: nextFixedOffset(),
      viewportSize: WINDOW_VIEWPORT,
      overscan: WINDOW_OVERSCAN,
    })
    expectBoundedWindow(window.start, window.end)
  })

  const measured = measuredIndex(count)
  const nextMeasuredOffset = scrollWalker(measured)
  bench('measured mode: window recompute per scroll frame', () => {
    const window = computeVirtualWindow({
      index: measured,
      bodyOffset: nextMeasuredOffset(),
      viewportSize: WINDOW_VIEWPORT,
      overscan: WINDOW_OVERSCAN,
      // A focused row far above the window is pinned in every frame.
      pinned: 3,
    })
    expectBoundedWindow(window.start, window.end)
  })

  // Rebuilds happen on a measurement, an expansion, or a new row model, not
  // on every frame; they bound the cost of the frame that follows one.
  bench('fixed mode: size index rebuild (a detail row opened)', () => {
    createFixedSizeIndex(count, WINDOW_ROW_HEIGHT, detailExtras(count))
  })

  bench('measured mode: prefix sums rebuild (a row was measured)', () => {
    measuredIndex(count)
  })

  const rows = Array.from({ length: count }, (_, index) => ({
    rowId: `row-${String(index)}`,
    isExpanded: index % DETAIL_EVERY === 0,
  }))
  bench('row positions rebuild (new row model)', () => {
    const positions = createDataTableVirtualPositions(rows, 0)
    if (positions.dataRowIndex(count - 1) <= count) {
      throw new Error('expected detail rows to shift row indices')
    }
  })
})
