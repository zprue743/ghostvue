import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostDataGrid from './GhostDataGrid.vue'
import type { DataGridColumnDef } from './ghost-data-grid'

/*
 * Column widths and pins of the grid
 * (docs/components/data-grid-spec.md#grid-widths-and-pins). The offsets have
 * their own test in data-table-column-sizing.test.ts. Scrolling, handles and
 * open drafts are covered by tests/e2e/data-grid-widths.spec.ts.
 */

interface Task {
  id: string
  name: string
}

const columns: DataGridColumnDef<Task>[] = [
  { id: 'name', header: 'Name', accessorKey: 'name', rowHeader: true },
  { id: 'owner', header: 'Owner' },
  { id: 'days', header: 'Days' },
]

const base = {
  'aria-label': 'Tasks',
  data: [{ id: 'design', name: 'Design' }],
  columns,
  getRowId: (task: Task) => task.id,
}

interface Sizing {
  columnWidths?: Record<string, number>
  pinnedColumns?: Record<string, 'start' | 'end'>
}

let mounted: VueWrapper | undefined

afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function mountGrid(sizing: Sizing = {}, attrs: Record<string, unknown> = {}) {
  const wrapper = mount(GhostDataGrid<Task>, {
    props: { ...base, ...sizing },
    attrs,
    attachTo: document.body,
  })
  mounted = wrapper
  const cells = (id: string) =>
    wrapper
      .findAll<HTMLElement>(`[data-column-id="${id}"]`)
      .map(({ element }) => element)
  return { wrapper, cells }
}

describe('GhostDataGrid column widths and pins', () => {
  it('leaves the markup alone without a width or a pin', () => {
    const { wrapper } = mountGrid({
      columnWidths: { gone: 90 },
      pinnedColumns: {},
    })
    expect(wrapper.find('colgroup').exists()).toBe(false)
    expect(wrapper.find('[style]:not([role=status])').exists()).toBe(false)
  })

  it('draws the widths and keeps the style of the app', () => {
    const { wrapper } = mountGrid(
      { columnWidths: { name: 200, days: 80 } },
      { style: 'color: red' },
    )
    expect(
      wrapper
        .findAll<HTMLElement>('col')
        .map(({ element }) => element.style.width),
    ).toEqual(['200px', '160px', '80px'])
    const { style } = wrapper.get<HTMLElement>('table').element
    expect(style.tableLayout).toBe('fixed')
    expect(style.color).toBe('red')
    expect(wrapper.find('[data-pinned]').exists()).toBe(false)
  })

  it('pins header and body cells, and keeps the others clear of them', () => {
    const { cells } = mountGrid({
      columnWidths: { name: 200, days: 80 },
      pinnedColumns: { name: 'start', days: 'end' },
    })
    for (const [id, side] of [
      ['name', 'start'],
      ['days', 'end'],
    ] as const) {
      expect(cells(id)).toHaveLength(2)
      for (const cell of cells(id)) {
        expect(cell.dataset['pinned']).toBe(side)
        expect(cell.style.position).toBe('sticky')
      }
    }
    expect(cells('owner').map((cell) => cell.dataset['pinned'])).toEqual([
      undefined,
      undefined,
    ])
  })

  it('switches pins off while they cover more than half of what scrolls', async () => {
    let width = 500
    const observe = vi.fn()
    let resize = (): unknown => undefined
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe
        disconnect = observe
        constructor(callback: () => void) {
          resize = callback
        }
      },
    )
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockImplementation(
      () => width,
    )
    const { wrapper } = mountGrid({
      columnWidths: { name: 200 },
      pinnedColumns: { name: 'start' },
    })
    await nextTick()
    expect(wrapper.findAll('[data-pinned]')).toHaveLength(2)
    width = 399
    resize()
    await nextTick()
    expect(wrapper.findAll('[data-pinned]')).toHaveLength(0)
    expect(wrapper.findAll('col')).toHaveLength(3)
    width = 400
    resize()
    await nextTick()
    expect(wrapper.findAll('[data-pinned]')).toHaveLength(2)
  })

  it('renders the same on the server', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(GhostDataGrid<Task>, {
            ...base,
            columnWidths: { name: 200 },
            pinnedColumns: { name: 'start' },
          }),
      }),
    )
    expect(html).toContain('<col style="width:200px;">')
    expect(html).toContain('scroll-margin-inline:200px 0px')
    expect(html.match(/data-pinned="start"/g)).toHaveLength(2)
  })
})
