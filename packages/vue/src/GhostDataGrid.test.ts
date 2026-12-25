import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref, type Ref } from 'vue'

import GhostDataGrid from './GhostDataGrid.vue'
import type {
  DataGridCellError,
  DataGridColumnDef,
  DataGridEditRequest,
  GhostDataGridExposed,
} from './ghost-data-grid'
import { useFocusScope } from './use-focus-scope'

interface Task {
  id: string
  name: string
  owner: string
  estimate: number
}

const DESIGN: Task = Object.freeze({
  id: 'design',
  name: 'Design',
  owner: 'Ana',
  estimate: 2,
})
const BUILD: Task = Object.freeze({
  id: 'build',
  name: 'Build',
  owner: 'Ben',
  estimate: 3,
})
const TEST: Task = Object.freeze({
  id: 'test',
  name: 'Test',
  owner: 'Cy',
  estimate: 5,
})
const TASKS: readonly Task[] = Object.freeze([DESIGN, BUILD, TEST])

const TASK_COLUMN: DataGridColumnDef<Task> = Object.freeze({
  id: 'task',
  header: 'Task',
  accessorKey: 'name',
  rowHeader: true,
})
const OWNER_COLUMN: DataGridColumnDef<Task> = Object.freeze({
  id: 'owner',
  header: 'Owner',
  accessorKey: 'owner',
})
const ESTIMATE_COLUMN: DataGridColumnDef<Task> = Object.freeze({
  id: 'estimate',
  header: 'Estimate',
  accessorKey: 'estimate',
  editable: true,
  editorInputMode: 'numeric',
})
const COLUMNS: readonly DataGridColumnDef<Task>[] = Object.freeze([
  TASK_COLUMN,
  OWNER_COLUMN,
  ESTIMATE_COLUMN,
])

interface Harness {
  wrapper: VueWrapper
  data: Ref<readonly Task[]>
  columns: Ref<readonly DataGridColumnDef<Task>[]>
  cellErrors: Ref<readonly DataGridCellError[]>
  requests: DataGridEditRequest[]
  grid: Ref<GhostDataGridExposed | null>
}

let mounted: VueWrapper | undefined

afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountGrid(
  options: {
    data?: readonly Task[]
    columns?: readonly DataGridColumnDef<Task>[]
    cellErrors?: readonly DataGridCellError[]
    attrs?: Record<string, unknown>
    empty?: boolean
    onEditRequest?: (request: DataGridEditRequest, harness: Harness) => void
  } = {},
): Harness {
  const data = ref<readonly Task[]>(options.data ?? TASKS)
  const columns = ref<readonly DataGridColumnDef<Task>[]>(
    options.columns ?? COLUMNS,
  )
  const cellErrors = ref<readonly DataGridCellError[]>(options.cellErrors ?? [])
  const requests: DataGridEditRequest[] = []
  const grid = ref<GhostDataGridExposed | null>(null)
  const harness = { data, columns, cellErrors, requests, grid } as Harness
  const Host = defineComponent({
    setup: () => () => [
      h('button', { id: 'before' }, 'Before'),
      h(
        GhostDataGrid<Task>,
        {
          ref: grid,
          'aria-label': 'Sprint tasks',
          ...options.attrs,
          data: data.value,
          columns: columns.value,
          getRowId: (task: Task) => task.id,
          cellErrors: cellErrors.value,
          onEditRequest: (request: DataGridEditRequest) => {
            requests.push(request)
            options.onEditRequest?.(request, harness)
          },
        },
        options.empty === false
          ? {}
          : { empty: () => 'No tasks in this sprint.' },
      ),
      h('button', { id: 'after' }, 'After'),
    ],
  })
  const wrapper = mount(Host, { attachTo: document.body })
  mounted = wrapper
  harness.wrapper = wrapper
  return harness
}

function required<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`Missing ${what}`)
  return value
}

const query = (selector: string) =>
  required(document.querySelector<HTMLElement>(selector), selector)

const gridElement = () => query('[role="grid"]')

const byId = (id: string) => query(`#${id}`)

function cell(rowName: string, columnHeader: string): HTMLElement {
  const headers = [
    ...document.querySelectorAll<HTMLElement>('[role="columnheader"]'),
  ].map((header) => header.textContent.trim())
  const column = headers.indexOf(columnHeader)
  const row = [
    ...document.querySelectorAll<HTMLElement>('tbody [role="row"]'),
  ].find((element) =>
    element
      .querySelector('[role="rowheader"]')
      ?.textContent.trim()
      .startsWith(rowName),
  )
  if (!row || column < 0)
    throw new Error(`No cell ${rowName} / ${columnHeader}`)
  return row.children[column] as HTMLElement
}

const editor = () =>
  document.querySelector<HTMLInputElement>('[data-part="editor"]')

const editorInput = () => required(editor(), 'editor')

const tabbable = () => [
  ...document.querySelectorAll<HTMLElement>(
    '[role="grid"] [tabindex="0"], [role="grid"][tabindex="0"], [role="grid"] input',
  ),
]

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
  await nextTick()
  await nextTick()
  return event
}

async function type(text: string) {
  const input = editorInput()
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

async function click(target: HTMLElement) {
  const down = new MouseEvent('mousedown', {
    bubbles: true,
    cancelable: true,
    button: 0,
  })
  target.dispatchEvent(down)
  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
  )
  await nextTick()
  await nextTick()
  return down
}

async function settle() {
  await nextTick()
  await nextTick()
}

/** Past the task the grid waits for to see whether a `Tab` was canceled. */
async function afterKeydown() {
  await new Promise((resolve) => setTimeout(resolve, 0))
  await settle()
}

describe('GhostDataGrid semantics', () => {
  it('renders a named grid with row headers, column headers, and one Tab stop', () => {
    mountGrid()
    const grid = gridElement()
    expect(grid.tagName).toBe('TABLE')
    expect(grid.getAttribute('aria-label')).toBe('Sprint tasks')
    expect(grid.getAttribute('data-part')).toBe('grid')
    expect(grid.hasAttribute('tabindex')).toBe(false)
    const headers = document.querySelectorAll('[role="columnheader"]')
    expect([...headers].map((header) => header.textContent.trim())).toEqual([
      'Task',
      'Owner',
      'Estimate',
    ])
    for (const header of headers) {
      expect(header.querySelector('button, a, input, [tabindex]')).toBeNull()
    }
    expect(document.querySelectorAll('[role="rowheader"]')).toHaveLength(3)
    // First entry: the first data cell in reading order, the Task row header.
    expect(tabbable()).toEqual([cell('Design', 'Task')])
    expect(cell('Design', 'Task').getAttribute('data-active')).toBe('true')
  })

  it('marks read-only cells and leaves editable cells without aria-readonly', () => {
    mountGrid()
    expect(cell('Build', 'Task').getAttribute('aria-readonly')).toBe('true')
    expect(cell('Build', 'Owner').getAttribute('aria-readonly')).toBe('true')
    expect(cell('Build', 'Owner').getAttribute('data-readonly')).toBe('true')
    expect(cell('Build', 'Estimate').hasAttribute('aria-readonly')).toBe(false)
    expect(cell('Build', 'Estimate').getAttribute('data-readonly')).toBeNull()
    expect(editor()).toBeNull()
  })

  it('merges consumer class and style onto the grid element', () => {
    mountGrid({ attrs: { class: 'mine', style: { color: 'red' } } })
    const grid = gridElement()
    expect(grid.classList.contains('mine')).toBe(true)
    expect(grid.classList.contains('ghost-table')).toBe(true)
    expect(grid.style.color).toBe('red')
  })

  it('renders column.cell display content with editable and error context', () => {
    const seen: [boolean, string | undefined][] = []
    mountGrid({
      columns: [
        TASK_COLUMN,
        {
          ...ESTIMATE_COLUMN,
          cell: ({ getValue, editable, error }) => {
            seen.push([editable, error])
            return `${String(getValue())} days`
          },
        },
      ],
      cellErrors: [{ rowId: 'build', columnId: 'estimate', message: 'Nope.' }],
    })
    expect(cell('Build', 'Estimate').textContent).toContain('3 days')
    expect(seen).toContainEqual([true, 'Nope.'])
    expect(seen).toContainEqual([true, undefined])
  })

  it('does not mutate frozen data or columns', async () => {
    const { requests } = mountGrid()
    cell('Build', 'Estimate').focus()
    await key(cell('Build', 'Estimate'), 'Enter')
    await type('8')
    await key(editorInput(), 'Enter')
    expect(requests).toHaveLength(1)
    expect(BUILD.estimate).toBe(3)
  })
})

describe('GhostDataGrid column hooks', () => {
  const headerCells = () => [
    ...document.querySelectorAll('[data-part="columnheader"]'),
  ]
  const bodyRows = () => [...document.querySelectorAll('tbody tr')]
  const hooks = (cells: Iterable<Element>) =>
    [...cells].map((cell) => [
      cell.getAttribute('data-column-id'),
      cell.getAttribute('data-align'),
    ])
  /** The same hooks on the header row and on every body row. */
  const expectHooks = (expected: [string, string | null][]) => {
    expect(hooks(headerCells())).toEqual(expected)
    expect(bodyRows()).toHaveLength(TASKS.length)
    for (const row of bodyRows()) {
      expect(hooks(row.children)).toEqual(expected)
    }
  }

  it('puts the raw column ID on every header and body cell, and nowhere else', async () => {
    mountGrid({
      cellErrors: [
        { rowId: 'build', columnId: 'estimate', message: 'Not saved.' },
      ],
    })
    expectHooks([
      ['task', null],
      ['owner', null],
      ['estimate', null],
    ])
    expect(query('[role="rowheader"]').getAttribute('data-column-id')).toBe(
      'task',
    )

    await key(query('tbody tr:nth-child(2) td:last-child'), 'Enter')
    expect(editorInput().hasAttribute('data-column-id')).toBe(false)
    expect(
      query('[data-part="cell-error"]').hasAttribute('data-column-id'),
    ).toBe(false)
    // Only the header and body cells: 3 columns by 1 + 3 rows.
    expect(document.querySelectorAll('[data-column-id]')).toHaveLength(12)
  })

  it('leaves the empty cell without hooks', () => {
    mountGrid({
      data: [],
      columns: [{ ...TASK_COLUMN, align: 'end' }],
    })
    expect(hooks(headerCells())).toEqual([['task', 'end']])
    expect(hooks([query('[data-part="empty"]')])).toEqual([[null, null]])
  })

  it('round-trips an ID with spaces, quotes and markup characters', () => {
    const id = ` unit "price" <b>'&amp;' `
    mountGrid({ columns: [TASK_COLUMN, { ...OWNER_COLUMN, id }] })
    expectHooks([
      ['task', null],
      [id, null],
    ])
  })

  it('reflects start and end only', () => {
    // An untyped caller: the type rejects these values.
    const untyped = (align: unknown) =>
      ({ ...OWNER_COLUMN, id: String(align), align }) as DataGridColumnDef<Task>
    mountGrid({
      columns: [
        { ...TASK_COLUMN, align: 'start' },
        { ...ESTIMATE_COLUMN, align: 'end' },
        { ...OWNER_COLUMN, align: undefined },
        untyped('right'),
        untyped('center'),
        untyped(''),
        untyped(null),
      ],
    })
    expectHooks([
      ['task', 'start'],
      ['estimate', 'end'],
      ['owner', null],
      ['right', null],
      ['center', null],
      ['', null],
      ['null', null],
    ])
  })

  it('moves and updates both hooks with their column', async () => {
    const estimate = Object.freeze({
      ...ESTIMATE_COLUMN,
      align: 'end',
    } as const)
    const initial = Object.freeze([TASK_COLUMN, OWNER_COLUMN, estimate])
    const { columns } = mountGrid({ columns: initial })
    expectHooks([
      ['task', null],
      ['owner', null],
      ['estimate', 'end'],
    ])

    columns.value = Object.freeze([estimate, TASK_COLUMN, OWNER_COLUMN])
    await settle()
    expectHooks([
      ['estimate', 'end'],
      ['task', null],
      ['owner', null],
    ])

    const inserted = Object.freeze({
      id: 'name-copy',
      header: 'Name',
      accessorKey: 'name',
      align: 'start',
    } as const)
    columns.value = Object.freeze([
      TASK_COLUMN,
      inserted,
      Object.freeze({ ...estimate, align: undefined }),
      OWNER_COLUMN,
    ])
    await settle()
    expectHooks([
      ['task', null],
      ['name-copy', 'start'],
      ['estimate', null],
      ['owner', null],
    ])
    expect(initial).toEqual([TASK_COLUMN, OWNER_COLUMN, estimate])
  })
})

describe('GhostDataGrid navigation', () => {
  it('moves real focus with the arrow keys and stops at the boundaries', async () => {
    mountGrid()
    cell('Design', 'Task').focus()
    await key(cell('Design', 'Task'), 'ArrowDown')
    expect(document.activeElement).toBe(cell('Build', 'Task'))
    await key(cell('Build', 'Task'), 'End')
    expect(document.activeElement).toBe(cell('Build', 'Estimate'))
    const blocked = await key(cell('Build', 'Estimate'), 'ArrowRight')
    expect(blocked.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(cell('Build', 'Estimate'))
    await key(cell('Build', 'Estimate'), 'ArrowDown')
    expect(document.activeElement).toBe(cell('Test', 'Estimate'))
    await key(cell('Test', 'Estimate'), 'ArrowDown')
    expect(document.activeElement).toBe(cell('Test', 'Estimate'))
    await key(cell('Test', 'Estimate'), 'Home', { ctrlKey: true })
    expect(document.activeElement).toBe(cell('Design', 'Task'))
    await key(cell('Design', 'Task'), 'End', { ctrlKey: true })
    expect(document.activeElement).toBe(cell('Test', 'Estimate'))
    expect(tabbable()).toEqual([cell('Test', 'Estimate')])
  })

  it('leaves unhandled keys to the browser', async () => {
    mountGrid()
    cell('Build', 'Owner').focus()
    for (const name of [' ', 'a', 'Delete', 'Backspace', 'Escape']) {
      const event = await key(cell('Build', 'Owner'), name)
      expect(event.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(cell('Build', 'Owner'))
    }
    const shifted = await key(cell('Build', 'Owner'), 'ArrowDown', {
      shiftKey: true,
    })
    expect(shifted.defaultPrevented).toBe(false)
    const meta = await key(cell('Build', 'Owner'), 'Home', { metaKey: true })
    expect(meta.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(cell('Build', 'Owner'))
    expect(editor()).toBeNull()
  })

  it('focusCell moves focus and the Tab stop, and reports missing cells', async () => {
    const { grid } = mountGrid()
    byId('before').focus()
    expect(
      required(grid.value, 'grid').focusCell({
        rowId: 'test',
        columnId: 'owner',
      }),
    ).toBe(true)
    expect(document.activeElement).toBe(cell('Test', 'Owner'))
    await settle()
    expect(tabbable()).toEqual([cell('Test', 'Owner')])
    expect(
      required(grid.value, 'grid').focusCell({
        rowId: 'nope',
        columnId: 'owner',
      }),
    ).toBe(false)
    expect(document.activeElement).toBe(cell('Test', 'Owner'))
  })
})

describe('GhostDataGrid pointer activation', () => {
  it('activates on a completed click and opens on a second press (E2)', async () => {
    mountGrid()
    const target = cell('Build', 'Estimate')
    const down = await click(target)
    // The press itself never moves focus; the completed click does.
    expect(down.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(target)
    expect(editor()).toBeNull()
    await click(target)
    expect(document.activeElement).toBe(editor())
  })

  it('does nothing further on a second press of a read-only cell', async () => {
    mountGrid()
    await click(cell('Build', 'Owner'))
    await click(cell('Build', 'Owner'))
    expect(document.activeElement).toBe(cell('Build', 'Owner'))
    expect(editor()).toBeNull()
  })

  it('a press that does not complete as a click leaves focus unchanged', async () => {
    mountGrid()
    cell('Design', 'Task').focus()
    cell('Test', 'Owner').dispatchEvent(
      new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        button: 0,
      }),
    )
    await settle()
    expect(document.activeElement).toBe(cell('Design', 'Task'))
    expect(tabbable()).toEqual([cell('Design', 'Task')])
  })
})

describe('GhostDataGrid editing', () => {
  async function openBuildEstimate(harness?: Harness) {
    cell('Build', 'Estimate').focus()
    await key(cell('Build', 'Estimate'), 'Enter')
    return harness
  }

  it('opens a labeled editor with the whole draft selected (E1, E8)', async () => {
    mountGrid()
    await openBuildEstimate()
    const input = editorInput()
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe('3')
    expect(input.selectionStart).toBe(0)
    expect(input.selectionEnd).toBe(1)
    expect(input.getAttribute('aria-label')).toBe('Estimate, Build')
    expect(input.getAttribute('inputmode')).toBe('numeric')
    expect(input.getAttribute('enterkeyhint')).toBe('done')
    expect(input.getAttribute('autocomplete')).toBe('off')
    // The editor is the only Tab stop while editing.
    expect(tabbable()).toEqual([input])
    expect(cell('Build', 'Estimate').getAttribute('data-editing')).toBe('true')
  })

  it('F2 opens too; Enter and F2 do nothing on read-only cells', async () => {
    mountGrid()
    cell('Build', 'Task').focus()
    const enter = await key(cell('Build', 'Task'), 'Enter')
    await key(cell('Build', 'Task'), 'F2')
    expect(enter.defaultPrevented).toBe(false)
    expect(editor()).toBeNull()
    expect(document.activeElement).toBe(cell('Build', 'Task'))
    cell('Build', 'Estimate').focus()
    await key(cell('Build', 'Estimate'), 'F2')
    expect(document.activeElement).toBe(editor())
  })

  it('uses a custom editorLabel', async () => {
    mountGrid({
      columns: [
        TASK_COLUMN,
        {
          ...ESTIMATE_COLUMN,
          editorLabel: ({ rowHeaderText, column }) =>
            `Schätzung (${column.id}), ${rowHeaderText ?? ''}`,
        },
      ],
    })
    await openBuildEstimate()
    expect(editorInput().getAttribute('aria-label')).toBe(
      'Schätzung (estimate), Build',
    )
  })

  it('Enter closes, returns focus to the cell, then emits once (E3)', async () => {
    let focusAtEmit: Element | null = null
    let editorAtEmit: HTMLInputElement | null = null
    const { requests } = mountGrid({
      onEditRequest: () => {
        focusAtEmit = document.activeElement
        editorAtEmit = editor()
      },
    })
    await openBuildEstimate()
    await type('8')
    await key(editorInput(), 'Enter')
    expect(requests).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        draftText: '8',
      },
    ])
    expect(focusAtEmit).toBe(cell('Build', 'Estimate'))
    expect(editorAtEmit).not.toBeNull()
    expect(editor()).toBeNull()
    expect(document.activeElement).toBe(cell('Build', 'Estimate'))
    // The grid never changes the displayed value itself.
    expect(cell('Build', 'Estimate').textContent.trim()).toBe('3')
  })

  it('emits nothing for an unchanged draft, Escape, or focus loss', async () => {
    const { requests } = mountGrid()
    await openBuildEstimate()
    await key(editorInput(), 'Enter')
    expect(document.activeElement).toBe(cell('Build', 'Estimate'))

    await key(cell('Build', 'Estimate'), 'Enter')
    await type('8')
    const escape = await key(editorInput(), 'Escape')
    expect(escape.defaultPrevented).toBe(true)
    expect(editor()).toBeNull()
    expect(document.activeElement).toBe(cell('Build', 'Estimate'))

    await key(cell('Build', 'Estimate'), 'Enter')
    await type('8')
    byId('after').focus()
    await settle()
    expect(editor()).toBeNull()
    // Focus is not reclaimed; the cell stays the re-entry target.
    expect(document.activeElement).toBe(document.querySelector('#after'))
    expect(tabbable()).toEqual([cell('Build', 'Estimate')])
    expect(requests).toEqual([])
  })

  it('counts a trailing space as a change (E4)', async () => {
    const { requests } = mountGrid()
    await openBuildEstimate()
    await type('3 ')
    await key(editorInput(), 'Enter')
    expect(requests.map((request) => request.draftText)).toEqual(['3 '])
  })

  it('Tab proposes during keydown and keeps the editor until focus leaves', async () => {
    const { requests } = mountGrid()
    await openBuildEstimate()
    await type('8')
    const tab = await key(editorInput(), 'Tab')
    expect(tab.defaultPrevented).toBe(false)
    expect(requests).toHaveLength(1)
    // The browser's default focus move starts from the still-mounted editor.
    expect(editor()).not.toBeNull()
    expect(cell('Build', 'Estimate').getAttribute('tabindex')).toBe('-1')
    byId('after').focus()
    await settle()
    expect(editor()).toBeNull()
    expect(tabbable()).toEqual([cell('Build', 'Estimate')])
    expect(requests).toHaveLength(1)
  })

  it.each(['Enter', 'Escape'])(
    'closes the editor onto its cell when something cancels Tab, so %s works again',
    async (nextKey) => {
      const { requests } = mountGrid()
      await openBuildEstimate()
      await type('8')
      // A focus trap whose only Tab stop is the editor cancels Tab like this.
      const trap = (event: KeyboardEvent) => {
        if (event.key === 'Tab') event.preventDefault()
      }
      document.addEventListener('keydown', trap)
      try {
        await key(editorInput(), 'Tab')
      } finally {
        document.removeEventListener('keydown', trap)
      }
      await afterKeydown()
      expect(requests.map((request) => request.draftText)).toEqual(['8'])
      expect(editor()).toBeNull()
      expect(document.activeElement).toBe(cell('Build', 'Estimate'))
      expect(tabbable()).toEqual([cell('Build', 'Estimate')])

      await key(cell('Build', 'Estimate'), 'Enter')
      await type('9')
      await key(editorInput(), nextKey)
      expect(editor()).toBeNull()
      expect(requests).toHaveLength(nextKey === 'Enter' ? 2 : 1)
    },
  )

  it.each([
    ['Tab from the last stop', { shiftKey: false }],
    ['Shift+Tab from the first stop', { shiftKey: true }],
  ])(
    'proposes once when a focus trap wraps focus: %s',
    async (_name, { shiftKey }) => {
      const requests: DataGridEditRequest[] = []
      const Trap = defineComponent({
        setup() {
          const root = ref<HTMLElement | null>(null)
          useFocusScope(root, { trapped: true, autoFocus: false })
          const other = h('button', { id: 'other' }, 'Close')
          const grid = h(GhostDataGrid<Task>, {
            'aria-label': 'Sprint tasks',
            data: TASKS,
            columns: COLUMNS,
            getRowId: (task: Task) => task.id,
            onEditRequest: (request: DataGridEditRequest) => {
              requests.push(request)
            },
          })
          return () =>
            h('div', { ref: root }, shiftKey ? [grid, other] : [other, grid])
        },
      })
      mounted = mount(Trap, { attachTo: document.body })

      await openBuildEstimate()
      await type('8')
      const tab = await key(editorInput(), 'Tab', { shiftKey })
      await afterKeydown()
      expect(tab.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(byId('other'))
      expect(requests.map((request) => request.draftText)).toEqual(['8'])
      expect(editor()).toBeNull()
      expect(tabbable()).toEqual([cell('Build', 'Estimate')])

      // An unchanged draft still proposes nothing.
      await openBuildEstimate()
      await key(editorInput(), 'Tab', { shiftKey })
      expect(document.activeElement).toBe(byId('other'))
      expect(requests).toHaveLength(1)
    },
  )

  it('still discards when focus leaves after another key, or after a Tab outside the editor', async () => {
    const { requests } = mountGrid()
    const moveAway = () => {
      byId('after').focus()
    }
    await openBuildEstimate()
    await type('8')
    // An app shortcut that moves focus is not a Tab out of the editor.
    document.addEventListener('keydown', moveAway, {
      capture: true,
      once: true,
    })
    await key(editorInput(), 'k', { ctrlKey: true })
    await settle()
    expect(editor()).toBeNull()

    await openBuildEstimate()
    await type('8')
    document.addEventListener('keydown', moveAway, {
      capture: true,
      once: true,
    })
    await key(byId('before'), 'Tab')
    await settle()
    expect(editor()).toBeNull()
    expect(requests).toEqual([])
  })

  it('listens on the window only while an editor is open', async () => {
    const added = vi.spyOn(window, 'addEventListener')
    const removed = vi.spyOn(window, 'removeEventListener')
    const count = (spy: typeof added | typeof removed) =>
      spy.mock.calls.filter(([name]) => name === 'keydown').length
    mountGrid()
    expect(count(added)).toBe(0)
    await openBuildEstimate()
    expect([count(added), count(removed)]).toEqual([1, 0])
    await key(editorInput(), 'Escape')
    expect([count(added), count(removed)]).toEqual([1, 1])
    await openBuildEstimate()
    mounted?.unmount()
    mounted = undefined
    expect([count(added), count(removed)]).toEqual([2, 2])
  })

  it('leaves focus with the app when a canceled Tab moved it', async () => {
    mountGrid()
    await openBuildEstimate()
    const trap = (event: KeyboardEvent) => {
      event.preventDefault()
      byId('before').focus()
    }
    document.addEventListener('keydown', trap, { once: true })
    await key(editorInput(), 'Tab')
    await afterKeydown()
    expect(editor()).toBeNull()
    expect(document.activeElement).toBe(byId('before'))
  })

  it('ignores keys that belong to an IME composition', async () => {
    const { requests } = mountGrid()
    await openBuildEstimate()
    await type('8')
    const composingEnter = await key(editorInput(), 'Enter', {
      isComposing: true,
    })
    const composingEscape = await key(editorInput(), 'Escape', {
      isComposing: true,
    })
    expect(composingEnter.defaultPrevented).toBe(false)
    expect(composingEscape.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(editor())
    expect(requests).toEqual([])
    await key(editorInput(), 'Enter')
    expect(requests).toHaveLength(1)
  })

  it('discards without emitting when focusCell moves focus', async () => {
    const { grid, requests } = mountGrid()
    await openBuildEstimate()
    await type('8')
    required(grid.value, 'grid').focusCell({
      rowId: 'design',
      columnId: 'owner',
    })
    await settle()
    expect(editor()).toBeNull()
    expect(document.activeElement).toBe(cell('Design', 'Owner'))
    expect(requests).toEqual([])
  })

  it('a press on another cell discards the draft and focuses that cell', async () => {
    const { requests } = mountGrid()
    await openBuildEstimate()
    await type('8')
    await click(cell('Test', 'Owner'))
    expect(editor()).toBeNull()
    expect(document.activeElement).toBe(cell('Test', 'Owner'))
    expect(requests).toEqual([])
  })

  it('selecting text that ends on the cell padding keeps the draft', async () => {
    const { requests } = mountGrid()
    await openBuildEstimate()
    await type('8')
    // The browser sends the click of such a drag to the cell itself.
    const press = { bubbles: true, cancelable: true, button: 0 }
    editorInput().dispatchEvent(new MouseEvent('mousedown', press))
    cell('Build', 'Estimate').dispatchEvent(new MouseEvent('click', press))
    await settle()
    expect(editorInput().value).toBe('8')
    expect(document.activeElement).toBe(editor())

    // A press that begins on the padding is outside the editor (E5).
    await click(cell('Build', 'Estimate'))
    expect(editor()).toBeNull()
    expect(requests).toEqual([])
  })

  it('keeps focus on the edited cell after an accepted reorder', async () => {
    mountGrid({
      onEditRequest: (request, harness) => {
        const estimate = Number(request.draftText)
        harness.data.value = [...harness.data.value]
          .map((task) =>
            task.id === request.rowId ? { ...task, estimate } : task,
          )
          .sort((a, b) => a.estimate - b.estimate)
      },
    })
    await openBuildEstimate()
    await type('8')
    await key(editorInput(), 'Enter')
    await settle()
    const rows = [...document.querySelectorAll('tbody [role="row"]')].map(
      (row) => row.querySelector('[role="rowheader"]')?.textContent.trim(),
    )
    expect(rows).toEqual(['Design', 'Test', 'Build'])
    expect(document.activeElement).toBe(cell('Build', 'Estimate'))
    expect(cell('Build', 'Estimate').textContent.trim()).toBe('8')
    await key(cell('Build', 'Estimate'), 'ArrowUp')
    expect(document.activeElement).toBe(cell('Test', 'Estimate'))
  })

  it('reopens a rejected edit from the current value (E6)', async () => {
    const { cellErrors } = mountGrid({
      onEditRequest: (request, harness) => {
        harness.cellErrors.value = [
          {
            rowId: request.rowId,
            columnId: request.columnId,
            message: 'Build estimate not saved: too high.',
          },
        ]
      },
    })
    await openBuildEstimate()
    await type('8')
    await key(editorInput(), 'Enter')
    await settle()
    const target = cell('Build', 'Estimate')
    expect(cellErrors.value).toHaveLength(1)
    expect(target.getAttribute('data-invalid')).toBe('true')
    const describedBy = required(
      target.getAttribute('aria-describedby'),
      'aria-describedby',
    )
    expect(byId(describedBy).textContent.trim()).toBe(
      'Build estimate not saved: too high.',
    )
    expect(target.textContent).toMatch(/^\s*3 Build estimate not saved/)
    await key(target, 'Enter')
    expect(editorInput().value).toBe('3')
    expect(editorInput().getAttribute('aria-invalid')).toBe('true')
    expect(editorInput().getAttribute('aria-describedby')).toBe(describedBy)
  })
})

describe('GhostDataGrid editOnType', () => {
  function mountTypingGrid(
    options: Parameters<typeof mountGrid>[0] = {},
  ): Harness {
    return mountGrid({ ...options, attrs: { editOnType: true } })
  }

  const estimate = () => cell('Build', 'Estimate')

  async function press(eventKey: string, init?: KeyboardEventInit) {
    estimate().focus()
    return key(estimate(), eventKey, init)
  }

  it('a printable key opens the editor with that character and the caret after it', async () => {
    const { requests } = mountTypingGrid()
    // Shift only picks the character. A key can also type a character outside
    // the basic plane, or two code points at once.
    for (const [eventKey, init] of [
      ['8', {}],
      ['H', { shiftKey: true }],
      ['é', {}],
      ['\u{1f600}', {}],
      ['\u0644\u0627', {}],
    ] as const) {
      const event = await press(eventKey, init)
      // The grid writes the character, so the browser must not add it again.
      expect(event.defaultPrevented, eventKey).toBe(true)
      const input = editorInput()
      expect(document.activeElement, eventKey).toBe(input)
      expect(input.value, eventKey).toBe(eventKey)
      expect(input.selectionStart, eventKey).toBe(eventKey.length)
      expect(input.selectionEnd, eventKey).toBe(eventKey.length)
      await key(input, 'Escape')
      expect(document.activeElement, eventKey).toBe(estimate())
      expect(estimate().textContent.trim(), eventKey).toBe('3')
    }
    expect(requests).toEqual([])
  })

  it('proposes the typed text once, against the stored value', async () => {
    const { requests } = mountTypingGrid()
    await press('8')
    await key(editorInput(), 'Enter')
    expect(requests).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        draftText: '8',
      },
    ])
    // Typing the stored value again is no change.
    await press('3')
    await key(editorInput(), 'Enter')
    expect(requests).toHaveLength(1)
  })

  it('Delete and Backspace open an empty editor; Enter then proposes the empty text', async () => {
    for (const eventKey of ['Delete', 'Backspace']) {
      const { requests } = mountTypingGrid()
      const event = await press(eventKey)
      expect(event.defaultPrevented, eventKey).toBe(true)
      expect(editorInput().value, eventKey).toBe('')
      expect(document.activeElement, eventKey).toBe(editorInput())
      await key(editorInput(), 'Escape')
      expect(requests, eventKey).toEqual([])
      expect(estimate().textContent.trim(), eventKey).toBe('3')

      await press(eventKey)
      await key(editorInput(), 'Enter')
      expect(requests, eventKey).toEqual([
        {
          rowId: 'build',
          columnId: 'estimate',
          previousValue: 3,
          draftText: '',
        },
      ])
      mounted?.unmount()
    }
  })

  it('a dead key or an input method key opens an empty editor and stays with the browser', async () => {
    mountTypingGrid()
    const cases: [string, KeyboardEventInit?][] = [
      ['Dead'],
      ['Process'],
      // Some engines name the physical key and only keyCode shows the IME.
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- exercises the legacy `keyCode` IME signal; see is-ime-composing.ts.
      ['k', { keyCode: 229 }],
    ]
    for (const [eventKey, init] of cases) {
      const event = await press(eventKey, init)
      expect(event.defaultPrevented, eventKey).toBe(false)
      expect(document.activeElement, eventKey).toBe(editorInput())
      expect(editorInput().value, eventKey).toBe('')
      await key(editorInput(), 'Escape')
    }
  })

  it('replaces a rejected draft; Enter and F2 still reopen it', async () => {
    mountTypingGrid({
      cellErrors: [
        {
          rowId: 'build',
          columnId: 'estimate',
          message: 'Build estimate not saved: enter a whole number of days.',
          draftText: '1o',
        },
      ],
    })
    await press('7')
    expect(editorInput().value).toBe('7')
    await key(editorInput(), 'Escape')
    for (const eventKey of ['Enter', 'F2']) {
      await press(eventKey)
      expect(editorInput().value, eventKey).toBe('1o')
      expect(editorInput().selectionStart, eventKey).toBe(0)
      expect(editorInput().selectionEnd, eventKey).toBe(2)
      await key(editorInput(), 'Escape')
    }
  })

  it('a character typed with AltGraph counts as printable', async () => {
    mountTypingGrid()
    // Windows reports AltGraph as Ctrl and Alt together.
    const event = await press('€', {
      ctrlKey: true,
      altKey: true,
      modifierAltGraph: true,
    })
    expect(event.defaultPrevented).toBe(true)
    expect(editorInput().value).toBe('€')
  })

  it('leaves Space, chords, named keys and read-only cells to the browser', async () => {
    mountTypingGrid()
    const cases: [string, KeyboardEventInit?][] = [
      [' '],
      [' ', { shiftKey: true }],
      ['Delete', { shiftKey: true }],
      ['Backspace', { shiftKey: true }],
      ['c', { ctrlKey: true }],
      ['v', { metaKey: true }],
      ['å', { altKey: true }],
      ['Dead', { altKey: true }],
      ['Delete', { ctrlKey: true }],
      ['Backspace', { altKey: true }],
      ['Shift', { shiftKey: true }],
      ['Escape'],
      ['F1'],
      ['Insert'],
      ['Unidentified'],
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- exercises the legacy `keyCode` IME signal; see is-ime-composing.ts.
      ['Enter', { keyCode: 229, shiftKey: true }],
    ]
    for (const [eventKey, init] of cases) {
      const event = await press(eventKey, init)
      expect(event.defaultPrevented, eventKey).toBe(false)
      expect(editor(), eventKey).toBeNull()
      expect(document.activeElement, eventKey).toBe(estimate())
    }
    const owner = cell('Build', 'Owner')
    owner.focus()
    for (const eventKey of ['x', 'Delete', 'Backspace', 'Process']) {
      const event = await key(owner, eventKey)
      expect(event.defaultPrevented, eventKey).toBe(false)
      expect(editor(), eventKey).toBeNull()
    }
    expect(document.activeElement).toBe(owner)
  })

  it('is off by default on an editable cell', async () => {
    mountGrid()
    for (const eventKey of ['8', 'Delete', 'Backspace', 'Dead', 'Process']) {
      const event = await press(eventKey)
      expect(event.defaultPrevented, eventKey).toBe(false)
      expect(editor(), eventKey).toBeNull()
    }
  })
})

describe('GhostDataGrid reopening from draftText', () => {
  const MESSAGE = 'Build estimate not saved: enter 1 to 10 days.'
  const buildError = (draftText?: string): DataGridCellError =>
    draftText === undefined
      ? { rowId: 'build', columnId: 'estimate', message: MESSAGE }
      : { rowId: 'build', columnId: 'estimate', message: MESSAGE, draftText }

  /* Rejects every proposal and hands its text back, as the guide shows. */
  function mountRejecting() {
    return mountGrid({
      onEditRequest: (request, harness) => {
        harness.cellErrors.value = Object.freeze([
          Object.freeze({
            rowId: request.rowId,
            columnId: request.columnId,
            message: MESSAGE,
            draftText: request.draftText,
          }),
        ])
      },
    })
  }

  async function reject(text: string) {
    const target = cell('Build', 'Estimate')
    target.focus()
    await key(target, 'Enter')
    await type(text)
    await key(editorInput(), 'Enter')
    await settle()
  }

  const selection = () => [
    editorInput().selectionStart,
    editorInput().selectionEnd,
  ]

  it('Enter, F2 and a second press open the rejected text wholly selected', async () => {
    mountRejecting()
    await reject('12')
    const target = cell('Build', 'Estimate')
    expect(document.activeElement).toBe(target)
    expect(target.textContent).toMatch(/^\s*3 /)

    await key(target, 'Enter')
    expect(document.activeElement).toBe(editorInput())
    expect(editorInput().value).toBe('12')
    expect(selection()).toEqual([0, 2])
    expect(editorInput().getAttribute('aria-invalid')).toBe('true')
    const describedBy = required(
      editorInput().getAttribute('aria-describedby'),
      'aria-describedby',
    )
    expect(byId(describedBy).textContent.trim()).toBe(MESSAGE)
    await key(editorInput(), 'Escape')

    await key(target, 'F2')
    expect(editorInput().value).toBe('12')
    expect(selection()).toEqual([0, 2])
    await key(editorInput(), 'Escape')

    await click(target)
    expect(document.activeElement).toBe(editorInput())
    expect(editorInput().value).toBe('12')
    expect(selection()).toEqual([0, 2])
  })

  it('Enter on the untouched reopened text proposes it again, once', async () => {
    const { requests } = mountRejecting()
    await reject('12')
    await key(cell('Build', 'Estimate'), 'Enter')
    await key(editorInput(), 'Enter')
    expect(requests).toHaveLength(2)
    expect(requests[1]).toEqual({
      rowId: 'build',
      columnId: 'estimate',
      previousValue: 3,
      draftText: '12',
    })
    expect(document.activeElement).toBe(cell('Build', 'Estimate'))
  })

  it('Tab on the untouched reopened text proposes it again, once', async () => {
    const { requests } = mountRejecting()
    await reject('12')
    await key(cell('Build', 'Estimate'), 'Enter')
    await key(editorInput(), 'Tab')
    byId('after').focus()
    await settle()
    expect(requests).toHaveLength(2)
    expect(requests[1]).toEqual({
      rowId: 'build',
      columnId: 'estimate',
      previousValue: 3,
      draftText: '12',
    })
  })

  it('retyping the stored value gives up on the rejected text with one proposal', async () => {
    const { requests, cellErrors } = mountGrid({
      cellErrors: [buildError('12')],
      onEditRequest: (request, harness) => {
        // Text that parses to the stored value: remove the entry, skip the save.
        if (Number(request.draftText) === request.previousValue) {
          harness.cellErrors.value = []
        }
      },
    })
    const target = cell('Build', 'Estimate')
    target.focus()
    await key(target, 'Enter')
    expect(editorInput().value).toBe('12')
    await type('3')
    await key(editorInput(), 'Enter')
    await settle()
    expect(requests).toEqual([
      {
        rowId: 'build',
        columnId: 'estimate',
        previousValue: 3,
        draftText: '3',
      },
    ])
    expect(cellErrors.value).toEqual([])
    expect(target.hasAttribute('data-invalid')).toBe(false)
    expect(document.activeElement).toBe(target)
    // Without the entry the next opening is an ordinary E4 session.
    await key(target, 'Enter')
    expect(editorInput().value).toBe('3')
    await key(editorInput(), 'Enter')
    expect(requests).toHaveLength(1)
  })

  it('reads the entry once: later changes leave the value and selection alone', async () => {
    const { cellErrors } = mountGrid({ cellErrors: [buildError('12')] })
    const target = cell('Build', 'Estimate')
    target.focus()
    await key(target, 'Enter')
    const input = editorInput()
    await type('125')
    input.setSelectionRange(1, 2)

    cellErrors.value = [
      {
        rowId: 'build',
        columnId: 'estimate',
        message: 'Changed.',
        draftText: '99',
      },
    ]
    await settle()
    expect(editorInput()).toBe(input)
    expect(input.value).toBe('125')
    expect(selection()).toEqual([1, 2])
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(
      byId(
        required(input.getAttribute('aria-describedby'), 'describedby'),
      ).textContent.trim(),
    ).toBe('Changed.')

    cellErrors.value = []
    await settle()
    expect(input.value).toBe('125')
    expect(selection()).toEqual([1, 2])
    expect(input.hasAttribute('aria-invalid')).toBe(false)
    expect(input.hasAttribute('aria-describedby')).toBe(false)

    cellErrors.value = [buildError('77')]
    await settle()
    expect(input.value).toBe('125')
    expect(selection()).toEqual([1, 2])
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(input)
  })

  it('an entry that arrives while the editor is open does not replace the draft', async () => {
    const { cellErrors } = mountGrid()
    const target = cell('Build', 'Estimate')
    target.focus()
    await key(target, 'Enter')
    await type('8')
    cellErrors.value = [buildError('12')]
    await settle()
    expect(editorInput().value).toBe('8')
    expect(editorInput().getAttribute('aria-invalid')).toBe('true')
  })

  it('after focusCell or an outside press discards, the next opening starts from draftText', async () => {
    const { grid, requests } = mountGrid({ cellErrors: [buildError('12')] })
    const target = cell('Build', 'Estimate')
    target.focus()
    await key(target, 'Enter')
    await type('15')
    required(grid.value, 'grid').focusCell({
      rowId: 'build',
      columnId: 'estimate',
    })
    await settle()
    expect(editor()).toBeNull()
    await key(target, 'Enter')
    expect(editorInput().value).toBe('12')

    await type('15')
    await click(cell('Test', 'Owner'))
    expect(editor()).toBeNull()
    target.focus()
    await key(target, 'Enter')
    expect(editorInput().value).toBe('12')
    expect(requests).toEqual([])
  })

  it('Escape emits nothing and leaves cellErrors and data unchanged', async () => {
    const errors = Object.freeze([Object.freeze(buildError('12'))])
    const { requests, cellErrors, data } = mountGrid({ cellErrors: errors })
    const target = cell('Build', 'Estimate')
    target.focus()
    await key(target, 'Enter')
    await type('15')
    await key(editorInput(), 'Escape')
    expect(document.activeElement).toBe(target)
    expect(target.textContent).toMatch(/^\s*3 /)
    expect(requests).toEqual([])
    expect(cellErrors.value).toBe(errors)
    expect(cellErrors.value[0]).toEqual(buildError('12'))
    expect(data.value).toBe(TASKS)
    await key(target, 'Enter')
    expect(editorInput().value).toBe('12')
  })

  it('announces a new entry with draftText once; changing only draftText announces nothing', async () => {
    const { cellErrors } = mountGrid()
    const status = query('[data-part="status"]')
    cellErrors.value = [buildError('12')]
    await settle()
    expect(status.textContent.trim()).toBe(MESSAGE)
    expect(status.textContent).not.toContain('12')

    const changes: MutationRecord[] = []
    const observer = new MutationObserver((records) => changes.push(...records))
    observer.observe(status, {
      childList: true,
      characterData: true,
      subtree: true,
    })
    cellErrors.value = [buildError('99')]
    await settle()
    cellErrors.value = [buildError()]
    await settle()
    observer.disconnect()
    expect(changes).toEqual([])
    expect(status.textContent.trim()).toBe(MESSAGE)
  })
})

describe('GhostDataGrid hydration', () => {
  it('hydrates column hooks with a special-character ID without a mismatch', async () => {
    const { createSSRApp } = await import('vue')
    const { renderToString } = await import('vue/server-renderer')
    const id = `unit "price" <b>'&amp;'`
    const app = () =>
      createSSRApp({
        render: () =>
          h(
            GhostDataGrid<Task>,
            {
              'aria-label': 'Sprint tasks',
              data: TASKS,
              columns: [TASK_COLUMN, { ...ESTIMATE_COLUMN, id, align: 'end' }],
              getRowId: (task: Task) => task.id,
            },
            { empty: () => 'No tasks.' },
          ),
      })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(app())
    document.body.append(container)
    const cells = () =>
      [...container.querySelectorAll('[data-align="end"]')].map((cell) =>
        cell.getAttribute('data-column-id'),
      )
    // The header cell and one cell per row, already in the server markup.
    expect(cells()).toEqual([id, id, id, id])
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const instance = app()
    instance.mount(container)
    await nextTick()
    expect([...warn.mock.calls, ...error.mock.calls]).toEqual([])
    expect(cells()).toEqual([id, id, id, id])
    instance.unmount()
  })

  it('hydrates an entry with draftText without warnings or an editor', async () => {
    const { createSSRApp } = await import('vue')
    const { renderToString } = await import('vue/server-renderer')
    const app = () =>
      createSSRApp({
        render: () =>
          h(
            GhostDataGrid<Task>,
            {
              'aria-label': 'Sprint tasks',
              data: TASKS,
              columns: COLUMNS,
              getRowId: (task: Task) => task.id,
              cellErrors: [
                {
                  rowId: 'build',
                  columnId: 'estimate',
                  message: 'Build estimate not saved.',
                  draftText: '12',
                },
              ],
            },
            { empty: () => 'No tasks.' },
          ),
      })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(app())
    document.body.append(container)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const instance = app()
    instance.mount(container)
    await nextTick()
    const logged = [...warn.mock.calls, ...error.mock.calls].map((call) =>
      String(call[0]),
    )
    expect(logged).toEqual([])
    expect(container.querySelector('input')).toBeNull()
    instance.unmount()
  })
})

describe('GhostDataGrid status announcements', () => {
  const status = () => query('[data-part="status"]')

  it('announces each new error once, but not errors present at mount', async () => {
    const initial = {
      rowId: 'design',
      columnId: 'estimate',
      message: 'Design estimate is stale.',
    }
    const { cellErrors } = mountGrid({ cellErrors: [initial] })
    expect(status().getAttribute('role')).toBe('status')
    expect(status().getAttribute('aria-live')).toBe('polite')
    expect(gridElement().contains(status())).toBe(false)
    expect(status().textContent.trim()).toBe('')
    cellErrors.value = [
      initial,
      {
        rowId: 'build',
        columnId: 'estimate',
        message: 'Build estimate not saved.',
      },
    ]
    await settle()
    expect(status().textContent.trim()).toBe('Build estimate not saved.')
    // Re-rendering with the same entries does not announce again.
    cellErrors.value = [...cellErrors.value]
    await settle()
    expect(status().textContent.trim()).toBe('Build estimate not saved.')
  })

  it('ignores entries for cells that do not exist', async () => {
    const { cellErrors } = mountGrid()
    cellErrors.value = [
      { rowId: 'gone', columnId: 'estimate', message: 'Gone.' },
    ]
    await settle()
    expect(status().textContent.trim()).toBe('')
    expect(document.querySelector('[data-part="cell-error"]')).toBeNull()
  })
})

describe('GhostDataGrid updates and recovery', () => {
  it('external updates while focus is outside never move focus', async () => {
    const { data } = mountGrid()
    cell('Build', 'Owner').focus()
    byId('before').focus()
    data.value = [...data.value].reverse()
    await settle()
    expect(document.activeElement).toBe(document.querySelector('#before'))
    data.value = data.value.filter((task) => task.id !== 'build')
    await settle()
    expect(document.activeElement).toBe(document.querySelector('#before'))
    // Recovery picked the next surviving row in the pre-update order.
    expect(tabbable()).toEqual([cell('Design', 'Owner')])
  })

  it('moves focus to the recovered cell when the focused row is removed', async () => {
    const { data } = mountGrid()
    cell('Build', 'Owner').focus()
    data.value = data.value.filter((task) => task.id !== 'build')
    await settle()
    expect(document.activeElement).toBe(cell('Test', 'Owner'))
  })

  it('moves focus to the recovered column when the focused column is removed', async () => {
    const { columns } = mountGrid()
    cell('Build', 'Owner').focus()
    columns.value = columns.value.filter((column) => column.id !== 'owner')
    await settle()
    expect(document.activeElement).toBe(cell('Build', 'Estimate'))
  })

  it('keeps the editor and draft across insertion and reorder', async () => {
    const { data, requests } = mountGrid()
    cell('Build', 'Estimate').focus()
    await key(cell('Build', 'Estimate'), 'Enter')
    await type('8')
    editorInput().setSelectionRange(1, 1)
    data.value = [
      { id: 'plan', name: 'Plan', owner: 'Di', estimate: 1 },
      ...[...data.value].reverse(),
    ]
    await settle()
    expect(editor()).not.toBeNull()
    expect(document.activeElement).toBe(editor())
    expect(editorInput().value).toBe('8')
    await key(editorInput(), 'Enter')
    expect(requests.map((request) => request.draftText)).toEqual(['8'])
  })

  it('keeps the draft, caret and focus when the edited column becomes the row header', async () => {
    const { columns, requests } = mountGrid({
      columns: [ESTIMATE_COLUMN, OWNER_COLUMN],
    })
    const buildEstimate = () =>
      required(
        document.querySelectorAll<HTMLElement>(
          'tbody [data-column-id="estimate"]',
        )[1],
        'Build estimate',
      )
    buildEstimate().focus()
    await key(buildEstimate(), 'Enter')
    await type('845')
    editorInput().setSelectionRange(1, 2)
    const before = editorInput()

    columns.value = [{ ...ESTIMATE_COLUMN, rowHeader: true }, OWNER_COLUMN]
    await settle()
    expect(buildEstimate().tagName).toBe('TH')
    expect(editorInput()).not.toBe(before)
    expect(editorInput().value).toBe('845')
    expect(document.activeElement).toBe(editor())
    expect(editorInput().selectionStart).toBe(1)
    expect(editorInput().selectionEnd).toBe(2)

    await key(editorInput(), 'Enter')
    expect(requests.map((request) => request.draftText)).toEqual(['845'])
  })

  it('discards the draft and refocuses the cell when its value changes', async () => {
    const { data, requests } = mountGrid()
    cell('Build', 'Estimate').focus()
    await key(cell('Build', 'Estimate'), 'Enter')
    await type('8')
    data.value = data.value.map((task) =>
      task.id === 'build' ? { ...task, estimate: 4 } : task,
    )
    await settle()
    expect(editor()).toBeNull()
    expect(document.activeElement).toBe(cell('Build', 'Estimate'))
    expect(requests).toEqual([])
  })

  it('a fresh row object with the same value keeps the draft', async () => {
    const { data } = mountGrid()
    cell('Build', 'Estimate').focus()
    await key(cell('Build', 'Estimate'), 'Enter')
    await type('8')
    data.value = data.value.map((task) => ({ ...task }))
    await settle()
    expect(document.activeElement).toBe(editor())
    expect(editorInput().value).toBe('8')
  })

  it('removing the edited row discards and focuses the recovered cell', async () => {
    const { data, requests } = mountGrid()
    cell('Build', 'Estimate').focus()
    await key(cell('Build', 'Estimate'), 'Enter')
    await type('8')
    data.value = data.value.filter((task) => task.id !== 'build')
    await settle()
    expect(editor()).toBeNull()
    expect(document.activeElement).toBe(cell('Test', 'Estimate'))
    expect(requests).toEqual([])
  })

  it('leaves focus where the app moved it in the same update', async () => {
    const { data } = mountGrid({
      onEditRequest: () => {
        void nextTick(() => {
          byId('after').focus()
        })
      },
    })
    // Removing the focused row, then focusing an undo button.
    cell('Test', 'Owner').focus()
    data.value = data.value.filter((task) => task.id !== 'test')
    await nextTick()
    byId('after').focus()
    await settle()
    expect(document.activeElement).toBe(byId('after'))

    // Submitting an edit whose handler moves focus on.
    cell('Build', 'Estimate').focus()
    await key(cell('Build', 'Estimate'), 'Enter')
    await type('8')
    await key(editorInput(), 'Enter')
    await settle()
    expect(document.activeElement).toBe(byId('after'))
  })

  it('discards an open draft when the app moves focus out during an update (E5)', async () => {
    const { data, requests } = mountGrid()
    cell('Build', 'Estimate').focus()
    await key(cell('Build', 'Estimate'), 'Enter')
    await type('8')
    // Another row changes, so the edited cell and its editor survive.
    data.value = data.value.filter((task) => task.id !== 'test')
    void nextTick(() => {
      byId('after').focus()
    })
    await settle()
    await settle()
    expect(document.activeElement).toBe(byId('after'))
    expect(editor()).toBeNull()
    expect(requests).toEqual([])
    expect(tabbable()).toEqual([cell('Build', 'Estimate')])
  })

  it('focusCell moves focus into the grid for a row added in the same tick', async () => {
    const tasks = reactive([DESIGN])
    const { grid } = mountGrid({ data: tasks })
    byId('after').focus()
    tasks.push(BUILD)
    expect(grid.value?.focusCell({ rowId: 'build', columnId: 'owner' })).toBe(
      true,
    )
    await settle()
    expect(document.activeElement).toBe(cell('Build', 'Owner'))
  })

  it('removing the last row leaves a named, focusable empty grid', async () => {
    const { data } = mountGrid({ data: [DESIGN] })
    cell('Design', 'Owner').focus()
    data.value = []
    await settle()
    const grid = gridElement()
    expect(document.activeElement).toBe(grid)
    expect(grid.getAttribute('tabindex')).toBe('0')
    const empty = query('[data-part="empty"]')
    expect(empty.textContent.trim()).toBe('No tasks in this sprint.')
    expect(grid.getAttribute('aria-describedby')).toBe(empty.id)
    expect(tabbable()).toEqual([grid])
  })

  it('repopulating a focused empty grid focuses the first body cell', async () => {
    const { data } = mountGrid({ data: [] })
    gridElement().focus()
    data.value = TASKS
    await settle()
    expect(document.activeElement).toBe(cell('Design', 'Task'))
    expect(gridElement().hasAttribute('tabindex')).toBe(false)
    expect(tabbable()).toEqual([cell('Design', 'Task')])
  })

  it('repopulating while focus is outside only sets the entry target', async () => {
    const { data } = mountGrid({ data: [] })
    byId('before').focus()
    data.value = TASKS
    await settle()
    expect(document.activeElement).toBe(document.querySelector('#before'))
    expect(tabbable()).toEqual([cell('Design', 'Task')])
  })
})

describe('GhostDataGrid development warnings', () => {
  const codes = (spy: { mock: { calls: unknown[][] } }) =>
    spy.mock.calls.map((call) => /GHOST\d+/.exec(String(call[0]))?.[0])

  it('warns about a missing name and a missing empty slot', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGrid({ data: [], attrs: { 'aria-label': undefined }, empty: false })
    expect(codes(warn)).toEqual(
      expect.arrayContaining(['GHOST020', 'GHOST024']),
    )
  })

  it('warns once per duplicate ID and about multiple row headers', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGrid({
      data: [...TASKS, BUILD],
      columns: [...COLUMNS, { id: 'owner', header: 'Again', rowHeader: true }],
    })
    expect(codes(warn).filter((code) => code === 'GHOST021')).toHaveLength(2)
    expect(codes(warn)).toContain('GHOST022')
  })

  it('warns when editors would share one name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGrid({ columns: [OWNER_COLUMN, ESTIMATE_COLUMN] })
    expect(codes(warn)).toContain('GHOST023')
  })

  it('stays quiet for a well-formed grid', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountGrid()
    expect(warn).not.toHaveBeenCalled()
  })
})
