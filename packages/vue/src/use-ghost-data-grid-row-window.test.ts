import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick, ref, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostDataGrid from './GhostDataGrid.vue'
import type {
  DataGridColumnDef,
  GhostDataGridExposed,
  UseGhostDataGridRowWindowReturn,
} from './ghost-data-grid'
import { useGhostDataGridRowWindow } from './use-ghost-data-grid-row-window'

/*
 * jsdom has no layout, so the grid mounts every row after the first render.
 * Scrolling, keys and focus with real rows are in tests/e2e/data-grid-long.spec.ts,
 * and the server's rows in data-grid-ssr.test.ts.
 */

interface Task {
  id: string
  name: string
}

const COLUMNS: readonly DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  { id: 'id', header: 'ID', accessorKey: 'id', editable: true },
]

const plan = (count: number): Task[] =>
  Array.from({ length: count }, (_, at) => ({
    id: `task-${String(at + 1)}`,
    name: `Task ${String(at + 1)}`,
  }))

const mounted: VueWrapper[] = []

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function mountGrid(
  count: number,
  rowWindow?: UseGhostDataGridRowWindowReturn,
  viewportAttrs?: Record<string, unknown>,
) {
  const data = shallowRef(plan(count))
  const usedWindow = shallowRef(rowWindow)
  const grid = ref<GhostDataGridExposed | null>(null)
  const wrapper = mount(
    () =>
      h(
        GhostDataGrid<Task>,
        {
          ref: grid,
          'aria-label': 'Tasks',
          class: 'mine',
          columns: COLUMNS,
          data: data.value,
          getRowId: (task: Task) => task.id,
          ...(usedWindow.value && { rowWindow: usedWindow.value }),
          ...(viewportAttrs && { viewportAttrs }),
        },
        { empty: () => 'No tasks.' },
      ),
    { attachTo: document.body },
  )
  mounted.push(wrapper)
  const table = wrapper.get('[role="grid"]')
  return { data, grid, table, usedWindow, wrapper }
}

const spyOnWarnings = () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  return () =>
    warn.mock.calls.map(([message]) =>
      /GHOST\d+/.exec(String(message))?.toString(),
    )
}

/** With this, the warnings that need a layout run. */
const mockLayout = (rowHeight: number, viewportHeight: number) => {
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(
    viewportHeight,
  )
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(100)
  vi.spyOn(
    HTMLTableRowElement.prototype,
    'getBoundingClientRect',
  ).mockImplementation(() => new DOMRect(0, 0, 100, rowHeight))
}

describe('GhostDataGrid with a row window', () => {
  it('adds nothing to a grid without one', async () => {
    const { table } = mountGrid(3)
    await nextTick()
    // The element that the test mounts into.
    expect(table.element.parentElement?.hasAttribute('data-v-app')).toBe(true)
    expect(table.attributes('aria-rowcount')).toBeUndefined()
    expect(document.querySelector('[data-part="viewport"]')).toBeNull()
    expect(document.querySelector('[aria-rowindex]')).toBeNull()
    expect(document.querySelector('[data-virtual-spacer]')).toBeNull()
  })

  it('puts the table into an element that scrolls and is no Tab stop', () => {
    const { table } = mountGrid(
      3,
      useGhostDataGridRowWindow({ rowHeight: 40 }),
      {
        class: 'tasks',
        style: 'block-size: 20rem',
        'data-part': 'other',
        tabindex: 0,
      },
    )
    const viewport = table.element.parentElement
    expect(viewport?.className).toBe('tasks')
    expect(viewport?.dataset['part']).toBe('viewport')
    expect(viewport?.tabIndex).toBe(-1)
    expect(viewport?.style.overflow).toBe('auto')
    expect(viewport?.style.blockSize).toBe('20rem')
    // An element that scrolls needs a role and a name.
    expect(viewport?.getAttribute('role')).toBe('region')
    expect(viewport?.getAttribute('aria-label')).toBe('Tasks')
    // Everything else stays on the grid.
    expect(table.classes()).toContain('mine')
    expect(table.attributes('aria-label')).toBe('Tasks')
  })

  it('numbers the rows, counts the header, and mounts all without a layout', async () => {
    const warnings = spyOnWarnings()
    const { data, table } = mountGrid(
      300,
      useGhostDataGridRowWindow({ rowHeight: 40 }),
    )
    await nextTick()
    expect(table.attributes('aria-rowcount')).toBe('301')
    const readRows = () =>
      table
        .findAll('[role="row"]')
        .map((row) => row.attributes('aria-rowindex'))
    expect(readRows()).toEqual(plan(301).map((_, at) => String(at + 1)))

    data.value = plan(2)
    await nextTick()
    expect(table.attributes('aria-rowcount')).toBe('3')
    expect(readRows()).toEqual(['1', '2', '3'])

    // The empty row is no row of data.
    data.value = []
    await nextTick()
    expect(table.text()).toContain('No tasks.')
    expect(table.attributes('aria-rowcount')).toBeUndefined()
    expect(table.find('[aria-rowindex]').exists()).toBe(false)
    expect(warnings()).toEqual([])
  })

  it('reaches a row only while its grid has it', async () => {
    const rowWindow = useGhostDataGridRowWindow({ rowHeight: 40 })
    expect(rowWindow.scrollToRow('task-1')).toBe(false)
    const { data, wrapper } = mountGrid(3, rowWindow)
    await nextTick()
    const { activeElement } = document
    expect(rowWindow.scrollToRow('task-3')).toBe(true)
    expect(rowWindow.scrollToRow('task-3', { align: 'center' })).toBe(true)
    expect(rowWindow.scrollToRow('task-4')).toBe(false)
    expect(document.activeElement).toBe(activeElement)
    data.value = plan(4)
    await nextTick()
    expect(rowWindow.scrollToRow('task-4')).toBe(true)
    wrapper.unmount()
    expect(rowWindow.scrollToRow('task-1')).toBe(false)
  })

  it('focuses a cell of a row that came with the same update', async () => {
    const { data, grid } = mountGrid(
      3,
      useGhostDataGridRowWindow({ rowHeight: 40 }),
    )
    await nextTick()
    data.value = plan(30)
    await nextTick()
    expect(grid.value?.focusCell({ rowId: 'task-30', columnId: 'id' })).toBe(
      true,
    )
    await nextTick()
    expect(document.activeElement?.textContent.trim()).toBe('task-30')
    expect(document.querySelectorAll('td[tabindex="0"]')).toHaveLength(1)
  })

  it('allows any row ID beside the rows that stand for others', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { data, table } = mountGrid(
      3,
      useGhostDataGridRowWindow({ rowHeight: 40 }),
    )
    data.value = ['start', 'space:start', 'end'].map((id) => ({ id, name: id }))
    await nextTick()
    data.value = [...data.value].reverse()
    await nextTick()
    expect(
      table.findAll('[role="rowheader"]').map((cell) => cell.text()),
    ).toEqual(['end', 'space:start', 'start'])
    expect(warn).not.toHaveBeenCalled()
  })

  it('takes over the first rows of the server', async () => {
    const createApp = () =>
      createSSRApp({
        setup() {
          const rowWindow = useGhostDataGridRowWindow({ rowHeight: 40 })
          return () =>
            h(GhostDataGrid<Task>, {
              'aria-label': 'Tasks',
              columns: COLUMNS,
              data: plan(100),
              getRowId: (task: Task) => task.id,
              rowWindow,
            })
        },
      })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const root = document.createElement('div')
    root.innerHTML = await renderToString(createApp())
    const rows = [...root.querySelectorAll('tbody [role="row"]')]
    expect(rows).toHaveLength(20)
    document.body.append(root)
    const app = createApp()
    app.mount(root)
    await nextTick()
    // The same elements, and the others that a page without a layout mounts.
    const taken = [...root.querySelectorAll('tbody [role="row"]')]
    expect(rows.every((row, at) => row === taken[at])).toBe(true)
    expect(taken).toHaveLength(100)
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
    root.remove()
  })

  describe('warnings', () => {
    it('says once that nothing limits the height', async () => {
      const warnings = spyOnWarnings()
      // As tall as all of its rows.
      mockLayout(40, 250 * 40)
      vi.useFakeTimers()
      const { data } = mountGrid(
        250,
        useGhostDataGridRowWindow({ rowHeight: 40 }),
      )
      await nextTick()
      // The stylesheet may still be on its way.
      await vi.advanceTimersByTimeAsync(900)
      expect(warnings()).toEqual([])
      await vi.advanceTimersByTimeAsync(200)
      expect(warnings()).toEqual(['GHOST164'])
      data.value = plan(260)
      await nextTick()
      await vi.advanceTimersByTimeAsync(2000)
      expect(warnings()).toEqual(['GHOST164'])
    })

    it.each([
      [40, 'fixed', []],
      // Half of a border that two rows share.
      [40.5, 'fixed', []],
      [41, 'fixed', ['GHOST165']],
      [41, 'measured', []],
    ] as const)(
      'compares a row of %spx with rowHeight 40: %s',
      async (height, rowHeightMode, expected) => {
        const warnings = spyOnWarnings()
        mockLayout(height, 800)
        vi.useFakeTimers()
        mountGrid(
          3,
          useGhostDataGridRowWindow({ rowHeight: 40, rowHeightMode }),
        )
        await nextTick()
        await vi.advanceTimersByTimeAsync(2000)
        expect(warnings()).toEqual(expected)
      },
    )

    it('checks nothing after the grid is gone', async () => {
      const warnings = spyOnWarnings()
      mockLayout(50, 250 * 50)
      vi.useFakeTimers()
      const { wrapper } = mountGrid(
        250,
        useGhostDataGridRowWindow({ rowHeight: 40 }),
      )
      await nextTick()
      wrapper.unmount()
      await vi.advanceTimersByTimeAsync(2000)
      expect(warnings()).toEqual([])
    })

    it.each(['another one', 'none', 'one for the first time'])(
      'says that it ignores a later change to %s',
      async (change) => {
        const warnings = spyOnWarnings()
        const first = useGhostDataGridRowWindow({ rowHeight: 40 })
        const isLate = change === 'one for the first time'
        const { table, usedWindow } = mountGrid(3, isLate ? undefined : first)
        usedWindow.value =
          change === 'none'
            ? undefined
            : useGhostDataGridRowWindow({ rowHeight: 40 })
        await nextTick()
        expect(warnings()).toEqual(['GHOST166'])
        expect(table.attributes('aria-rowcount')).toBe(isLate ? undefined : '4')
      },
    )
  })
})
