<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import {
  GhostButton,
  GhostCheckbox,
  GhostDataTable,
  GhostDataTablePreset,
  GhostInput,
  defineDataTableColumns,
  type DataTableColumnFilter,
  type GhostInputExposed,
} from '@ghostvue/themes'

type InvoiceStatus = 'Paid' | 'Open' | 'Past due'

interface Invoice {
  id: string
  customer: string
  status: InvoiceStatus
  /** US dollars. */
  amount: number
}

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('id', { header: 'Invoice' }),
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('status', { header: 'Status' }),
  helper.accessorKey('amount', { header: 'Amount' }),
]

const invoices: readonly Invoice[] = [
  {
    id: 'INV-3106',
    customer: 'Lumen Works',
    status: 'Open',
    amount: 1260,
  },
  {
    id: 'INV-3105',
    customer: 'Fieldwork Labs',
    status: 'Past due',
    amount: 3725,
  },
  {
    id: 'INV-3104',
    customer: 'Lumen Works',
    status: 'Paid',
    amount: 840,
  },
  {
    id: 'INV-3103',
    customer: 'Harbor & Co.',
    status: 'Past due',
    amount: 980.5,
  },
  {
    id: 'INV-3102',
    customer: 'Orbit Analytics',
    status: 'Paid',
    amount: 4200,
  },
]

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

// The page opens on a search and a status filter that match nothing (Lumen
// Works has no past-due invoice), so the empty state and its action show.
const globalFilter = ref('Lumen')
const columnFilters = ref<DataTableColumnFilter[]>([
  { id: 'status', value: 'Past due' },
])
const searchField = useTemplateRef<GhostInputExposed>('searchField')

const pastDueOnly = computed({
  get: () => columnFilters.value.some((filter) => filter.id === 'status'),
  set: (on: boolean) => {
    columnFilters.value = on ? [{ id: 'status', value: 'Past due' }] : []
  },
})

const activeFilters = computed(() => {
  const parts: string[] = []
  if (globalFilter.value) parts.push(`“${globalFilter.value}”`)
  if (pastDueOnly.value) parts.push('past due only')
  return parts.join(' and ')
})

async function clearFilters(): Promise<void> {
  globalFilter.value = ''
  pastDueOnly.value = false
  // The rows come back and the empty state, with this button, unmounts.
  // Move focus to the search field instead of losing it to the page.
  await nextTick()
  searchField.value?.focus()
}
</script>

<template>
  <GhostDataTable
    v-model:global-filter="globalFilter"
    v-model:column-filters="columnFilters"
    class="invoices"
    :data="invoices"
    :columns="columns"
    :get-row-id="(row) => row.id"
    size="sm"
    variant="card"
    aria-label="Invoices"
  >
    <GhostDataTablePreset
      :columns="columns"
      :layout-slots="['toolbarEnd', 'emptyDescription', 'emptyActions']"
      contain-horizontal
      scroll-label="Filtered invoices"
      empty-title="No matching invoices"
      :empty-heading-level="2"
      search-label="Search invoices"
    >
      <template #search="{ value, setValue, label, disabled }">
        <label>
          <span>{{ label }}</span>
          <GhostInput
            ref="searchField"
            type="search"
            size="sm"
            :model-value="value"
            :disabled="disabled"
            @update:model-value="setValue"
          />
        </label>
      </template>
      <template #toolbarEnd>
        <label class="status-filter">
          <GhostCheckbox v-model="pastDueOnly" />
          Past due only
        </label>
      </template>
      <template #amount="{ value }">
        <span class="invoice-amount">{{ currency.format(value) }}</span>
      </template>
      <template #emptyDescription>
        No invoices match {{ activeFilters }}. Clear the filters to see all
        {{ invoices.length }} invoices.
      </template>
      <template #emptyActions>
        <GhostButton
          size="sm"
          tone="neutral"
          variant="outline"
          @click="clearFilters"
        >
          Clear filters
        </GhostButton>
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>

<style scoped>
.status-filter {
  display: inline-flex;
  align-items: center;
  gap: var(--ghost-space-gap-xs);
}

/* Amounts end on one line, under their heading, so sizes compare at a glance. */
.invoice-amount {
  display: block;
  text-align: end;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.invoices :deep(th[data-column-id='amount']) {
  text-align: end;
}

.invoices :deep(th[data-column-id='amount'] > button) {
  justify-content: flex-end;
}
</style>
