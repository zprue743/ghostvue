import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef, type VNodeChild } from 'vue'

import {
  GhostDataTableColumnResizer as ThemedResizer,
  GhostDataTablePreset as ThemedPreset,
  GhostDataTableTable as ThemedTable,
} from '../../packages/themes/src/components'
import {
  GhostDataTable,
  GhostDataTableColumnResizer,
  GhostDataTablePreset,
  GhostDataTableTable,
  defineDataTableColumns,
  type DataTableColumnDef,
  type DataTableColumnSort,
  type DataTableStateChangePayload,
} from '../../packages/vue/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * `headerControls` with `#headerControl`, and `columnWidths` with
 * `pinnedColumns`, in both default renderers of both layers (DataTable spec
 * "Header filter-control amendment", acceptance cases 1 to 3, 5 to 7, 9 and
 * 10, and "Column widths and pins"). Opening a real popover is covered in
 * tests/e2e/ghost-data-table-header-control.spec.ts.
 */

interface Invoice {
  id: string
  total: number
}
type Slots = Record<string, (props: Record<string, unknown>) => VNodeChild>
type Props = Record<string, unknown>

const data = [
  { id: 'first', total: 10 },
  { id: 'second', total: 20 },
]
const helper = defineDataTableColumns<Invoice>()
const idColumn = helper.accessorKey('id', { header: 'Invoice' })
const totalColumn = helper.accessorKey('total', { header: 'Total' })
type Column = DataTableColumnDef<Invoice>

// h() cannot pick an overload for a union of generic components, so each
// renderer has its own function.
const renderers = [
  [
    'headless table',
    (props: Props, slots: Slots) =>
      h(GhostDataTableTable as never, props, slots),
  ],
  [
    'headless preset',
    (props: Props, slots: Slots) =>
      h(
        GhostDataTablePreset as never,
        { showGlobalFilter: false, ...props },
        slots,
      ),
  ],
  [
    'themed table',
    (props: Props, slots: Slots) => h(ThemedTable as never, props, slots),
  ],
  [
    'themed preset',
    (props: Props, slots: Slots) =>
      h(ThemedPreset as never, { showGlobalFilter: false, ...props }, slots),
  ],
] as const

describe.each(renderers)('header controls in the %s', (_name, render) => {
  function setup(options: {
    columns?: readonly Column[]
    root?: Props
    props?: Props
    slots?: Slots
  }) {
    const columns = shallowRef(options.columns ?? [idColumn, totalColumn])
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostDataTable<Invoice>,
            {
              data,
              columns: columns.value,
              getRowId: (row: Invoice) => row.id,
              ...options.root,
            },
            { default: () => render(options.props ?? {}, options.slots ?? {}) },
          ),
      }),
      { attachTo: document.body },
    )
    return { wrapper, columns }
  }

  it.each(['headerControl', 'columnHeaderEnd'])(
    'keeps a cell slot named %s through column insertion, reorder and removal',
    async (name) => {
      const custom = helper.accessorKey('total', { id: name, header: 'Custom' })
      const cell = vi.fn((props: Props): VNodeChild =>
        h('span', { class: 'custom-cell' }, String(props['value'])),
      )
      const { wrapper, columns } = setup({
        columns: [idColumn],
        slots: { [name]: cell },
      })
      expect(cell).not.toHaveBeenCalled()

      const values = (): string[] =>
        wrapper.findAll('.custom-cell').map((item) => item.text())
      columns.value = [idColumn, custom]
      await nextTick()
      expect(values()).toEqual(['10', '20'])
      columns.value = [custom, idColumn]
      await nextTick()
      expect(wrapper.get('tbody td').text()).toBe('10')
      expect(values()).toEqual(['10', '20'])
      expect(
        wrapper
          .find('[data-part=header-control], [data-header-control]')
          .exists(),
      ).toBe(false)
      columns.value = [idColumn]
      await nextTick()
      expect(values()).toEqual([])
      wrapper.unmount()
    },
  )

  it('reserves the name once a column is listed', () => {
    const legacy = helper.accessorKey('total', {
      id: 'headerControl',
      header: 'Custom',
      cell: ({ value }) => `cell ${String(value)}`,
    })
    const slot = vi.fn<(props: Props) => VNodeChild>(() =>
      h('button', 'Filter'),
    )
    const { wrapper } = setup({
      columns: [legacy, totalColumn],
      props: { headerControls: ['total', 'total', 'gone'] },
      slots: { headerControl: slot },
    })
    expect(slot.mock.calls).toEqual([
      [{ columnId: 'total', label: 'Total', disabled: false }],
    ])
    expect(wrapper.findAll('tbody td').map((cell) => cell.text())).toEqual([
      'cell 10',
      '10',
      'cell 20',
      '20',
    ])
    expect(wrapper.findAll('[data-part=header-control]')).toHaveLength(1)
    wrapper.unmount()
  })

  it('keeps the name reserved without the slot or a listed column', () => {
    const legacy = helper.accessorKey('total', {
      id: 'headerControl',
      header: 'Custom',
    })
    const slot = vi.fn<(props: Props) => VNodeChild>(() => 'never')
    const { wrapper } = setup({
      columns: [legacy],
      props: { headerControls: ['gone'] },
      slots: { headerControl: slot },
    })
    expect(slot).not.toHaveBeenCalled()
    expect(wrapper.get('tbody td').text()).toBe('10')
    wrapper.unmount()
  })

  it('leaves the header of an unlisted column as it is without the props', () => {
    const root = {
      sorting: [{ id: 'id', desc: false }],
      enableMultiSort: true,
    }
    const plain = setup({ root })
    const listed = setup({
      root,
      props: { headerControls: ['total'] },
      slots: { headerControl: () => h('button', 'Filter') },
    })
    const first = (wrapper: typeof plain.wrapper): string =>
      wrapper
        .get('thead th')
        .html()
        // Generated ids differ between two tables.
        .replaceAll(/ghost-[\w-]*\d[\w-]*/g, 'id')
    expect(first(listed.wrapper)).toBe(first(plain.wrapper))
    expect(plain.wrapper.find('colgroup').exists()).toBe(false)
    expect(plain.wrapper.get('table').attributes('style')).toBeUndefined()
    plain.wrapper.unmount()
    listed.wrapper.unmount()
  })

  it('puts the control beside the sort button and keeps the sort out of it', async () => {
    const onSort = vi.fn<(sorting: DataTableColumnSort[]) => void>()
    const onClick = vi.fn()
    const { wrapper } = setup({
      root: {
        sorting: [
          { id: 'id', desc: false },
          { id: 'total', desc: true },
        ],
        enableMultiSort: true,
        'onUpdate:sorting': onSort,
      },
      props: { headerControls: ['id', 'total'] },
      slots: {
        headerControl: ({ label }) =>
          h('button', { type: 'button', onClick }, `Filter ${String(label)}`),
      },
    })
    const [first, header] = wrapper.findAll('th[data-header-control]')
    if (!first || !header) throw new Error('A header is missing')
    expect(first.attributes()).toMatchObject({
      scope: 'col',
      'aria-label': 'Invoice',
      'aria-sort': 'ascending',
      'data-sort-priority': '1',
    })
    expect(header.attributes()).toMatchObject({
      'aria-label': 'Total',
      'data-sort': 'desc',
      'data-sort-priority': '2',
    })
    expect(
      [...header.element.children].map((child) =>
        child.getAttribute('data-part'),
      ),
    ).toEqual(['sort-button', 'header-control'])
    expect(first.findAll('[aria-sort]')).toHaveLength(0)

    const status = (): string => wrapper.get('[data-part=sort-status]').text()
    const before = status()
    const control = header.get('[data-part=header-control] button')
    for (const init of [{}, { shiftKey: true }]) {
      await control.trigger('keydown', { key: 'Enter', ...init })
      await control.trigger('click', init)
    }
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(onSort).not.toHaveBeenCalled()
    expect(status()).toBe(before)
    wrapper.unmount()
  })

  it('filters on a server with the sort that was there', async () => {
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const root = shallowRef<{
      setColumnFilter: (id: string, value: unknown) => void
    }>()
    const { wrapper } = setup({
      root: {
        ref: root,
        manualFiltering: true,
        manualSorting: true,
        sorting: [{ id: 'id', desc: false }],
        rowCount: 2,
        onStateChange,
      },
      props: { headerControls: ['total'] },
      slots: {
        headerControl: () =>
          h('button', {
            onClick: () => root.value?.setColumnFilter('total', 10),
          }),
      },
    })
    await wrapper.get('[data-part=header-control] button').trigger('click')
    await nextTick()
    expect(onStateChange).toHaveBeenCalledTimes(1)
    expect(onStateChange.mock.calls[0]?.[0]).toMatchObject({
      trigger: 'columnFilters',
      query: {
        pagination: { pageIndex: 1 },
        sorting: [{ id: 'id', desc: false }],
      },
    })
    wrapper.unmount()
  })

  it('tells the control that the table is disabled', () => {
    const slot = vi.fn<(props: Props) => VNodeChild>(() => null)
    const { wrapper } = setup({
      root: { disabled: true },
      props: { headerControls: ['id'] },
      slots: { headerControl: slot },
    })
    expect(slot).toHaveBeenCalledWith({
      columnId: 'id',
      label: 'Invoice',
      disabled: true,
    })
    wrapper.unmount()
  })

  it('draws widths and pins, and keeps the styles of the table', async () => {
    const { wrapper } = setup({
      props: {
        columnWidths: { total: 90 },
        pinnedColumns: { id: 'start', gone: 'end' },
        style: { color: 'red', inlineSize: '10px' },
      },
    })
    await nextTick()
    const table = wrapper.get<HTMLElement>('table')
    expect(table.element.style.color).toBe('red')
    expect(table.element.style.tableLayout).toBe('fixed')
    expect(table.element.firstElementChild?.tagName).toBe('COLGROUP')
    expect(wrapper.findAll('col')).toHaveLength(2)
    expect(
      wrapper.findAll('[data-pinned=start]').map((cell) => cell.text()),
    ).toEqual(['Invoice', 'first', 'second'])
    wrapper.unmount()
  })

  it('hydrates a sorted table with controls, widths and pins', async () => {
    const { html } = await expectSsrHydration(
      defineComponent({
        setup: () => () =>
          h(
            GhostDataTable<Invoice>,
            {
              data,
              columns: [idColumn, totalColumn],
              getRowId: (row: Invoice) => row.id,
              defaultSorting: [{ id: 'total', desc: true }],
            },
            {
              default: () =>
                render(
                  {
                    headerControls: ['id', 'total'],
                    columnWidths: { total: 90 },
                    pinnedColumns: { id: 'start' },
                  },
                  {
                    headerControl: ({ columnId, label }) => [
                      h(GhostDataTableColumnResizer, {
                        columnId: String(columnId),
                        label: `Width of ${String(label)}`,
                        widths: { total: 90 },
                      }),
                      h(ThemedResizer, {
                        columnId: String(columnId),
                        label: `Width of ${String(label)}`,
                      }),
                    ],
                  },
                ),
            },
          ),
      }),
    )
    expect(html).toContain('<colgroup>')
    expect(html).toContain('data-pinned="start"')
    expect(html).toContain('aria-valuenow="90"')
    expect(html).toContain('aria-label="Total"')
  })
})
