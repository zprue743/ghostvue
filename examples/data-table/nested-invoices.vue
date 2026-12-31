<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  defineDataTableColumns,
  useGhostDataTableSubRows,
  type DataTableColumnFilter,
  type DataTableColumnSort,
} from '@ghostvue/themes'

/** A customer with invoices, or one invoice. Both fill the same columns. */
interface Entry {
  id: string
  name: string
  issued?: string
  /** US dollars. A customer has none: its sum comes from its invoices. */
  amount?: number
  invoices?: readonly Entry[]
}

const customers: readonly Entry[] = [
  {
    id: 'lumen',
    name: 'Lumen Works',
    invoices: [
      {
        id: 'INV-3010',
        name: 'Lumen INV-3010',
        issued: '2026-11-24',
        amount: 1260,
      },
      {
        id: 'INV-2981',
        name: 'Lumen INV-2981',
        issued: '2026-10-21',
        amount: 980.5,
      },
      {
        id: 'INV-2954',
        name: 'Lumen INV-2954',
        issued: '2026-09-22',
        amount: 2140,
      },
    ],
  },
  {
    id: 'orbit',
    name: 'Orbit Analytics',
    invoices: [
      {
        id: 'INV-3011',
        name: 'Orbit INV-3011',
        issued: '2026-12-01',
        amount: 4200,
      },
      {
        id: 'INV-2966',
        name: 'Orbit INV-2966',
        issued: '2026-10-02',
        amount: 645.75,
      },
    ],
  },
  {
    id: 'fieldwork',
    name: 'Fieldwork Labs',
    invoices: [
      {
        id: 'INV-3006',
        name: 'Fieldwork INV-3006',
        issued: '2026-11-09',
        amount: 3725,
      },
      {
        id: 'INV-2970',
        name: 'Fieldwork INV-2970',
        issued: '2026-10-09',
        amount: 1560,
      },
    ],
  },
]
const customerOf = new Map(
  customers.flatMap((customer) =>
    (customer.invoices ?? []).map((invoice) => [invoice.id, customer.id]),
  ),
)

/*
 * Both sums add up the matching invoices, open or not. So they follow the
 * search, stay the same when a customer closes, and count nothing twice.
 */
const customerSums = computed(() => {
  const sums = new Map<string, number>()
  for (const { id, amount = 0 } of rows.leafRows.value) {
    const customer = customerOf.get(id) ?? id
    sums.set(customer, (sums.get(customer) ?? 0) + amount)
  }
  return sums
})
const total = computed((): number =>
  rows.leafRows.value.reduce((sum, { amount = 0 }) => sum + amount, 0),
)

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
// Issue dates are calendar days, so format them in UTC to avoid a shift.
const day = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC',
})

const helper = defineDataTableColumns<Entry>()
const columns = [
  helper.accessorKey('name', {
    header: 'Customer and invoice',
    footerCell: () => 'Total',
  }),
  helper.accessorKey('issued', { header: 'Issued' }),
  helper.accessorFn('amount', {
    header: 'Amount',
    accessorFn: (row): number =>
      row.amount ?? customerSums.value.get(row.id) ?? 0,
    // The sums depend on the search, so the search must not read them.
    enableColumnFilter: false,
    footerCell: () => currency.format(total.value),
  }),
]

const sorting = ref<DataTableColumnSort[]>([])
const columnFilters = ref<DataTableColumnFilter[]>([])
const search = ref<unknown>('')

// Sorts invoices within their customer and keeps the customer of a match.
const rows = useGhostDataTableSubRows({
  data: customers,
  columns,
  getRowId: (row) => row.id,
  getSubRows: (row) => row.invoices,
  sorting,
  columnFilters,
  globalFilter: search,
  defaultOpenRowIds: ['lumen'],
})
</script>

<template>
  <!-- `manual-*`: the composable sorts and filters, the table shows the state. -->
  <GhostDataTable
    v-model:sorting="sorting"
    v-model:column-filters="columnFilters"
    v-model:global-filter="search"
    :data="rows.data.value"
    :columns="columns"
    :get-row-id="(row) => row.id"
    :enable-pagination="false"
    manual-sorting
    manual-filtering
    size="sm"
    variant="card"
    aria-label="Invoices by customer"
  >
    <GhostDataTablePreset
      class="customers"
      :columns="columns"
      :layout-slots="['toolbarEnd']"
      search-label="Search customers and invoices"
      contain-horizontal
      scroll-label="Invoices by customer table"
      empty-title="No customer or invoice matches"
      :empty-heading-level="2"
    >
      <template #toolbarEnd>
        <div class="actions">
          <GhostButton
            size="sm"
            tone="neutral"
            variant="outline"
            @click="rows.openAll"
          >
            Open all
          </GhostButton>
          <GhostButton
            size="sm"
            tone="neutral"
            variant="outline"
            @click="rows.closeAll"
          >
            Close all
          </GhostButton>
        </div>
      </template>
      <template #name="{ value, row, rowId }">
        <span class="entry" :data-depth="rows.getRowInfo(rowId).depth">
          <GhostButton
            v-if="rows.getRowInfo(rowId).hasSubRows"
            v-bind="rows.getToggleProps(rowId)"
            :aria-label="`Invoices of ${row.name}`"
            class="entry__toggle"
            icon-only
            size="sm"
            tone="neutral"
            variant="ghost"
          >
            <svg
              data-part="icon"
              aria-hidden="true"
              viewBox="0 0 16 16"
              width="16"
              height="16"
            >
              <path
                d="M6 3.5 10.5 8 6 12.5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
              />
            </svg>
          </GhostButton>
          {{ value }}
        </span>
      </template>
      <template #issued="{ value }">
        <time v-if="value" :datetime="value">
          {{ day.format(new Date(value)) }}
        </time>
      </template>
      <template #amount="{ value, row }">
        <span :class="{ sum: row.invoices }">{{ currency.format(value) }}</span>
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>

<style scoped>
.actions {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.entry {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-xs);
  min-block-size: var(--ghost-control-size-sm-min);
}

/* An invoice starts below the name of its customer, not below its button. */
.entry:not(:has(.entry__toggle)) {
  padding-inline-start: calc(
    var(--ghost-control-size-sm-min) + var(--ghost-space-gap-xs)
  );
}

.entry[data-depth='1'] {
  color: var(--ghost-text-muted);
}

.entry__toggle[aria-expanded='true'] svg {
  rotate: 90deg;
}

[dir='rtl'] .entry__toggle:not([aria-expanded='true']) svg {
  rotate: 180deg;
}

.sum {
  font-weight: var(--ghost-type-weight-semibold);
}

/* Amounts end on one line, the total included. `[colspan]` leaves the empty
   and detail rows alone. */
.customers :deep(:is(td, th):last-child:not([colspan])) {
  text-align: end;
  font-variant-numeric: tabular-nums;
}

.customers :deep(th:last-child > button) {
  justify-content: flex-end;
}
</style>
