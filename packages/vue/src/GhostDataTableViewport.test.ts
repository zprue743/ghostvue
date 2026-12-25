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
  reactive,
  ref,
  shallowRef,
  type Ref,
  type VNode,
  type VNodeChild,
} from 'vue'

import GhostDataTable from './GhostDataTable.vue'
import GhostDataTableTable from './GhostDataTableTable.vue'
import GhostDataTableViewport from './GhostDataTableViewport.vue'
import GhostTable from './GhostTable.vue'
import GhostTableBody from './GhostTableBody.vue'
import GhostTableCell from './GhostTableCell.vue'
import GhostTableFoot from './GhostTableFoot.vue'
import GhostTableHead from './GhostTableHead.vue'
import GhostTableHeaderCell from './GhostTableHeaderCell.vue'
import GhostTableRow from './GhostTableRow.vue'
import { dataTableSpacerKeys } from './data-table-spacer-keys'
import type {
  DataTableColumnDef,
  DataTableRowId,
  DataTableSlotRow,
  GhostDataTableSlotProps,
} from './ghost-data-table'
import type {
  GhostDataTableViewportExposed,
  GhostDataTableViewportSlotProps,
} from './ghost-data-table-viewport'

/*
 * GhostDataTableViewport behavior (docs/components/
 * data-table-virtualization-spec.md). jsdom has no layout, so the viewport
 * element gets a stubbed block size and scroll offset: 100px tall, rows of
 * 10px, so ten rows are visible at a time. Browser checks of native Tab
 * order, real focus scrolling, and axe live in
 * tests/e2e/ghost-data-table-virtualization.spec.ts.
 *
 * Tab presses are dispatched as keydown events: when the viewport leaves a
 * press to native order the event is not prevented (the browser would move
 * focus); when it takes over, the event is prevented and focus moves after
 * the probe renders.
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

/** Spacer and row heights stand in for layout: the scroll range they span. */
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

const columns: DataTableColumnDef<Entry>[] = [
  { id: 'label', header: 'Label', accessorKey: 'label', enableSorting: false },
  { id: 'action', header: 'Action', enableSorting: false },
]

interface HarnessOptions {
  count?: number
  data?: Ref<Entry[]>
  /** Rows (by index into the original data) that render a button. */
  actions?: Ref<Set<string>>
  hint?: Ref<((row: DataTableSlotRow<Entry>) => boolean) | undefined>
  tabSearchLimit?: number
  overscan?: number
  rootProps?: Record<string, unknown>
  viewportProps?: Record<string, unknown>
  tableProps?: Record<string, unknown>
  /** Replaces the table in the viewport's slot. */
  table?: () => VNode
  after?: boolean
}

async function settle(): Promise<void> {
  for (let pass = 0; pass < 6; pass += 1) {
    await flushPromises()
    await nextTick()
  }
}

function mountHarness(options: HarnessOptions = {}) {
  const data = options.data ?? ref(entries(options.count ?? 100))
  const actions = options.actions ?? ref(new Set<string>())
  const hint = options.hint ?? shallowRef(undefined)
  const viewportRef = shallowRef<GhostDataTableViewportExposed | null>(null)
  let root: GhostDataTableSlotProps<Entry> | undefined

  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h('div', [
            h(
              GhostDataTable<Entry>,
              {
                data: data.value,
                columns,
                getRowId: (row: Entry) => row.id,
                enablePagination: false,
                ariaLabel: 'Entries',
                ...options.rootProps,
              },
              {
                default: (bindings: GhostDataTableSlotProps<Entry>) => {
                  root = bindings
                  return h(
                    GhostDataTableViewport<Entry>,
                    {
                      ref: (value: unknown) => {
                        viewportRef.value =
                          value as GhostDataTableViewportExposed | null
                      },
                      rowHeight: ROW_HEIGHT,
                      overscan: options.overscan ?? 1,
                      tabSearchLimit: options.tabSearchLimit ?? 200,
                      rowHasTabbable: hint.value,
                      ...options.viewportProps,
                    },
                    {
                      default: () =>
                        options.table?.() ??
                        h(GhostDataTableTable, options.tableProps ?? null, {
                          action: ({ rowId }: { rowId: DataTableRowId }) =>
                            actions.value.has(String(rowId))
                              ? h(
                                  'button',
                                  { type: 'button' },
                                  `Act ${String(rowId)}`,
                                )
                              : 'none',
                        }),
                    },
                  )
                },
              },
            ),
            options.after
              ? h('button', { type: 'button', id: 'after' }, 'After')
              : null,
          ])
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
    hint,
    root: () => {
      if (!root) throw new Error('root slot not rendered')
      return root
    },
    viewport: () => {
      if (!viewportRef.value) throw new Error('no viewport ref')
      return viewportRef.value
    },
    viewportElement,
    mounted: (): number[] =>
      [
        ...viewportElement().querySelectorAll(
          'tbody tr[data-virtual-index]:not([data-detail-row])',
        ),
      ].map((row) => Number(row.getAttribute('data-virtual-index'))),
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
    /** Dispatches Tab; returns whether the viewport prevented it. */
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

describe('GhostDataTableViewport window', () => {
  it('renders the initial rows, then a bounded window with spacers and positions', async () => {
    const harness = mountHarness({ count: 1000 })
    await settle()
    const table = harness.viewportElement().querySelector('table')
    expect(table?.getAttribute('aria-rowcount')).toBe('1001')
    expect(
      table?.querySelector('thead tr')?.getAttribute('aria-rowindex'),
    ).toBe('1')
    // 10 visible rows plus one overscan row after them.
    expect(harness.mounted()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    const spacers = harness
      .viewportElement()
      .querySelectorAll('tr[data-virtual-spacer]')
    expect(spacers).toHaveLength(1)
    expect(spacers[0]?.getAttribute('style')).toContain(
      `block-size: ${String((1000 - 11) * ROW_HEIGHT)}px`,
    )
    expect(spacers[0]?.querySelector('td')?.getAttribute('colspan')).toBe('2')

    await harness.scroll(5000)
    expect(harness.mounted()).toEqual([
      499, 500, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510,
    ])
    const row = harness
      .viewportElement()
      .querySelector('tr[data-virtual-index="500"]')
    expect(row?.getAttribute('aria-rowindex')).toBe('502')
    expect(harness.viewport().range).toMatchObject({
      start: 499,
      end: 511,
      pinned: [],
      visibleStart: 500,
      visibleEnd: 510,
      count: 1000,
    })
    // The root's bindings follow the registered viewport after mount.
    expect(harness.root().isVirtualized).toBe(true)
    expect(harness.root().virtualRange.visibleStart).toBe(500)
    expect(harness.root().tableRootProps['aria-rowcount']).toBe(1001)
  })

  it('pins the focused row outside the window and releases it on blur', async () => {
    const harness = mountHarness({
      count: 500,
      actions: ref(new Set(['row-2'])),
    })
    await settle()
    focus(harness.button('row-2'))
    await harness.scroll(3000)
    expect(harness.viewport().range.pinned).toEqual([2])
    expect(harness.viewport().range.start).toBe(299)
    expect(harness.mounted()[0]).toBe(2)
    expect(document.activeElement).toBe(harness.button('row-2'))
    const items = harness.root().virtualItems
    expect(items.map((item) => item.type)).toEqual([
      'spacer',
      'row',
      'spacer',
      ...Array.from({ length: 12 }, () => 'row'),
      'spacer',
    ])
    expect(items[0]?.key).toBe(dataTableSpacerKeys.before)
    expect(items[2]?.key).toBe(dataTableSpacerKeys.between)

    harness.button('row-2')?.blur()
    await harness.scroll(3010)
    expect(harness.viewport().range.pinned).toEqual([])
    expect(harness.mounted()).not.toContain(2)
  })

  it('moves focus to the viewport when the focused row leaves the set', async () => {
    const harness = mountHarness({
      count: 50,
      actions: ref(new Set(['row-3'])),
    })
    await settle()
    focus(harness.button('row-3'))
    harness.data.value = harness.data.value.filter((row) => row.id !== 'row-3')
    await settle()
    expect(harness.button('row-3')).toBeNull()
    expect(document.activeElement).toBe(harness.viewportElement())
  })

  it('keys spacers by symbol, so rows whose ids are spacer names keep their elements', async () => {
    const warn = vi.spyOn(console, 'warn')
    const data = ref<Entry[]>([
      ...['before', 'between', 'after'].map((id) => ({ id, label: id })),
      ...entries(200),
    ])
    const harness = mountHarness({ data })
    await settle()
    const before = harness
      .viewportElement()
      .querySelector('tr[data-virtual-index="0"]')
    await harness.scroll(10)
    await harness.scroll(0)
    expect(
      harness.viewportElement().querySelector('tr[data-virtual-index="0"]'),
    ).toBe(before)
    expect(warn).not.toHaveBeenCalledWith(
      expect.stringContaining('Duplicate keys'),
      expect.anything(),
    )
  })

  it('scrollToRow, scrollToOffset, and getScrollOffset drive the scroll element', async () => {
    const harness = mountHarness({ count: 300 })
    await settle()
    expect(harness.viewport().scrollToRow('row-150', { align: 'start' })).toBe(
      true,
    )
    await settle()
    expect(harness.viewport().getScrollOffset()).toBe(1500)
    expect(harness.mounted()).toContain(150)
    expect(harness.viewport().scrollToRow('missing')).toBe(false)
    expect(harness.viewport().getScrollOffset()).toBe(1500)
    harness.viewport().scrollToOffset(999_999)
    await settle()
    expect(harness.viewport().getScrollOffset()).toBe(300 * ROW_HEIGHT - 100)
    harness.viewport().scrollToOffset(-50)
    expect(harness.viewport().getScrollOffset()).toBe(0)
  })

  it('resets the offset on a new sort, filter, or page and keeps it on a data refresh', async () => {
    const harness = mountHarness({
      count: 300,
      rootProps: {
        enablePagination: true,
        defaultPagination: { pageIndex: 1, pageSize: 150 },
      },
    })
    await settle()
    const table = harness.viewportElement().querySelector('table')
    // The windowed set is the current page.
    expect(table?.getAttribute('aria-rowcount')).toBe('151')
    await harness.scroll(800)
    harness.data.value = [...harness.data.value]
    await settle()
    expect(harness.viewport().getScrollOffset()).toBe(800)
    harness.root().setPageIndex(2)
    await settle()
    expect(harness.viewport().getScrollOffset()).toBe(0)
    expect(harness.mounted()[0]).toBe(0)
    expect(
      harness.viewportElement().querySelector('tr[data-virtual-index="0"]')
        ?.textContent,
    ).toContain('Row 150')
  })

  it('builds cell contexts only for mounted rows', async () => {
    const accessor = vi.fn((row: Entry) => row.label)
    const harness = mountHarness({
      count: 2000,
      rootProps: {
        columns: [
          {
            id: 'label',
            header: 'Label',
            accessorFn: accessor,
            enableSorting: false,
          },
        ],
      },
    })
    await settle()
    expect(harness.mounted().length).toBeLessThanOrEqual(20)
    // At most the initial render plus the first window, never 2,000 rows.
    expect(accessor.mock.calls.length).toBeLessThanOrEqual(40)
  })
})

describe('GhostDataTableViewport row positions', () => {
  it('counts detail and footer rows in aria-rowcount and aria-rowindex', async () => {
    const data = ref(entries(30))
    let slot: GhostDataTableViewportSlotProps<Entry> | undefined
    mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostDataTable<Entry>,
              {
                data: data.value,
                columns,
                getRowId: (row: Entry) => row.id,
                enablePagination: false,
                enableRowExpansion: true,
                defaultExpandedRowIds: ['row-1', 'row-20'],
                ariaLabel: 'Entries',
              },
              {
                default: () =>
                  h(
                    GhostDataTableViewport<Entry>,
                    { rowHeight: ROW_HEIGHT, footerRowCount: 2 },
                    {
                      default: (
                        props: GhostDataTableViewportSlotProps<Entry>,
                      ) => {
                        slot = props
                        return h(GhostTable, props.tableRootProps, () => [
                          h(GhostTableHead, () =>
                            h(GhostTableRow, props.headerRowProps, () =>
                              h(
                                GhostTableHeaderCell,
                                { scope: 'col' },
                                () => 'Label',
                              ),
                            ),
                          ),
                          h(GhostTableBody, () =>
                            props.virtualItems.flatMap((item): VNodeChild[] =>
                              item.type === 'spacer'
                                ? [
                                    h(
                                      GhostTableRow,
                                      { ...item.spacerProps, key: item.key },
                                      () => h(GhostTableCell),
                                    ),
                                  ]
                                : [
                                    h(
                                      GhostTableRow,
                                      {
                                        ...props.getRowProps(item.row.rowId),
                                        key: item.key,
                                      },
                                      () =>
                                        h(GhostTableCell, () => item.row.rowId),
                                    ),
                                    item.row.isExpanded
                                      ? h(
                                          GhostTableRow,
                                          {
                                            ...item.row.detailRowProps,
                                            key: `${String(item.key)}-detail`,
                                          },
                                          () =>
                                            h(GhostTableCell, () => 'detail'),
                                        )
                                      : null,
                                  ],
                            ),
                          ),
                          h(GhostTableFoot, () =>
                            [0, 1].map((k) =>
                              h(
                                GhostTableRow,
                                { ...props.getFooterRowProps(k), key: k },
                                () =>
                                  h(
                                    GhostTableCell,
                                    () => `Footer ${String(k)}`,
                                  ),
                              ),
                            ),
                          ),
                        ])
                      },
                    },
                  ),
              },
            )
        },
      }),
      { attachTo: document.body },
    )
    await settle()
    const table = document.querySelector('table')
    // header + 30 data + 2 detail + 2 footer.
    expect(table?.getAttribute('aria-rowcount')).toBe('35')
    const rowIndex = (selector: string) =>
      document.querySelector(selector)?.getAttribute('aria-rowindex')
    expect(rowIndex('tr[data-virtual-index="0"]:not([data-detail-row])')).toBe(
      '2',
    )
    expect(rowIndex('tr[data-virtual-index="1"]:not([data-detail-row])')).toBe(
      '3',
    )
    expect(rowIndex('tr[data-virtual-index="1"][data-detail-row]')).toBe('4')
    expect(rowIndex('tr[data-virtual-index="2"]:not([data-detail-row])')).toBe(
      '5',
    )
    const footers = document.querySelectorAll('tfoot tr')
    expect(footers[0]?.getAttribute('aria-rowindex')).toBe('34')
    expect(footers[1]?.getAttribute('aria-rowindex')).toBe('35')
    expect(slot?.isVirtualized).toBe(true)
    expect(slot?.getFooterRowProps(2)).toEqual({})

    // An empty set omits every count and index.
    data.value = []
    await settle()
    expect(table?.hasAttribute('aria-rowcount')).toBe(false)
    expect(
      document.querySelector('tfoot tr')?.hasAttribute('aria-rowindex'),
    ).toBe(false)
  })

  it('rebuilds cell contexts when a reactive columns array changes in place', async () => {
    // Manual processing keeps the row model unchanged, so only the column
    // entries can invalidate cached cells.
    const liveColumns = reactive<DataTableColumnDef<Entry>[]>([
      { id: 'label', header: 'Label', accessorKey: 'label' },
    ])
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostDataTable<Entry>,
              {
                data: entries(2),
                columns: liveColumns,
                getRowId: (row: Entry) => row.id,
                manualSorting: true,
                manualFiltering: true,
                manualPagination: true,
                rowCount: 2,
              },
              {
                default: (bindings: GhostDataTableSlotProps<Entry>) =>
                  bindings.rows.map((row) =>
                    h(
                      'p',
                      { key: row.rowId },
                      bindings.headers
                        .map((header) =>
                          String(
                            bindings
                              .getBodyCellContext(row.rowId, header.id)
                              .getValue(),
                          ),
                        )
                        .join('|'),
                    ),
                  ),
              },
            )
        },
      }),
    )
    expect(wrapper.findAll('p').map((p) => p.text())).toEqual([
      'Row 0',
      'Row 1',
    ])
    liveColumns.push({ id: 'id', header: 'Id', accessorKey: 'id' })
    await nextTick()
    expect(wrapper.findAll('p').map((p) => p.text())).toEqual([
      'Row 0|row-0',
      'Row 1|row-1',
    ])
    liveColumns[1] = {
      id: 'upper',
      header: 'Upper',
      accessorFn: (row: Entry) => row.label.toUpperCase(),
    }
    await nextTick()
    expect(wrapper.findAll('p').map((p) => p.text())).toEqual([
      'Row 0|ROW 0',
      'Row 1|ROW 1',
    ])
  })

  it('keeps phase-one bindings without a viewport', () => {
    let bindings: GhostDataTableSlotProps<Entry> | undefined
    mount(GhostDataTable<Entry>, {
      props: {
        data: entries(3),
        columns,
        getRowId: (row: Entry) => row.id,
      },
      slots: {
        default: (props: GhostDataTableSlotProps<Entry>) => {
          bindings = props
          return null
        },
      },
    })
    expect(bindings?.isVirtualized).toBe(false)
    expect(bindings?.headerRowProps).toEqual({})
    expect(bindings?.getFooterRowProps(0)).toEqual({})
    expect(bindings?.getRowProps('row-0')).toEqual({})
    expect(bindings?.tableRootProps).not.toHaveProperty('aria-rowcount')
    expect(bindings?.virtualItems.map((item) => item.key)).toEqual([
      'row-0',
      'row-1',
      'row-2',
    ])
    expect(bindings?.virtualRange).toEqual({
      start: 0,
      end: 3,
      pinned: [],
      visibleStart: 0,
      visibleEnd: 3,
      count: 3,
    })
  })
})

describe('GhostDataTableViewport Tab traversal', () => {
  it('leaves Tab to native order when the next control is mounted', async () => {
    const harness = mountHarness({
      count: 100,
      actions: ref(new Set(['row-0', 'row-5'])),
    })
    await settle()
    focus(harness.button('row-0'))
    expect(await harness.tab()).toBe(false)
  })

  it('mounts and focuses an unmounted target named by rowHasTabbable', async () => {
    const actions = ref(new Set(['row-0', 'row-60']))
    const calls: string[] = []
    const harness = mountHarness({
      count: 100,
      actions,
      hint: shallowRef((row: DataTableSlotRow<Entry>) => {
        calls.push(row.rowId as string)
        return actions.value.has(row.rowId as string)
      }),
    })
    await settle()
    focus(harness.button('row-0'))
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-60'))
    // Mounted rows are read from the DOM; only unmounted rows ask the hint.
    expect(calls).not.toContain('row-5')
    expect(calls).toContain('row-30')

    // Backward, to row 0 (unmounted after the scroll).
    expect(await harness.tab(true)).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-0'))
  })

  it('honors a hint that flips between presses without invalidation', async () => {
    const actions = ref(new Set(['row-0', 'row-80']))
    const harness = mountHarness({
      count: 100,
      actions,
      hint: shallowRef((row: DataTableSlotRow<Entry>) =>
        actions.value.has(row.rowId as string),
      ),
    })
    await settle()
    focus(harness.button('row-0'))
    actions.value = new Set([...actions.value, 'row-40'])
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-40'))
  })

  it('probes without a hint, stops at tabSearchLimit, and resumes on the next press', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountHarness({
      count: 100,
      actions: ref(new Set(['row-0', 'row-30'])),
      tabSearchLimit: 5,
    })
    await settle()
    const origin = harness.button('row-0')
    focus(origin)
    let presses = 0
    while (document.activeElement === origin && presses < 10) {
      expect(await harness.tab()).toBe(true)
      presses += 1
    }
    expect(document.activeElement).toBe(harness.button('row-30'))
    // Rows 12–29 are empty and past the press-start window: 18 rows at 5 a
    // press take three capped presses before the fourth reaches row 30.
    expect(presses).toBe(4)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST065'))
  })

  it('remembers rows probed empty until they are invalidated', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const actions = ref(new Set(['row-0', 'row-90']))
    const harness = mountHarness({ count: 100, actions })
    await settle()
    focus(harness.button('row-0'))
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-90'))

    // Row 50 gains a control while unmounted; the known-empty set hides it.
    focus(harness.button('row-90'))
    await harness.scroll(0)
    focus(harness.button('row-0'))
    actions.value = new Set([...actions.value, 'row-50'])
    await settle()
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-90'))

    await harness.scroll(0)
    focus(harness.button('row-0'))
    harness.viewport().invalidateTabbableCache(['row-50'])
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(harness.button('row-50'))
  })

  it('ends a backward search on the viewport and a forward one on its origin', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountHarness({
      count: 60,
      actions: ref(new Set(['row-40'])),
    })
    await settle()
    harness.viewport().scrollToRow('row-40')
    await settle()
    const origin = harness.button('row-40')
    focus(origin)
    // Backward: no row before 40 and no header control.
    expect(await harness.tab(true)).toBe(true)
    expect(document.activeElement).toBe(harness.viewportElement())

    // Forward from the last action: the probe reaches the end, focus stays,
    // and the next press leaves the table natively.
    harness.viewport().scrollToRow('row-40')
    await settle()
    const remounted = harness.button('row-40')
    focus(remounted)
    expect(await harness.tab()).toBe(true)
    expect(document.activeElement).toBe(remounted)
    expect(await harness.tab()).toBe(false)
  })

  it('redirects a reverse entry through the catcher to the last control', async () => {
    const harness = mountHarness({
      count: 100,
      actions: ref(new Set(['row-10', 'row-70'])),
      after: true,
      hint: shallowRef((row: DataTableSlotRow<Entry>) =>
        ['row-10', 'row-70'].includes(row.rowId as string),
      ),
    })
    await settle()
    const catcher = harness
      .viewportElement()
      .querySelector<HTMLElement>('[data-part="focus-catcher"]')
    expect(catcher?.getAttribute('tabindex')).toBe('0')
    expect(harness.viewportElement().lastElementChild).toBe(catcher)
    focus(document.getElementById('after'))
    focus(catcher)
    await settle()
    expect(document.activeElement).toBe(harness.button('row-70'))
    expect(catcher?.getAttribute('tabindex')).toBe('-1')
  })
})

describe('GhostDataTableViewport development warnings', () => {
  it('warns once without an accessible name and for an invalid rowHeight', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountHarness({
      count: 5,
      rootProps: { ariaLabel: undefined },
      viewportProps: { rowHeight: 0 },
    })
    await settle()
    const codes = warn.mock.calls.map((call) => String(call[0]).slice(0, 18))
    expect(codes).toContain('[ghostvue GHOST057')
    expect(codes).toContain('[ghostvue GHOST058')
  })

  it('warns once for a vertical writing mode on the viewport', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    // jsdom computes no writing-mode, so report one for the viewport only.
    const computed = window.getComputedStyle.bind(window)
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      const style = computed(element)
      if (!isViewport(element)) return style
      return new Proxy(style, {
        get(target, key) {
          if (key === 'getPropertyValue') {
            return (name: string) =>
              name === 'writing-mode'
                ? 'vertical-rl'
                : target.getPropertyValue(name)
          }
          const value: unknown = Reflect.get(target, key)
          return typeof value === 'function'
            ? (value as (...args: unknown[]) => unknown).bind(target)
            : value
        },
      })
    })
    const harness = mountHarness({ count: 50 })
    await settle()
    await harness.scroll(100)
    const messages = warn.mock.calls.map((call) => String(call[0]))
    const vertical = messages.filter((message) =>
      message.startsWith('[ghostvue GHOST068'),
    )
    expect(vertical).toHaveLength(1)
    expect(vertical[0]).toContain('writing-mode: vertical-rl')
  })

  it('stays quiet in the default horizontal writing mode', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountHarness({ count: 50 })
    await settle()
    const codes = warn.mock.calls.map((call) => String(call[0]).slice(0, 18))
    expect(codes).not.toContain('[ghostvue GHOST068')
    expect(codes).not.toContain('[ghostvue GHOST069')
  })

  it('warns once when GhostTable containHorizontal is nested in the viewport', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountHarness({
      count: 50,
      tableProps: { containHorizontal: true },
    })
    await settle()
    await harness.scroll(100)
    const viewport = harness.viewportElement()
    expect(
      viewport.querySelector('[data-part="scroll-container"] table'),
    ).not.toBeNull()
    const codes = warn.mock.calls.map((call) => String(call[0]).slice(0, 18))
    expect(codes.filter((code) => code === '[ghostvue GHOST069')).toHaveLength(
      1,
    )
  })

  it('stays quiet when measured rows are taller than the estimate and shrink the window', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(
      HTMLTableRowElement.prototype,
      'getBoundingClientRect',
    ).mockImplementation(() => new DOMRect(0, 0, 100, ROW_HEIGHT * 3))
    const harness = mountHarness({
      count: 200,
      viewportProps: { rowHeightMode: 'measured' },
    })
    await settle()
    await harness.scroll(600)
    // A window for the estimate alone would hold at least ten rows.
    expect(harness.mounted().length).toBeLessThan(10)
    const codes = warn.mock.calls.map((call) => String(call[0]).slice(0, 18))
    expect(codes).not.toContain('[ghostvue GHOST066')
  })

  it('warns when the table renders rows outside the window', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountHarness({
      count: 200,
      table: () =>
        h('table', [
          h(
            'tbody',
            Array.from({ length: 200 }, () => h('tr', [h('td', 'Row')])),
          ),
        ]),
    })
    await settle()
    const codes = warn.mock.calls.map((call) => String(call[0]).slice(0, 18))
    expect(codes.filter((code) => code === '[ghostvue GHOST066')).toHaveLength(
      1,
    )
  })

  it('names the viewport from label, labelledby, or the table', async () => {
    const harness = mountHarness({
      count: 5,
      viewportProps: { label: 'Scrollable entries' },
    })
    await settle()
    expect(harness.viewportElement().getAttribute('aria-label')).toBe(
      'Scrollable entries',
    )
    const second = mountHarness({
      count: 5,
      viewportProps: { labelledby: 'heading', label: 'ignored' },
    })
    await settle()
    expect(
      second.wrapper.find('[data-part="viewport"]').attributes(),
    ).toMatchObject({
      'aria-labelledby': 'heading',
      role: 'region',
      tabindex: '0',
    })
  })
})
