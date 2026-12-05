import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue'

import GhostDataTable from './GhostDataTable.vue'
import GhostDataTablePreset from './GhostDataTablePreset.vue'
import GhostDataTableTable from './GhostDataTableTable.vue'
import type {
  DataTableColumnDef,
  DataTableRowId,
  DataTableSelection,
  DataTableSelectionAnnouncementContext,
  DataTableStateChangePayload,
  GhostDataTableExposed,
  GhostDataTableSlotProps,
} from './ghost-data-table'
import type { GhostDataTablePresetBulkActionsSlotProps } from './ghost-data-table-preset'

/*
 * Query-wide selection through the GhostDataTable root and its default
 * renderers (DataTable spec "Query-wide server selection amendment":
 * default renderer additions, accessibility, acceptance cases 1, 3, and 9).
 */

interface Invoice {
  id: DataTableRowId
  customer: string
}

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'id', header: 'Invoice', accessorKey: 'id' },
  { id: 'customer', header: 'Customer', accessorKey: 'customer' },
]

function page(pageIndex: number, size = 3): Invoice[] {
  return Array.from({ length: size }, (_, index) => {
    const n = (pageIndex - 1) * size + index + 1
    return { id: `INV-${String(n)}`, customer: `Customer ${String(n)}` }
  })
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

interface MountOptions {
  rootProps?: Record<string, unknown>
  presetProps?: Record<string, unknown>
  renderer?: 'preset' | 'table'
  /** Uses the recommended single toggling button in `#bulkActions`. */
  singleButton?: boolean
}

function mountQueryTable(options: MountOptions = {}) {
  const data = shallowRef(page(1))
  const selection = ref<DataTableSelection>({ mode: 'ids', ids: [] })
  const selectedRowIdEvents: DataTableRowId[][] = []
  const stateChanges: DataTableStateChangePayload[] = []
  const table = ref<GhostDataTableExposed<Invoice>>()
  let bulk: GhostDataTablePresetBulkActionsSlotProps | undefined
  let bindings: GhostDataTableSlotProps<Invoice> | undefined

  const bulkActions = (props: GhostDataTablePresetBulkActionsSlotProps) => {
    bulk = props
    const optIn = props.selection.mode === 'ids' && props.canSelectAllMatching
    if (options.singleButton !== false) {
      return [
        h('span', { 'data-testid': 'count' }, String(props.selectedCount)),
        h(
          'button',
          {
            type: 'button',
            'data-testid': 'scope',
            onClick: () => {
              if (optIn) props.selectAllMatching()
              else props.clearSelection()
            },
          },
          optIn ? 'Select all matching' : 'Clear selection',
        ),
      ]
    }
    // A bar whose opt-in unmounts after activation.
    return [
      h('button', { type: 'button', 'data-testid': 'first' }, 'Mark sent'),
      optIn
        ? h(
            'button',
            {
              type: 'button',
              'data-testid': 'opt-in',
              onClick: () => {
                props.selectAllMatching()
              },
            },
            'Select all matching',
          )
        : null,
    ]
  }

  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(
            GhostDataTable<Invoice>,
            {
              ref: table,
              data: data.value,
              columns,
              getRowId: (row: Invoice) => row.id,
              ariaLabel: 'Invoices',
              enableRowSelection: true,
              manualPagination: true,
              manualFiltering: true,
              manualSorting: true,
              rowCount: 9,
              defaultPagination: { pageIndex: 1, pageSize: 3 },
              defaultColumnFilters: [{ id: 'customer', value: 'Customer' }],
              enableQuerySelection: true,
              selection: selection.value,
              'onUpdate:selection': (next: DataTableSelection) => {
                selection.value = next
              },
              'onUpdate:selectedRowIds': (next: DataTableRowId[]) => {
                selectedRowIdEvents.push(next)
              },
              onStateChange: (payload: DataTableStateChangePayload) => {
                stateChanges.push(payload)
              },
              ...options.rootProps,
            },
            {
              default: (slotProps: GhostDataTableSlotProps<Invoice>) => {
                bindings = slotProps
                return options.renderer === 'table'
                  ? h(GhostDataTableTable, options.presetProps ?? {})
                  : h(
                      GhostDataTablePreset,
                      {
                        layoutSlots: ['bulkActions'],
                        showGlobalFilter: false,
                        ...options.presetProps,
                      },
                      { bulkActions },
                    )
              },
            },
          )
      },
    }),
    { attachTo: document.body },
  )

  return {
    wrapper,
    data,
    selection,
    selectedRowIdEvents,
    stateChanges,
    table,
    bulk: () => bulk,
    bindings: () => bindings,
  }
}

type Mounted = ReturnType<typeof mountQueryTable>

function selectAll(mounted: Mounted) {
  return mounted.wrapper.get('thead input[type="checkbox"]')
}

function rowCheckbox(mounted: Mounted, label: string) {
  return mounted.wrapper.get(`tbody input[aria-label="Select row ${label}"]`)
}

function region(mounted: Mounted): string {
  return mounted.wrapper.get('[data-part="selection-status"]').text()
}

describe('GhostDataTable query selection (preset)', () => {
  it('walks page-only, query-wide, and partially excluded states', async () => {
    const mounted = mountQueryTable()
    expect(mounted.wrapper.find('[data-part="bulk-actions"]').exists()).toBe(
      false,
    )
    expect(region(mounted)).toBe('')

    await selectAll(mounted).setValue(true)
    expect(mounted.selection.value).toEqual({
      mode: 'ids',
      ids: ['INV-1', 'INV-2', 'INV-3'],
    })
    expect(region(mounted)).toBe(
      '3 rows selected. All 9 matching rows can be selected.',
    )
    const scope = mounted.wrapper.get('[data-testid="scope"]')
    expect(scope.text()).toBe('Select all matching')
    expect(mounted.bulk()?.canSelectAllMatching).toBe(true)

    ;(scope.element as HTMLButtonElement).focus()
    await scope.trigger('click')
    await nextTick()
    expect(mounted.selection.value.mode).toBe('query')
    expect(mounted.wrapper.get('[data-testid="scope"]').text()).toBe(
      'Clear selection',
    )
    expect(document.activeElement).toBe(scope.element)
    expect(region(mounted)).toBe('All 9 matching rows selected.')
    expect(mounted.bulk()).toMatchObject({
      selectedCount: 9,
      selectedCountKind: 'exact',
      excludedCount: 0,
      selectedRowIds: [],
    })
    expect(mounted.selectedRowIdEvents.at(-1)).toEqual([])

    await rowCheckbox(mounted, 'INV-2').setValue(false)
    expect(mounted.bulk()).toMatchObject({
      selectedCount: 8,
      selectedCountKind: 'atLeast',
      excludedCount: 1,
    })
    const header = selectAll(mounted).element as HTMLInputElement
    expect(header.checked).toBe(false)
    expect(header.indeterminate).toBe(true)
    expect(region(mounted)).toBe('')
    expect(mounted.stateChanges).toEqual([])

    // Clear selection unmounts the bar and returns focus to select-all.
    const clear = mounted.wrapper.get('[data-testid="scope"]')
    ;(clear.element as HTMLButtonElement).focus()
    await clear.trigger('click')
    await nextTick()
    await nextTick()
    expect(mounted.selection.value).toEqual({ mode: 'ids', ids: [] })
    expect(mounted.wrapper.find('[data-part="bulk-actions"]').exists()).toBe(
      false,
    )
    expect(document.activeElement).toBe(selectAll(mounted).element)
    expect(region(mounted)).toBe('Selection cleared.')
  })

  it('moves focus into the bar when the focused opt-in unmounts', async () => {
    const mounted = mountQueryTable({ singleButton: false })
    await selectAll(mounted).setValue(true)
    const optIn = mounted.wrapper.get('[data-testid="opt-in"]')
    ;(optIn.element as HTMLButtonElement).focus()
    await optIn.trigger('click')
    await nextTick()
    await nextTick()
    expect(mounted.wrapper.find('[data-testid="opt-in"]').exists()).toBe(false)
    expect(document.activeElement).toBe(
      mounted.wrapper.get('[data-testid="first"]').element,
    )
  })

  it('keeps the bar for a query selection whose count reached zero', async () => {
    const mounted = mountQueryTable()
    mounted.selection.value = {
      mode: 'query',
      query: { columnFilters: [], globalFilter: null },
      excludedIds: Array.from({ length: 9 }, (_, i) => `INV-${String(i + 1)}`),
      matchCount: 9,
      matchCountExact: true,
    }
    await nextTick()
    expect(mounted.wrapper.find('[data-part="bulk-actions"]').exists()).toBe(
      true,
    )
    expect(mounted.bulk()?.selectedCount).toBe(0)
    // App-controlled updates never announce.
    expect(region(mounted)).toBe('')
  })

  it('applies a localized selectionAnnouncementLabel', async () => {
    const label = vi.fn(
      (context: DataTableSelectionAnnouncementContext) =>
        `${context.reason}:${String(context.count)}/${String(context.matchCount)}:${context.countKind}`,
    )
    const mounted = mountQueryTable({
      presetProps: { selectionAnnouncementLabel: label },
    })
    await selectAll(mounted).setValue(true)
    expect(region(mounted)).toBe('page-selected:3/9:exact')
  })

  it('disables query-mode controls for a non-finite numeric row id', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const mounted = mountQueryTable()
    await selectAll(mounted).setValue(true)
    await mounted.wrapper.get('[data-testid="scope"]').trigger('click')
    mounted.data.value = [
      { id: Number.NaN, customer: 'Broken' },
      { id: 'INV-5', customer: 'Customer 5' },
    ]
    await nextTick()
    expect(
      (rowCheckbox(mounted, 'NaN').element as HTMLInputElement).disabled,
    ).toBe(true)
    expect(
      (rowCheckbox(mounted, 'INV-5').element as HTMLInputElement).disabled,
    ).toBe(false)
    expect((selectAll(mounted).element as HTMLInputElement).disabled).toBe(true)
  })

  it('exposes the selection state and actions on the template ref', async () => {
    const mounted = mountQueryTable()
    const exposed = mounted.table.value
    if (!exposed) throw new Error('no ref')
    exposed.toggleAllRowsSelected(true)
    await nextTick()
    expect(exposed.canSelectAllMatching).toBe(true)
    exposed.selectAllMatching({ queryKey: 'k-1' })
    await nextTick()
    expect(exposed.selection).toMatchObject({ mode: 'query', queryKey: 'k-1' })
    expect(exposed.selectedCount).toBe(9)
    expect(exposed.selectedCountKind).toBe('exact')
    expect(exposed.headerSelectionState.allSelected).toBe(true)
    expect(exposed.selectionAnnouncement).toBe('All 9 matching rows selected.')
    expect(exposed.isRowSelected('INV-1')).toBe(true)
    expect(mounted.bindings()?.selection.mode).toBe('query')
    expect(mounted.bindings()?.selectionAnnouncement).toBe(
      'All 9 matching rows selected.',
    )
  })
})

describe('GhostDataTable query selection (table renderer and opt-out)', () => {
  it('renders the selection region from GhostDataTableTable', async () => {
    const mounted = mountQueryTable({ renderer: 'table' })
    expect(region(mounted)).toBe('')
    mounted.bindings()?.toggleAllRowsSelected(true)
    await nextTick()
    expect(region(mounted)).toBe(
      '3 rows selected. All 9 matching rows can be selected.',
    )
  })

  it('adds no live region and emits no selection without the opt-in', async () => {
    const mounted = mountQueryTable({
      rootProps: { enableQuerySelection: false },
    })
    expect(
      mounted.wrapper.find('[data-part="selection-status"]').exists(),
    ).toBe(false)
    await selectAll(mounted).setValue(true)
    expect(mounted.selection.value).toEqual({ mode: 'ids', ids: [] })
    expect(mounted.selectedRowIdEvents.at(-1)).toEqual([
      'INV-1',
      'INV-2',
      'INV-3',
    ])
    expect(mounted.bulk()?.selectedCount).toBe(3)
    expect(mounted.bulk()?.canSelectAllMatching).toBe(false)
  })
})
