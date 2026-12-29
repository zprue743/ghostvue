import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  type VNodeChild,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostDataGrid from './GhostDataGrid.vue'
import type {
  DataGridColumnDef,
  DataGridHeaderCellContext,
  GhostDataGridExposed,
} from './ghost-data-grid'
import { useGhostDataGrid } from './use-ghost-data-grid'

/*
 * Header controls (docs/components/data-grid-spec.md#grid-header-controls).
 * Real Tab order, native key activation, popovers and the order of mixed
 * values are covered by tests/e2e/data-grid-headers.spec.ts.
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

type HeaderContext = DataGridHeaderCellContext<Task>

const control = (
  { column, controlTabindex }: HeaderContext,
  name: string,
  props: Record<string, unknown> = {},
) =>
  h(
    'button',
    {
      type: 'button',
      id: `${name}-${column.id}`,
      tabindex: controlTabindex,
      ...props,
    },
    name,
  )

const TASK_COLUMN: DataGridColumnDef<Task> = {
  id: 'task',
  header: 'Task',
  accessorKey: 'name',
  rowHeader: true,
  editable: true,
}

const DAYS_COLUMN: DataGridColumnDef<Task> = {
  id: 'days',
  header: 'Days',
  accessorKey: 'days',
  headerCell: (context) => [control(context, 'sort'), control(context, 'find')],
}

const NOTE_COLUMN: DataGridColumnDef<Task> = { id: 'note', header: 'Note' }

let mounted: VueWrapper | undefined

afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountGrid(
  initialColumns: readonly DataGridColumnDef<Task>[] = [
    TASK_COLUMN,
    DAYS_COLUMN,
    NOTE_COLUMN,
  ],
  attrs: Record<string, unknown> = {},
) {
  const data = shallowRef(TASKS)
  const columns = shallowRef(initialColumns)
  const grid = ref<GhostDataGridExposed | null>(null)
  const requests: unknown[] = []
  mounted = mount(
    defineComponent({
      setup: () => () => [
        h(
          GhostDataGrid<Task>,
          {
            ref: grid,
            'aria-label': 'Sprint tasks',
            data: data.value,
            columns: columns.value,
            getRowId: (task: Task) => task.id,
            onEditRequest: (request: unknown) => requests.push(request),
            ...attrs,
          },
          { empty: () => 'No tasks.' },
        ),
        h('button', { id: 'outside' }, 'Outside'),
      ],
    }),
    { attachTo: document.body },
  )
  return { data, columns, grid, requests }
}

function get(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Missing ${selector}`)
  return element
}

const header = (column: string) => get(`thead [data-column-id="${column}"]`)
const table = () => get('table')

function cell(row: number, column: string): HTMLElement {
  const element = document.querySelectorAll<HTMLElement>(
    `tbody [data-column-id="${column}"]`,
  )[row]
  if (!element) throw new Error(`Missing cell ${String(row)} ${column}`)
  return element
}

async function press(
  key: string,
  init: KeyboardEventInit = {},
): Promise<KeyboardEvent> {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  document.activeElement?.dispatchEvent(event)
  await nextTick()
  await nextTick()
  return event
}

const focused = () => document.activeElement

/** Everything that `Tab` would reach in the grid. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(
    'table[tabindex="0"], table [tabindex="0"], table input',
  ),
]

describe('GhostDataGrid header controls', () => {
  it('leaves a grid without headerCell as it was', async () => {
    mountGrid([TASK_COLUMN, NOTE_COLUMN])
    expect(header('task').outerHTML).toBe(
      '<th role="columnheader" scope="col" data-part="columnheader" data-column-id="task" class="ghost-table-header-cell">Task</th>',
    )
    cell(0, 'task').focus()
    const event = await press('ArrowUp')
    expect(focused()).toBe(cell(0, 'task'))
    expect(event.defaultPrevented).toBe(true)
    header('task').click()
    expect(focused()).toBe(cell(0, 'task'))
  })

  it('names the header with `header` and shows the sort', async () => {
    const { columns } = mountGrid([
      { ...TASK_COLUMN, sort: 'none' },
      { ...DAYS_COLUMN, sort: 'desc' },
      NOTE_COLUMN,
    ])
    expect(header('days').getAttribute('aria-label')).toBe('Days')
    expect(header('days').getAttribute('aria-sort')).toBe('descending')
    // Its text is its name already.
    expect(header('task').hasAttribute('aria-label')).toBe(false)
    expect(header('task').getAttribute('aria-sort')).toBe('none')
    expect(header('note').hasAttribute('aria-sort')).toBe(false)
    columns.value = [{ ...DAYS_COLUMN, sort: 'asc' }]
    await nextTick()
    expect(header('days').getAttribute('aria-sort')).toBe('ascending')
  })

  it('moves along the header row, including plain headers', async () => {
    mountGrid()
    expect(tabStops()).toEqual([cell(0, 'task')])
    cell(0, 'days').focus()
    await press('ArrowUp')
    expect(focused()).toBe(header('days'))
    expect(tabStops()).toEqual([header('days')])
    // The remembered data cell stays.
    expect(cell(0, 'days').getAttribute('data-active')).toBe('true')
    await press('ArrowUp')
    expect(focused()).toBe(header('days'))
    await press('ArrowRight')
    expect(focused()).toBe(header('note'))
    await press('Home')
    expect(focused()).toBe(header('task'))
    await press('End')
    expect(focused()).toBe(header('note'))
    await press('ArrowDown')
    expect(focused()).toBe(cell(0, 'note'))
    expect(tabStops()).toEqual([cell(0, 'note')])
    await press('ArrowUp')
    await press('Home', { ctrlKey: true })
    expect(focused()).toBe(cell(0, 'task'))
  })

  it('enters the controls with Enter and F2 and goes back with Escape', async () => {
    mountGrid()
    cell(0, 'days').focus()
    await press('ArrowUp')
    for (const key of ['Enter', 'F2']) {
      await press(key)
      expect(focused()).toBe(get('#sort-days'))
      expect(tabStops()).toEqual([get('#sort-days'), get('#find-days')])
      // The arrows belong to the control now.
      await press('ArrowRight')
      expect(focused()).toBe(get('#sort-days'))
      expect((await press('Escape')).defaultPrevented).toBe(true)
      expect(focused()).toBe(header('days'))
    }
    await press('ArrowRight')
    await press('Enter')
    expect(focused()).toBe(header('note'))
  })

  it('drops a draft when a header or one of its controls is pressed', async () => {
    const { requests } = mountGrid()
    for (const target of [() => header('note'), () => get('#sort-days')]) {
      cell(1, 'task').focus()
      await press('Enter')
      const editor = focused() as HTMLInputElement
      editor.value = 'Rebuild'
      editor.dispatchEvent(new Event('input'))
      // The browser focuses a pressed button. The grid focuses a header.
      const pressed = target()
      if (pressed.tagName === 'BUTTON') pressed.focus()
      pressed.click()
      await nextTick()
      expect(document.querySelector('input')).toBeNull()
      expect(focused()).toBe(pressed)
      expect(cell(1, 'task').textContent).toBe('Build')
    }
    expect(requests).toEqual([])
  })

  it('keeps focus on a control while rows go away and come back', async () => {
    const { data } = mountGrid()
    cell(1, 'days').focus()
    get('#find-days').focus()
    await nextTick()
    data.value = TASKS.filter((task) => task.id !== 'build')
    await nextTick()
    expect(focused()).toBe(get('#find-days'))
    // The remembered cell moved to the next row.
    expect(cell(1, 'days').getAttribute('data-active')).toBe('true')
    data.value = []
    await nextTick()
    expect(focused()).toBe(get('#find-days'))
    expect(tabStops()).toEqual([get('#sort-days'), get('#find-days')])
    data.value = TASKS
    await nextTick()
    expect(focused()).toBe(get('#find-days'))
    expect(table().hasAttribute('tabindex')).toBe(false)
  })

  it('goes between the empty grid and the header it came from', async () => {
    const onKeydown = vi.fn()
    const { data } = mountGrid(undefined, { onKeydown })
    cell(0, 'days').focus()
    data.value = []
    await nextTick()
    await nextTick()
    expect(focused()).toBe(table())
    expect(tabStops()).toEqual([table()])
    // Other keys are left to the browser, and the app's listener still runs.
    expect((await press('ArrowLeft')).defaultPrevented).toBe(false)
    await press('ArrowUp')
    expect(focused()).toBe(header('days'))
    expect(tabStops()).toEqual([header('days')])
    expect(onKeydown).toHaveBeenCalledTimes(2)
    await press('ArrowDown')
    expect(focused()).toBe(table())
    expect(tabStops()).toEqual([table()])
  })

  it('leaves ArrowUp in the empty grid alone without headerCell', async () => {
    const { data } = mountGrid([TASK_COLUMN])
    data.value = []
    await nextTick()
    table().focus()
    expect((await press('ArrowUp')).defaultPrevented).toBe(false)
    expect(focused()).toBe(table())
  })

  it('follows the header when its column moves and recovers when it goes', async () => {
    const { columns } = mountGrid()
    cell(0, 'days').focus()
    await press('ArrowUp')
    columns.value = [NOTE_COLUMN, DAYS_COLUMN, TASK_COLUMN]
    await nextTick()
    await nextTick()
    expect(focused()).toBe(header('days'))
    const other = { ...DAYS_COLUMN, id: 'other', header: 'Other' }
    columns.value = [NOTE_COLUMN, other, TASK_COLUMN]
    await nextTick()
    await nextTick()
    expect(focused()).toBe(header('task'))
    // Without a header control, only the data cells are left.
    columns.value = [NOTE_COLUMN, TASK_COLUMN]
    await nextTick()
    await nextTick()
    expect(focused()).toBe(cell(0, 'task'))
  })

  it('forgets the header while no column has a headerCell', async () => {
    const { columns } = mountGrid()
    const before = columns.value
    cell(0, 'days').focus()
    await press('ArrowUp')
    get('#outside').focus()
    // As a "show filters" switch does.
    columns.value = [TASK_COLUMN, { id: 'days', header: 'Days' }]
    await nextTick()
    await nextTick()
    cell(0, 'days').focus()
    columns.value = before
    await nextTick()
    await nextTick()
    expect(focused()).toBe(cell(0, 'days'))
    expect(tabStops()).toEqual([cell(0, 'days')])
  })

  it('focuses the header when its control goes away or is disabled', async () => {
    const state = ref<'on' | 'disabled' | 'gone'>('on')
    mountGrid([
      TASK_COLUMN,
      {
        ...DAYS_COLUMN,
        headerCell: (context): VNodeChild => [
          control(context, 'sort'),
          state.value === 'gone'
            ? null
            : control(context, 'find', { disabled: state.value !== 'on' }),
        ],
      },
    ])
    for (const next of ['gone', 'disabled'] as const) {
      state.value = 'on'
      await nextTick()
      get('#find-days').focus()
      await nextTick()
      state.value = next
      await nextTick()
      await nextTick()
      expect(focused()).toBe(header('days'))
    }
  })

  it('keeps one Tab stop when a pressed control takes no focus', async () => {
    mountGrid([
      { ...TASK_COLUMN, headerCell: (context) => control(context, 'sort') },
      DAYS_COLUMN,
    ])
    get('#sort-task').focus()
    await nextTick()
    // Safari does not focus a pressed button.
    get('#sort-days').click()
    await nextTick()
    await nextTick()
    expect(focused()).toBe(header('days'))
    expect(tabStops()).toEqual([header('days')])
  })

  it('focusCell leaves the header and never goes to one', async () => {
    const { grid } = mountGrid()
    cell(0, 'days').focus()
    await press('ArrowUp')
    const untyped = grid.value as unknown as {
      focusCell: (key: unknown) => boolean
    }
    expect(untyped.focusCell({ rowId: null, columnId: 'days' })).toBe(false)
    expect(focused()).toBe(header('days'))
    expect(grid.value?.focusCell({ rowId: 'test', columnId: 'task' })).toBe(
      true,
    )
    await nextTick()
    expect(focused()).toBe(cell(2, 'task'))
    expect(tabStops()).toEqual([cell(2, 'task')])
  })

  it('does not take focus from outside when rows change', async () => {
    const { data } = mountGrid()
    cell(0, 'days').focus()
    await press('ArrowUp')
    get('#outside').focus()
    data.value = []
    await nextTick()
    await nextTick()
    expect(focused()).toBe(get('#outside'))
    expect(tabStops()).toEqual([header('days')])
  })

  it('warns once about a control that ignores controlTabindex', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGrid([
      TASK_COLUMN,
      { ...DAYS_COLUMN, headerCell: () => h('button', 'Sort') },
    ])
    await nextTick()
    const messages = warn.mock.calls.map((call) => String(call[0]))
    expect(messages.filter((text) => text.includes('GHOST163'))).toHaveLength(1)
  })

  it('does not warn about bound controls', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGrid()
    cell(0, 'days').focus()
    await press('ArrowUp')
    await press('Enter')
    expect(warn).not.toHaveBeenCalled()
  })

  it('renders the same tabindex values on the server', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          setup: () => () =>
            h(GhostDataGrid<Task>, {
              'aria-label': 'Sprint tasks',
              data: TASKS.slice(0, 1),
              columns: [TASK_COLUMN, { ...DAYS_COLUMN, sort: 'asc' as const }],
              getRowId: (task: Task) => task.id,
            }),
        }),
      ),
    )
    expect(html).toContain('aria-sort="ascending"')
    expect(
      [...html.matchAll(/tabindex="(-?\d)"/g)].map((match) => match[1]),
    ).toEqual(['-1', '-1', '-1', '-1', '0', '-1'])
  })

  it('gives custom markup the same header', async () => {
    mounted = mount(
      defineComponent({
        setup() {
          const grid = useGhostDataGrid<Task>({
            data: TASKS,
            columns: [TASK_COLUMN, DAYS_COLUMN],
            getRowId: (task) => task.id,
          })
          return () =>
            h('div', grid.getGridProps(), [
              h(
                'div',
                { role: 'row' },
                grid.columns.value.map((column) =>
                  h(
                    'div',
                    { key: column.id, ...grid.getHeaderCellProps(column.id) },
                    column.headerCell
                      ? h('button', {
                          id: 'custom',
                          tabindex: grid.getHeaderControlTabindex(column.id),
                        })
                      : column.header,
                  ),
                ),
              ),
              ...grid.rows.value.map((entry) =>
                h(
                  'div',
                  { key: entry.rowId, ...grid.getRowProps(entry.rowId) },
                  grid.columns.value.map((column) =>
                    h('div', {
                      key: column.id,
                      ...grid.getCellProps({
                        rowId: entry.rowId,
                        columnId: column.id,
                      }),
                    }),
                  ),
                ),
              ),
            ])
        },
      }),
      { attachTo: document.body },
    )
    get('[data-part="cell"][data-column-id="days"]').focus()
    await press('ArrowUp')
    expect(focused()?.getAttribute('data-part')).toBe('columnheader')
    await press('Enter')
    expect(focused()).toBe(get('#custom'))
    expect(get('#custom').tabIndex).toBe(0)
    await press('Escape')
    expect(get('#custom').tabIndex).toBe(-1)
  })
})
