import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Ref,
  type VNodeChild,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostDataGrid from './GhostDataGrid.vue'
import type {
  DataGridCellContext,
  DataGridCellError,
  DataGridColumnDef,
  GhostDataGridExposed,
} from './ghost-data-grid'
import { useGhostDataGrid } from './use-ghost-data-grid'

/*
 * Controls inside cells (docs/components/data-grid-spec.md#grid-cell-controls).
 * Real Tab order, native key activation and overlays are covered by
 * tests/e2e/data-grid-controls.spec.ts.
 */

interface Task {
  id: string
  name: string
  saving?: boolean
}

const TASKS: readonly Task[] = [
  { id: 'design', name: 'Design' },
  { id: 'build', name: 'Build' },
  { id: 'test', name: 'Test' },
]

const TASK_COLUMN: DataGridColumnDef<Task> = {
  id: 'task',
  header: 'Task',
  accessorKey: 'name',
  rowHeader: true,
  editable: true,
}

type Context = DataGridCellContext<Task>

const button = (
  { row, controlTabindex }: Context,
  name: string,
  props: Record<string, unknown> = {},
) =>
  h(
    'button',
    {
      type: 'button',
      id: `${name}-${row.id}`,
      tabindex: controlTabindex,
      ...props,
    },
    name,
  )

const twoButtons = (context: Context): VNodeChild => [
  button(context, 'archive'),
  button(context, 'delete'),
]

let mounted: VueWrapper | undefined

afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountGrid(
  render: (context: Context, data: Ref<readonly Task[]>) => VNodeChild,
  options: {
    data?: readonly Task[]
    column?: Partial<DataGridColumnDef<Task>>
    cellErrors?: readonly DataGridCellError[]
  } = {},
) {
  const data = ref<readonly Task[]>(options.data ?? TASKS)
  const grid = ref<GhostDataGridExposed | null>(null)
  const requests: unknown[] = []
  const columns: DataGridColumnDef<Task>[] = [
    TASK_COLUMN,
    {
      id: 'actions',
      header: 'Actions',
      controls: true,
      cell: (context) => render(context, data),
      ...options.column,
    },
  ]
  mounted = mount(
    defineComponent({
      setup: () => () => [
        h('button', { id: 'before' }, 'Before'),
        h(
          GhostDataGrid<Task>,
          {
            ref: grid,
            'aria-label': 'Sprint tasks',
            data: data.value,
            columns,
            getRowId: (task: Task) => task.id,
            cellErrors: options.cellErrors ?? [],
            editOnType: true,
            onEditRequest: (request: unknown) => requests.push(request),
          },
          { empty: () => 'No tasks.' },
        ),
        h('button', { id: 'after' }, 'After'),
      ],
    }),
    { attachTo: document.body },
  )
  return { data, grid, requests }
}

function byId(id: string): HTMLElement {
  const element = document.getElementById(id)
  if (!element) throw new Error(`Missing #${id}`)
  return element
}

function actions(row: number): HTMLElement {
  const cell = document.querySelectorAll<HTMLElement>(
    'tbody [data-column-id="actions"]',
  )[row]
  if (!cell) throw new Error(`Missing actions cell ${String(row)}`)
  return cell
}

/** Everything `Tab` can reach in the grid. */
const tabStops = () =>
  [...document.querySelectorAll<HTMLElement>('table, table *')].filter(
    (element) =>
      element.tabIndex >= 0 && !(element as HTMLButtonElement).disabled,
  )

async function settle() {
  await nextTick()
  await nextTick()
}

async function key(
  target: HTMLElement,
  eventKey: string,
  init: KeyboardEventInit = {},
) {
  const event = new KeyboardEvent('keydown', {
    key: eventKey,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  await settle()
  return event
}

async function enter(row: number, eventKey = 'Enter') {
  actions(row).focus()
  return key(actions(row), eventKey)
}

async function press(target: HTMLElement) {
  const init = { bubbles: true, cancelable: true, button: 0 }
  const down = new MouseEvent('mousedown', init)
  target.dispatchEvent(down)
  if (!down.defaultPrevented) target.focus()
  target.dispatchEvent(new MouseEvent('click', init))
  await settle()
  return down
}

describe('data grid controls: at rest', () => {
  it('has one Tab stop and no aria-readonly on cells with controls', () => {
    mountGrid(twoButtons)
    expect(tabStops().map((element) => element.textContent)).toEqual(['Design'])
    expect(byId('delete-test').getAttribute('tabindex')).toBe('-1')
    // The grid cannot tell whether the controls change anything.
    expect(actions(0).getAttribute('role')).toBe('gridcell')
    expect(actions(0).hasAttribute('aria-readonly')).toBe(false)
    expect(actions(0).getAttribute('data-readonly')).toBe('true')
  })

  it('has no text editor, whatever editable says', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const editable: boolean[] = []
    mountGrid(
      (context) => {
        editable.push(context.editable)
        return 'No actions'
      },
      { column: { editable: true } },
    )
    actions(1).focus()
    for (const eventKey of ['x', 'Delete', 'Backspace', ' ']) {
      const event = await key(actions(1), eventKey)
      expect(event.defaultPrevented, eventKey).toBe(false)
    }
    await key(actions(1), 'Enter')
    await press(actions(1))
    await press(actions(1))
    expect(document.querySelector('[data-part="editor"]')).toBeNull()
    expect(editable).not.toContain(true)
  })

  it('shows and passes on a cell error', () => {
    mountGrid(
      (context) =>
        button(context, 'archive', {
          'aria-invalid': context.error ? 'true' : undefined,
        }),
      {
        cellErrors: [
          { rowId: 'build', columnId: 'actions', message: 'Not archived.' },
        ],
      },
    )
    expect(actions(1).textContent).toContain('Not archived.')
    expect(actions(1).getAttribute('data-invalid')).toBe('true')
    expect(byId('archive-build').getAttribute('aria-invalid')).toBe('true')
    expect(byId('archive-test').hasAttribute('aria-invalid')).toBe(false)
  })
})

describe('data grid controls: entering and leaving', () => {
  it('Enter and F2 focus the first control without pressing it', async () => {
    const pressed = vi.fn()
    mountGrid((context) => [
      button(context, 'archive', { onClick: pressed }),
      button(context, 'delete', { onClick: pressed }),
    ])
    for (const eventKey of ['Enter', 'F2']) {
      const event = await enter(1, eventKey)
      expect(event.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(byId('archive-build'))
      // The entered cell's controls are the grid's only Tab stops.
      expect(tabStops()).toEqual([byId('archive-build'), byId('delete-build')])
      await key(byId('archive-build'), 'Escape')
    }
    expect(pressed).not.toHaveBeenCalled()
  })

  it('leaves Enter and F2 alone with a modifier', async () => {
    mountGrid(twoButtons)
    actions(1).focus()
    for (const init of [
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { shiftKey: true },
    ]) {
      const event = await key(actions(1), 'Enter', init)
      expect(event.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(actions(1))
    }
  })

  it('skips controls that Tab cannot reach', async () => {
    mountGrid((context) => [
      // A number input's own buttons are never Tab stops.
      button(context, 'less', { tabindex: -1 }),
      button(context, 'off', { disabled: true }),
      h('input', { type: 'hidden' }),
      // Tab reaches the checked radio of a group.
      ...['low', 'high'].map((value) =>
        h('input', {
          type: 'radio',
          id: `${value}-${context.row.id}`,
          name: `priority-${context.row.id}`,
          checked: value === 'high',
          tabindex: context.controlTabindex,
        }),
      ),
    ])
    await enter(1)
    expect(document.activeElement).toBe(byId('high-build'))
  })

  it.each([
    ['without a name', { name: undefined }, { name: undefined }],
    ['of another form', { form: 'first-form' }, { form: 'second-form' }],
  ])('focuses a radio beside a checked one %s', async (_, low, high) => {
    for (const id of ['first-form', 'second-form']) {
      document.body.append(
        Object.assign(document.createElement('form'), { id }),
      )
    }
    const radio = (context: Context, value: string, attrs: object) =>
      h('input', {
        type: 'radio',
        id: `${value}-${context.row.id}`,
        name: `priority-${context.row.id}`,
        checked: value === 'high',
        tabindex: context.controlTabindex,
        ...attrs,
      })
    mountGrid((context) => [
      radio(context, 'low', low),
      radio(context, 'high', high),
    ])
    await enter(1)
    expect(document.activeElement).toBe(byId('low-build'))
  })

  it('keeps focus and the Tab stop on a cell without a usable control', async () => {
    mountGrid((context) =>
      context.row.id === 'build'
        ? button(context, 'archive', { disabled: true })
        : 'None',
    )
    for (const row of [0, 1]) {
      await enter(row)
      expect(document.activeElement).toBe(actions(row))
      expect(tabStops()).toEqual([actions(row)])
    }
  })

  it('swallows the repeats of the Enter that entered the cell', async () => {
    const keydown = vi.fn()
    mountGrid((context) => button(context, 'open', { onKeydown: keydown }))
    await enter(1)
    const held = await key(byId('open-build'), 'Enter', { repeat: true })
    expect(held.defaultPrevented).toBe(true)
    // A control may act on keydown itself, so it must not see the repeat.
    expect(keydown).not.toHaveBeenCalled()
    const second = await key(byId('open-build'), 'Enter')
    expect(second.defaultPrevented).toBe(false)
    const secondHeld = await key(byId('open-build'), 'Enter', { repeat: true })
    expect(secondHeld.defaultPrevented).toBe(false)
    expect(keydown).toHaveBeenCalledTimes(2)
  })

  it('leaves all other keys to the control', async () => {
    mountGrid(twoButtons)
    await enter(1)
    for (const eventKey of [
      'ArrowDown',
      'ArrowLeft',
      'Home',
      'End',
      'PageDown',
      'Tab',
      ' ',
      'x',
      'Delete',
    ]) {
      const event = await key(byId('archive-build'), eventKey)
      expect(event.defaultPrevented, eventKey).toBe(false)
      expect(document.activeElement, eventKey).toBe(byId('archive-build'))
    }
  })

  it('Escape returns to the cell, unless the control uses it', async () => {
    const expanded = ref(false)
    const handled = ref(false)
    mountGrid((context) =>
      button(context, 'status', {
        'aria-haspopup': 'listbox',
        'aria-expanded': String(expanded.value),
        onKeydown: (event: KeyboardEvent) => {
          if (handled.value) event.preventDefault()
        },
      }),
    )
    await enter(1)
    const composing = await key(byId('status-build'), 'Escape', {
      isComposing: true,
    })
    expect(composing.defaultPrevented).toBe(false)
    handled.value = true
    await key(byId('status-build'), 'Escape')
    handled.value = false
    // An open popup closes on Escape first. Its own layer sees the key later.
    expanded.value = true
    await settle()
    const open = await key(byId('status-build'), 'Escape')
    expect(open.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(byId('status-build'))

    expanded.value = false
    await settle()
    const event = await key(byId('status-build'), 'Escape')
    // An enclosing dialog must stay open.
    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(actions(1))
    expect(tabStops()).toEqual([actions(1)])
  })

  it('makes the cell the Tab stop again when focus leaves', async () => {
    mountGrid(twoButtons)
    await enter(1)
    byId('delete-build').focus()
    await settle()
    expect(tabStops()).toHaveLength(2)
    byId('after').focus()
    await settle()
    expect(tabStops()).toEqual([actions(1)])
    expect(document.activeElement).toBe(byId('after'))
  })

  it('leaves focus on the page when a press there takes it from a control', async () => {
    mountGrid(twoButtons)
    await enter(1)
    byId('archive-build').blur()
    await settle()
    expect(document.activeElement).toBe(document.body)
    expect(tabStops()).toEqual([actions(1)])
  })

  it('focusCell moves from a control to a cell', async () => {
    const { grid } = mountGrid(twoButtons)
    await enter(1)
    for (const rowId of ['build', 'test']) {
      expect(grid.value?.focusCell({ rowId, columnId: 'actions' })).toBe(true)
      await settle()
      const cell = actions(rowId === 'build' ? 1 : 2)
      expect(document.activeElement).toBe(cell)
      expect(tabStops()).toEqual([cell])
    }
  })
})

describe('data grid controls: pointer', () => {
  it('a press on a control works at once and enters its cell', async () => {
    const pressed = vi.fn()
    mountGrid((context) => button(context, 'archive', { onClick: pressed }))
    const down = await press(byId('archive-test'))
    expect(down.defaultPrevented).toBe(false)
    expect(pressed).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(byId('archive-test'))
    expect(tabStops()).toEqual([byId('archive-test')])
  })

  it('activates the cell when the browser does not focus a pressed button', async () => {
    mountGrid(twoButtons)
    byId('before').focus()
    byId('archive-test').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
    )
    await settle()
    expect(document.activeElement).toBe(byId('before'))
    expect(tabStops()).toEqual([actions(2)])
  })

  it('leaves a press on a control label to the browser', async () => {
    mountGrid((context) =>
      h('label', { id: `label-${context.row.id}` }, [
        h('input', { type: 'checkbox', tabindex: context.controlTabindex }),
        'Done',
      ]),
    )
    const down = await press(byId('label-test'))
    expect(down.defaultPrevented).toBe(false)
    expect(document.activeElement).not.toBe(actions(2))
    expect(actions(2).getAttribute('data-active')).toBe('true')
  })

  it('a press elsewhere in the cell focuses the cell', async () => {
    mountGrid(twoButtons)
    await enter(1)
    const down = await press(actions(1))
    expect(down.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(actions(1))
    expect(tabStops()).toEqual([actions(1)])
  })

  it('discards an open draft in another cell', async () => {
    const { requests } = mountGrid(twoButtons)
    const name = document.querySelectorAll<HTMLElement>('tbody th')[0]
    if (!name) throw new Error('Missing cell')
    name.focus()
    await key(name, 'x')
    expect(document.querySelector('[data-part="editor"]')).not.toBeNull()
    await press(byId('archive-test'))
    expect(document.querySelector('[data-part="editor"]')).toBeNull()
    expect(document.activeElement).toBe(byId('archive-test'))
    expect(requests).toEqual([])
  })
})

describe('data grid controls: focus is not lost', () => {
  it('removing the row from its own button focuses the cell in its place', async () => {
    const { data } = mountGrid((context, rows) =>
      button(context, 'delete', {
        onClick: () => {
          rows.value = rows.value.filter((task) => task.id !== context.row.id)
        },
      }),
    )
    await enter(1)
    byId('delete-build').click()
    await settle()
    expect(data.value.map((task) => task.id)).toEqual(['design', 'test'])
    // Test took Build's place. Its button is not pressed by a held Enter.
    expect(document.activeElement).toBe(actions(1))
    expect(tabStops()).toEqual([actions(1)])

    await key(actions(1), 'Enter')
    byId('delete-test').click()
    await settle()
    expect(document.activeElement).toBe(actions(0))

    await key(actions(0), 'Enter')
    byId('delete-design').click()
    await settle()
    expect(document.activeElement).toBe(document.querySelector('table'))
  })

  it('a control disabled by new data gives focus back to its cell', async () => {
    const { data } = mountGrid((context) =>
      button(context, 'archive', { disabled: context.row.saving === true }),
    )
    await enter(1)
    data.value = data.value.map((task) =>
      task.id === 'build' ? { ...task, saving: true } : task,
    )
    await settle()
    expect(document.activeElement).toBe(actions(1))
    expect(tabStops()).toEqual([actions(1)])
  })

  it('a control disabled or removed by state that only the cell reads does too', async () => {
    const state = ref<'idle' | 'saving' | 'gone'>('idle')
    mountGrid((context) =>
      state.value === 'gone'
        ? 'Archived'
        : button(context, 'archive', { disabled: state.value === 'saving' }),
    )
    for (const next of ['saving', 'gone'] as const) {
      state.value = 'idle'
      await settle()
      await enter(1)
      expect(document.activeElement).toBe(byId('archive-build'))
      state.value = next
      await settle()
      expect(document.activeElement, next).toBe(actions(1))
      expect(tabStops(), next).toEqual([actions(1)])
    }
  })

  it('a reorder keeps focus on the control', async () => {
    const { data } = mountGrid(twoButtons)
    await enter(1)
    byId('delete-build').focus()
    data.value = [...data.value].reverse()
    await settle()
    expect(document.activeElement).toBe(byId('delete-build'))
    data.value = [
      ...data.value.filter((task) => task.id !== 'build'),
      { id: 'build', name: 'Build' },
    ]
    await settle()
    expect(document.activeElement).toBe(byId('delete-build'))
    expect(tabStops()).toEqual([byId('archive-build'), byId('delete-build')])
  })

  it('a new error on the cell keeps focus on the control', async () => {
    const { data } = mountGrid((context) => [
      context.row.saving ? 'Saving' : 'Saved',
      button(context, 'archive'),
    ])
    await enter(1)
    data.value = data.value.map((task) => ({ ...task, saving: true }))
    await settle()
    expect(actions(1).textContent).toContain('Saving')
    expect(document.activeElement).toBe(byId('archive-build'))
  })

  it('leaves focus where the app put it in the same update', async () => {
    const { data } = mountGrid(twoButtons)
    await enter(1)
    data.value = data.value.filter((task) => task.id !== 'build')
    byId('after').focus()
    await settle()
    expect(document.activeElement).toBe(byId('after'))
    expect(tabStops()).toEqual([actions(1)])
  })
})

describe('data grid controls: custom markup', () => {
  it('getControlTabindex follows the entered cell', async () => {
    const data = ref<readonly Task[]>(TASKS)
    mounted = mount(
      defineComponent({
        setup() {
          const grid = useGhostDataGrid<Task>({
            data,
            columns: [{ id: 'actions', header: 'Actions', controls: true }],
            getRowId: (task) => task.id,
          })
          return () =>
            h('table', { ...grid.getGridProps(), 'aria-label': 'Tasks' }, [
              h(
                'tbody',
                grid.rows.value.map(({ rowId, row }) => {
                  const cell = { rowId, columnId: 'actions' }
                  return h('tr', { key: rowId, ...grid.getRowProps(rowId) }, [
                    h('td', grid.getCellProps(cell), [
                      h(
                        'button',
                        {
                          id: `go-${row.id}`,
                          tabindex: grid.getControlTabindex(cell),
                          disabled: row.saving,
                        },
                        'Go',
                      ),
                    ]),
                  ])
                }),
              ),
            ])
        },
      }),
      { attachTo: document.body },
    )
    expect(tabStops()).toEqual([actions(0)])
    await enter(1)
    expect(document.activeElement).toBe(byId('go-build'))
    expect(tabStops()).toEqual([byId('go-build')])
    data.value = data.value.map((task) => ({ ...task, saving: true }))
    await settle()
    expect(document.activeElement).toBe(actions(1))
  })
})

describe('data grid controls: server rendering', () => {
  it('hydrates the same tabindex values without a warning', async () => {
    const App = defineComponent({
      setup: () => () =>
        h(GhostDataGrid<Task>, {
          'aria-label': 'Sprint tasks',
          data: TASKS,
          columns: [
            TASK_COLUMN,
            {
              id: 'actions',
              header: 'Actions',
              controls: true,
              cell: twoButtons,
            },
          ],
          getRowId: (task: Task) => task.id,
        }),
    })
    const html = await renderToString(createSSRApp(App))
    expect(html.match(/tabindex="0"/g)).toHaveLength(1)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const host = document.createElement('div')
    host.innerHTML = html
    document.body.append(host)
    const app = createSSRApp(App)
    app.mount(host)
    await settle()
    expect(warn.mock.calls.flat().join('\n')).not.toMatch(/hydration/i)
    expect(error).not.toHaveBeenCalled()
    app.unmount()
  })
})

describe('data grid controls: development warnings', () => {
  const codes = (warn: { mock: { calls: unknown[][] } }) =>
    warn.mock.calls.map(([message]) => /GHOST\d{3}/.exec(String(message))?.[0])

  it('warns when a column sets both controls and editable', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGrid(twoButtons, { column: { editable: () => false } })
    expect(codes(warn)).toEqual(['GHOST162'])
    expect(warn.mock.calls[0]?.[0]).toContain('"actions"')
  })

  it('warns once per column when a control ignores controlTabindex', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { data } = mountGrid((context) => [
      button(context, 'archive'),
      h('button', { type: 'button' }, 'Delete'),
    ])
    await settle()
    expect(codes(warn)).toEqual(['GHOST163'])
    expect(warn.mock.calls[0]?.[0]).toContain('"actions"')
    data.value = [...data.value]
    await settle()
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('stays quiet at rest, in an entered cell and with a disabled control', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { data } = mountGrid((context) => [
      button(context, 'archive'),
      h('button', { type: 'button', disabled: true }, 'Delete'),
    ])
    await enter(1)
    data.value = [...data.value]
    await settle()
    byId('after').focus()
    await settle()
    expect(warn).not.toHaveBeenCalled()
  })
})
