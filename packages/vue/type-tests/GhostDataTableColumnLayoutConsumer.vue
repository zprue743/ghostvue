<script setup lang="ts">
import { ref } from 'vue'

import GhostDataTable from '../src/GhostDataTable.vue'
import GhostDataTablePreset from '../src/GhostDataTablePreset.vue'
import GhostDataTableTable from '../src/GhostDataTableTable.vue'
import { defineDataTableColumns } from '../src/define-data-table-columns'
import type { DataTableColumnDef } from '../src/ghost-data-table'
import {
  useGhostDataTableColumnLayout,
  type DataTableColumnLayout,
} from '../src/use-ghost-data-table-column-layout'

/*
 * `visibleColumns` keeps the typed cell slots of `columns` (DataTable spec
 * "Column layout helper"). Each `@vue-expect-error` fails vue-tsc as an unused
 * directive if the guarded error disappears.
 */

interface Invoice {
  id: string
  customer: string
  amount: number
}

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('amount', { header: 'Amount' }),
]
const saved = ref<DataTableColumnLayout>({ order: [], hidden: [] })
const { visibleColumns } = useGhostDataTableColumnLayout({
  columns,
  layout: saved,
  alwaysVisible: () => ['customer'],
  onLayoutChange: (next) => {
    saved.value = next
  },
})

// Hand-written and reactive columns work too.
const plainColumns = ref<DataTableColumnDef<Invoice>[]>([
  { id: 'amount', accessorKey: 'amount' },
])
const plain = useGhostDataTableColumnLayout({ columns: plainColumns })

// @ts-expect-error a stored layout needs both lists.
useGhostDataTableColumnLayout({ columns, layout: { order: [] } })

const data: Invoice[] = [{ id: 'inv-1', customer: 'ACME', amount: 1 }]
</script>

<template>
  <GhostDataTable :data="data" :columns="columns" :get-row-id="(row) => row.id">
    <GhostDataTablePreset :columns="visibleColumns">
      <template #amount="{ value }">
        {{ value.toFixed(2) }}
        <!-- @vue-expect-error `amount` is a number. -->
        {{ value.toUpperCase() }}
      </template>
    </GhostDataTablePreset>
    <GhostDataTableTable :columns="visibleColumns">
      <template #customer="{ value }">
        {{ value.toUpperCase() }}
        <!-- @vue-expect-error `customer` is a string. -->
        {{ value.toFixed(2) }}
      </template>
    </GhostDataTableTable>
    <GhostDataTableTable :columns="plain.visibleColumns.value">
      <template #amount="{ value }">{{ String(value) }}</template>
    </GhostDataTableTable>
  </GhostDataTable>
</template>
