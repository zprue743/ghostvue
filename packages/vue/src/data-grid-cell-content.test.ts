import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref, shallowRef } from 'vue'

import type { DataGridCellContext, DataGridColumnDef } from './ghost-data-grid'
import GhostDataGrid from './GhostDataGrid.vue'

/*
 * When the grid renders the content of its cells: large grids call the hooks
 * of every cell, so a key press must not.
 */

interface Task {
  id: string
  name: string
  estimate: number
}

const TASKS: readonly Task[] = [
  { id: 'design', name: 'Design', estimate: 2 },
  { id: 'build', name: 'Build', estimate: 3 },
]

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

function mountGrid(data: readonly Task[] = TASKS) {
  const unit = ref('days')
  const toDraftText = vi.fn((value: unknown) => String(value))
  const cell = vi.fn(
    ({ row }: DataGridCellContext<Task>) =>
      `${String(row.estimate)} ${unit.value}`,
  )
  const headerCell = vi.fn(({ label }: { label: string }) => label)
  const columns = shallowRef<readonly DataGridColumnDef<Task>[]>([
    { id: 'task', header: 'Task', accessorKey: 'name', toDraftText },
    { id: 'estimate', header: 'Estimate', cell, headerCell },
  ])
  const grid = mount(GhostDataGrid<Task>, {
    attachTo: document.body,
    props: {
      data,
      columns: columns.value,
      getRowId: (task: Task) => task.id,
      'aria-label': 'Tasks',
    },
  })
  wrapper = grid
  const hooks = [toDraftText, cell, headerCell]
  return {
    grid,
    unit,
    columns,
    /** How often each hook ran since the last call. */
    countRuns: () =>
      hooks.map((hook) => {
        const { length } = hook.mock.calls
        hook.mockClear()
        return length
      }),
    readCells: () =>
      grid.findAll('tbody [data-part="cell"]').map((item) => item.text()),
  }
}

describe('data grid cell content', () => {
  it('does not render again when the active cell moves', async () => {
    const { grid, countRuns } = mountGrid()
    expect(countRuns()).toEqual([2, 2, 1])

    const active = () => grid.get('[data-active]')
    for (const key of ['ArrowDown', 'ArrowRight', 'ArrowUp']) {
      await active().trigger('keydown', { key })
    }

    expect(active().attributes('data-column-id')).toBe('estimate')
    expect(active().text()).toBe('2 days')
    expect(countRuns()).toEqual([0, 0, 0])
  })

  it('gets the error and whether the cell is editable as they are now', async () => {
    const locked = ref(false)
    const grid = mount(GhostDataGrid<Task>, {
      props: {
        data: TASKS,
        columns: [
          {
            id: 'estimate',
            header: 'Estimate',
            editable: ({ id }: Task) => id === 'build' && !locked.value,
            cell: ({ editable, error }: DataGridCellContext<Task>) =>
              `${editable ? 'open' : 'locked'}, ${error ?? 'no error'};`,
          },
        ],
        getRowId: (task: Task) => task.id,
        'aria-label': 'Tasks',
      },
    })
    wrapper = grid
    const readContent = () =>
      grid
        .findAll('tbody [data-part="cell"]')
        .map((item) => item.text().split(';')[0])
    expect(readContent()).toEqual(['locked, no error', 'open, no error'])

    await grid.setProps({
      cellErrors: [{ rowId: 'design', columnId: 'estimate', message: 'Late' }],
    })
    expect(readContent()).toEqual(['locked, Late', 'open, no error'])

    locked.value = true
    await nextTick()
    expect(readContent()).toEqual(['locked, Late', 'locked, no error'])
  })

  it('follows its row, its column and the state it reads', async () => {
    const data = ref(TASKS.map((task) => ({ ...task })))
    const { grid, unit, columns, countRuns, readCells } = mountGrid(data.value)
    expect(readCells()).toEqual(['Design', '2 days', 'Build', '3 days'])
    countRuns()

    // A change of one row, in place.
    Object.assign(data.value[1] ?? {}, { name: 'Test', estimate: 5 })
    await nextTick()
    expect(readCells()).toEqual(['Design', '2 days', 'Test', '5 days'])
    expect(countRuns()).toEqual([1, 1, 0])

    unit.value = 'hours'
    await nextTick()
    expect(readCells()).toEqual(['Design', '2 hours', 'Test', '5 hours'])
    expect(countRuns()).toEqual([0, 2, 0])

    await grid.setProps({
      columns: columns.value.map((column) => ({
        ...column,
        header: `${column.header} (new)`,
        cell: ({ rowId }: DataGridCellContext<Task>) => String(rowId),
      })),
    })
    expect(readCells()).toEqual(['design', 'design', 'build', 'build'])
    expect(
      grid.findAll('[data-part="columnheader"]').map((item) => item.text()),
    ).toEqual(['Task (new)', 'Estimate (new)'])

    await grid.setProps({ columns: columns.value, data: [...TASKS].reverse() })
    expect(readCells()).toEqual(['Build', '3 hours', 'Design', '2 hours'])
  })
})
