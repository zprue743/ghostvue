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
import { defineComponent, h, nextTick, shallowRef, type Ref } from 'vue'

import GhostDataTable from './GhostDataTable.vue'
import GhostDataTablePreset from './GhostDataTablePreset.vue'
import GhostDataTableViewport from './GhostDataTableViewport.vue'
import { defineDataTableColumns } from './define-data-table-columns'
import type {
  GhostDataTablePresetExposed,
  GhostDataTablePresetVirtualization,
} from './ghost-data-table-preset'
import type { GhostDataTableViewportExposed } from './ghost-data-table-viewport'

/*
 * GhostDataTablePreset `virtualization` (virtualization spec "Renderer and
 * preset changes"): the preset wraps only its table in a viewport and
 * forwards four scroll members on its own ref. jsdom has no layout, so the
 * viewport gets a stubbed block size and offset, as in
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
      // Ancestors record writes too, so a test can prove none happened.
      if (!isViewport(this)) {
        scrollOffsets.set(this, value)
        return
      }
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
  vi.unstubAllEnvs()
})

interface Invoice {
  id: string
  customer: string
  amount: number
}

function invoices(count: number): Invoice[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `inv-${String(index)}`,
    customer: `Customer ${String(index)}`,
    amount: index,
  }))
}

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('amount', { header: 'Amount' }),
]

async function settle(): Promise<void> {
  for (let pass = 0; pass < 6; pass += 1) {
    await flushPromises()
    await nextTick()
  }
}

type Virtualization = GhostDataTablePresetVirtualization | undefined

interface MountOptions {
  count?: number
  virtualization?: Ref<Virtualization>
  /** Called from the ref callback, before the preset's own mount hooks. */
  onRef?: (preset: GhostDataTablePresetExposed) => void
  presetProps?: Record<string, unknown>
}

function mountPreset(options: MountOptions = {}) {
  const virtualization =
    options.virtualization ??
    shallowRef<Virtualization>({
      rowHeight: ROW_HEIGHT,
      overscan: 1,
      viewportAttrs: { class: 'ledger', style: { blockSize: '32rem' } },
    })
  const preset = shallowRef<GhostDataTablePresetExposed | null>(null)
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h('div', { id: 'ancestor' }, [
            h(
              GhostDataTable<Invoice>,
              {
                data: invoices(options.count ?? 1000),
                columns,
                getRowId: (row: Invoice) => row.id,
                enablePagination: false,
                enableRowSelection: true,
                ariaLabel: 'Invoices',
              },
              {
                default: () =>
                  h(GhostDataTablePreset, {
                    ref: (value: unknown) => {
                      const exposed =
                        value as GhostDataTablePresetExposed | null
                      if (exposed && !preset.value) options.onRef?.(exposed)
                      preset.value = exposed
                    },
                    virtualization: virtualization.value,
                    ...options.presetProps,
                  }),
              },
            ),
          ])
      },
    }),
    { attachTo: document.body },
  )
  return {
    wrapper,
    virtualization,
    preset: (): GhostDataTablePresetExposed => {
      if (!preset.value) throw new Error('no preset ref')
      return preset.value
    },
    viewportElement: () =>
      document.querySelector<HTMLElement>('[data-part="viewport"]'),
    /** The viewport's raw exposed object, which the preset's calls reach. */
    viewportExposed: (): GhostDataTableViewportExposed => {
      const instance = wrapper.findComponent(GhostDataTableViewport).vm as {
        $: { exposed: Record<string, unknown> | null }
      }
      const exposed = instance.$.exposed as GhostDataTableViewportExposed | null
      if (!exposed) throw new Error('no viewport')
      return exposed
    },
    mountedRows: () =>
      document.querySelectorAll(
        'tbody tr[data-virtual-index]:not([data-detail-row])',
      ).length,
  }
}

function ghostCodes(warn: { mock: { calls: unknown[][] } }): string[] {
  return warn.mock.calls.map((call) => String(call[0]).slice(0, 18))
}

describe('GhostDataTablePreset virtualization', () => {
  it('wraps only the table in a viewport with the consumer class and block size', async () => {
    const harness = mountPreset()
    await settle()
    const viewport = harness.viewportElement()
    expect(viewport).not.toBeNull()
    expect(viewport?.classList).toContain('ghost-data-table-viewport')
    expect(viewport?.classList).toContain('ledger')
    expect(viewport?.style.blockSize).toBe('32rem')
    expect(viewport?.style.overflow).toBe('auto')
    expect(viewport?.getAttribute('role')).toBe('region')
    expect(viewport?.getAttribute('aria-label')).toBe('Invoices')
    // The search field stays outside the scroll region.
    const search = document.querySelector('[data-part="search"]')
    expect(search).not.toBeNull()
    expect(viewport?.contains(search ?? null)).toBe(false)
    expect(viewport?.querySelector(':scope > table')).not.toBeNull()
    expect(viewport?.lastElementChild?.getAttribute('data-part')).toBe(
      'focus-catcher',
    )

    const table = viewport?.querySelector('table')
    expect(table?.getAttribute('aria-rowcount')).toBe('1001')
    expect(
      table?.querySelector('thead tr')?.getAttribute('aria-rowindex'),
    ).toBe('1')
    expect(harness.mountedRows()).toBe(11)
    const spacer = table?.querySelector('tr[data-virtual-spacer]')
    expect(spacer?.getAttribute('aria-hidden')).toBe('true')
    // Selection column plus the two data columns.
    expect(spacer?.querySelector('td')?.getAttribute('colspan')).toBe('3')
    expect(
      table
        ?.querySelector('tr[data-virtual-index="0"]')
        ?.querySelector('input[type="checkbox"]'),
    ).not.toBeNull()
  })

  it('builds row render models only for the window on first mount', async () => {
    const rowSelectionLabel = vi.fn(
      (rowId: unknown) => `Select ${String(rowId)}`,
    )
    const harness = mountPreset({
      count: 2000,
      presetProps: { rowSelectionLabel },
    })
    await settle()
    expect(harness.mountedRows()).toBeLessThanOrEqual(20)
    // The initial rows and the first windows, never 2,000 rows.
    expect(rowSelectionLabel.mock.calls.length).toBeLessThanOrEqual(80)
  })

  it('renders no viewport, spacers, or positions without virtualization', async () => {
    const harness = mountPreset({
      count: 30,
      virtualization: shallowRef<Virtualization>(undefined),
    })
    await settle()
    expect(harness.viewportElement()).toBeNull()
    const table = document.querySelector('#ancestor > table')
    expect(table).not.toBeNull()
    expect(table?.hasAttribute('aria-rowcount')).toBe(false)
    expect(document.querySelector('[aria-rowindex]')).toBeNull()
    expect(document.querySelector('[data-virtual-spacer]')).toBeNull()
    expect(document.querySelectorAll('tbody tr')).toHaveLength(30)
  })

  it('forwards each scroll member to the viewport with the same arguments and result', async () => {
    const harness = mountPreset()
    await settle()
    const exposed = harness.viewportExposed()
    const scrollToRow = vi.spyOn(exposed, 'scrollToRow')
    const scrollToOffset = vi.spyOn(exposed, 'scrollToOffset')
    const getScrollOffset = vi.spyOn(exposed, 'getScrollOffset')
    const invalidate = vi.spyOn(exposed, 'invalidateTabbableCache')
    const preset = harness.preset()

    expect(preset.scrollToRow('inv-500', { align: 'start' })).toBe(true)
    expect(scrollToRow).toHaveBeenCalledWith('inv-500', { align: 'start' })
    await settle()
    expect(preset.getScrollOffset()).toBe(500 * ROW_HEIGHT)
    expect(getScrollOffset).toHaveReturnedWith(500 * ROW_HEIGHT)
    expect(preset.scrollToRow('missing')).toBe(false)

    preset.scrollToOffset(300, { behavior: 'smooth' })
    expect(scrollToOffset).toHaveBeenCalledWith(300, { behavior: 'smooth' })
    expect(harness.viewportElement()?.scrollTop).toBe(300)

    preset.invalidateTabbableCache(['inv-3'])
    expect(invalidate).toHaveBeenCalledWith(['inv-3'])
    expect(
      'element' in preset || 'range' in preset,
      'element and range stay internal to the preset',
    ).toBe(false)
  })

  it('keeps inert members without virtualization and warns once after mount', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const scrollTo = vi.fn()
    vi.stubGlobal('scrollTo', scrollTo)
    const early: number[] = []
    const harness = mountPreset({
      count: 30,
      virtualization: shallowRef<Virtualization>(undefined),
      onRef: (preset) => {
        early.push(preset.getScrollOffset())
      },
    })
    await settle()
    expect(early).toEqual([0])
    expect(ghostCodes(warn)).not.toContain('[ghostvue GHOST070')

    const preset = harness.preset()
    expect(preset.getScrollOffset()).toBe(0)
    expect(preset.scrollToRow('inv-20')).toBe(false)
    preset.scrollToOffset(500)
    preset.invalidateTabbableCache()
    await settle()
    expect(scrollTo).not.toHaveBeenCalled()
    expect(document.getElementById('ancestor')?.scrollTop).toBe(0)
    expect(document.documentElement.scrollTop).toBe(0)
    const presetWarnings = warn.mock.calls
      .map((call) => String(call[0]))
      .filter((message) => message.startsWith('[ghostvue GHOST070'))
    expect(presetWarnings).toHaveLength(1)
    expect(presetWarnings[0]).toContain('getScrollOffset()')
    vi.unstubAllGlobals()
  })

  it('publishes the row height, its mode and the measured header height', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        const height = this.closest('thead') ? 37.5 : ROW_HEIGHT
        return new DOMRect(0, 0, 100, height)
      },
    )
    const harness = mountPreset()
    const viewport = harness.viewportElement()
    // Without a flush: a scroll in the same tick as the mount reads it.
    await nextTick()
    expect(
      viewport?.style.getPropertyValue('--ghost-data-table-header-height'),
    ).toBe('37.5px')
    expect(viewport?.dataset['rowHeightMode']).toBe('fixed')
    // The app's own style stays beside it.
    expect(viewport?.style.blockSize).toBe('32rem')

    harness.virtualization.value = { rowHeight: 24, rowHeightMode: 'measured' }
    await settle()
    expect(
      viewport?.style.getPropertyValue('--ghost-data-table-row-height'),
    ).toBe('24px')
    expect(viewport?.dataset['rowHeightMode']).toBe('measured')
    expect(
      viewport?.style.getPropertyValue('--ghost-data-table-header-height'),
    ).toBe('37.5px')
  })

  it('does not warn in production builds', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountPreset({
      count: 5,
      virtualization: shallowRef<Virtualization>(undefined),
    })
    await settle()
    harness.preset().scrollToRow('inv-1')
    expect(ghostCodes(warn)).not.toContain('[ghostvue GHOST070')
  })

  it('starts a new viewport at offset 0 when virtualization is toggled', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountPreset()
    await settle()
    harness.preset().scrollToOffset(400)
    await settle()
    expect(harness.preset().getScrollOffset()).toBe(400)

    const settings = harness.virtualization.value
    harness.virtualization.value = undefined
    await settle()
    expect(harness.viewportElement()).toBeNull()
    expect(harness.preset().getScrollOffset()).toBe(0)

    harness.virtualization.value = settings
    await settle()
    expect(harness.viewportElement()).not.toBeNull()
    expect(harness.preset().getScrollOffset()).toBe(0)
    harness.preset().scrollToOffset(200)
    expect(harness.viewportElement()?.scrollTop).toBe(200)
  })
})
