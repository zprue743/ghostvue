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
  reference: string | number | bigint
}

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'status', header: 'Status', accessorKey: 'status' },
  { id: 'customer', header: 'Customer', accessorKey: 'customer' },
  { id: 'amount', header: 'Amount', accessorKey: 'amount' },
  { id: 'reference', header: 'Reference', accessorKey: 'reference' },
]

// Status and amount tie across rows, so secondary sorts visibly reorder.
// Reference mixes types: 2 and 2n tie, and '15' is text after every number.
const data: Invoice[] = [
  {
    id: 'inv-1',
    status: 'Paid',
    customer: 'ACME Corp',
    amount: 300,
    reference: '15',
  },
  {
    id: 'inv-2',
    status: 'Open',
    customer: 'Globex',
    amount: 100,
    reference: 10,
  },
  {
    id: 'inv-3',
    status: 'Paid',
    customer: 'Initech',
    amount: 200,
    reference: 2n,
  },
  {
    id: 'inv-4',
    status: 'Open',
    customer: 'Hooli',
    amount: 400,
    reference: 'n/a',
  },
  {
    id: 'inv-5',
    status: 'Paid',
    customer: 'Umbrella',
    amount: 200,
    reference: 2,
  },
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
    <!-- Four columns are wider than a 320px page. -->
    <div class="table-scroll" role="region" aria-label="Multi-sort table">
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
    </div>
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

<style scoped>
.table-scroll {
  overflow-x: auto;
}
</style>
