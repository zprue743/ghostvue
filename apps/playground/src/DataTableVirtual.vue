<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  defineDataTableColumns,
  type DataTableColumnFilter,
  type DataTableColumnSort,
  type DataTableRowId,
  type DataTableScrollToRowOptions,
  type GhostDataTablePresetExposed,
} from '@ghostvue/themes'

/*
 * `?rows=fixed|measured|off` picks the row mode, and `?size=`, `?variant=`,
 * `?disabled` and `?long` (long header labels) the look. `off` renders the same
 * table without virtualization, over fewer rows, to compare against. `?range`
 * turns range selection on, and `?locked` keeps INV-006 out of the selection.
 * `?uneven` gives the rows names of very different lengths.
 */
const query = new URLSearchParams(window.location.search)
const rows = query.get('rows') ?? 'fixed'
const long = query.has('long')

interface Invoice {
  id: string
  customer: string
  status: string
  amount: number
}

function customerName(index: number): string {
  if (query.has('uneven')) return 'Northstar Studio '.repeat((index * 7) % 13)
  return index % 2
    ? 'Northstar Studio'
    : 'Fieldwork Laboratories and Field Research Company'
}

const invoices = shallowRef<Invoice[]>(
  Array.from({ length: rows === 'off' ? 12 : 500 }, (_, index) => ({
    id: `INV-${String(index + 1).padStart(3, '0')}`,
    customer: customerName(index),
    status: index % 3 ? 'Paid' : 'Open',
    amount: (index * 7919) % 5000,
  })),
)

const helper = defineDataTableColumns<Invoice>()
const allColumns = [
  helper.accessorKey('id', { header: 'Invoice' }),
  helper.accessorKey('customer', {
    header: long ? 'Customer billing name' : 'Customer',
  }),
  helper.accessorKey('status', { header: 'Status' }),
  helper.accessorKey('amount', { header: 'Amount' }),
  { id: 'actions', header: 'Actions', enableSorting: false },
]

const layout = ref<'all' | 'moved'>('all')
const columns = computed(() =>
  layout.value === 'all'
    ? allColumns
    : allColumns.filter(({ id }) => id !== 'customer').reverse(),
)

const sorting = ref<DataTableColumnSort[]>([{ id: 'id', desc: false }])
const columnFilters = ref<DataTableColumnFilter[]>([])
const preset = useTemplateRef<GhostDataTablePresetExposed>('preset')
const selectedIds = ref<DataTableRowId[]>(['INV-002'])
const selectedRowIds = computed({
  get: () => selectedIds.value,
  set: (next) => {
    selectedIds.value = query.has('locked')
      ? next.filter((id) => id !== 'INV-006')
      : next
    writes.value += 1
  },
})
const writes = ref(0)
const root = useTemplateRef<HTMLElement>('root')
const found = ref('')

async function returnTo(rowId: DataTableRowId): Promise<void> {
  const mounted = preset.value?.scrollToRow(rowId, { align: 'start' })
  found.value = String(mounted)
  await nextTick()
  const target = mounted
    ? `[data-invoice="${String(rowId)}"]`
    : '[data-part="viewport"]'
  root.value?.querySelector<HTMLElement>(target)?.focus()
}

// The app changes the table while a control in it has focus, as a shortcut or
// live data would. Buttons would take the focus themselves.
Object.assign(window, {
  tableFixture: {
    sortDescending: () => {
      sorting.value = [{ id: 'id', desc: true }]
    },
    filterStatus: (value: string) => {
      columnFilters.value = [{ id: 'status', value }]
    },
    // Live data that puts one row in another place, in a table without a sort.
    moveRow: async (rowId: string, to: number) => {
      sorting.value = []
      await nextTick()
      const next = invoices.value.filter(({ id }) => id !== rowId)
      next.splice(to, 0, ...invoices.value.filter(({ id }) => id === rowId))
      invoices.value = next
      await nextTick()
    },
    scrollToRow: (rowId: string, options: DataTableScrollToRowOptions) =>
      preset.value?.scrollToRow(rowId, options),
  },
})
</script>

<template>
  <div ref="root" class="fixture">
    <h1>Data table virtual rows</h1>
    <button type="button" @click="returnTo('INV-300')">Go to INV-300</button>
    <button type="button" @click="layout = 'moved'">Move columns</button>
    <output>{{ found }}</output>
    <p data-testid="selected">{{ writes }}: {{ selectedRowIds.join(' ') }}</p>
    <GhostDataTable
      v-model:sorting="sorting"
      v-model:column-filters="columnFilters"
      v-model:selected-row-ids="selectedRowIds"
      :data="invoices"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :size="query.get('size') === 'sm' ? 'sm' : 'md'"
      :variant="query.get('variant') === 'card' ? 'card' : 'plain'"
      :disabled="query.has('disabled')"
      :enable-pagination="false"
      sticky-header
      enable-row-selection
      enable-row-expansion
      aria-label="Invoices"
    >
      <GhostDataTablePreset
        ref="preset"
        :columns="columns"
        :enable-range-selection="query.has('range')"
        :virtualization="
          rows === 'off'
            ? undefined
            : {
                rowHeight: 48,
                rowHeightMode: rows === 'measured' ? 'measured' : 'fixed',
                viewportAttrs: { class: 'viewport' },
              }
        "
      >
        <template #actions="{ rowId }">
          <GhostButton size="sm" variant="outline" :data-invoice="rowId">
            Open {{ rowId }}
          </GhostButton>
        </template>
        <template #detail="{ rowId }">
          <p>Details of {{ rowId }}</p>
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>
    <button type="button">After the table</button>
  </div>
</template>

<style scoped>
.fixture {
  inline-size: min(46rem, 100%);
}

.fixture :deep(.viewport) {
  block-size: 24rem;
}

.fixture :deep(th[data-column-id='amount']) {
  inline-size: 6rem;
}

.fixture :deep(th[data-column-id='actions']) {
  inline-size: 8rem;
}
</style>
