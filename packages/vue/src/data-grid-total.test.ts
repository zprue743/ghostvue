import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostDataGrid from './GhostDataGrid.vue'
import type {
  DataGridCellError,
  DataGridColumnDef,
  DataGridFooterCellContext,
  GhostDataGridProps,
} from './ghost-data-grid'
import { useGhostDataGrid } from './use-ghost-data-grid'
import { useGhostDataGridRanges } from './use-ghost-data-grid-ranges'
import { useGhostDataGridRowWindow } from './use-ghost-data-grid-row-window'

/*
 * The total row (docs/components/data-grid-spec.md#grid-total-row-amendment).
 * Keys, sticky rows, dragging and the real clipboard are covered by
 * tests/e2e/data-grid-total.spec.ts.
 */

interface Task {
  id: string
  name: string
  days: number
}

const TASKS: readonly Task[] = [
  { id: 'design', name: 'Design', days: 2 },
  { id: 'build', name: 'Build', days: 3 },
  { id: 'test', name: 'Test', days: 1 },
]

const addUp = vi.fn(({ rows }: DataGridFooterCellContext<Task>) =>
  rows.reduce((sum, { row }) => sum + row.days, 0),
)

const COLUMNS: readonly DataGridColumnDef<Task>[] = [
  {
    id: 'task',
    header: 'Task',
    accessorKey: 'name',
    rowHeader: true,
    footerCell: () => 'Total',
  },
  {
    id: 'days',
    header: 'Days',
    accessorKey: 'days',
    align: 'end',
    editable: true,
    footerCell: addUp,
  },
  { id: 'note', header: 'Note' },
]
const WITHOUT = COLUMNS.map((column) => {
  const next = { ...column }
  delete next.footerCell
  return next
})

const getRowId = (task: Task): string => task.id

let mounted: VueWrapper | undefined

afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  addUp.mockClear()
})

function mountGrid(
  initialColumns = COLUMNS,
  props: Partial<GhostDataGridProps<Task>> = {},
) {
  const data = shallowRef(TASKS)
  const columns = shallowRef(initialColumns)
  const cellErrors = shallowRef<readonly DataGridCellError[]>([])
  const columnWidths = shallowRef<Record<string, number>>({ days: 100 })
  mounted = mount(
    defineComponent({
      setup: () => () =>
        h(
          GhostDataGrid<Task>,
          {
            'aria-label': 'Sprint tasks',
            data: data.value,
            columns: columns.value,
            cellErrors: cellErrors.value,
            columnWidths: columnWidths.value,
            getRowId,
            ...props,
          },
          { empty: () => 'No tasks.' },
        ),
    }),
    { attachTo: document.body },
  )
  return { data, columns, cellErrors, columnWidths }
}

const totals = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('tfoot tr > *'),
]
function totalOf(columnId: string): HTMLElement {
  const total = totals().find((cell) => cell.dataset['columnId'] === columnId)
  if (!total) throw new Error(`No total for ${columnId}`)
  return total
}

async function press(key: string): Promise<KeyboardEvent> {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  })
  document.activeElement?.dispatchEvent(event)
  await nextTick()
  return event
}

describe('GhostDataGrid total row', () => {
  it('has a cell for each column, and a row header where it has a name', () => {
    mountGrid()
    expect(document.querySelectorAll('tfoot > [role=row]')).toHaveLength(1)
    expect(
      totals().map(({ tagName, textContent, dataset }) => ({
        tagName,
        textContent,
        part: dataset['part'],
        columnId: dataset['columnId'],
        align: dataset['align'],
      })),
    ).toMatchObject([
      {
        tagName: 'TH',
        textContent: 'Total',
        part: 'footer-cell',
        columnId: 'task',
      },
      {
        tagName: 'TD',
        textContent: '6',
        part: 'footer-cell',
        columnId: 'days',
        align: 'end',
      },
      { tagName: 'TD', textContent: '', columnId: 'note' },
    ])
    expect(totals().map((cell) => cell.getAttribute('role'))).toEqual([
      'rowheader',
      'gridcell',
      'gridcell',
    ])
    expect(totalOf('task').getAttribute('scope')).toBe('row')
    for (const cell of totals()) {
      expect(cell.getAttribute('aria-readonly')).toBe('true')
      expect(cell.getAttribute('tabindex')).toBe('-1')
    }
  })

  it('names no row without a `footerCell` in the row header column', () => {
    mountGrid(
      COLUMNS.map((column, at) => (at ? column : (WITHOUT[0] ?? column))),
    )
    expect(totalOf('task').tagName).toBe('TD')
    expect(totalOf('task').getAttribute('role')).toBe('gridcell')
    expect(totalOf('task').hasAttribute('scope')).toBe(false)
  })

  it('is there only while a column has a `footerCell` and there is a row', async () => {
    const { data, columns } = mountGrid(WITHOUT)
    expect(document.querySelector('tfoot')).toBeNull()
    document
      .querySelector<HTMLElement>('tbody tr:last-child [data-column-id=days]')
      ?.focus()
    const last = document.activeElement
    expect((await press('ArrowDown')).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)

    columns.value = COLUMNS
    await nextTick()
    expect(document.querySelector('tfoot')).not.toBeNull()
    await press('ArrowDown')
    expect(document.activeElement).toBe(totalOf('days'))
    expect(totalOf('days').getAttribute('tabindex')).toBe('0')

    data.value = []
    await nextTick()
    await nextTick()
    expect(document.querySelector('tfoot')).toBeNull()
    expect(document.activeElement).toBe(document.querySelector('table'))
    // The total does not come back as the Tab stop.
    data.value = TASKS
    await nextTick()
    expect(
      [...document.querySelectorAll('[tabindex="0"]')].map(
        (cell) => cell.textContent,
      ),
    ).toEqual(['Design'])
  })

  it('runs `footerCell` for new data, columns and what it reads, and for nothing else', async () => {
    const factor = shallowRef(1)
    const { data, columns, cellErrors, columnWidths } = mountGrid(
      COLUMNS.map((column) =>
        column.id === 'days'
          ? {
              ...column,
              footerCell: (context: DataGridFooterCellContext<Task>) =>
                addUp(context) * factor.value,
            }
          : column,
      ),
    )
    expect(addUp).toHaveBeenCalledTimes(1)
    const [context] = addUp.mock.lastCall ?? []
    expect(context?.column.id).toBe('days')
    expect(context?.rows.map(({ row }) => row)).toEqual(TASKS)

    document.querySelector<HTMLElement>('tbody [data-column-id=days]')?.focus()
    for (const key of ['ArrowDown', 'End', 'Home', 'ArrowDown', 'ArrowDown']) {
      await press(key)
    }
    expect(document.activeElement).toBe(totalOf('task'))
    await press('ArrowUp')
    await press('ArrowRight')
    await press('Enter')
    const editor =
      document.querySelector<HTMLInputElement>('[data-part=editor]')
    if (!editor) throw new Error('No editor')
    editor.value = '40'
    editor.dispatchEvent(new Event('input', { bubbles: true }))
    cellErrors.value = [{ rowId: 'build', columnId: 'days', message: 'No.' }]
    columnWidths.value = { days: 200 }
    await nextTick()
    expect(addUp).toHaveBeenCalledTimes(1)
    expect(totalOf('days').textContent).toBe('6')

    factor.value = 2
    await nextTick()
    expect(totalOf('days').textContent).toBe('12')
    data.value = TASKS.slice(1)
    await nextTick()
    expect(totalOf('days').textContent).toBe('8')
    columns.value = COLUMNS
    await nextTick()
    expect(totalOf('days').textContent).toBe('4')
    expect(addUp).toHaveBeenCalledTimes(4)
  })

  it('stays active while a list in place is emptied and filled again', async () => {
    const data = ref([...TASKS])
    const countId = vi.fn(getRowId)
    mounted = mount(
      () =>
        h(GhostDataGrid<Task>, {
          'aria-label': 'Sprint tasks',
          data: data.value,
          columns: COLUMNS,
          getRowId: countId,
        }),
      { attachTo: document.body },
    )
    totalOf('days').click()
    await nextTick()
    countId.mockClear()
    data.value.splice(0)
    for (const task of TASKS.slice(1)) data.value.push(task)
    // Mapping the rows at each write would take a long list minutes to fill.
    expect(countId).not.toHaveBeenCalled()
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(totalOf('days'))
    expect(totalOf('days').textContent).toBe('4')
  })

  it('moves along the row when the column of the active total goes', async () => {
    const { columns } = mountGrid()
    totalOf('days').click()
    expect(document.activeElement).toBe(totalOf('days'))
    columns.value = COLUMNS.filter(({ id }) => id !== 'days')
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(totalOf('note'))
  })

  it('is copied as shown and never changed', async () => {
    const setup = () => {
      const onEditRequest = vi.fn()
      const onReject = vi.fn()
      let ranges!: ReturnType<typeof useGhostDataGridRanges>
      mounted = mount(
        defineComponent({
          setup() {
            ranges = useGhostDataGridRanges({ onEditRequest, onReject })
            return () =>
              h(GhostDataGrid<Task>, {
                'aria-label': 'Sprint tasks',
                data: TASKS,
                columns: COLUMNS,
                getRowId,
                ranges,
              })
          },
        }),
        { attachTo: document.body },
      )
      return { ranges, onEditRequest, onReject }
    }
    const { ranges, onEditRequest, onReject } = setup()
    const fire = (type: 'copy' | 'cut' | 'paste', text = '') => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      const setData = vi.fn()
      Object.assign(event, { clipboardData: { getData: () => text, setData } })
      document.activeElement?.dispatchEvent(event)
      return { setData, isHandled: event.defaultPrevented }
    }

    totalOf('days').click()
    await nextTick()
    expect(ranges.getText()).toBe('6')
    expect(fire('copy').setData).toHaveBeenCalledWith('text/plain', '6')
    expect(onReject).not.toHaveBeenCalled()
    expect(fire('cut').setData).toHaveBeenCalledWith('text/plain', '6')
    expect(fire('paste', '9').isHandled).toBe(true)
    expect(ranges.pasteText('9')).toBe(false)
    expect(onReject).toHaveBeenCalledTimes(3)
    // No text is no paste, as in a cell.
    expect(ranges.pasteText('')).toBe(false)
    expect(onReject).toHaveBeenCalledTimes(3)

    totalOf('note').click()
    await nextTick()
    expect(ranges.getText()).toBe('')
    expect(fire('copy')).toEqual({
      setData: expect.any(Function) as unknown,
      isHandled: false,
    })
    // A range that the app selects takes the place of the total.
    expect(
      ranges.selectRange(
        { rowId: 'design', columnId: 'days' },
        { rowId: 'build', columnId: 'days' },
      ),
    ).toBe(true)
    expect(ranges.getText()).toBe('2\n3')
    expect(onEditRequest).not.toHaveBeenCalled()
  })

  it.each(['every row', 'a row window'])(
    'hydrates the same total with %s',
    async (kind) => {
      const App = defineComponent({
        setup() {
          const rowWindow =
            kind === 'every row'
              ? undefined
              : useGhostDataGridRowWindow({
                  rowHeight: 40,
                  initialRowCount: 2,
                })
          return () =>
            h(GhostDataGrid<Task>, {
              'aria-label': 'Sprint tasks',
              data: TASKS,
              columns: [
                ...COLUMNS,
                { id: 'none', header: 'None', footerCell: () => '' },
                { id: 'zero', header: 'Zero', footerCell: () => 0 },
              ],
              getRowId,
              rowWindow,
              pinnedColumns: { task: 'start' },
            })
        },
      })
      const html = await renderToString(createSSRApp(App))
      const [foot = ''] = /<tfoot.*<\/tfoot>/s.exec(html) ?? []
      expect(foot).toContain('Total')
      expect(foot).toContain('6')
      expect(foot).not.toContain('style=""')
      expect(foot.includes('position:sticky;inset-block-end:0')).toBe(
        kind !== 'every row',
      )
      expect(/aria-rowindex="(\d+)"/.exec(foot)?.[1]).toBe(
        kind === 'every row' ? undefined : '5',
      )

      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const error = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined)
      const host = document.createElement('div')
      host.innerHTML = html
      expect(
        host.querySelector('tfoot [data-column-id=zero]')?.textContent,
      ).toBe('0')
      document.body.append(host)
      const app = createSSRApp(App)
      app.mount(host)
      await nextTick()
      expect(warn).not.toHaveBeenCalled()
      expect(error).not.toHaveBeenCalled()
      app.unmount()
    },
  )

  it('works in custom markup with `getFooterCellProps`', async () => {
    mounted = mount(
      defineComponent({
        setup() {
          const grid = useGhostDataGrid<Task>({
            data: TASKS,
            columns: COLUMNS,
            getRowId,
          })
          return () =>
            h('table', { ...grid.getGridProps(), 'aria-label': 'Tasks' }, [
              h(
                'tbody',
                grid.rows.value.map(({ rowId }) =>
                  h('tr', { key: rowId, ...grid.getRowProps(rowId) }, [
                    grid.columns.value.map(({ id }) =>
                      h('td', {
                        key: id,
                        ...grid.getCellProps({ rowId, columnId: id }),
                      }),
                    ),
                  ]),
                ),
              ),
              h('tfoot', [
                h(
                  'tr',
                  { role: 'row' },
                  grid.columns.value.map((column) =>
                    h(
                      'td',
                      { key: column.id, ...grid.getFooterCellProps(column.id) },
                      [column.footerCell?.({ column, rows: grid.rows.value })],
                    ),
                  ),
                ),
              ]),
            ])
        },
      }),
      { attachTo: document.body },
    )
    document
      .querySelector<HTMLElement>('tbody tr:last-child [data-column-id=days]')
      ?.focus()
    await press('ArrowDown')
    expect(document.activeElement).toBe(totalOf('days'))
    await press('ArrowRight')
    expect(document.activeElement).toBe(totalOf('note'))
  })
})
