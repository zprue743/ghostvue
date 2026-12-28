import { getDataTableFilterChoices } from '@ghostvue/core/table'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, type Component } from 'vue'

import GhostDataTable from './GhostDataTable.vue'
import GhostDataTablePreset from './GhostDataTablePreset.vue'
import GhostDataTableTable from './GhostDataTableTable.vue'
import GhostDataTableViewport from './GhostDataTableViewport.vue'
import type {
  DataTableColumnDef,
  DataTableFooterCellContext,
} from './ghost-data-table'

/* DataTable spec "Total row" and "Filter choices with counts", evidence tables. */

const Preset = GhostDataTablePreset as Component
const Table = GhostDataTableTable as Component
const Viewport = GhostDataTableViewport as Component

interface Invoice {
  id: string
  status: string
  amount: number
}

const invoices: Invoice[] = [
  ['a', 'Paid', 10],
  ['b', 'Unpaid', 20],
  ['c', 'Paid', 30],
  ['d', 'Unpaid', 40],
  ['e', 'Paid', 50],
].map(([id, status, amount]) => ({
  id: String(id),
  status: String(status),
  amount: Number(amount),
}))

const sum = ({ rows }: DataTableFooterCellContext<Invoice>): string =>
  String(rows.reduce((total, { row }) => total + row.amount, 0))

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'id', accessorKey: 'id', footerCell: () => 'Total' },
  {
    id: 'status',
    accessorKey: 'status',
    filterFn: (row, _, value) => row.status === value,
  },
  {
    id: 'amount',
    accessorKey: 'amount',
    footerCell: (context) => h('output', sum(context)),
  },
]

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountTable(
  renderer: Component = Preset,
  rootProps: Record<string, unknown> = {},
  rendererProps: Record<string, unknown> = {},
  Wrapper?: Component,
) {
  const root = reactive<Record<string, unknown>>({ ...rootProps })
  const child = reactive<Record<string, unknown>>({ ...rendererProps })
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          GhostDataTable<Invoice>,
          {
            data: invoices,
            columns,
            getRowId: (row: Invoice) => row.id,
            ariaLabel: 'Invoices',
            ...root,
          },
          {
            default: () =>
              Wrapper
                ? h(
                    Wrapper,
                    { rowHeight: 20, footerRowCount: 1 },
                    { default: () => h(renderer, child) },
                  )
                : h(renderer, child),
          },
        ),
    }),
    { attachTo: document.body },
  )
  return {
    wrapper,
    root,
    child,
    foot: () => wrapper.findAll('tfoot td').map((cell) => cell.text()),
    rows: () => wrapper.findAll('tbody tr').length,
  }
}

describe.each([
  ['GhostDataTableTable', Table],
  ['GhostDataTablePreset', Preset],
])('total row of %s', (_, renderer) => {
  it('adds up the matching rows of all pages', async () => {
    const { foot, rows, root } = mountTable(renderer, {
      defaultPagination: { pageIndex: 1, pageSize: 2 },
    })
    expect(rows()).toBe(2)
    expect(foot()).toEqual(['Total', '', '150'])

    root['pagination'] = { pageIndex: 3, pageSize: 2 }
    await nextTick()
    expect(rows()).toBe(1)
    expect(foot()).toEqual(['Total', '', '150'])

    root['columnFilters'] = [{ id: 'status', value: 'Paid' }]
    await nextTick()
    expect(foot()).toEqual(['Total', '', '90'])
  })

  it('has the rows in data with server data', () => {
    const { foot } = mountTable(renderer, {
      manualPagination: true,
      manualFiltering: true,
      rowCount: 400,
      globalFilter: 'zzz',
    })
    expect(foot()).toEqual(['Total', '', '150'])
  })

  it('goes with the last footerCell and with the last row', async () => {
    const { wrapper, child, root } = mountTable(renderer)
    child['columns'] = [columns[2], columns[1]]
    await nextTick()
    expect(wrapper.findAll('tfoot td').map((cell) => cell.text())).toEqual([
      '150',
      '',
    ])
    child['columns'] = [columns[1]]
    await nextTick()
    expect(wrapper.find('tfoot').exists()).toBe(false)

    child['columns'] = columns
    root['loading'] = true
    await nextTick()
    expect(wrapper.find('tfoot').exists()).toBe(true)
    root['globalFilter'] = 'zzz'
    await nextTick()
    expect(wrapper.find('tfoot').exists()).toBe(false)
  })

  it('follows widths and pins', () => {
    const { wrapper } = mountTable(
      renderer,
      {},
      { columnWidths: { id: 120 }, pinnedColumns: { amount: 'end' } },
    )
    const [first, , last] = wrapper.findAll('tfoot td')
    expect(first?.attributes('data-pinned')).toBeUndefined()
    expect(last?.attributes('data-pinned')).toBe('end')
    expect(last?.attributes('style')).toContain('position: sticky')
  })

  it('counts the row in a viewport and gives it the last index', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const isPreset = renderer === Preset
    const { wrapper } = mountTable(
      renderer,
      {},
      isPreset ? { virtualization: { rowHeight: 20 } } : {},
      isPreset ? undefined : Viewport,
    )
    await flushPromises()
    expect(wrapper.get('table').attributes('aria-rowcount')).toBe('7')
    expect(wrapper.get('tfoot tr').attributes('aria-rowindex')).toBe('7')
    expect(warn.mock.calls.flat().join()).not.toContain('footerRowCount')
  })
})

it('leaves the markup without a footerCell as it was', () => {
  const { wrapper } = mountTable(Preset, {
    columns: columns.filter(({ footerCell }) => !footerCell),
  })
  expect(wrapper.find('tfoot').exists()).toBe(false)
})

it('is no part of any selection, and has cells for the control columns', async () => {
  const update = vi.fn()
  const { wrapper, foot } = mountTable(
    Preset,
    {
      enableRowSelection: true,
      enableRowExpansion: true,
      'onUpdate:selectedRowIds': update,
    },
    { enableRangeSelection: true },
  )
  expect(foot()).toEqual(['', '', 'Total', '', '150'])
  expect(wrapper.findAll('tfoot :is(input, button)')).toHaveLength(0)

  await wrapper.get('thead input').setValue(true)
  expect(update).toHaveBeenLastCalledWith(['a', 'b', 'c', 'd', 'e'])
  await wrapper.get('thead input').setValue(false)

  const boxes = wrapper.findAll<HTMLInputElement>('tbody input')
  await boxes[3]?.trigger('click')
  await boxes[4]?.trigger('click', { shiftKey: true })
  expect(update).toHaveBeenLastCalledWith(['d', 'e'])
})

it('shows as many rows as a filter choice says', async () => {
  const { root, rows, wrapper } = mountTable()
  const { values } = getDataTableFilterChoices(invoices, columns, 'status', {
    columnFilters: [],
    globalFilter: null,
  })
  expect(values.map(({ value }) => value)).toEqual(['Paid', 'Unpaid'])
  for (const { value, count } of values) {
    root['columnFilters'] = [{ id: 'status', value }]
    await nextTick()
    expect(rows(), String(value)).toBe(count)
    expect(wrapper.text()).toContain('Total')
  }
})
