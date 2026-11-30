<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostDataTable,
  GhostDataTableTable,
  type DataTableColumnDef,
  type DataTableColumnSort,
} from '@ghostvue/vue'

interface Invoice {
  id: string
  status: string
  customer: string
  amount: number
}

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'status', header: 'Status', accessorKey: 'status' },
  { id: 'customer', header: 'Customer', accessorKey: 'customer' },
  { id: 'amount', header: 'Amount', accessorKey: 'amount' },
]

// Status and amount tie across rows, so secondary sorts visibly reorder.
const data: Invoice[] = [
  { id: 'inv-1', status: 'Paid', customer: 'ACME Corp', amount: 300 },
  { id: 'inv-2', status: 'Open', customer: 'Globex', amount: 100 },
  { id: 'inv-3', status: 'Paid', customer: 'Initech', amount: 200 },
  { id: 'inv-4', status: 'Open', customer: 'Hooli', amount: 400 },
  { id: 'inv-5', status: 'Paid', customer: 'Umbrella', amount: 200 },
]

const sorting = ref<DataTableColumnSort[]>([])
</script>

<!--
  Browser fixture for opt-in multi-column sorting with the default Shift
  predicate (docs/components/data-table-spec.md "Keyboard and pointer
  interaction contract"). The themed example covers modifier-free mode.
-->
<template>
  <section
    aria-labelledby="data-table-multi-sort-heading"
    data-testid="data-table-multi-sort-reference"
  >
    <h2 id="data-table-multi-sort-heading">GhostDataTable multi-sort</h2>
    <GhostDataTable
      v-model:sorting="sorting"
      :data="data"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :max-multi-sort-col-count="3"
      enable-multi-sort
      aria-labelledby="data-table-multi-sort-heading"
    >
      <GhostDataTableTable />
    </GhostDataTable>
    <!-- Plain text, not <output>: an extra live region would double announce. -->
    <p data-testid="data-table-multi-sort-state">
      {{
        sorting
          .map((entry) => `${entry.id}:${entry.desc ? 'desc' : 'asc'}`)
          .join(',')
      }}
    </p>
  </section>
</template>
