import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, type Component } from 'vue'

import GhostDataTable from './GhostDataTable.vue'
import GhostDataTablePreset from './GhostDataTablePreset.vue'
import GhostDataTableTable from './GhostDataTableTable.vue'
import GhostDataTableViewport from './GhostDataTableViewport.vue'
import type { DataTableColumnDef } from './ghost-data-table'
import { useGhostDataTableSubRows } from './use-ghost-data-table-sub-rows'

/* DataTable spec "Row header column amendment", evidence table. */

const Preset = GhostDataTablePreset as Component
const Table = GhostDataTableTable as Component
const Viewport = GhostDataTableViewport as Component

interface Invoice {
  id: string
  status: string
  customer: string
}

const invoices: Invoice[] = [
  { id: 'a', status: 'Paid', customer: 'Fieldwork Labs' },
  { id: 'b', status: 'Open', customer: 'Northstar Studio' },
  { id: 'c', status: 'Open', customer: 'Summit Supply' },
]

// The named column is the second one, so "the first cell" cannot pass for it.
const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'status', accessorKey: 'status' },
  {
    id: 'customer',
    accessorKey: 'customer',
    rowHeader: true,
    footerCell: () => 'Total',
  },
  { id: 'id', accessorKey: 'id', footerCell: () => '3' },
]

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountTable(
  renderer: Component,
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
                    { rowHeight: 20 },
                    { default: () => h(renderer, child) },
                  )
                : h(renderer, child),
          },
        ),
    }),
    { attachTo: document.body },
  )
  /** The row headers of each body row that shows data. */
  const headers = () =>
    wrapper
      .findAll('tbody tr:not([data-detail-row])')
      // A spacer row of a window holds one cell.
      .filter((row) => row.findAll('th, td').length > 1)
      .map((row) =>
        row.findAll('th[scope="row"]').map((cell) => cell.text().trim()),
      )
  return { wrapper, root, child, headers }
}

const names = [['Fieldwork Labs'], ['Northstar Studio'], ['Summit Supply']]

describe.each([
  ['GhostDataTableTable', Table],
  ['GhostDataTablePreset', Preset],
])('row header of %s', (_, renderer) => {
  it('gives every body row one row header, the cell of the named column', () => {
    const { wrapper, headers } = mountTable(renderer)

    expect(headers()).toEqual(names)
    // No `th` without a scope, and the other cells stay `td`.
    expect(wrapper.findAll('tbody th:not([scope="row"])')).toHaveLength(0)
    expect(wrapper.findAll('tbody th')).toHaveLength(3)
    const cells = wrapper.find('tbody tr').findAll('th, td')
    expect(cells.map((cell) => cell.element.tagName)).toEqual([
      'TD',
      'TH',
      'TD',
    ])
    expect(cells[1]?.classes()).toContain('ghost-table-header-cell')
  })

  it('keeps slot content and follows the column when it moves', async () => {
    const { child, headers, wrapper } = mountTable(renderer)

    child['columns'] = [{ id: 'customer' }, { id: 'status' }, { id: 'id' }]
    await nextTick()

    expect(headers()).toEqual(names)
    expect(wrapper.find('tbody tr > :first-child').element.tagName).toBe('TH')
  })

  it('keeps pins and widths on the row header', () => {
    const { wrapper, headers } = mountTable(
      renderer,
      {},
      {
        columnWidths: { status: 100, customer: 200, id: 80 },
        pinnedColumns: { customer: 'start' },
      },
    )

    expect(headers()).toEqual(names)
    expect(wrapper.find('tbody th').attributes('data-pinned')).toBe('start')
  })

  it('has no row header while the column is hidden, and takes no other one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { child, wrapper } = mountTable(renderer, {
      columns: [
        ...columns.slice(0, 2),
        { id: 'id', accessorKey: 'id', rowHeader: true },
      ],
    })
    child['columns'] = [{ id: 'status' }, { id: 'id' }]
    await nextTick()

    expect(wrapper.findAll('tbody th, tfoot th')).toHaveLength(0)
    expect(warn.mock.calls.flat().join()).toContain('GHOST073')
  })

  it('makes the total row label a row header', () => {
    const { wrapper } = mountTable(renderer)

    const headers = wrapper.findAll('tfoot th')
    expect(headers.map((cell) => cell.text())).toEqual(['Total'])
    expect(headers[0]?.attributes('scope')).toBe('row')
    expect(wrapper.findAll('tfoot td').map((cell) => cell.text())).toEqual([
      '',
      '3',
    ])
  })

  it('leaves the total cell plain when the column has no footerCell', () => {
    const { wrapper } = mountTable(renderer, {
      columns: columns.map((column) =>
        column.id === 'customer'
          ? { id: 'customer', accessorKey: 'customer', rowHeader: true }
          : column,
      ),
    })

    expect(wrapper.findAll('tfoot th')).toHaveLength(0)
    expect(wrapper.findAll('tfoot td')).toHaveLength(3)
  })

  it('keeps the markup of a table without rowHeader', () => {
    const { wrapper } = mountTable(renderer, {
      columns: columns.map((column) => ({ ...column, rowHeader: false })),
    })

    expect(wrapper.findAll('tbody th, tfoot th')).toHaveLength(0)
    expect(wrapper.find('tbody td').attributes('scope')).toBeUndefined()
  })
})

describe('row header and the rest of the table', () => {
  it('leaves selection, expansion and detail cells plain', () => {
    const { wrapper, headers } = mountTable(Preset, {
      enableRowSelection: true,
      enableRowExpansion: true,
      expandedRowIds: ['a'],
    })

    expect(headers()).toEqual(names)
    expect(wrapper.findAll('tbody th')).toHaveLength(3)
    expect(wrapper.findAll('tbody tr[data-detail-row] th')).toHaveLength(0)
    expect(
      wrapper.find('tbody input[type="checkbox"]').attributes('aria-label'),
    ).toBe('Select row a')
  })

  it('has no row header in the empty row', () => {
    const { wrapper } = mountTable(Preset, { data: [] })

    expect(wrapper.findAll('tbody th')).toHaveLength(0)
  })

  it.each([
    ['GhostDataTableTable', Table],
    ['GhostDataTablePreset', Preset],
  ])('holds for a window of rows in %s', async (_, renderer) => {
    const data = Array.from({ length: 200 }, (_, index) => ({
      id: String(index),
      status: 'Open',
      customer: `Customer ${String(index)}`,
    }))
    const { headers } = mountTable(renderer, { data }, {}, Viewport)
    await nextTick()

    const rows = headers()
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.length).toBeLessThan(200)
    expect(rows.every((cells) => cells.length === 1)).toBe(true)
  })

  it('holds for nested rows, open and closed', async () => {
    interface Entry {
      id: string
      name: string
      children?: Entry[]
    }
    const data: Entry[] = [
      { id: 'lumen', name: 'Lumen', children: [{ id: 'one', name: 'One' }] },
    ]
    const named: DataTableColumnDef<Entry>[] = [
      { id: 'name', accessorKey: 'name', rowHeader: true },
      { id: 'id', accessorKey: 'id' },
    ]
    let openAll = (): void => undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          const rows = useGhostDataTableSubRows({
            data,
            columns: named,
            getRowId: (row) => row.id,
            getSubRows: (row) => row.children,
          })
          openAll = rows.openAll
          return () =>
            h(
              GhostDataTable<Entry>,
              {
                data: rows.data.value,
                columns: named,
                getRowId: (row: Entry) => row.id,
                ariaLabel: 'Entries',
              },
              { default: () => h(Preset) },
            )
        },
      }),
    )
    const headers = () =>
      wrapper.findAll('tbody th[scope="row"]').map((cell) => cell.text())

    expect(headers()).toEqual(['Lumen'])
    openAll()
    await nextTick()
    expect(headers()).toEqual(['Lumen', 'One'])
  })

  it('warns once about a second rowHeader column and not about one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountTable(Table)
    expect(warn).not.toHaveBeenCalled()

    const two = columns.map((column) => ({ ...column, rowHeader: true }))
    const { root, headers } = mountTable(Table, { columns: two })
    // The first one is used.
    expect(headers()).toEqual([['Paid'], ['Open'], ['Open']])
    root['columns'] = [...two]
    await nextTick()

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain(
      'GhostDataTable columns "status" and "customer" both set rowHeader.',
    )
  })
})
