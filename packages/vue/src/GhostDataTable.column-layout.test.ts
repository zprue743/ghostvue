import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'

import GhostDataTable from './GhostDataTable.vue'
import GhostDataTablePreset from './GhostDataTablePreset.vue'
import GhostDataTableTable from './GhostDataTableTable.vue'
import { defineDataTableColumns } from './define-data-table-columns'
import {
  useGhostDataTableColumnLayout,
  type DataTableColumnLayout,
} from './use-ghost-data-table-column-layout'

/*
 * `useGhostDataTableColumnLayout` with both default renderers (DataTable spec
 * "Column layout helper"). Layout rules on their own are covered in
 * `use-ghost-data-table-column-layout.test.ts`.
 */

interface Invoice {
  id: string
  customer: string
  amount: number
}

const data: Invoice[] = [
  { id: 'inv-1', customer: 'Globex', amount: 300 },
  { id: 'inv-2', customer: 'ACME', amount: 100 },
]

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('id', { header: 'Invoice' }),
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('amount', { header: 'Amount' }),
]

afterEach(() => {
  document.body.innerHTML = ''
})

type Renderer = 'GhostDataTablePreset' | 'GhostDataTableTable'

function mountTable(
  renderer: Renderer,
  initial: DataTableColumnLayout = { order: [], hidden: [] },
) {
  const events: string[] = []
  const log = (name: string) => () => events.push(name)
  const saved = shallowRef(initial)
  let api!: ReturnType<typeof useGhostDataTableColumnLayout<typeof columns>>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useGhostDataTableColumnLayout({
          columns,
          layout: saved,
          onLayoutChange: (next) => {
            saved.value = next
          },
        })
        return () =>
          h(
            GhostDataTable<Invoice>,
            {
              data,
              columns,
              getRowId: (row: Invoice) => row.id,
              ariaLabel: 'Invoices',
              enableRowSelection: true,
              defaultSorting: [{ id: 'amount', desc: false }],
              defaultSelectedRowIds: ['inv-2'],
              'onUpdate:sorting': log('sorting'),
              'onUpdate:selectedRowIds': log('selectedRowIds'),
              'onUpdate:columnFilters': log('columnFilters'),
              'onUpdate:globalFilter': log('globalFilter'),
              'onUpdate:pagination': log('pagination'),
              onStateChange: log('stateChange'),
            },
            {
              default: () => {
                const props = { columns: api.visibleColumns.value }
                return renderer === 'GhostDataTablePreset'
                  ? h(GhostDataTablePreset, props)
                  : h(GhostDataTableTable, props)
              },
            },
          )
      },
    }),
    { attachTo: document.body },
  )
  /** Data cells per row; the preset's selection column is left out. */
  const grid = () => {
    const skip = wrapper.find('th input').exists() ? 1 : 0
    return wrapper.findAll('tr').map((row) =>
      row
        .findAll('th, td')
        .slice(skip)
        .map((cell) => cell.text())
        .join(' | '),
    )
  }
  return { wrapper, api, saved, events, grid }
}

describe.each<Renderer>(['GhostDataTablePreset', 'GhostDataTableTable'])(
  'column layout in %s',
  (renderer) => {
    it('keeps headers and cells in the same order after a move and a hide', async () => {
      const { wrapper, api, grid } = mountTable(renderer)
      expect(grid()).toEqual([
        'Invoice | Customer | Amount',
        'inv-2 | ACME | 100',
        'inv-1 | Globex | 300',
      ])
      api.moveColumn('amount', 0)
      await nextTick()
      expect(grid()).toEqual([
        'Amount | Invoice | Customer',
        '100 | inv-2 | ACME',
        '300 | inv-1 | Globex',
      ])
      api.setColumnVisible('id', false)
      await nextTick()
      expect(grid()).toEqual([
        'Amount | Customer',
        '100 | ACME',
        '300 | Globex',
      ])
      // CSS sets a column's width by its id, so the id moves with the header.
      expect(
        wrapper
          .findAll('th[data-column-id]')
          .map((cell) => cell.attributes('data-column-id')),
      ).toEqual(['amount', 'customer'])
    })

    it('emits no table event and stays sorted by a hidden column', async () => {
      const { api, events, grid } = mountTable(renderer)
      api.setColumnVisible('amount', false)
      api.moveColumn('customer', 0)
      await nextTick()
      expect(grid()).toEqual([
        'Customer | Invoice',
        'ACME | inv-2',
        'Globex | inv-1',
      ])
      expect(events).toEqual([])
    })

    it('shows the same columns after a remount with the saved layout', async () => {
      const first = mountTable(renderer)
      first.api.moveColumn('customer', 0)
      first.api.setColumnVisible('id', false)
      await nextTick()
      const stored = JSON.stringify(first.saved.value)
      const before = first.grid()
      first.wrapper.unmount()

      const layout = JSON.parse(stored) as DataTableColumnLayout
      expect(mountTable(renderer, layout).grid()).toEqual(before)
      expect(before[0]).toBe('Customer | Amount')
    })
  },
)

describe('column layout and selection', () => {
  it('keeps the selected rows selected', async () => {
    const { wrapper, api } = mountTable('GhostDataTablePreset')
    const checked = () =>
      wrapper
        .findAll<HTMLInputElement>('tbody input')
        .map((input) => input.element.checked)
    expect(checked()).toEqual([true, false])
    api.setColumnVisible('id', false)
    await nextTick()
    expect(checked()).toEqual([true, false])
  })
})
