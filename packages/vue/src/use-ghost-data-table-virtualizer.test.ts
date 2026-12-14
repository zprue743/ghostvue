import { flushPromises, mount } from '@vue/test-utils'
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  triggerRef,
  type Ref,
  type ShallowRef,
  type VNode,
} from 'vue'

import type {
  DataTableColumnDef,
  DataTableRow,
  UseGhostDataTableReturn,
} from './ghost-data-table'
import type { UseGhostDataTableVirtualizerReturn } from './ghost-data-table-viewport'
import { useGhostDataTable } from './use-ghost-data-table'
import { useGhostDataTableVirtualizer } from './use-ghost-data-table-virtualizer'

/*
 * useGhostDataTableVirtualizer (virtualization spec "Standalone
 * composable"): the same viewport behavior as GhostDataTableViewport for a
 * layout built on `useGhostDataTable` without the root. jsdom has no
 * layout, so the scroll element gets a stubbed block size and offset, as in
 * GhostDataTableViewport.test.ts: 100px tall and 10px rows.
 */

const VIEWPORT_HEIGHT = 100
const ROW_HEIGHT = 10

const scrollOffsets = new WeakMap<Element, number>()
const descriptors = {
  clientHeight: Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'clientHeight',
  ),
  scrollTop: Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop'),
  scrollHeight: Object.getOwnPropertyDescriptor(
    Element.prototype,
    'scrollHeight',
  ),
}

function isViewport(element: Element): boolean {
  return element.getAttribute('data-part') === 'viewport'
}

function contentHeight(element: Element): number {
  let total = 0
  for (const row of element.querySelectorAll('tbody tr')) {
    const style = row.getAttribute('style') ?? ''
    const match = /block-size:\s*([\d.]+)px/.exec(style)
    total += match ? Number(match[1]) : ROW_HEIGHT
  }
  return total
}

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return isViewport(this) ? VIEWPORT_HEIGHT : 0
    },
  })
  Object.defineProperty(Element.prototype, 'scrollHeight', {
    configurable: true,
    get(this: Element) {
      return isViewport(this) ? contentHeight(this) : 0
    },
  })
  Object.defineProperty(Element.prototype, 'scrollTop', {
    configurable: true,
    get(this: Element) {
      return scrollOffsets.get(this) ?? 0
    },
    set(this: Element, value: number) {
      if (!isViewport(this)) return
      const max = Math.max(0, this.scrollHeight - VIEWPORT_HEIGHT)
      scrollOffsets.set(this, Math.min(max, Math.max(0, value)))
    },
  })
})

afterAll(() => {
  for (const [name, descriptor] of Object.entries(descriptors)) {
    const target =
      name === 'clientHeight' ? HTMLElement.prototype : Element.prototype
    if (descriptor) Object.defineProperty(target, name, descriptor)
  }
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

interface Entry {
  id: string
  label: string
}

function entries(count: number): Entry[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `row-${String(index)}`,
    label: `Row ${String(index)}`,
  }))
}

const baseColumns: DataTableColumnDef<Entry>[] = [
  { id: 'label', header: 'Label', accessorKey: 'label', enableSorting: false },
  { id: 'action', header: 'Action', enableSorting: false },
]

async function settle(): Promise<void> {
  for (let pass = 0; pass < 6; pass += 1) {
    await flushPromises()
    await nextTick()
  }
}

interface HarnessOptions {
  count?: number
  actions?: Ref<Set<string>>
  columns?: ShallowRef<DataTableColumnDef<Entry>[]>
  rowHeightMode?: 'fixed' | 'measured'
  hint?: (row: DataTableRow<Entry>) => boolean
  /** Where the focus catcher goes; `'last'` is the supported layout. */
  catcher?: 'last' | 'missing' | 'first'
  expanded?: string[]
  after?: boolean
}

function mountHarness(options: HarnessOptions = {}) {
  const data = ref(entries(options.count ?? 100))
  const actions = options.actions ?? ref(new Set<string>())
  const columns = options.columns ?? shallowRef(baseColumns)
  let table: UseGhostDataTableReturn<Entry> | undefined
  let virtualizer: UseGhostDataTableVirtualizerReturn<Entry> | undefined

  const wrapper = mount(
    defineComponent({
      setup() {
        const local = useGhostDataTable<Entry>({
          data,
          columns,
          getRowId: (row) => row.id,
          enablePagination: false,
          enableRowExpansion: true,
          defaultExpandedRowIds: options.expanded ?? [],
        })
        const local2 = useGhostDataTableVirtualizer(local, {
          columns,
          rowHeight: ROW_HEIGHT,
          rowHeightMode: options.rowHeightMode ?? 'fixed',
          overscan: 1,
          label: 'Entries',
          rowHasTabbable: options.hint,
        })
        table = local
        virtualizer = local2

        function bodyRows(): VNode[] {
          return local2.virtualItems.value.flatMap((item): VNode[] => {
            if (item.type === 'spacer') {
              return [
                h('tr', { key: item.key, ...item.spacerProps }, [
                  h('td', { colspan: 2 }),
                ]),
              ]
            }
            const id = String(item.row.rowId)
            const rows = [
              h(
                'tr',
                { key: id, ...local2.getRowVirtualProps(item.row.rowId) },
                [
                  h('td', item.row.row.label),
                  h(
                    'td',
                    actions.value.has(id)
                      ? h('button', { type: 'button' }, `Act ${id}`)
                      : 'none',
                  ),
                ],
              ),
            ]
            if (local.isRowExpanded(item.row.rowId)) {
              rows.push(
                h(
                  'tr',
                  {
                    key: `${id}-detail`,
                    ...local2.getDetailRowVirtualProps(item.row.rowId),
                  },
                  [h('td', { colspan: 2 }, `Details ${id}`)],
                ),
              )
            }
            return rows
          })
        }

        return () => {
          const catcher = h('span', local2.focusCatcherProps.value)
          const placement = options.catcher ?? 'last'
          return h('div', [
            h(
              'div',
              {
                ...local2.viewportProps.value,
                ref: local2.setViewportElement,
              },
              [
                placement === 'first' ? catcher : null,
                h('table', local2.rowCountProps.value, [
                  h('thead', [
                    h(
                      'tr',
                      local2.headerRowProps.value,
                      columns.value.map((column) =>
                        h('th', { key: column.id }, String(column.header)),
                      ),
                    ),
                  ]),
                  h('tbody', bodyRows()),
                ]),
                placement === 'last' ? catcher : null,
              ],
            ),
            options.after
              ? h('button', { type: 'button', id: 'after' }, 'After')
              : null,
          ])
        }
      },
    }),
    { attachTo: document.body },
  )

  const viewportElement = (): HTMLElement => {
    const element = document.querySelector<HTMLElement>(
      '[data-part="viewport"]',
    )
    if (!element) throw new Error('no viewport')
    return element
  }

  return {
    wrapper,
    data,
    actions,
    columns,
    table: () => {
      if (!table) throw new Error('no table')
      return table
    },
    virtualizer: () => {
      if (!virtualizer) throw new Error('no virtualizer')
      return virtualizer
    },
    viewportElement,
    mounted: (): number[] =>
      [
        ...viewportElement().querySelectorAll(
          'tbody tr[data-virtual-index]:not([data-detail-row])',
        ),
      ].map((row) => Number(row.getAttribute('data-virtual-index'))),
    spacer: (position: 'before' | 'after'): number | undefined => {
      const rows = [
        ...viewportElement().querySelectorAll('tbody tr[data-virtual-spacer]'),
      ]
      const row = position === 'before' ? rows[0] : rows.at(-1)
      if (!row) return undefined
      const isFirst = row === viewportElement().querySelector('tbody tr')
      if (position === 'before' && !isFirst) return undefined
      const match = /block-size:\s*([\d.]+)px/.exec(
        row.getAttribute('style') ?? '',
      )
      return match ? Number(match[1]) : undefined
    },
    button: (id: string): HTMLButtonElement | null =>
      [...document.querySelectorAll('button')].find(
        (button) => button.textContent === `Act ${id}`,
      ) ?? null,
    async scroll(top: number) {
      viewportElement().scrollTop = top
      viewportElement().dispatchEvent(new Event('scroll'))
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve()
        })
      })
      await settle()
    },
    async tab(shift = false): Promise<boolean> {
      const target = document.activeElement ?? document.body
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: shift,
        bubbles: true,
        cancelable: true,
      })
      target.dispatchEvent(event)
      await settle()
      return event.defaultPrevented
    },
  }
}

function focus(element: HTMLElement | null): void {
  if (!element) throw new Error('nothing to focus')
  element.focus()
}

function ghostCodes(warn: { mock: { calls: unknown[][] } }): string[] {
  return warn.mock.calls.map((call) => String(call[0]).slice(0, 18))
}

describe('useGhostDataTableVirtualizer window', () => {
  it('windows a standalone layout with spacers, positions, and a named region', async () => {
    const harness = mountHarness({ count: 1000 })
    await settle()
    const viewport = harness.viewportElement()
    expect(viewport.getAttribute('role')).toBe('region')
    expect(viewport.getAttribute('aria-label')).toBe('Entries')
    expect(viewport.getAttribute('tabindex')).toBe('0')
    expect(viewport.style.overflow).toBe('auto')
    const table = viewport.querySelector('table')
    expect(table?.getAttribute('aria-rowcount')).toBe('1001')
    expect(
      table?.querySelector('thead tr')?.getAttribute('aria-rowindex'),
    ).toBe('1')
    expect(harness.mounted()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(harness.spacer('after')).toBe((1000 - 11) * ROW_HEIGHT)

    await harness.scroll(5000)
    expect(harness.mounted()).toEqual([
      499, 500, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510,
    ])
    expect(
      viewport
        .querySelector('tr[data-virtual-index="500"]')
        ?.getAttribute('aria-rowindex'),
    ).toBe('502')
    expect(harness.virtualizer().virtualRange.value).toMatchObject({
      start: 499,
      end: 511,
      visibleStart: 500,
      visibleEnd: 510,
      count: 1000,
    })
  })

  it('scrolls to a row or an offset through the returned members', async () => {
    const harness = mountHarness({ count: 200 })
    await settle()
    const virtualizer = harness.virtualizer()
    expect(virtualizer.scrollToRow('row-120', { align: 'start' })).toBe(true)
    await settle()
    expect(virtualizer.getScrollOffset()).toBe(120 * ROW_HEIGHT)
    expect(harness.mounted()).toContain(120)
    expect(virtualizer.scrollToRow('missing')).toBe(false)
    virtualizer.scrollToOffset(300)
    await settle()
    expect(virtualizer.getScrollOffset()).toBe(300)
  })

  it('positions open detail rows after their data row', async () => {
    const harness = mountHarness({ count: 50, expanded: ['row-2'] })
    await settle()
    const viewport = harness.viewportElement()
    expect(viewport.querySelector('table')?.getAttribute('aria-rowcount')).toBe(
      '52',
    )
    const detail = viewport.querySelector('tr[data-detail-row]')
    expect(detail?.getAttribute('aria-rowindex')).toBe('5')
    expect(detail?.getAttribute('data-virtual-index')).toBe('2')
    expect(
      viewport
        .querySelector('tr[data-virtual-index="3"]:not([data-detail-row])')
        ?.getAttribute('aria-rowindex'),
    ).toBe('6')
  })

  it('resets the offset on a new sort and keeps it on a data refresh', async () => {
    const harness = mountHarness({ count: 200 })
    await settle()
    await harness.scroll(500)
    harness.data.value = [...harness.data.value]
    await settle()
    expect(harness.virtualizer().getScrollOffset()).toBe(500)
    harness.table().setSorting([{ id: 'label', desc: true }])
    await settle()
    expect(harness.virtualizer().getScrollOffset()).toBe(0)
  })
})

describe('useGhostDataTableVirtualizer focus', () => {
  it('redirects a reverse entry through the bound catcher to the last control', async () => {
    const harness = mountHarness({
      count: 100,
      actions: ref(new Set(['row-10', 'row-70'])),
      after: true,
      hint: (row) => ['row-10', 'row-70'].includes(row.rowId as string),
    })
    await settle()
    const catcher = harness
      .viewportElement()
      .querySelector<HTMLElement>('[data-part="focus-catcher"]')
    expect(catcher?.getAttribute('tabindex')).toBe('0')
    focus(document.getElementById('after'))
    focus(catcher)
    await settle()
    expect(document.activeElement).toBe(harness.button('row-70'))
    expect(catcher?.getAttribute('tabindex')).toBe('-1')
  })

  it('searches unmounted rows on Tab with the rowHasTabbable hint', async () => {
    const actions = ref(new Set(['row-0', 'row-60']))
    const harness = mountHarness({
      count: 100,
      actions,
      hint: (row) => actions.value.has(row.rowId as string),
    })
    await settle()
    focus(harness.button('row-0'))
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-60'))
  })
})

describe('useGhostDataTableVirtualizer column-set changes', () => {
  it('forgets rows probed empty when the columns array is replaced, not when it is kept', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const actions = ref(new Set(['row-0', 'row-90']))
    const harness = mountHarness({ count: 100, actions })
    await settle()
    focus(harness.button('row-0'))
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-90'))

    // Row 50 gains a control while unmounted; the known-empty set hides it.
    await harness.scroll(0)
    focus(harness.button('row-0'))
    actions.value = new Set([...actions.value, 'row-50'])
    await settle()

    // The same array reference is not a column-set change.
    triggerRef(harness.columns)
    await settle()
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-90'))

    await harness.scroll(0)
    focus(harness.button('row-0'))
    harness.columns.value = [...harness.columns.value]
    await settle()
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-50'))
  })

  it('drops measured heights when the columns array is replaced', async () => {
    const MEASURED = 20
    const original = Object.getOwnPropertyDescriptor(
      Element.prototype,
      'getBoundingClientRect',
    )?.value as (this: Element) => DOMRect
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        if (
          this.tagName === 'TR' &&
          this.hasAttribute('data-virtual-index') &&
          !this.hasAttribute('data-detail-row')
        ) {
          return DOMRect.fromRect({ x: 0, y: 0, width: 100, height: MEASURED })
        }
        return original.call(this)
      },
    )
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountHarness({ count: 100, rowHeightMode: 'measured' })
    await settle()

    // Move far away so the measured rows unmount, then change the columns:
    // the rows above fall back to the estimate.
    harness.virtualizer().scrollToRow('row-80', { align: 'start' })
    await settle()
    const before = harness.spacer('before') ?? 0
    const start = harness.virtualizer().virtualRange.value.start
    expect(before).toBeGreaterThan(start * ROW_HEIGHT)

    harness.columns.value = [...harness.columns.value]
    await settle()
    const nextStart = harness.virtualizer().virtualRange.value.start
    expect(harness.spacer('before')).toBe(nextStart * ROW_HEIGHT)
  })
})

describe('useGhostDataTableVirtualizer development warnings', () => {
  it('stays quiet when the catcher is the last child', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountHarness({ count: 50 })
    await settle()
    await harness.scroll(100)
    expect(ghostCodes(warn)).not.toContain('[ghostvue GHOST071')
    expect(ghostCodes(warn)).not.toContain('[ghostvue GHOST057')
  })

  it('warns once when the catcher is missing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountHarness({ count: 50, catcher: 'missing' })
    await settle()
    await harness.scroll(100)
    expect(
      ghostCodes(warn).filter((code) => code === '[ghostvue GHOST071'),
    ).toHaveLength(1)
  })

  it('warns when the catcher is not the last child', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountHarness({ count: 50, catcher: 'first' })
    await settle()
    expect(ghostCodes(warn)).toContain('[ghostvue GHOST071')
  })
})
