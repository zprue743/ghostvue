import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'

import type {
  DataGridCellError,
  DataGridColumnDef,
  DataGridEditRequest,
} from './ghost-data-grid'
import { useGhostDataGrid } from './use-ghost-data-grid'

/*
 * Custom markup over `useGhostDataGrid` (docs/components/data-grid-spec.md,
 * "Rejected draft text amendment"): an input that receives
 * `getEditorProps()` opens from an entry's `draftText` under the same rules
 * as `GhostDataGrid`, and the bag never carries a `value` to bind. The cell
 * bag also carries the column hooks ("Column hooks amendment").
 */

interface Task {
  id: string
  name: string
  estimate: number
}

const TASKS: readonly Task[] = Object.freeze([
  Object.freeze({ id: 'design', name: 'Design', estimate: 2 }),
  Object.freeze({ id: 'build', name: 'Build', estimate: 3 }),
])

const COLUMNS: readonly DataGridColumnDef<Task>[] = Object.freeze([
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
  },
])

const MESSAGE = 'Build estimate not saved: enter 1 to 10 days.'

let mounted: VueWrapper | undefined

afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
})

function mountCustomGrid(
  initialErrors: readonly DataGridCellError[],
  editOnType?: Ref<boolean>,
) {
  const cellErrors = ref<readonly DataGridCellError[]>(initialErrors)
  const requests: DataGridEditRequest[] = []
  const bags: Record<string, unknown>[] = []
  const Host = defineComponent({
    setup() {
      const grid = useGhostDataGrid<Task>({
        data: TASKS,
        columns: COLUMNS,
        getRowId: (task) => task.id,
        cellErrors,
        editOnType: () => editOnType?.value,
        onEditRequest: (request) => requests.push(request),
      })
      return () =>
        h('table', { ...grid.getGridProps(), 'aria-label': 'Custom tasks' }, [
          h(
            'tbody',
            grid.rows.value.map((entry) =>
              h(
                'tr',
                { key: String(entry.rowId), ...grid.getRowProps(entry.rowId) },
                grid.columns.value.map((column) => {
                  const cell = { rowId: entry.rowId, columnId: column.id }
                  const editing =
                    grid.editingCell.value?.rowId === entry.rowId &&
                    grid.editingCell.value.columnId === column.id
                  const editorProps = editing ? grid.getEditorProps() : null
                  if (editorProps) bags.push(editorProps)
                  return h(
                    'td',
                    { key: column.id, ...grid.getCellProps(cell) },
                    editorProps
                      ? [h('input', editorProps)]
                      : column.accessorKey
                        ? String(entry.row[column.accessorKey])
                        : '',
                  )
                }),
              ),
            ),
          ),
        ])
    },
  })
  mounted = mount(Host, { attachTo: document.body })
  return { cellErrors, requests, bags }
}

const buildEstimate = () => {
  const cell =
    document.querySelectorAll<HTMLElement>('tbody tr')[1]?.children[1]
  if (!(cell instanceof HTMLElement)) throw new Error('Missing cell')
  return cell
}

const editor = () => {
  const input = document.querySelector<HTMLInputElement>('input')
  if (!input) throw new Error('Missing editor')
  return input
}

async function press(target: HTMLElement, key: string) {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  )
  await nextTick()
  await nextTick()
}

describe('useGhostDataGrid: reopening from draftText', () => {
  it('seeds the getEditorProps() input from draftText, read once, with no value in the bag', async () => {
    const { cellErrors, bags } = mountCustomGrid([
      {
        rowId: 'build',
        columnId: 'estimate',
        message: MESSAGE,
        draftText: '12',
      },
    ])
    buildEstimate().focus()
    await press(buildEstimate(), 'Enter')
    const input = editor()
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe('12')
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2])
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(bags.length).toBeGreaterThan(0)
    expect(bags.every((bag) => !('value' in bag))).toBe(true)

    // A late change to the entry re-renders the cell but keeps the typed text.
    cellErrors.value = [
      {
        rowId: 'build',
        columnId: 'estimate',
        message: MESSAGE,
        draftText: '99',
      },
    ]
    await nextTick()
    await nextTick()
    expect(editor()).toBe(input)
    expect(input.value).toBe('12')
  })

  it('proposes the untouched reopened text, and opens from the value without draftText', async () => {
    const { cellErrors, requests } = mountCustomGrid([
      {
        rowId: 'build',
        columnId: 'estimate',
        message: MESSAGE,
        draftText: '12',
      },
    ])
    buildEstimate().focus()
    await press(buildEstimate(), 'Enter')
    await press(editor(), 'Enter')
    expect(requests).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        draftText: '12',
      },
    ])
    cellErrors.value = [
      { rowId: 'build', columnId: 'estimate', message: MESSAGE },
    ]
    await nextTick()
    await press(buildEstimate(), 'Enter')
    expect(editor().value).toBe('3')
    await press(editor(), 'Enter')
    expect(requests).toHaveLength(1)
  })
})

describe('useGhostDataGrid: editOnType', () => {
  it('follows the option while the grid is mounted', async () => {
    const editOnType = ref(false)
    const { requests } = mountCustomGrid([], editOnType)
    buildEstimate().focus()
    await press(buildEstimate(), '8')
    expect(document.querySelector('input')).toBeNull()

    editOnType.value = true
    await press(buildEstimate(), '8')
    expect(document.activeElement).toBe(editor())
    expect(editor().value).toBe('8')
    await press(editor(), 'Enter')
    expect(requests).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        draftText: '8',
      },
    ])
  })
})

describe('useGhostDataGrid: column hooks', () => {
  it('returns data-column-id and data-align from getCellProps()', () => {
    const bags: Record<string, unknown>[] = []
    mounted = mount(
      defineComponent({
        setup() {
          const grid = useGhostDataGrid<Task>({
            data: TASKS,
            columns: [
              { id: 'task', header: 'Task', rowHeader: true },
              { id: 'estimate', header: 'Estimate', align: 'end' },
            ],
            getRowId: (task) => task.id,
          })
          bags.push(
            grid.getCellProps({ rowId: 'build', columnId: 'task' }),
            grid.getCellProps({ rowId: 'build', columnId: 'estimate' }),
          )
          return () => null
        },
      }),
    )
    expect(
      bags.map((bag) => [bag['data-column-id'], bag['data-align']]),
    ).toEqual([
      ['task', undefined],
      ['estimate', 'end'],
    ])
  })
})
