import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  mergeProps,
  nextTick,
  ref,
  shallowRef,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostConfigProvider from './GhostConfigProvider.vue'
import GhostDataGrid from './GhostDataGrid.vue'
import type {
  DataGridCellError,
  DataGridCellKey,
  DataGridColumnDef,
  DataGridRangeEditRequest,
  GhostDataGridExposed,
  UseGhostDataGridRangesOptions,
  UseGhostDataGridRangesReturn,
} from './ghost-data-grid'
import { useGhostDataGrid } from './use-ghost-data-grid'
import { useGhostDataGridRanges } from './use-ghost-data-grid-ranges'

/*
 * Cell ranges (docs/components/data-grid-spec.md#grid-ranges). Dragging, the
 * real clipboard, scrolling and right-to-left layouts are covered by
 * tests/e2e/data-grid-ranges.spec.ts.
 */

interface Task {
  id: string
  name: string
  days: number
  note: string | null
}

const TASKS: readonly Task[] = [
  { id: 'design', name: 'Design', days: 2, note: 'a "b"\tc' },
  { id: 'build', name: 'Build', days: 3, note: null },
  { id: 'test', name: 'Test', days: 5, note: 'x\ny' },
  { id: 'ship', name: 'Ship', days: 1, note: '' },
]

const COLUMNS: readonly DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  { id: 'days', header: 'Days', accessorKey: 'days', editable: true },
  {
    id: 'note',
    header: 'Note',
    accessorKey: 'note',
    editable: (task) => task.id !== 'ship',
  },
]

/** With headers that take part in the arrow keys. */
const HEADER_COLUMNS = COLUMNS.map((column) => ({
  ...column,
  headerCell: () => column.header,
}))

let mounted: VueWrapper | undefined

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

interface Setup {
  columns?: readonly DataGridColumnDef<Task>[]
  options?: UseGhostDataGridRangesOptions
  /** Leaves out the handler for pastes and cuts. */
  readonly?: boolean
}

function mountGrid({ columns, options, readonly }: Setup = {}) {
  const data = shallowRef(TASKS)
  const cellErrors = shallowRef<readonly DataGridCellError[]>([])
  const shown = shallowRef(true)
  const enabled = shallowRef(true)
  const grid = ref<GhostDataGridExposed | null>(null)
  const requests: DataGridRangeEditRequest[] = []
  const single: unknown[] = []
  const keys: string[] = []
  let ranges: UseGhostDataGridRangesReturn | undefined
  mounted = mount(
    defineComponent({
      setup() {
        const own = useGhostDataGridRanges({
          ...(!readonly && {
            onEditRequest: (request) => requests.push(request),
          }),
          ...options,
        })
        ranges = own
        return () => [
          h('p', { id: 'text' }, 'Some text'),
          shown.value &&
            h(GhostDataGrid<Task>, {
              ref: grid,
              'aria-label': 'Sprint tasks',
              data: data.value,
              columns: columns ?? COLUMNS,
              getRowId: (task: Task) => task.id,
              cellErrors: cellErrors.value,
              editOnType: true,
              ranges: enabled.value ? own : undefined,
              onEditRequest: (request: unknown) => single.push(request),
              onKeydown: (event: KeyboardEvent) => {
                keys.push(`${event.key} ${String(event.defaultPrevented)}`)
              },
            }),
          h('button', { id: 'outside' }, 'Outside'),
        ]
      },
    }),
    { attachTo: document.body },
  )
  if (!ranges) throw new Error('No ranges')
  return {
    data,
    cellErrors,
    shown,
    enabled,
    grid,
    requests,
    single,
    keys,
    ranges,
  }
}

const key = (rowId: string, columnId: string): DataGridCellKey => ({
  rowId,
  columnId,
})

function get(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Missing ${selector}`)
  return element
}

function cell(row: number, column: string): HTMLElement {
  const element = document.querySelectorAll<HTMLElement>(
    `tbody [data-column-id="${column}"]`,
  )[row]
  if (!element) throw new Error(`Missing cell ${String(row)} ${column}`)
  return element
}

const status = () => get('[data-part="status"]').textContent.trim()

/** The selected cells, such as `0 days`. */
const selected = (): string[] =>
  [...document.querySelectorAll('tbody tr')].flatMap((row, index) =>
    [...row.querySelectorAll('[aria-selected="true"]')].map(
      (element) =>
        `${String(index)} ${element.getAttribute('data-column-id') ?? ''}`,
    ),
  )

/**
 * Vue skips a listener that is as new as the event it bubbled into, by the
 * clock. That clock stands still here.
 */
const tick = () => vi.advanceTimersByTime(1)

async function press(
  pressed: string,
  init: KeyboardEventInit = {},
): Promise<KeyboardEvent> {
  tick()
  const event = new KeyboardEvent('keydown', {
    key: pressed,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  ;(document.activeElement ?? document.body).dispatchEvent(event)
  await nextTick()
  await nextTick()
  return event
}

/** The grid has moved focus after an update of its active cell. */
async function settled() {
  for (let update = 0; update < 3; update += 1) await nextTick()
}

const shift = (pressed: string, init: KeyboardEventInit = {}) =>
  press(pressed, { shiftKey: true, ...init })

async function click(target: Element, init: MouseEventInit = {}) {
  tick()
  const options = { bubbles: true, cancelable: true, button: 0, ...init }
  target.dispatchEvent(new PointerEvent('pointerdown', options))
  target.dispatchEvent(new MouseEvent('mousedown', options))
  target.dispatchEvent(new PointerEvent('pointerup', options))
  target.dispatchEvent(new MouseEvent('mouseup', options))
  target.dispatchEvent(new MouseEvent('click', options))
  await nextTick()
  await nextTick()
}

/** jsdom has no `DataTransfer`, so this is the part of it that the grid uses. */
function clipboard(text = '', setData?: () => void) {
  const content = { text }
  return {
    content,
    getData: () => content.text,
    setData: (_type: string, value: string) => {
      setData?.()
      content.text = value
    },
  }
}

async function send(
  type: 'copy' | 'cut' | 'paste',
  data: ReturnType<typeof clipboard> | null = clipboard(),
  target: Element = document.body,
) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', { value: data })
  target.dispatchEvent(event)
  await nextTick()
  return { prevented: event.defaultPrevented, text: data?.content.text }
}

async function start(setup?: Setup, row = 0, column = 'days') {
  const result = mountGrid(setup)
  result.grid.value?.focusCell(key(TASKS[row]?.id ?? '', column))
  await nextTick()
  return result
}

describe('useGhostDataGridRanges: selecting', () => {
  it('says that several cells can be selected, and which are', async () => {
    const { enabled } = await start()
    expect(get('table').getAttribute('aria-multiselectable')).toBe('true')
    // Moving around must not say "selected" at every step.
    expect(selected()).toEqual([])
    expect(
      document.querySelectorAll('tbody [aria-selected="false"]'),
    ).toHaveLength(12)
    expect(document.querySelectorAll('thead [aria-selected]')).toHaveLength(0)

    enabled.value = false
    await nextTick()
    expect(get('table').hasAttribute('aria-multiselectable')).toBe(false)
    expect(document.querySelectorAll('[aria-selected]')).toHaveLength(0)
  })

  it('keeps the aria-selected of an app that has no ranges', () => {
    const { getCellProps } = useGhostDataGrid({
      data: TASKS,
      columns: COLUMNS,
      getRowId: (task) => task.id,
    })
    const props = mergeProps(
      { 'aria-selected': true },
      getCellProps(key('design', 'days')),
    )
    expect(props['aria-selected']).toBe(true)
  })

  it('grows, shrinks and turns around its anchor by key', async () => {
    const { ranges } = await start(undefined, 1)
    await shift('ArrowDown')
    await shift('ArrowRight')
    expect(ranges.range.value).toEqual({
      anchor: key('build', 'days'),
      active: key('test', 'note'),
      rowIds: ['build', 'test'],
      columnIds: ['days', 'note'],
    })
    expect(selected()).toEqual(['1 days', '1 note', '2 days', '2 note'])
    expect(document.activeElement).toBe(cell(2, 'note'))
    expect(document.querySelectorAll('table [tabindex="0"]')).toHaveLength(1)

    await shift('ArrowUp')
    await shift('ArrowLeft')
    // Back at the anchor, only the active cell is left.
    expect(ranges.range.value).toBeNull()
    expect(selected()).toEqual([])

    await shift('ArrowUp')
    expect(selected()).toEqual(['0 days', '1 days'])
    // The first row is the edge. A range has no headers.
    expect((await shift('ArrowUp')).defaultPrevented).toBe(true)
    expect(selected()).toEqual(['0 days', '1 days'])
    expect(document.activeElement).toBe(cell(0, 'days'))
  })

  it('selects to the ends of the row, the page and the grid', async () => {
    await start(undefined, 1)
    await shift('Home')
    expect(selected()).toEqual(['1 task', '1 days'])
    await shift('End')
    expect(selected()).toEqual(['1 days', '1 note'])
    await shift('PageDown')
    expect(selected()).toEqual(['1 days', '1 note', '2 days', '2 note'])
    await shift('PageUp')
    await shift('End', { ctrlKey: true })
    expect(selected()).toHaveLength(6)
    await shift('Home', { ctrlKey: true })
    expect(selected()).toEqual(['0 task', '0 days', '1 task', '1 days'])
  })

  it('stays below headers that take part in the arrow keys', async () => {
    const { ranges } = await start({ columns: HEADER_COLUMNS })
    await shift('ArrowUp')
    expect(document.activeElement).toBe(cell(0, 'days'))
    await shift('ArrowRight')
    expect(ranges.range.value?.rowIds).toEqual(['design'])
    // Without `Shift` the header is a stop as always, and ends the range.
    await press('ArrowUp')
    expect(ranges.range.value).toBeNull()
    // There, the key moves with `Shift` too, but selects nothing.
    expect((await shift('ArrowLeft')).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(get('thead [data-column-id="days"]'))
    expect(ranges.range.value).toBeNull()
    await shift('ArrowDown')
    expect(document.activeElement).toBe(cell(0, 'days'))
    expect(selected()).toEqual([])
  })

  it('does not select from a header', async () => {
    const { ranges } = await start({ columns: HEADER_COLUMNS }, 2)
    const header = get('thead [data-column-id="note"]')
    header.focus()
    await nextTick()
    await click(cell(1, 'note'), { shiftKey: true })
    expect(ranges.range.value).toBeNull()
    expect(document.activeElement).toBe(cell(1, 'note'))
    await shift('ArrowDown')
    await click(header, { shiftKey: true })
    expect(ranges.range.value).toBeNull()
    expect(document.activeElement).toBe(header)
  })

  it.each([
    ['an arrow', 'ArrowRight', '1 note'],
    ['a key that stays at the edge', 'End', '1 note'],
  ])('is gone after %s without Shift', async (_name, pressed, focused) => {
    const { ranges } = await start()
    await shift('ArrowDown')
    if (pressed === 'End') await shift('ArrowRight')
    await press(pressed)
    expect(ranges.range.value).toBeNull()
    const [row = 0, column = ''] = focused.split(' ')
    expect(document.activeElement).toBe(cell(Number(row), column))
  })

  it.each(['Enter', 'F2', '7'])('%s edits the active cell', async (pressed) => {
    const { ranges } = await start()
    await shift('ArrowDown')
    await press(pressed)
    expect(ranges.range.value).toBeNull()
    expect(cell(1, 'days').querySelector('input')?.value).toBe(
      pressed === '7' ? '7' : '3',
    )
  })

  it('clears a range with Escape before a dialog sees the key', async () => {
    const { ranges, keys } = await start()
    await shift('ArrowDown')
    await press('Escape')
    expect(ranges.range.value).toBeNull()
    expect(document.activeElement).toBe(cell(1, 'days'))
    await press('Escape')
    expect(keys.slice(-2)).toEqual(['Escape true', 'Escape false'])
  })

  it('leaves the keys of an open editor to the editor', async () => {
    const { ranges } = await start()
    await press('Enter')
    const editor = get('input')
    for (const pressed of ['ArrowDown', 'Home', 'End']) {
      expect((await shift(pressed)).defaultPrevented).toBe(false)
    }
    expect(ranges.range.value).toBeNull()
    expect(document.activeElement).toBe(editor)
  })

  it('selects to a click with Shift and opens no editor', async () => {
    const { ranges } = await start()
    await click(cell(2, 'note'), { shiftKey: true })
    expect(selected()).toHaveLength(6)
    expect(document.activeElement).toBe(cell(2, 'note'))
    // On the cell that is already active, a press usually opens the editor.
    await click(cell(2, 'note'), { shiftKey: true })
    expect(document.querySelector('input')).toBeNull()
    expect(selected()).toHaveLength(6)
    await click(cell(1, 'task'), { shiftKey: true })
    expect(document.querySelector('input')).toBeNull()
    expect(selected()).toEqual(['0 task', '0 days', '1 task', '1 days'])

    await click(cell(3, 'days'))
    expect(ranges.range.value).toBeNull()
    await click(cell(3, 'days'))
    expect(document.querySelector('input')).not.toBeNull()
  })

  it('clears a range with a click on its active read-only cell', async () => {
    const { ranges } = await start(undefined, 0, 'task')
    await shift('ArrowDown')
    await click(cell(1, 'task'))
    expect(ranges.range.value).toBeNull()
  })

  it('keeps a range for a context menu that opens inside it', async () => {
    const { ranges } = await start()
    await shift('ArrowDown')
    get('#outside').focus()
    const pressOther = (target: Element) =>
      !target.dispatchEvent(
        new MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true,
          button: 2,
        }),
      )
    // Prevented, so the browser does not focus the pressed cell.
    expect(pressOther(cell(0, 'days'))).toBe(true)
    expect(ranges.getText()).toBe('2\n3')
    expect(document.activeElement).toBe(cell(1, 'days'))
    expect(pressOther(cell(2, 'days'))).toBe(false)
  })

  it('keeps a range while focus is outside the grid', async () => {
    const { ranges } = await start()
    await shift('ArrowDown')
    get('#outside').focus()
    await nextTick()
    expect(ranges.range.value).not.toBeNull()
    expect(ranges.getText()).toBe('2\n3')
  })
})

describe('useGhostDataGridRanges: from code', () => {
  it('selects without moving focus into the grid', async () => {
    const { ranges } = mountGrid()
    get('#outside').focus()
    const anchor = key('build', 'note')
    expect(ranges.selectRange(anchor, key('design', 'days'))).toBe(true)
    // The caller may reuse its object.
    anchor.rowId = 'ship'
    await nextTick()
    expect(ranges.range.value).toEqual({
      anchor: key('build', 'note'),
      active: key('design', 'days'),
      rowIds: ['design', 'build'],
      columnIds: ['days', 'note'],
    })
    expect(selected()).toHaveLength(4)
    expect(document.activeElement).toBe(get('#outside'))
    expect(cell(0, 'days').tabIndex).toBe(0)

    ranges.clearRange()
    expect(ranges.range.value).toBeNull()
  })

  it('keeps a range that was selected while a control has focus', async () => {
    const { ranges } = await start({
      columns: [
        ...COLUMNS,
        {
          id: 'open',
          header: 'Open',
          accessorKey: 'id',
          controls: true,
          cell: ({ controlTabindex }) =>
            h('button', { tabindex: controlTabindex }, 'Open'),
        },
      ],
    })
    tick()
    cell(2, 'open').querySelector('button')?.focus()
    await settled()
    ranges.selectRange(key('design', 'days'), key('build', 'days'))
    await settled()
    expect(ranges.range.value?.rowIds).toEqual(['design', 'build'])
    expect(document.activeElement).toBe(cell(1, 'days'))
  })

  it('returns false for a corner that does not exist', () => {
    const { ranges } = mountGrid()
    ranges.selectRange(key('design', 'days'), key('build', 'days'))
    const before = ranges.range.value
    expect(ranges.selectRange(key('gone', 'days'), key('test', 'days'))).toBe(
      false,
    )
    expect(ranges.selectRange(key('test', 'gone'), key('test', 'days'))).toBe(
      false,
    )
    expect(ranges.selectRange(key('test', 'days'), key('gone', 'days'))).toBe(
      false,
    )
    expect(ranges.range.value).toEqual(before)
  })

  it('does nothing without a grid', async () => {
    const { ranges, shown } = await start()
    await shift('ArrowDown')
    shown.value = false
    await nextTick()
    expect(ranges.range.value).toBeNull()
    expect(ranges.selectRange(key('design', 'days'), key('test', 'days'))).toBe(
      false,
    )
    expect(ranges.getText()).toBe('')
    expect(ranges.pasteText('1')).toBe(false)
    expect((await send('copy')).prevented).toBe(false)

    shown.value = true
    await nextTick()
    expect(ranges.selectRange(key('design', 'days'), key('test', 'days'))).toBe(
      true,
    )
  })
})

describe('useGhostDataGridRanges: changing data', () => {
  it('keeps the range for new values and new row objects', async () => {
    const { ranges, data } = await start()
    await shift('ArrowDown')
    data.value = data.value.map((task) => ({ ...task, days: task.days * 10 }))
    await nextTick()
    expect(ranges.range.value?.rowIds).toEqual(['design', 'build'])
    expect(ranges.getText()).toBe('20\n30')
    // A row below the range changes nothing between its corners.
    data.value = data.value.slice(0, 3)
    await nextTick()
    expect(ranges.range.value).not.toBeNull()
  })

  it.each<[string, (tasks: readonly Task[]) => readonly Task[]]>([
    ['a sort', (tasks) => [...tasks].sort((a, b) => b.days - a.days)],
    [
      'a row in between',
      ([first, ...rest]) =>
        first ? [first, { ...first, id: 'new' }, ...rest] : rest,
    ],
    [
      'a removed row in between',
      ([first, , ...rest]) => (first ? [first, ...rest] : rest),
    ],
  ])('clears the range and keeps the active cell after %s', async (_n, to) => {
    const { ranges, data } = await start()
    await shift('ArrowDown')
    await shift('ArrowDown')
    data.value = to(data.value)
    await nextTick()
    await nextTick()
    expect(ranges.range.value).toBeNull()
    const active = get('tbody [data-active="true"]')
    expect(document.activeElement).toBe(active)
    expect(active.closest('tr')?.textContent).toContain('Test')
  })

  it('does not bring a range back when the order returns', async () => {
    const { ranges, data } = await start()
    await shift('ArrowDown')
    data.value = [...TASKS].reverse()
    await nextTick()
    data.value = [...TASKS]
    await nextTick()
    // Reversing two neighbors keeps the same rows, but not in the same order.
    expect(ranges.range.value).toBeNull()
  })
})

describe('useGhostDataGridRanges: copying', () => {
  it('copies what the editors would open with, also of protected cells', async () => {
    await start(undefined, 0, 'task')
    await shift('ArrowRight')
    await shift('ArrowRight')
    await shift('ArrowDown')
    const { prevented, text } = await send('copy')
    expect(prevented).toBe(true)
    expect(text).toBe('Design\t2\t"a ""b""\tc"\nBuild\t3\t')
    expect(status()).toBe('6 cells copied')
  })

  it('copies the active cell without a range', async () => {
    await start()
    expect((await send('copy')).text).toBe('2')
    expect(status()).toBe('1 cell copied')
  })

  it('leaves the event to selected text, other fields and other handlers', async () => {
    const { ranges, requests } = await start()
    await shift('ArrowDown')
    getSelection()?.selectAllChildren(get('#text'))
    expect((await send('copy')).prevented).toBe(false)
    expect((await send('cut')).prevented).toBe(false)
    // Selecting cells afterwards takes over, or the old text would be copied.
    await shift('ArrowDown')
    expect((await send('copy')).text).toBe('2\n3\n5')

    get('#outside').focus()
    expect((await send('copy')).prevented).toBe(false)
    expect((await send('paste', clipboard('9'))).prevented).toBe(false)

    cell(0, 'days').focus()
    const handle = (event: Event) => {
      event.preventDefault()
    }
    document.body.addEventListener('paste', handle)
    await send('paste', clipboard('9'))
    document.body.removeEventListener('paste', handle)
    expect(requests).toEqual([])

    await press('Enter')
    for (const type of ['copy', 'cut', 'paste'] as const) {
      expect((await send(type, clipboard('9'), get('input'))).prevented).toBe(
        false,
      )
    }
    expect(requests).toEqual([])
    expect(ranges.range.value).toBeNull()
  })

  it('never uses the cell from before while a header is active', async () => {
    const onReject = vi.fn()
    const { ranges, requests } = await start(
      { columns: HEADER_COLUMNS, options: { onReject } },
      2,
    )
    const header = get('thead [data-column-id="days"]')
    tick()
    header.focus()
    await nextTick()
    for (const type of ['copy', 'cut', 'paste'] as const) {
      expect((await send(type, clipboard('9'))).prevented).toBe(false)
    }
    // An app's buttons do the same. Focus is on them, but the header is active.
    get('#outside').focus()
    expect(ranges.getText()).toBe('')
    expect(ranges.pasteText('9')).toBe(false)
    expect(requests).toEqual([])
    expect(onReject).not.toHaveBeenCalled()
    expect(status()).toBe('')

    // A range from code counts. Focus follows it from the header.
    header.focus()
    ranges.selectRange(key('design', 'days'), key('build', 'days'))
    expect(ranges.getText()).toBe('2\n3')
    await settled()
    expect(document.activeElement).toBe(cell(1, 'days'))
    expect((await send('copy')).text).toBe('2\n3')
    await send('paste', clipboard('4'))
    expect(requests[0]?.edits).toHaveLength(2)
    expect((await press('Escape')).defaultPrevented).toBe(true)
    expect(ranges.range.value).toBeNull()
  })

  it('works when the ranges come after focus', async () => {
    const { enabled } = await start()
    enabled.value = false
    await nextTick()
    expect((await send('copy')).prevented).toBe(false)
    enabled.value = true
    await nextTick()
    await press('Control', { ctrlKey: true })
    expect((await send('copy')).text).toBe('2')
  })

  it('listens on the document only while focus is in the grid', async () => {
    const listened = new Map<string, number>()
    const change = (by: number) => (type: string) => {
      listened.set(type, (listened.get(type) ?? 0) + by)
    }
    const add = document.addEventListener.bind(document)
    vi.spyOn(document, 'addEventListener').mockImplementation(
      (type: string, listener: unknown, options?: unknown) => {
        change(1)(type)
        const { signal } = (options ?? {}) as AddEventListenerOptions
        signal?.addEventListener('abort', () => {
          change(-1)(type)
        })
        add(type, listener as EventListener, options as AddEventListenerOptions)
      },
    )
    const { shown } = await start()
    const count = () =>
      ['copy', 'cut', 'paste'].map((type) => listened.get(type))
    expect(count()).toEqual([1, 1, 1])
    await press('ArrowDown')
    expect(count()).toEqual([1, 1, 1])
    get('#outside').focus()
    expect(count()).toEqual([0, 0, 0])
    cell(1, 'days').focus()
    expect(count()).toEqual([1, 1, 1])
    shown.value = false
    await nextTick()
    expect(count()).toEqual([0, 0, 0])
  })
})

describe('useGhostDataGridRanges: pasting', () => {
  it('requests all cells whose text differs, once', async () => {
    const onReject = vi.fn()
    const { ranges, requests, single } = await start({ options: { onReject } })
    const { prevented } = await send(
      'paste',
      clipboard('2\tnew\r\n8\t"p\tq"\r\n'),
    )
    expect(prevented).toBe(true)
    expect(requests).toEqual([
      {
        source: 'paste',
        edits: [
          {
            ...key('design', 'note'),
            previousValue: 'a "b"\tc',
            draftText: 'new',
          },
          { ...key('build', 'days'), previousValue: 3, draftText: '8' },
          { ...key('build', 'note'), previousValue: null, draftText: 'p\tq' },
        ],
      },
    ])
    expect(single).toEqual([])
    expect(onReject).not.toHaveBeenCalled()
    // The pasted cells are the range, and focus stays where it was.
    expect(ranges.range.value?.rowIds).toEqual(['design', 'build'])
    expect(ranges.range.value?.columnIds).toEqual(['days', 'note'])
    expect(document.activeElement).toBe(cell(0, 'days'))
  })

  it('fills the range with one value and keeps it', async () => {
    const { ranges, requests } = await start()
    await shift('ArrowDown')
    await shift('ArrowDown')
    const before = ranges.range.value
    await send('paste', clipboard('3\n'))
    expect(requests[0]?.edits.map(({ rowId }) => rowId)).toEqual([
      'design',
      'test',
    ])
    expect(ranges.range.value).toEqual(before)
  })

  it('pastes several values once from the first cell of the range', async () => {
    const { ranges, requests } = await start(undefined, 2)
    await shift('ArrowUp')
    await shift('ArrowUp')
    expect(ranges.pasteText('7\n8')).toBe(true)
    expect(requests[0]?.edits.map(({ rowId }) => rowId)).toEqual([
      'design',
      'build',
    ])
    expect(ranges.range.value?.rowIds).toEqual(['design', 'build'])
  })

  it('makes the first pasted cell active when it was not', async () => {
    const { ranges, requests } = await start()
    // Selected downward, so the active cell is the last one.
    await shift('ArrowDown')
    await shift('ArrowDown')
    await send('paste', clipboard('7\n8'))
    await settled()
    expect(requests[0]?.edits.map(({ rowId }) => rowId)).toEqual([
      'design',
      'build',
    ])
    expect(ranges.range.value?.anchor).toEqual(key('build', 'days'))
    expect(ranges.range.value?.active).toEqual(key('design', 'days'))
    expect(ranges.range.value?.rowIds).toEqual(['design', 'build'])
    expect(document.activeElement).toBe(cell(0, 'days'))

    // From a button, focus stays there.
    ranges.selectRange(key('build', 'days'), key('test', 'days'))
    get('#outside').focus()
    ranges.pasteText('5\n6')
    await settled()
    expect(cell(1, 'days').tabIndex).toBe(0)
    expect(document.activeElement).toBe(get('#outside'))
  })

  it('leaves out the cells that a shorter row does not have', async () => {
    const { requests } = await start()
    await send('paste', clipboard('7\tx\n8'))
    expect(requests[0]?.edits.map((edit) => edit.draftText)).toEqual([
      '7',
      'x',
      '8',
    ])
  })

  it('uses the new data when it changed just before, without an update since', () => {
    const [design, build, test] = TASKS
    if (!design || !build || !test) throw new Error('No tasks')
    const data = shallowRef([design, build])
    const requests: DataGridRangeEditRequest[] = []
    const ranges = useGhostDataGridRanges({
      onEditRequest: (request) => requests.push(request),
    })
    // Custom markup reads the data itself, before Vue updates anything.
    mounted = mount(
      defineComponent({
        setup() {
          const { getGridProps } = useGhostDataGrid({
            data,
            columns: COLUMNS,
            getRowId: (task) => task.id,
            ranges,
          })
          return () => h('table', getGridProps())
        },
      }),
    )
    ranges.selectRange(key('design', 'days'), key('build', 'days'))
    expect(ranges.getText()).toBe('2\n3')

    // A row between the corners: the range ends, and only the active cell is left.
    data.value = [design, test, build]
    expect(ranges.pasteText('7')).toBe(true)
    expect(requests.map(({ edits }) => edits)).toEqual([
      [expect.objectContaining({ ...key('build', 'days'), draftText: '7' })],
    ])
    expect(ranges.range.value).toBeNull()

    // The active row went, and nothing has taken its place yet.
    data.value = [design, test]
    expect(ranges.getText()).toBe('')
    expect(ranges.pasteText('8')).toBe(false)
    expect(requests).toHaveLength(1)
  })

  it('makes no request when nothing differs', async () => {
    const { ranges, requests } = await start()
    await shift('ArrowRight')
    await shift('ArrowDown')
    const { text = '' } = await send('copy')
    expect(ranges.pasteText(text)).toBe(true)
    expect(requests).toEqual([])
  })

  it.each([
    ['a protected cell', '1\t2\n3\t4', 'can’t be edited'],
    ['rows past the last one', '1\n2\n3', 'more rows or columns'],
    ['columns past the last one', '1\t2\t3', 'more rows or columns'],
  ])('changes nothing for %s and says why', async (_name, text, reason) => {
    const onReject = vi.fn()
    const { ranges, requests } = await start({ options: { onReject } }, 2)
    await send('paste', clipboard(text))
    expect(requests).toEqual([])
    expect(status()).toContain(reason)
    // The app can show what the grid only speaks.
    expect(onReject.mock.calls).toEqual([[status()]])
    expect(ranges.range.value).toBeNull()
    expect(ranges.pasteText(text)).toBe(false)
  })

  it('says why also when the text of a protected cell stays the same', async () => {
    const onReject = vi.fn()
    const { ranges } = await start({ options: { onReject } }, 0, 'task')
    expect(ranges.pasteText('Design')).toBe(false)
    await nextTick()
    expect(onReject.mock.calls).toEqual([[status()]])
  })

  it('clears nothing when the clipboard has no text', async () => {
    const onReject = vi.fn()
    const { ranges, requests } = await start({ options: { onReject } })
    expect((await send('paste')).prevented).toBe(false)
    expect((await send('paste', null)).prevented).toBe(false)
    expect(ranges.pasteText('')).toBe(false)
    expect(requests).toEqual([])
    expect(onReject).not.toHaveBeenCalled()
  })

  it('offers a rejected text again, and its stored value to give up', async () => {
    const { ranges, requests, cellErrors } = await start()
    cellErrors.value = [
      { ...key('design', 'days'), message: 'Too long.', draftText: '99' },
    ]
    await nextTick()
    ranges.pasteText('99')
    ranges.pasteText('2')
    expect(requests.map(({ edits }) => edits[0]?.draftText)).toEqual([
      '99',
      '2',
    ])
  })
})

describe('useGhostDataGridRanges: cutting', () => {
  it('copies and requests an empty text for every cell', async () => {
    const { requests } = await start()
    await shift('ArrowDown')
    await shift('ArrowRight')
    expect((await send('cut')).text).toBe('2\t"a ""b""\tc"\n3\t')
    // The empty note of Build does not change.
    expect(requests).toHaveLength(1)
    expect(requests[0]?.source).toBe('cut')
    expect(requests[0]?.edits.map((edit) => edit.draftText)).toEqual([
      '',
      '',
      '',
    ])
    expect(status()).toBe('4 cells copied')
  })

  it('only copies when a cell is protected', async () => {
    const onReject = vi.fn()
    const { requests } = await start({ options: { onReject } }, 0, 'task')
    await shift('ArrowRight')
    expect((await send('cut')).text).toBe('Design\t2')
    expect(requests).toEqual([])
    expect(status()).toContain('can’t be edited')
    expect(onReject.mock.calls).toEqual([[status()]])
  })

  it('keeps the values when the clipboard refuses them', async () => {
    const { requests } = await start()
    const onError = vi.fn((event: ErrorEvent) => {
      event.preventDefault()
    })
    window.addEventListener('error', onError)
    await send(
      'cut',
      clipboard('', () => {
        throw new Error('refused')
      }),
    )
    await send('cut', null)
    window.removeEventListener('error', onError)
    expect(onError).toHaveBeenCalledOnce()
    expect(requests).toEqual([])
  })

  it('without a handler only copies', async () => {
    const onReject = vi.fn()
    const { ranges } = await start({ readonly: true, options: { onReject } })
    expect((await send('cut')).text).toBe('2')
    expect(ranges.pasteText('4')).toBe(false)
    expect(status()).toContain('can’t be edited')
    expect(onReject.mock.calls).toEqual([[status()], [status()]])
  })
})

describe('useGhostDataGridRanges: announcements', () => {
  it('says the size once, after the range stops changing', async () => {
    await start()
    await shift('ArrowDown')
    vi.advanceTimersByTime(400)
    await shift('ArrowRight')
    vi.advanceTimersByTime(499)
    await nextTick()
    expect(status()).toBe('')
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(status()).toBe('2 rows, 2 columns selected')
  })

  it('says nothing about a range that is gone', async () => {
    await start()
    await shift('ArrowDown')
    await press('ArrowDown')
    vi.runAllTimers()
    await nextTick()
    expect(status()).toBe('')
  })

  it('does not talk over the reason for a rejected paste', async () => {
    const { ranges, cellErrors } = await start()
    ranges.pasteText('99\n98')
    cellErrors.value = [
      { ...key('design', 'days'), message: 'Nothing was saved.' },
    ]
    await nextTick()
    vi.runAllTimers()
    await nextTick()
    expect(status()).toBe('Nothing was saved.')
  })

  it('lets an error of the app stand after a cut of the same size', async () => {
    const cellErrors = shallowRef<readonly DataGridCellError[]>([])
    const setup = await start({
      options: {
        onEditRequest: () => {
          cellErrors.value = [
            { ...key('design', 'days'), message: 'Not saved.' },
          ]
          setup.cellErrors.value = cellErrors.value
        },
      },
    })
    await send('copy')
    expect(status()).toBe('1 cell copied')
    await send('cut')
    await nextTick()
    expect(status()).toBe('Not saved.')
  })

  it('keeps the same refusal twice in a row', async () => {
    const { ranges } = await start({ readonly: true })
    ranges.pasteText('9')
    await nextTick()
    const reason = status()
    expect(reason).not.toBe('')
    await shift('ArrowDown')
    vi.advanceTimersByTime(300)
    ranges.pasteText('9')
    await nextTick()
    await nextTick()
    expect(status()).toBe(reason)
    vi.runAllTimers()
    await nextTick()
    expect(status()).toBe(reason)
  })

  it('takes its texts from the option, then from a provider', async () => {
    const own = ref<{ copied?: () => string }>({ copied: () => 'Own' })
    mounted = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostConfigProvider,
            {
              messages: {
                dataGridRanges: {
                  copied: () => 'Provided',
                  editProtected: 'Locked',
                },
              },
            },
            () =>
              h(
                defineComponent({
                  setup() {
                    const ranges = useGhostDataGridRanges({ messages: own })
                    return () =>
                      h(GhostDataGrid<Task>, {
                        'aria-label': 'Sprint tasks',
                        data: TASKS,
                        columns: COLUMNS,
                        getRowId: (task: Task) => task.id,
                        ranges,
                      })
                  },
                }),
              ),
          ),
      }),
      { attachTo: document.body },
    )
    cell(0, 'days').focus()
    await send('copy')
    expect(status()).toBe('Own')
    await send('cut')
    expect(status()).toBe('Locked')
    own.value = {}
    await send('copy')
    expect(status()).toBe('Provided')
  })
})

describe('useGhostDataGridRanges: dragging', () => {
  it('stops with the grid', async () => {
    const { shown } = await start()
    // jsdom has no layout. The pointer is always on the last row here.
    document.elementFromPoint = () => cell(3, 'days')
    Element.prototype.setPointerCapture = vi.fn()
    const idle = vi.getTimerCount()
    const options = { bubbles: true, button: 0, buttons: 1, pointerId: 1 }
    cell(0, 'days').dispatchEvent(new PointerEvent('pointerdown', options))
    window.dispatchEvent(new PointerEvent('pointermove', options))
    await nextTick()
    expect(selected()).toHaveLength(4)
    shown.value = false
    await nextTick()
    vi.advanceTimersByTime(1)
    expect(vi.getTimerCount()).toBe(idle)
  })
})

describe('useGhostDataGridRanges: server', () => {
  const App = (withRanges: boolean) =>
    defineComponent({
      setup() {
        const ranges = useGhostDataGridRanges()
        return () =>
          h(GhostDataGrid<Task>, {
            'aria-label': 'Sprint tasks',
            data: TASKS,
            columns: COLUMNS,
            getRowId: (task: Task) => task.id,
            ranges: withRanges ? ranges : undefined,
          })
      },
    })

  it('renders the attributes of an empty selection', async () => {
    const html = await renderToString(createSSRApp(App(true)))
    expect(html).toContain('aria-multiselectable="true"')
    expect(html.match(/aria-selected="false"/g)).toHaveLength(12)
  })

  // Two of the notes are empty, which a server renders as no node at all.
  it.each([true, false])('hydrates with ranges: %s', async (withRanges) => {
    const error = vi.spyOn(console, 'error').mockImplementation(vi.fn())
    const warn = vi.spyOn(console, 'warn').mockImplementation(vi.fn())
    const root = document.createElement('div')
    document.body.append(root)
    root.innerHTML = await renderToString(createSSRApp(App(withRanges)))
    const app = createSSRApp(App(withRanges))
    app.mount(root)
    await nextTick()
    app.unmount()
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})
