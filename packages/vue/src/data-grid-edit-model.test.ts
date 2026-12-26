/** @vitest-environment node */

import { describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, reactive, ref, shallowRef } from 'vue'

import {
  useDataGridEditModel,
  type DataGridCellError,
  type DataGridColumnDef,
  type DataGridEditModelOptions,
  type DataGridEditRequest,
} from './data-grid-edit-model'

interface Task {
  id: string
  name: string
  estimate: number
  locked?: boolean
}

const design: Task = { id: 'design', name: 'Design', estimate: 2 }
const build: Task = { id: 'build', name: 'Build', estimate: 3 }
const test: Task = { id: 'test', name: 'Test', estimate: 5 }

const taskColumns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: (row) => row.locked !== true,
  },
]

const buildEstimate = { rowId: 'build', columnId: 'estimate' } as const

function byEstimate(rows: readonly Task[]): Task[] {
  return [...rows].sort((a, b) => a.estimate - b.estimate)
}

function createGrid(
  initial: readonly Task[] = [design, build, test],
  extra: Partial<DataGridEditModelOptions<Task>> = {},
) {
  const data = shallowRef<readonly Task[]>(initial)
  const columns = shallowRef<readonly DataGridColumnDef<Task>[]>(taskColumns)
  const cellErrors = ref<DataGridCellError[]>([])
  const requests: DataGridEditRequest[] = []
  const scope = effectScope()
  const model = scope.run(() =>
    useDataGridEditModel<Task>({
      data,
      columns,
      getRowId: (row) => row.id,
      cellErrors,
      onEditRequest: (request) => requests.push(request),
      ...extra,
    }),
  )
  if (!model) throw new Error('effect scope did not run')
  return { model, data, columns, cellErrors, requests, scope }
}

describe('useDataGridEditModel: identity and values', () => {
  it('wraps consumer rows by reference with ID and source index', () => {
    const { model } = createGrid()
    expect(model.rows.value.map((entry) => entry.rowId)).toEqual([
      'design',
      'build',
      'test',
    ])
    expect(model.rows.value[1]?.row).toBe(build)
    expect(model.rows.value[1]?.rowIndex).toBe(1)
  })

  it('starts with the first body cell active and nothing editing', () => {
    const { model } = createGrid()
    expect(model.activeCell.value).toEqual({
      rowId: 'design',
      columnId: 'task',
    })
    expect(model.editingCell.value).toBeNull()
  })

  it('reads values with DataTable accessor precedence and the source index', () => {
    const accessorFn = vi.fn(
      (row: Task, index: number) => `${row.name}#${String(index)}`,
    )
    const { model } = createGrid([design, build], {
      columns: [
        // accessorFn wins over accessorKey, as in DataTable.
        { id: 'label', header: 'Label', accessorKey: 'name', accessorFn },
        { id: 'none', header: 'None' },
      ],
    })
    expect(model.getValue({ rowId: 'build', columnId: 'label' })).toBe(
      'Build#1',
    )
    expect(accessorFn).toHaveBeenCalledWith(build, 1)
    expect(model.getValue({ rowId: 'build', columnId: 'none' })).toBeUndefined()
    expect(model.getValue({ rowId: 'gone', columnId: 'label' })).toBeUndefined()
  })

  it('keeps typed row IDs distinct (1 and "1" are different rows)', () => {
    interface Item {
      key: number | string
      label: string
    }
    const scope = effectScope()
    const model = scope.run(() =>
      useDataGridEditModel<Item>({
        data: [
          { key: 1, label: 'number' },
          { key: '1', label: 'string' },
        ],
        columns: [
          {
            id: 'label',
            header: 'Label',
            accessorKey: 'label',
            editable: true,
          },
        ],
        getRowId: (row) => row.key,
      }),
    )
    if (!model) throw new Error('effect scope did not run')
    expect(model.getValue({ rowId: 1, columnId: 'label' })).toBe('number')
    expect(model.getValue({ rowId: '1', columnId: 'label' })).toBe('string')

    expect(model.openEditor({ rowId: '1', columnId: 'label' })).toBe(true)
    expect(model.editingCell.value).toEqual({ rowId: '1', columnId: 'label' })
    expect(model.setActiveCell({ rowId: 1, columnId: 'label' })).toBe(true)
    expect(model.editingCell.value).toBeNull()
    expect(model.activeCell.value).toEqual({ rowId: 1, columnId: 'label' })
    scope.stop()
  })

  it('uses the first occurrence of a duplicate ID for identity', () => {
    const duplicate: Task = { id: 'build', name: 'Build copy', estimate: 9 }
    const { model } = createGrid([design, build, duplicate])
    expect(model.getValue({ rowId: 'build', columnId: 'task' })).toBe('Build')
  })

  it('evaluates per-row editability and treats missing cells as read-only', () => {
    const locked: Task = { ...build, locked: true }
    const { model } = createGrid([design, locked])
    expect(model.isEditable({ rowId: 'design', columnId: 'estimate' })).toBe(
      true,
    )
    expect(model.isEditable(buildEstimate)).toBe(false)
    expect(model.isEditable({ rowId: 'design', columnId: 'task' })).toBe(false)
    expect(model.isEditable({ rowId: 'gone', columnId: 'estimate' })).toBe(
      false,
    )
    expect(model.openEditor(buildEstimate)).toBe(false)
    expect(model.editingCell.value).toBeNull()
  })

  it('works with frozen records and columns and never mutates them', () => {
    const rows = Object.freeze([
      Object.freeze({ ...design }),
      Object.freeze({ ...build }),
    ])
    const columns = Object.freeze(
      taskColumns.map((c) => Object.freeze({ ...c })),
    )
    const requests: DataGridEditRequest[] = []
    const scope = effectScope()
    const model = scope.run(() =>
      useDataGridEditModel<Task>({
        data: rows,
        columns,
        getRowId: (row) => row.id,
        onEditRequest: (request) => requests.push(request),
      }),
    )
    if (!model) throw new Error('effect scope did not run')
    expect(model.openEditor(buildEstimate)).toBe(true)
    model.setDraftText('8')
    model.submitEdit()
    expect(requests).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        draftText: '8',
      },
    ])
    expect(rows[1]).toEqual(build)
    scope.stop()
  })
})

describe('useDataGridEditModel: proposals', () => {
  it('emits exactly one proposal for a changed submission', () => {
    const { model, requests } = createGrid()
    expect(model.openEditor(buildEstimate)).toBe(true)
    expect(model.activeCell.value).toEqual(buildEstimate)
    expect(model.draftText.value).toBe('3')
    model.setDraftText(' 8 ')
    const request = model.submitEdit()
    expect(requests).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        // Exactly as typed: the grid never trims.
        draftText: ' 8 ',
      },
    ])
    expect(request).toBe(requests[0])
    expect(Object.isFrozen(request)).toBe(true)
    expect(model.editingCell.value).toBeNull()
    expect(model.activeCell.value).toEqual(buildEstimate)
    // A second submit after closing emits nothing.
    expect(model.submitEdit()).toBeNull()
    expect(requests).toHaveLength(1)
  })

  it('emits nothing for an unchanged or canceled edit', () => {
    const { model, requests } = createGrid()
    model.openEditor(buildEstimate)
    expect(model.submitEdit()).toBeNull()

    model.openEditor(buildEstimate)
    model.setDraftText('4')
    model.setDraftText('3')
    expect(model.submitEdit()).toBeNull()

    model.openEditor(buildEstimate)
    model.setDraftText('8')
    model.cancelEdit()
    expect(model.editingCell.value).toBeNull()
    expect(model.draftText.value).toBe('')
    expect(requests).toEqual([])
  })

  it('compares against toDraftText of the opening value', () => {
    const { model, requests } = createGrid([build], {
      columns: [
        {
          id: 'estimate',
          header: 'Estimate',
          accessorKey: 'estimate',
          editable: true,
          toDraftText: (value) => `${String(value)} d`,
        },
      ],
    })
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('3 d')
    expect(model.submitEdit()).toBeNull()
    model.openEditor(buildEstimate)
    model.setDraftText('3')
    model.submitEdit()
    expect(requests.map((r) => r.draftText)).toEqual(['3'])
  })

  it('opens null and undefined values with an empty draft', () => {
    const { model } = createGrid([build], {
      columns: [
        {
          id: 'missing',
          header: 'Missing',
          accessorFn: () => null,
          editable: true,
        },
      ],
    })
    model.openEditor({ rowId: 'build', columnId: 'missing' })
    expect(model.draftText.value).toBe('')
  })

  it('closes the editor before the handler runs (E3)', () => {
    let editingDuringHandler: unknown = 'not called'
    const grid = createGrid(undefined, {
      onEditRequest: () => {
        editingDuringHandler = grid.model.editingCell.value
      },
    })
    grid.model.openEditor(buildEstimate)
    grid.model.setDraftText('8')
    grid.model.submitEdit()
    expect(editingDuringHandler).toBeNull()
  })

  it('ignores setDraftText in navigation mode', () => {
    const { model } = createGrid()
    model.setDraftText('8')
    expect(model.draftText.value).toBe('')
  })

  it('keeps the draft when the edited cell is reopened, discards it on another cell', () => {
    const { model } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    expect(model.openEditor()).toBe(true)
    expect(model.draftText.value).toBe('8')

    model.openEditor({ rowId: 'test', columnId: 'estimate' })
    expect(model.draftText.value).toBe('5')
    expect(model.editingCell.value).toEqual({
      rowId: 'test',
      columnId: 'estimate',
    })
  })

  it('setActiveCell discards an open draft without emitting and rejects missing cells', () => {
    const { model, requests } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    expect(model.setActiveCell({ rowId: 'gone', columnId: 'task' })).toBe(false)
    expect(model.editingCell.value).toEqual(buildEstimate)
    expect(model.setActiveCell({ rowId: 'test', columnId: 'task' })).toBe(true)
    expect(model.editingCell.value).toBeNull()
    expect(model.activeCell.value).toEqual({ rowId: 'test', columnId: 'task' })
    expect(requests).toEqual([])
  })

  it('copies caller keys so later mutation of the argument cannot move the cell', () => {
    const { model } = createGrid()
    const key = { rowId: 'build', columnId: 'estimate' }
    model.openEditor(key)
    key.rowId = 'test'
    expect(model.activeCell.value).toEqual(buildEstimate)
    expect(model.editingCell.value).toEqual(buildEstimate)
  })
})

describe('useDataGridEditModel: reorder, insertion and fresh rows', () => {
  it('follows the accepted cell through a re-sort by the handler', async () => {
    const grid = createGrid(undefined, {
      onEditRequest: (request) => {
        grid.data.value = byEstimate(
          grid.data.value.map((t) =>
            t.id === request.rowId
              ? { ...t, estimate: Number(request.draftText) }
              : t,
          ),
        )
      },
    })
    grid.model.openEditor(buildEstimate)
    grid.model.setDraftText('8')
    grid.model.submitEdit()
    await nextTick()
    expect(grid.model.rows.value.map((r) => r.rowId)).toEqual([
      'design',
      'test',
      'build',
    ])
    expect(grid.model.activeCell.value).toEqual(buildEstimate)
    expect(grid.model.getValue(buildEstimate)).toBe(8)
    // Reopening starts from the accepted value.
    grid.model.openEditor()
    expect(grid.model.draftText.value).toBe('8')
  })

  it('preserves a draft across insertion, reorder and a fresh row object', async () => {
    const { model, data, columns, requests } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')

    data.value = [{ id: 'plan', name: 'Plan', estimate: 1 }, ...data.value]
    await nextTick()
    data.value = [...data.value].reverse()
    await nextTick()
    // Same ID and the same source value in a brand-new object.
    data.value = data.value.map((t) => (t.id === 'build' ? { ...t } : t))
    await nextTick()
    columns.value = [...columns.value].reverse()
    await nextTick()

    expect(model.editingCell.value).toEqual(buildEstimate)
    expect(model.draftText.value).toBe('8')
    expect(model.submitEdit()?.draftText).toBe('8')
    expect(requests).toHaveLength(1)
  })

  it('keeps the draft when another cell in the row changes', async () => {
    const { model, data } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    data.value = data.value.map((t) =>
      t.id === 'build' ? { ...t, name: 'Build v2' } : t,
    )
    await nextTick()
    expect(model.draftText.value).toBe('8')
  })

  it('keeps the draft through an in-place reverse and sort of reactive rows', async () => {
    const rows = reactive<Task[]>([{ ...design }, { ...build }, { ...test }])
    const scope = effectScope()
    const model = scope.run(() =>
      useDataGridEditModel<Task>({
        data: rows,
        columns: taskColumns,
        getRowId: (row) => row.id,
      }),
    )
    if (!model) throw new Error('effect scope did not run')
    // Design moves from first to last: index writes briefly drop it.
    const designEstimate = { rowId: 'design', columnId: 'estimate' }
    model.openEditor(designEstimate)
    model.setDraftText('8')
    rows.reverse()
    await nextTick()
    expect(model.editingCell.value).toEqual(designEstimate)
    expect(model.draftText.value).toBe('8')
    rows.sort((a, b) => a.name.localeCompare(b.name))
    await nextTick()
    expect(model.rows.value.map((r) => r.rowId)).toEqual([
      'build',
      'design',
      'test',
    ])
    expect(model.activeCell.value).toEqual(designEstimate)
    expect(model.submitEdit()?.draftText).toBe('8')
    scope.stop()
  })

  it('keeps the draft through an in-place reverse of reactive columns', async () => {
    const columns = reactive<DataGridColumnDef<Task>[]>([...taskColumns])
    const scope = effectScope()
    const model = scope.run(() =>
      useDataGridEditModel<Task>({
        data: [design, build, test],
        columns,
        getRowId: (row) => row.id,
      }),
    )
    if (!model) throw new Error('effect scope did not run')
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    columns.reverse()
    await nextTick()
    expect(model.columns.value.map((c) => c.id)).toEqual(['estimate', 'task'])
    expect(model.editingCell.value).toEqual(buildEstimate)
    expect(model.draftText.value).toBe('8')
    scope.stop()
  })

  it('observes in-place insertion into a reactive array', async () => {
    const rows = reactive<Task[]>([{ ...design }, { ...build }])
    const scope = effectScope()
    const model = scope.run(() =>
      useDataGridEditModel<Task>({
        data: rows,
        columns: taskColumns,
        getRowId: (row) => row.id,
      }),
    )
    if (!model) throw new Error('effect scope did not run')
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    rows.unshift({ id: 'plan', name: 'Plan', estimate: 1 })
    await nextTick()
    expect(model.rows.value).toHaveLength(3)
    expect(model.draftText.value).toBe('8')
    scope.stop()
  })
})

describe('useDataGridEditModel: stale input', () => {
  it('cancels the draft without emitting when the edited row is removed', async () => {
    const { model, data, requests } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    data.value = data.value.filter((t) => t.id !== 'build')
    await nextTick()
    expect(model.editingCell.value).toBeNull()
    expect(model.draftText.value).toBe('')
    expect(model.submitEdit()).toBeNull()
    expect(requests).toEqual([])
    // Next surviving row in the pre-update order, same column.
    expect(model.activeCell.value).toEqual({
      rowId: 'test',
      columnId: 'estimate',
    })
  })

  it('never emits a draft whose row was removed earlier in the same tick', () => {
    const { model, data, requests } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    data.value = data.value.filter((t) => t.id !== 'build')
    // No flush yet: the submit itself reconciles first.
    expect(model.submitEdit()).toBeNull()
    expect(requests).toEqual([])
    expect(model.activeCell.value).toEqual({
      rowId: 'test',
      columnId: 'estimate',
    })
  })

  it('never emits a draft whose value changed earlier in the same tick', () => {
    const { model, data, requests } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    data.value = data.value.map((t) =>
      t.id === 'build' ? { ...t, estimate: 4 } : t,
    )
    expect(model.submitEdit()).toBeNull()
    expect(requests).toEqual([])
  })

  it('cancels the draft when the edited column is removed', async () => {
    const { model, columns, requests } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    columns.value = columns.value.filter((c) => c.id !== 'estimate')
    await nextTick()
    expect(model.editingCell.value).toBeNull()
    // No next column, so the previous one in reading order.
    expect(model.activeCell.value).toEqual({ rowId: 'build', columnId: 'task' })
    expect(requests).toEqual([])
  })

  it('cancels the draft when the source value is replaced', async () => {
    const { model, data, requests } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    data.value = data.value.map((t) =>
      t.id === 'build' ? { ...t, estimate: 4 } : t,
    )
    await nextTick()
    expect(model.editingCell.value).toBeNull()
    expect(model.activeCell.value).toEqual(buildEstimate)
    expect(model.submitEdit()).toBeNull()
    expect(requests).toEqual([])
  })

  it('cancels the draft when a reactive row value changes in place', async () => {
    const rows = reactive<Task[]>([{ ...design }, { ...build }])
    const scope = effectScope()
    const model = scope.run(() =>
      useDataGridEditModel<Task>({
        data: rows,
        columns: taskColumns,
        getRowId: (row) => row.id,
      }),
    )
    if (!model) throw new Error('effect scope did not run')
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    const target = rows[1]
    if (!target) throw new Error('missing row')
    target.estimate = 6
    await nextTick()
    expect(model.editingCell.value).toBeNull()
    scope.stop()
  })

  it('cancels the draft when the cell becomes read-only', async () => {
    const { model, data } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    data.value = data.value.map((t) =>
      t.id === 'build' ? { ...t, locked: true } : t,
    )
    await nextTick()
    expect(model.editingCell.value).toBeNull()
    expect(model.activeCell.value).toEqual(buildEstimate)
  })

  it('treats fields read by toDraftText as part of the baseline', async () => {
    const { model, data } = createGrid(undefined, {
      columns: [
        {
          id: 'estimate',
          header: 'Estimate',
          accessorKey: 'estimate',
          editable: true,
          toDraftText: (value, row) => `${row.name}: ${String(value)}`,
        },
      ],
    })
    model.openEditor(buildEstimate)
    data.value = data.value.map((t) =>
      t.id === 'build' ? { ...t, name: 'Build v2' } : t,
    )
    await nextTick()
    expect(model.editingCell.value).toBeNull()
  })
})

describe('useDataGridEditModel: active-cell recovery', () => {
  it('prefers the next surviving row, then the previous one', async () => {
    const { model, data } = createGrid()
    model.setActiveCell({ rowId: 'build', columnId: 'task' })
    data.value = [design, test]
    await nextTick()
    expect(model.activeCell.value).toEqual({ rowId: 'test', columnId: 'task' })
    data.value = [design]
    await nextTick()
    expect(model.activeCell.value).toEqual({
      rowId: 'design',
      columnId: 'task',
    })
  })

  it('recovers the row and the column independently when both are removed in one tick', async () => {
    const { model, data, columns } = createGrid()
    model.setActiveCell(buildEstimate)
    const owner: DataGridColumnDef<Task> = { id: 'owner', header: 'Owner' }
    columns.value = [taskColumns[0], owner, taskColumns[1]].filter(
      (c): c is DataGridColumnDef<Task> => c !== undefined,
    )
    await nextTick()
    model.setActiveCell({ rowId: 'build', columnId: 'owner' })
    // The same tick removes both the active row and the active column.
    data.value = [design, test]
    columns.value = columns.value.filter((c) => c.id !== 'owner')
    await nextTick()
    expect(model.activeCell.value).toEqual({
      rowId: 'test',
      columnId: 'estimate',
    })
  })

  it('takes the first new row when every old row was replaced', async () => {
    const { model, data } = createGrid()
    model.setActiveCell({ rowId: 'test', columnId: 'estimate' })
    data.value = [
      { id: 'x', name: 'X', estimate: 1 },
      { id: 'y', name: 'Y', estimate: 2 },
    ]
    await nextTick()
    expect(model.activeCell.value).toEqual({ rowId: 'x', columnId: 'estimate' })
  })

  it('becomes the empty grid and returns to the first cell when populated', async () => {
    const { model, data } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    data.value = []
    await nextTick()
    expect(model.activeCell.value).toBeNull()
    expect(model.editingCell.value).toBeNull()
    expect(model.openEditor()).toBe(false)

    data.value = [test, build]
    await nextTick()
    expect(model.activeCell.value).toEqual({ rowId: 'test', columnId: 'task' })
  })

  it('starts empty with no rows', () => {
    const { model } = createGrid([])
    expect(model.activeCell.value).toBeNull()
  })
})

describe('useDataGridEditModel: application feedback', () => {
  it('leaves an ignored proposal with the old value and reopens from it', () => {
    const { model, requests } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    model.submitEdit()
    expect(requests).toHaveLength(1)
    expect(model.getValue(buildEstimate)).toBe(3)
    model.openEditor()
    // E6: the rejected or ignored draft is not restored.
    expect(model.draftText.value).toBe('3')
  })

  it('applies feedback that arrives after focus has moved to another cell', async () => {
    const { model, data, cellErrors, requests } = createGrid()
    model.openEditor(buildEstimate)
    model.setDraftText('8')
    model.submitEdit()

    // The user moved on and is editing Test's estimate when Build's save lands.
    const testEstimate = { rowId: 'test', columnId: 'estimate' }
    model.openEditor(testEstimate)
    model.setDraftText('7')
    const accepted = requests[0]
    if (!accepted) throw new Error('missing request')
    data.value = byEstimate(
      data.value.map((t) =>
        t.id === accepted.rowId
          ? { ...t, estimate: Number(accepted.draftText) }
          : t,
      ),
    )
    await nextTick()
    expect(model.editingCell.value).toEqual(testEstimate)
    expect(model.draftText.value).toBe('7')
    expect(model.getValue(buildEstimate)).toBe(8)

    // A later rejection of the Test edit only adds an error; the draft stays.
    cellErrors.value = [
      { ...testEstimate, message: 'Test estimate not saved.' },
    ]
    await nextTick()
    expect(model.getCellError(testEstimate)).toBe('Test estimate not saved.')
    expect(model.draftText.value).toBe('7')
    expect(model.getCellError(buildEstimate)).toBeUndefined()
  })

  it('ignores errors for cells that no longer exist', async () => {
    const { model, data, cellErrors } = createGrid()
    cellErrors.value = [
      { ...buildEstimate, message: 'Build estimate not saved.' },
    ]
    await nextTick()
    expect(model.getCellError(buildEstimate)).toBe('Build estimate not saved.')
    data.value = [design, test]
    await nextTick()
    expect(model.getCellError(buildEstimate)).toBeUndefined()
  })

  it('does not react after its effect scope stops', async () => {
    const { model, data, scope } = createGrid()
    model.openEditor(buildEstimate)
    scope.stop()
    data.value = []
    await nextTick()
    expect(model.editingCell.value).toEqual(buildEstimate)
  })
})

describe('useDataGridEditModel: reopening from draftText', () => {
  const rejected = (draftText?: string): DataGridCellError =>
    draftText === undefined
      ? { ...buildEstimate, message: 'Build estimate not saved.' }
      : { ...buildEstimate, message: 'Build estimate not saved.', draftText }

  it('opens with exactly the entry draftText, including empty and spaced text', () => {
    const { model, cellErrors } = createGrid()
    for (const text of ['12', '', '  12 ']) {
      cellErrors.value = [rejected(text)]
      model.openEditor(buildEstimate)
      expect(model.draftText.value).toBe(text)
      model.cancelEdit()
    }
  })

  it('opens from toDraftText without draftText, and uses it verbatim with one', () => {
    const { model, cellErrors } = createGrid([build], {
      columns: [
        {
          id: 'estimate',
          header: 'Estimate',
          accessorKey: 'estimate',
          editable: true,
          toDraftText: (value) => `${String(value)} d`,
        },
      ],
    })
    cellErrors.value = [rejected()]
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('3 d')
    model.cancelEdit()
    cellErrors.value = [{ ...rejected(), draftText: undefined }]
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('3 d')
    model.cancelEdit()
    cellErrors.value = [rejected('12')]
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('12')
  })

  it('uses the first matching entry', () => {
    const { model, cellErrors } = createGrid()
    cellErrors.value = [
      {
        rowId: 'test',
        columnId: 'estimate',
        message: 'Other.',
        draftText: 'x',
      },
      rejected(),
      rejected('12'),
    ]
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('3')
    model.cancelEdit()
    cellErrors.value = [rejected('12'), rejected('99')]
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('12')
  })

  it('proposes an untouched reopened draft once, with the stored previousValue', () => {
    const { model, cellErrors, requests } = createGrid()
    cellErrors.value = [rejected('12')]
    model.openEditor(buildEstimate)
    const request = model.submitEdit()
    expect(requests).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        draftText: '12',
      },
    ])
    expect(request).toBe(requests[0])
    expect(model.submitEdit()).toBeNull()
  })

  it('proposes a draft edited back to the stored text only in a draftText session', () => {
    const { model, cellErrors, requests } = createGrid()
    cellErrors.value = [rejected('12')]
    model.openEditor(buildEstimate)
    model.setDraftText('3')
    model.submitEdit()
    expect(requests).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        draftText: '3',
      },
    ])
    // The same edit in a session without draftText proposes nothing (E4).
    cellErrors.value = [rejected()]
    model.openEditor(buildEstimate)
    model.setDraftText('4')
    model.setDraftText('3')
    expect(model.submitEdit()).toBeNull()
    expect(requests).toHaveLength(1)
  })

  it('treats draftText equal to the stored text like any other opening', () => {
    const { model, cellErrors, requests } = createGrid()
    cellErrors.value = [rejected('3')]
    model.openEditor(buildEstimate)
    expect(model.submitEdit()).toBeNull()
    expect(requests).toEqual([])
  })

  it('an external value change discards a draft opened from draftText', async () => {
    const { model, data, cellErrors, requests } = createGrid()
    cellErrors.value = [rejected('12')]
    model.openEditor(buildEstimate)
    data.value = [design, { ...build, estimate: 4 }, test]
    await nextTick()
    expect(model.editingCell.value).toBeNull()
    expect(model.submitEdit()).toBeNull()
    expect(requests).toEqual([])
  })

  it('a fresh row object with the same value keeps a draft opened from draftText', async () => {
    const { model, data, cellErrors } = createGrid()
    cellErrors.value = [rejected('12')]
    model.openEditor(buildEstimate)
    data.value = [design, { ...build }, test]
    await nextTick()
    expect(model.draftText.value).toBe('12')
  })

  it('reads the entry once: changing or removing it leaves the open draft alone', async () => {
    const { model, cellErrors, requests } = createGrid()
    cellErrors.value = [rejected('12')]
    model.openEditor(buildEstimate)
    model.setDraftText('1')
    cellErrors.value = [rejected('99')]
    await nextTick()
    expect(model.draftText.value).toBe('1')
    cellErrors.value = []
    await nextTick()
    expect(model.draftText.value).toBe('1')
    expect(model.editingCell.value).toEqual(buildEstimate)
    // The session keeps the text it opened with, so the stored text still
    // counts as changed after the entry is gone.
    model.setDraftText('3')
    expect(model.submitEdit()?.draftText).toBe('3')
    expect(requests).toHaveLength(1)
  })

  it('an entry added while editing does not change the draft or the session', async () => {
    const { model, cellErrors } = createGrid()
    model.openEditor(buildEstimate)
    cellErrors.value = [rejected('12')]
    await nextTick()
    expect(model.draftText.value).toBe('3')
    // Reopening the cell already being edited keeps its draft.
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('3')
    expect(model.submitEdit()).toBeNull()
  })

  it('reopens from draftText again after a discard, and from the value after removal', () => {
    const { model, cellErrors } = createGrid()
    cellErrors.value = [rejected('12')]
    model.openEditor(buildEstimate)
    model.setDraftText('15')
    model.cancelEdit()
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('12')
    model.cancelEdit()
    cellErrors.value = [rejected()]
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('3')
    model.cancelEdit()
    cellErrors.value = []
    model.openEditor(buildEstimate)
    expect(model.draftText.value).toBe('3')
  })

  it('read-only and missing cells ignore draftText', () => {
    const locked: Task = { ...build, locked: true }
    const { model, cellErrors } = createGrid([design, locked])
    cellErrors.value = [
      rejected('12'),
      { rowId: 'gone', columnId: 'estimate', message: 'Gone.', draftText: '1' },
    ]
    expect(model.getCellError(buildEstimate)).toBe('Build estimate not saved.')
    expect(model.openEditor(buildEstimate)).toBe(false)
    expect(model.openEditor({ rowId: 'gone', columnId: 'estimate' })).toBe(
      false,
    )
    expect(model.editingCell.value).toBeNull()
    expect(model.draftText.value).toBe('')
  })
})
