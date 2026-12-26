import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import GhostDataTable from './GhostDataTable.vue'
import GhostDataTablePreset from './GhostDataTablePreset.vue'
import type {
  DataTableColumnDef,
  DataTableRowId,
  GhostDataTableExposed,
} from './ghost-data-table'

/*
 * `enableRangeSelection` on the preset (DataTable spec "Shift range
 * selection"): the count it announces and when. Which rows a range covers is in
 * use-ghost-data-table.range-selection.test.ts; real key and pointer events are
 * in tests/e2e/ghost-data-table-range-selection.spec.ts.
 */

interface Invoice {
  id: string
}

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'id', header: 'Invoice', accessorKey: 'id' },
]
const invoices: Invoice[] = Array.from({ length: 6 }, (_, index) => ({
  id: String(index + 1),
}))

afterEach(() => {
  document.body.innerHTML = ''
})

function setup(
  presetProps: Record<string, unknown> = {},
  rootProps: Record<string, unknown> = {},
  accept = (next: DataTableRowId[]) => next,
) {
  const selected = ref<DataTableRowId[]>([])
  const table = ref<GhostDataTableExposed<Invoice>>()
  const writes: DataTableRowId[][] = []
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          GhostDataTable<Invoice>,
          {
            ref: table,
            data: invoices,
            columns,
            getRowId: (row: Invoice) => row.id,
            ariaLabel: 'Invoices',
            enableRowSelection: true,
            enablePagination: false,
            ...(rootProps['enableQuerySelection']
              ? {}
              : { selectedRowIds: selected.value }),
            'onUpdate:selectedRowIds': (next: DataTableRowId[]) => {
              writes.push(next)
              selected.value = accept(next)
            },
            ...rootProps,
          },
          { default: () => h(GhostDataTablePreset, presetProps) },
        ),
    }),
    { attachTo: document.body },
  )
  return {
    wrapper,
    selected,
    table,
    writes,
    region: () => wrapper.find('[data-part="selection-status"]'),
    async click(rowId: number, shiftKey = false) {
      const input = wrapper.get<HTMLInputElement>(
        `input[aria-label="Select row ${String(rowId)}"]`,
      )
      input.element.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey }),
      )
      await nextTick()
      await nextTick()
    },
  }
}

describe('GhostDataTablePreset range selection', () => {
  it('adds no markup and ignores Shift without the prop', async () => {
    const t = setup()
    expect(t.region().exists()).toBe(false)
    expect(t.wrapper.get('tbody tr').html()).toMatchInlineSnapshot(`
      "<tr data-part="row" class="ghost-table-row">
        <td data-part="cell" class="ghost-table-cell"><input class="ghost-checkbox" type="checkbox" data-part="root" aria-label="Select row 1"></td>
        <!--v-if-->
        <td data-part="cell" class="ghost-table-cell">1</td>
      </tr>"
    `)
    await t.click(2)
    await t.click(5, true)
    expect(t.selected.value).toEqual(['2', '5'])
  })

  it('writes one range and announces how many rows changed', async () => {
    const t = setup({ enableRangeSelection: true })
    expect(t.region().text()).toBe('')
    await t.click(4)
    await t.click(2)
    expect(t.region().text()).toBe('')
    await t.click(5, true)
    expect(t.writes).toHaveLength(3)
    expect(t.selected.value).toEqual(['4', '2', '3', '5'])
    expect(t.region().text()).toBe('2 more rows selected')
    await t.click(2, true)
    expect(t.selected.value).toEqual([])
    expect(t.region().text()).toBe('4 rows cleared')
  })

  it('clears the message with the next change, and never brings it back', async () => {
    const t = setup({ enableRangeSelection: true })
    await t.click(1)
    await t.click(3, true)
    expect(t.region().text()).toBe('2 more rows selected')
    const announced = [...t.selected.value]
    t.selected.value = ['1']
    await nextTick()
    expect(t.region().text()).toBe('')
    t.selected.value = announced
    await nextTick()
    expect(t.region().text()).toBe('')
  })

  it('counts what the parent accepted, and says nothing for one row or none', async () => {
    const locked = setup({ enableRangeSelection: true }, {}, (next) =>
      next.filter((id) => id !== '3'),
    )
    await locked.click(1)
    await locked.click(5, true)
    expect(locked.selected.value).toEqual(['1', '2', '4', '5'])
    expect(locked.region().text()).toBe('3 more rows selected')
    await locked.click(6, true)
    expect(locked.region().text()).toBe('')

    const refusing = setup({ enableRangeSelection: true }, {}, (next) =>
      next.slice(0, 1),
    )
    await refusing.click(1)
    await refusing.click(5, true)
    expect(refusing.selected.value).toEqual(['1'])
    expect(refusing.region().text()).toBe('')
  })

  it('uses the consumer’s text and keeps the default for an empty `messages`', async () => {
    const t = setup({
      enableRangeSelection: true,
      messages: {
        rangeSelected: (count: number, selected: boolean) =>
          `${String(count)} ${selected ? 'added' : 'removed'}`,
      },
    })
    await t.click(1)
    await t.click(3, true)
    expect(t.region().text()).toBe('2 added')

    const plain = setup({ enableRangeSelection: true, messages: {} })
    await plain.click(1)
    await plain.click(3, true)
    expect(plain.region().text()).toBe('2 more rows selected')
  })

  it('lets query selection speak when a range completes the page', async () => {
    const t = setup(
      { enableRangeSelection: true },
      {
        enablePagination: true,
        enableQuerySelection: true,
        manualPagination: true,
        manualFiltering: true,
        rowCount: 60,
        defaultPagination: { pageIndex: 1, pageSize: 6 },
      },
    )
    await t.click(1)
    await t.click(3, true)
    expect(t.region().text()).toBe('2 more rows selected')
    await t.click(6, true)
    expect(t.region().text()).toBe(
      '6 rows selected. All 60 matching rows can be selected.',
    )
    // The query message is gone with its selection, and no range text follows.
    await t.click(6)
    expect(t.region().text()).toBe('')
  })

  it('takes a range from the root ref without the prop', async () => {
    const t = setup()
    t.table.value?.toggleRowSelected('2', true)
    await nextTick()
    t.table.value?.toggleRowSelected('4', true, { range: true })
    await nextTick()
    expect(t.selected.value).toEqual(['2', '3', '4'])
  })
})
