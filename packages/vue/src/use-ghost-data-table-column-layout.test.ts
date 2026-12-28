/** @vitest-environment node */

import { effectScope, nextTick, ref, shallowRef } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  useGhostDataTableColumnLayout,
  type DataTableColumnLayout,
  type UseGhostDataTableColumnLayoutOptions,
} from './use-ghost-data-table-column-layout'

/*
 * Column layout helper (DataTable spec "Column layout helper"): matching a
 * saved layout to changed columns, the last visible column, and one write per
 * action. Rendering is covered in `GhostDataTable.column-layout.test.ts`.
 */

interface Column {
  id: string
  header?: string
}

const scopes: ReturnType<typeof effectScope>[] = []

afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop()
  vi.restoreAllMocks()
})

function setup(
  options: UseGhostDataTableColumnLayoutOptions<readonly Column[]>,
) {
  const scope = effectScope()
  scopes.push(scope)
  const layout = scope.run(() => useGhostDataTableColumnLayout(options))
  if (!layout) throw new Error('useGhostDataTableColumnLayout did not run')
  return layout
}

const cols = (...ids: string[]): Column[] => ids.map((id) => ({ id }))
const visible = (layout: ReturnType<typeof setup>): string =>
  layout.visibleColumns.value.map((column) => column.id).join()

function deepFreeze(layout: DataTableColumnLayout): DataTableColumnLayout {
  Object.freeze(layout.order)
  Object.freeze(layout.hidden)
  return Object.freeze(layout)
}

describe('useGhostDataTableColumnLayout', () => {
  it('shows every column in definition order without a layout', () => {
    const columns: Column[] = [{ id: 'a', header: 'Customer' }, { id: 'b' }]
    const table = setup({ columns })
    expect(table.visibleColumns.value).toEqual(columns)
    expect(table.visibleColumns.value[0]).toBe(columns[0])
    expect(table.items.value).toEqual([
      { id: 'a', label: 'Customer', visible: true, canHide: true },
      { id: 'b', label: 'b', visible: true, canHide: true },
    ])
  })

  it('hides, shows and moves columns, writing one new object each time', () => {
    const onLayoutChange = vi.fn()
    const table = setup({ columns: cols('a', 'b', 'c'), onLayoutChange })

    expect(table.setColumnVisible('b', false)).toBe(true)
    expect(visible(table)).toBe('a,c')
    expect(table.moveColumn('c', 0)).toBe(true)
    expect(visible(table)).toBe('c,a')
    expect(table.setColumnVisible('b', true)).toBe(true)
    // A hidden column keeps its place in the order.
    expect(visible(table)).toBe('c,a,b')
    expect(onLayoutChange.mock.calls).toEqual([
      [{ order: ['a', 'b', 'c'], hidden: ['b'] }],
      [{ order: ['c', 'a', 'b'], hidden: ['b'] }],
      [{ order: ['c', 'a', 'b'], hidden: [] }],
    ])

    table.resetLayout()
    expect(visible(table)).toBe('a,b,c')
    expect(onLayoutChange).toHaveBeenLastCalledWith({ order: [], hidden: [] })
  })

  it('clamps a move and returns false when an action changes nothing', () => {
    const onLayoutChange = vi.fn()
    const table = setup({ columns: cols('a', 'b', 'c'), onLayoutChange })
    expect(table.moveColumn('a', Infinity)).toBe(true)
    expect(visible(table)).toBe('b,c,a')
    expect(table.moveColumn('a', -4)).toBe(true)
    expect(visible(table)).toBe('a,b,c')
    onLayoutChange.mockClear()

    expect(table.moveColumn('a', -1)).toBe(false)
    expect(table.moveColumn('a', NaN)).toBe(false)
    expect(table.moveColumn('missing', 1)).toBe(false)
    expect(table.setColumnVisible('a', true)).toBe(false)
    expect(table.setColumnVisible('missing', false)).toBe(false)
    expect(table.setColumnVisible('missing', true)).toBe(false)
    expect(onLayoutChange).not.toHaveBeenCalled()
  })

  it.each([
    ['first', ['new', 'a', 'b', 'c'], 'new,c,a,b'],
    ['between two', ['a', 'new', 'b', 'c'], 'c,a,new,b'],
    ['last', ['a', 'b', 'c', 'new'], 'c,new,a,b'],
    ['two neighbors', ['a', 'n1', 'n2', 'b', 'c'], 'c,a,n1,n2,b'],
  ])(
    'puts a new column where the developer put it: %s',
    (_name, ids, expected) => {
      const layout = deepFreeze({ order: ['c', 'a', 'b'], hidden: [] })
      const columns = Object.freeze(cols(...ids))
      expect(visible(setup({ columns, layout }))).toBe(expected)
    },
  )

  it('drops unknown and repeated ids without editing the saved layout', () => {
    const saved = deepFreeze({
      order: ['c', 'gone', 'a', 'c', 'b'],
      hidden: ['gone', 'b', 'b'],
    })
    const onLayoutChange = vi.fn()
    const table = setup({
      columns: cols('a', 'b', 'c'),
      layout: saved,
      onLayoutChange,
    })
    expect(table.layout.value).toEqual({
      order: ['c', 'a', 'b'],
      hidden: ['b'],
    })
    expect(onLayoutChange).not.toHaveBeenCalled()

    // The next action writes the cleaned layout.
    table.moveColumn('a', 0)
    expect(onLayoutChange).toHaveBeenCalledExactlyOnceWith({
      order: ['a', 'c', 'b'],
      hidden: ['b'],
    })
  })

  it('keeps the order of the rest when columns are added and removed', () => {
    const columns = ref(cols('a', 'b', 'c'))
    const table = setup({
      columns,
      defaultLayout: { order: ['c', 'b', 'a'], hidden: ['b'] },
    })
    columns.value = cols('a', 'd', 'c')
    expect(visible(table)).toBe('c,a,d')
    // The saved choice returns with the column.
    columns.value = cols('a', 'b', 'c')
    expect(visible(table)).toBe('c,a')
  })

  it('always shows one column, and keeps showing it after a second one returns', () => {
    const table = setup({
      columns: cols('a', 'b', 'c'),
      defaultLayout: { order: ['b', 'a', 'c'], hidden: ['a', 'b', 'c'] },
    })
    expect(visible(table)).toBe('b')
    expect(table.items.value[0]).toMatchObject({ id: 'b', canHide: false })
    expect(table.setColumnVisible('b', false)).toBe(false)
    expect(table.setColumnVisible('c', true)).toBe(true)
    expect(visible(table)).toBe('b,c')

    expect(table.setColumnVisible('b', false)).toBe(true)
    expect(table.setColumnVisible('c', false)).toBe(false)
    expect(visible(table)).toBe('c')
  })

  it('shows an always visible column but remembers that the user hid it', () => {
    const alwaysVisible = ref<string[]>(['a'])
    const table = setup({
      columns: cols('a', 'b'),
      defaultLayout: { order: [], hidden: ['a'] },
      alwaysVisible,
    })
    expect(visible(table)).toBe('a,b')
    expect(table.items.value[0]).toMatchObject({
      visible: true,
      canHide: false,
    })
    expect(table.setColumnVisible('a', false)).toBe(false)

    alwaysVisible.value = []
    expect(visible(table)).toBe('b')

    // Showing it while it is locked removes the saved choice.
    alwaysVisible.value = ['a']
    expect(table.setColumnVisible('a', true)).toBe(true)
    expect(table.setColumnVisible('a', true)).toBe(false)
    alwaysVisible.value = []
    expect(visible(table)).toBe('a,b')
  })

  it('leaves a controlled layout to its parent', () => {
    const layout = shallowRef<DataTableColumnLayout>({ order: [], hidden: [] })
    const onLayoutChange = vi.fn()
    const table = setup({ columns: cols('a', 'b'), layout, onLayoutChange })
    expect(table.setColumnVisible('a', false)).toBe(true)
    expect(visible(table)).toBe('a,b')

    layout.value = { order: ['b', 'a'], hidden: [] }
    expect(visible(table)).toBe('b,a')
    expect(onLayoutChange).toHaveBeenCalledTimes(1)
  })

  it('applies a layout loaded later without a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const layout = ref<DataTableColumnLayout>({ order: [], hidden: [] })
    const table = setup({ columns: cols('a', 'b', 'c'), layout })
    expect(visible(table)).toBe('a,b,c')
    const stored: unknown = JSON.parse('{"order":["c","a","b"],"hidden":["a"]}')
    layout.value = stored as DataTableColumnLayout
    await nextTick()
    expect(visible(table)).toBe('c,b')
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
  })

  it('loads a layout saved before widths and pins without changing it', () => {
    const saved = deepFreeze({ order: ['c', 'a', 'b'], hidden: ['b'] })
    const onLayoutChange = vi.fn()
    const table = setup({
      columns: cols('a', 'b', 'c'),
      layout: saved,
      onLayoutChange,
    })
    expect(table.layout.value).toEqual(saved)
    expect(Object.keys(table.layout.value)).toEqual(['order', 'hidden'])
    expect(visible(table)).toBe('c,a')
    expect(onLayoutChange).not.toHaveBeenCalled()
  })

  it('stores widths, and drops what cannot be drawn', () => {
    const table = setup({ columns: cols('a', 'b', 'c') })
    table.setColumnWidths({ a: 90, b: 120.5, gone: 80, c: Number.NaN })
    expect(table.layout.value.widths).toEqual({ a: 90, b: 120.5 })

    // Widths stay with their column, also while it is hidden.
    table.moveColumn('a', 2)
    table.setColumnVisible('a', false)
    expect(table.layout.value.widths).toEqual({ a: 90, b: 120.5 })

    table.setColumnWidths({})
    expect(table.layout.value).not.toHaveProperty('widths')
  })

  it('pins columns to the edges and moves them within their group', () => {
    const onLayoutChange = vi.fn()
    const table = setup({
      columns: cols('a', 'b', 'c', 'd', 'e'),
      onLayoutChange,
    })
    expect(table.setColumnPinned('c', 'start')).toBe(true)
    expect(table.setColumnPinned('e', 'start')).toBe(true)
    expect(table.setColumnPinned('a', 'end')).toBe(true)
    expect(visible(table)).toBe('c,e,b,d,a')
    expect(table.items.value.map((item) => item.pinned)).toEqual([
      'start',
      'start',
      undefined,
      undefined,
      'end',
    ])

    // To the first place there is: the start of the own group.
    expect(table.moveColumn('d', 0)).toBe(true)
    expect(visible(table)).toBe('c,e,d,b,a')
    expect(table.moveColumn('d', 0)).toBe(false)
    expect(table.moveColumn('c', 9)).toBe(true)
    expect(visible(table)).toBe('e,c,d,b,a')
    expect(table.moveColumn('a', 0)).toBe(false)

    onLayoutChange.mockClear()
    expect(table.setColumnPinned('a', 'end')).toBe(false)
    expect(table.setColumnPinned('gone', 'end')).toBe(false)
    expect(table.setColumnPinned('b', undefined)).toBe(false)
    expect(onLayoutChange).not.toHaveBeenCalled()

    for (const id of ['a', 'c', 'e']) table.setColumnPinned(id, undefined)
    expect(table.layout.value).not.toHaveProperty('pinned')
  })

  it('resets widths and pins too', () => {
    const table = setup({
      columns: cols('a', 'b'),
      defaultLayout: {
        order: ['b', 'a'],
        hidden: [],
        widths: { a: 90 },
        pinned: { a: 'start' },
      },
    })
    expect(visible(table)).toBe('a,b')
    table.resetLayout()
    expect(table.layout.value).toEqual({ order: ['a', 'b'], hidden: [] })
  })

  it('renders nothing for a table that has no columns', () => {
    const table = setup({ columns: [] })
    expect(table.items.value).toEqual([])
    expect(table.layout.value).toEqual({ order: [], hidden: [] })
  })
})
