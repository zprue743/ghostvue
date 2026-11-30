import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import GhostDataTable from './GhostDataTable.vue'
import GhostDataTablePreset from './GhostDataTablePreset.vue'
import GhostDataTableTable from './GhostDataTableTable.vue'
import type {
  DataTableColumnDef,
  DataTableColumnSort,
  DataTableSortAnnouncementEntry,
  DataTableSortDescriptionContext,
  GhostDataTableExposed,
  GhostDataTableSlotProps,
} from './ghost-data-table'

/*
 * Multi-sort rendering contract for both default renderers (DataTable spec
 * "Secondary aria-sort and AT contract", approved decisions Q1 and Q4).
 */

interface Invoice {
  id: string
  status: string
  customer: string
  amount: number
}

const invoices: Invoice[] = [
  { id: 'inv-1', status: 'paid', customer: 'ACME Corp', amount: 1200 },
  { id: 'inv-2', status: 'open', customer: 'Globex', amount: 980.5 },
  { id: 'inv-3', status: 'paid', customer: 'Initech', amount: 42 },
  { id: 'inv-4', status: 'open', customer: 'Hooli', amount: 75 },
]

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'status', header: 'Status', accessorKey: 'status' },
  { id: 'customer', header: 'Customer', accessorKey: 'customer' },
  { id: 'amount', header: 'Amount', accessorKey: 'amount' },
]

afterEach(() => {
  document.body.innerHTML = ''
})

type RendererName = 'GhostDataTableTable' | 'GhostDataTablePreset'

const renderers: RendererName[] = [
  'GhostDataTableTable',
  'GhostDataTablePreset',
]

function renderChild(name: RendererName, props: Record<string, unknown>) {
  return name === 'GhostDataTableTable'
    ? h(GhostDataTableTable, props)
    : h(GhostDataTablePreset, props)
}

interface MountOptions {
  rootProps?: Record<string, unknown>
  rendererProps?: Record<string, unknown>
}

function mountWith(renderer: RendererName, options: MountOptions = {}) {
  const exposed = ref<GhostDataTableExposed<Invoice>>()
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(
            GhostDataTable<Invoice>,
            {
              ref: exposed,
              data: invoices,
              columns,
              getRowId: (row: Invoice) => row.id,
              ariaLabel: 'Invoices',
              enableMultiSort: true,
              ...options.rootProps,
            },
            {
              default: () => renderChild(renderer, options.rendererProps ?? {}),
            },
          )
      },
    }),
    { attachTo: document.body },
  )
  return { wrapper, exposed }
}

type Wrapper = ReturnType<typeof mountWith>['wrapper']

function sortButton(wrapper: Wrapper, label: string) {
  const button = wrapper
    .findAll('button[data-part="sort-button"]')
    .find(
      (candidate) =>
        candidate.element.firstChild?.textContent?.trim() === label,
    )
  if (!button) throw new Error(`No sort button ${label}`)
  return button
}

function headerCell(wrapper: Wrapper, label: string) {
  const th = sortButton(wrapper, label).element.closest('th')
  if (!th) throw new Error(`No header cell for ${label}`)
  return th
}

/** Accessible description text the button points at. */
function description(wrapper: Wrapper, label: string): string | undefined {
  const ids = sortButton(wrapper, label).attributes('aria-describedby')
  if (!ids) return undefined
  return ids
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')
}

function liveRegion(wrapper: Wrapper) {
  return wrapper.find('[data-part="sort-status"]')
}

function customerOrder(wrapper: Wrapper): string[] {
  return wrapper.findAll('tbody tr').map(
    (row) =>
      row
        .findAll('td')
        .map((cell) => cell.text())
        .find((text) =>
          invoices.some((invoice) => invoice.customer === text),
        ) ?? '',
  )
}

describe.each(renderers)('%s with enableMultiSort', (renderer) => {
  it('puts aria-sort on the primary header only and ranks sorted headers', () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: {
        defaultSorting: [
          { id: 'status', desc: false },
          { id: 'amount', desc: true },
        ],
      },
    })
    const status = headerCell(wrapper, 'Status')
    const amount = headerCell(wrapper, 'Amount')
    expect(status.getAttribute('aria-sort')).toBe('ascending')
    expect(status.dataset['sortPriority']).toBe('1')
    expect(amount.hasAttribute('aria-sort')).toBe(false)
    expect(amount.dataset['sort']).toBe('desc')
    expect(amount.dataset['sortPriority']).toBe('2')
    expect(wrapper.findAll('th[aria-sort]')).toHaveLength(1)
    expect(customerOrder(wrapper)).toEqual([
      'Globex',
      'Hooli',
      'ACME Corp',
      'Initech',
    ])
  })

  it('describes rank outside the table and keeps names free of digits', () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: {
        defaultSorting: [
          { id: 'status', desc: false },
          { id: 'amount', desc: true },
        ],
      },
    })
    expect(description(wrapper, 'Status')).toBe(
      'Sorted ascending, priority 1 of 2',
    )
    expect(description(wrapper, 'Amount')).toBe(
      'Sorted descending, priority 2 of 2',
    )
    expect(sortButton(wrapper, 'Customer').attributes('aria-describedby')).toBe(
      undefined,
    )

    const descriptionIds = sortButton(wrapper, 'Amount')
      .attributes('aria-describedby')
      ?.split(' ')
    for (const id of descriptionIds ?? []) {
      const node = document.getElementById(id)
      expect(node).not.toBeNull()
      expect(node?.closest('table')).toBeNull()
    }

    // The visible badge is decorative: header cells contain no description text.
    const badge = sortButton(wrapper, 'Amount').find(
      '[data-part="sort-priority"]',
    )
    expect(badge.text()).toBe('2')
    expect(badge.attributes('aria-hidden')).toBe('true')
    expect(headerCell(wrapper, 'Amount').textContent).not.toContain('Sorted')
  })

  it('omits descriptions and badges while only one column is sorted', () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: { defaultSorting: [{ id: 'amount', desc: false }] },
    })
    expect(sortButton(wrapper, 'Amount').attributes('aria-describedby')).toBe(
      undefined,
    )
    expect(wrapper.findAll('[data-part="sort-priority"]')).toHaveLength(0)
    expect(headerCell(wrapper, 'Amount').dataset['sortPriority']).toBe('1')
  })

  it('adds a column with Shift+click and announces the change politely', async () => {
    const { wrapper } = mountWith(renderer)
    const region = liveRegion(wrapper)
    expect(region.attributes('aria-live')).toBe('polite')
    expect(region.attributes('aria-atomic')).toBe('true')
    expect(region.element.closest('table')).toBeNull()
    expect(region.text()).toBe('')

    await sortButton(wrapper, 'Status').trigger('click')
    await sortButton(wrapper, 'Amount').trigger('click', { shiftKey: true })
    expect(liveRegion(wrapper).text()).toBe(
      'Sorted by Status ascending (1), then Amount ascending (2).',
    )
    await sortButton(wrapper, 'Amount').trigger('click', { shiftKey: true })
    expect(headerCell(wrapper, 'Amount').dataset['sort']).toBe('desc')
    await sortButton(wrapper, 'Amount').trigger('click', { shiftKey: true })
    expect(headerCell(wrapper, 'Amount').dataset['sort']).toBeUndefined()
    expect(liveRegion(wrapper).text()).toBe('Sorted by Status ascending (1).')
  })

  it('uses the Shift state from the Space keydown when Shift is released first', async () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: { defaultSorting: [{ id: 'status', desc: false }] },
    })
    const amount = sortButton(wrapper, 'Amount')
    await amount.trigger('keydown', { key: ' ', shiftKey: true })
    // The native click from Space keyup arrives without shiftKey.
    await amount.trigger('click', { shiftKey: false })
    expect(headerCell(wrapper, 'Status').getAttribute('aria-sort')).toBe(
      'ascending',
    )
    expect(headerCell(wrapper, 'Amount').dataset['sortPriority']).toBe('2')

    // The remembered keydown is consumed: a later plain click is single.
    await amount.trigger('click')
    expect(wrapper.findAll('th[data-sort]')).toHaveLength(1)
    expect(headerCell(wrapper, 'Amount').getAttribute('aria-sort')).toBe(
      'ascending',
    )
  })

  it('forgets a pending keydown when the button loses focus', async () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: { defaultSorting: [{ id: 'status', desc: false }] },
    })
    const amount = sortButton(wrapper, 'Amount')
    await amount.trigger('keydown', { key: ' ', shiftKey: true })
    await amount.trigger('blur')
    await amount.trigger('click')
    expect(wrapper.findAll('th[data-sort]')).toHaveLength(1)
  })

  it('keeps the first Space keydown when auto-repeat arrives after Shift is released', async () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: { defaultSorting: [{ id: 'status', desc: false }] },
    })
    const amount = sortButton(wrapper, 'Amount')
    await amount.trigger('keydown', { key: ' ', shiftKey: true })
    await amount.trigger('keydown', { key: ' ', repeat: true })
    await amount.trigger('click')
    expect(headerCell(wrapper, 'Status').getAttribute('aria-sort')).toBe(
      'ascending',
    )
    expect(headerCell(wrapper, 'Amount').dataset['sortPriority']).toBe('2')
  })

  it('adds columns without a modifier and clears them with clearSorting()', async () => {
    const { wrapper, exposed } = mountWith(renderer, {
      rootProps: { isMultiSortEvent: () => true },
    })
    await sortButton(wrapper, 'Status').trigger('click')
    await sortButton(wrapper, 'Customer').trigger('click')
    expect(wrapper.findAll('th[data-sort]')).toHaveLength(2)
    expect(headerCell(wrapper, 'Customer').dataset['sortPriority']).toBe('2')

    exposed.value?.clearSorting()
    await nextTick()
    expect(wrapper.findAll('th[data-sort]')).toHaveLength(0)
    expect(liveRegion(wrapper).text()).toBe('Sorting cleared.')
  })

  it('does not announce defaultSorting or controlled updates', async () => {
    const sorting = ref<DataTableColumnSort[]>([
      { id: 'status', desc: false },
      { id: 'amount', desc: true },
    ])
    const { wrapper } = mountWith(renderer, {
      rootProps: {
        get sorting() {
          return sorting.value
        },
      },
    })
    expect(liveRegion(wrapper).text()).toBe('')
    sorting.value = [{ id: 'customer', desc: false }]
    await nextTick()
    expect(headerCell(wrapper, 'Customer').getAttribute('aria-sort')).toBe(
      'ascending',
    )
    expect(liveRegion(wrapper).text()).toBe('')
  })

  it('empties a stale announcement after an external change so a repeat is announced', async () => {
    const sorting = ref<DataTableColumnSort[]>([{ id: 'status', desc: false }])
    const { wrapper } = mountWith(renderer, {
      rootProps: {
        get sorting() {
          return sorting.value
        },
        'onUpdate:sorting': (next: DataTableColumnSort[]) => {
          sorting.value = next
        },
      },
    })
    const added = 'Sorted by Status ascending (1), then Amount ascending (2).'
    await sortButton(wrapper, 'Amount').trigger('click', { shiftKey: true })
    // The v-model echo keeps the announcement.
    expect(liveRegion(wrapper).text()).toBe(added)

    // Browser Back restores the primary-only sort without announcing.
    sorting.value = [{ id: 'status', desc: false }]
    await nextTick()
    expect(liveRegion(wrapper).text()).toBe('')

    await sortButton(wrapper, 'Amount').trigger('click', { shiftKey: true })
    expect(liveRegion(wrapper).text()).toBe(added)
  })

  it('stays silent when Browser Forward restores an announced sort', async () => {
    const sorting = ref<DataTableColumnSort[]>([{ id: 'status', desc: false }])
    const { wrapper } = mountWith(renderer, {
      rootProps: {
        get sorting() {
          return sorting.value
        },
        'onUpdate:sorting': (next: DataTableColumnSort[]) => {
          sorting.value = next
        },
      },
    })
    await sortButton(wrapper, 'Amount').trigger('click', { shiftKey: true })
    const announced = sorting.value
    sorting.value = [{ id: 'status', desc: false }]
    await nextTick()
    sorting.value = announced
    await nextTick()
    expect(wrapper.findAll('th[data-sort]')).toHaveLength(2)
    expect(liveRegion(wrapper).text()).toBe('')
  })

  it('does not announce an update the parent rejects', async () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: { sorting: [{ id: 'status', desc: false }] },
    })
    await sortButton(wrapper, 'Amount').trigger('click', { shiftKey: true })
    expect(wrapper.findAll('th[data-sort]')).toHaveLength(1)
    expect(liveRegion(wrapper).text()).toBe('')
  })

  it('formats descriptions and announcements with localized labels', async () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: { defaultSorting: [{ id: 'status', desc: false }] },
      rendererProps: {
        sortDescriptionLabel: (context: DataTableSortDescriptionContext) =>
          `${context.label}: ${context.direction} ${String(context.priority)}/${String(context.total)}`,
        sortAnnouncementLabel: (
          entries: readonly DataTableSortAnnouncementEntry[],
        ) => entries.map((entry) => entry.columnId).join(' > '),
      },
    })
    await sortButton(wrapper, 'Amount').trigger('click', { shiftKey: true })
    expect(description(wrapper, 'Amount')).toBe('Amount: asc 2/2')
    expect(liveRegion(wrapper).text()).toBe('status > amount')
  })

  it('ignores a new column at the cap', async () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: {
        maxMultiSortColCount: 2,
        defaultSorting: [
          { id: 'status', desc: true },
          { id: 'amount', desc: false },
        ],
      },
    })
    await sortButton(wrapper, 'Customer').trigger('click', { shiftKey: true })
    expect(headerCell(wrapper, 'Customer').dataset['sort']).toBeUndefined()
    expect(headerCell(wrapper, 'Status').dataset['sort']).toBe('desc')
    expect(headerCell(wrapper, 'Amount').dataset['sortPriority']).toBe('2')
  })
})

describe.each(renderers)('%s without enableMultiSort', (renderer) => {
  it('renders no live region, descriptions, or priority hooks', async () => {
    const { wrapper } = mountWith(renderer, {
      rootProps: { enableMultiSort: false },
    })
    await sortButton(wrapper, 'Status').trigger('click')
    await sortButton(wrapper, 'Amount').trigger('click', { shiftKey: true })
    expect(wrapper.findAll('th[data-sort]')).toHaveLength(1)
    expect(headerCell(wrapper, 'Amount').getAttribute('aria-sort')).toBe(
      'ascending',
    )
    expect(wrapper.find('[data-sort-priority]').exists()).toBe(false)
    expect(wrapper.find('[data-part="sort-status"]').exists()).toBe(false)
    expect(wrapper.find('[data-part="sort-descriptions"]').exists()).toBe(false)
    expect(sortButton(wrapper, 'Amount').attributes('aria-describedby')).toBe(
      undefined,
    )
  })
})

describe('GhostDataTable multi-sort slot bindings', () => {
  it('exposes rank, clearSorting, and a user-driven sortAnnouncement', async () => {
    let latest: GhostDataTableSlotProps<Invoice> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostDataTable<Invoice>,
              {
                data: invoices,
                columns,
                getRowId: (row: Invoice) => row.id,
                enableMultiSort: true,
                defaultSorting: [{ id: 'status', desc: false }],
              },
              {
                default: (props: GhostDataTableSlotProps<Invoice>) => {
                  latest = props
                  return h('span', props.sortAnnouncement)
                },
              },
            )
        },
      }),
    )
    expect(latest?.sortAnnouncement).toBe('')
    expect(latest?.getSortIndex('status')).toBe(0)

    const amount = latest?.headers.find((header) => header.id === 'amount')
    amount?.toggleSort(new MouseEvent('click', { shiftKey: true }))
    await nextTick()
    expect(latest?.headers.map((header) => header.sortPriority)).toEqual([
      1,
      undefined,
      2,
    ])
    expect(wrapper.text()).toBe(
      'Sorted by Status ascending (1), then Amount ascending (2).',
    )

    // No event: the single-column cycle.
    latest?.headers.find((header) => header.id === 'customer')?.toggleSort()
    await nextTick()
    expect(latest?.getSortIndex('customer')).toBe(0)
    expect(latest?.getSortIndex('status')).toBe(-1)

    latest?.clearSorting()
    await nextTick()
    expect(wrapper.text()).toBe('Sorting cleared.')
  })
})
