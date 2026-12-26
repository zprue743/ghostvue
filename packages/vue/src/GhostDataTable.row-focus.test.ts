import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'

import GhostDataTable from './GhostDataTable.vue'
import GhostDataTablePreset from './GhostDataTablePreset.vue'
import type { DataTableColumnDef } from './ghost-data-table'

/*
 * Focus while a row changes place. The virtual table is in
 * tests/e2e/ghost-data-table-virtual-preset.spec.ts, because its window needs
 * a layout.
 */

interface Invoice {
  id: string
}

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'id', header: 'Invoice', accessorKey: 'id' },
]

afterEach(() => {
  document.body.innerHTML = ''
})

function setup() {
  const data = shallowRef<Invoice[]>(['A', 'B', 'C', 'D'].map((id) => ({ id })))
  mount(
    defineComponent({
      setup: () => () => [
        h('button', { id: 'outside' }, 'Outside'),
        h(
          GhostDataTable<Invoice>,
          {
            data: data.value,
            columns,
            getRowId: (row: Invoice) => row.id,
            ariaLabel: 'Invoices',
            enableRowSelection: true,
            enablePagination: false,
          },
          { default: () => h(GhostDataTablePreset) },
        ),
      ],
    }),
    { attachTo: document.body },
  )
  const order = async (ids: string): Promise<void> => {
    data.value = Array.from(ids, (id) => ({ id }))
    await nextTick()
    await nextTick()
  }
  const checkbox = (id: string): HTMLInputElement => {
    const row = [...document.querySelectorAll('tbody tr')].find((tr) =>
      tr.textContent.includes(id),
    )
    const input = row?.querySelector('input')
    if (!input) throw new Error(`no checkbox for ${id}`)
    return input
  }
  return { order, checkbox }
}

describe('GhostDataTable focus while rows change place', () => {
  it.each(['BCDA', 'DCBA', 'CADB', 'BCA'])(
    'keeps the focused control for the order %s',
    async (ids) => {
      const { order, checkbox } = setup()
      const control = checkbox('A')
      control.focus()
      await order(ids)
      expect(document.activeElement).toBe(control)
      expect(checkbox('A')).toBe(control)
    },
  )

  it('leaves focus where the app moved it in the same update', async () => {
    const { order, checkbox } = setup()
    checkbox('A').focus()
    const moved = order('BCDA')
    document.getElementById('outside')?.focus()
    await moved
    expect(document.activeElement?.id).toBe('outside')
  })
})
