<script setup lang="ts">
import { computed, ref } from 'vue'

import GhostDataTable from '../src/GhostDataTable.vue'
import GhostDataTablePreset from '../src/GhostDataTablePreset.vue'
import { defineDataTableColumns } from '../src/define-data-table-columns'
import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTableColumnSort,
} from '../src/ghost-data-table'
import { useGhostDataTableSubRows } from '../src/use-ghost-data-table-sub-rows'

/*
 * `footerCell` and nested rows keep the app's row type (DataTable spec "Total
 * row" and "Nested rows"). Each `@vue-expect-error` fails vue-tsc as an unused
 * directive if the guarded error disappears.
 */

interface Account {
  id: string
  name: string
  amount: number
  invoices?: readonly Account[]
}

const accounts: readonly Account[] = [
  {
    id: 'c1',
    name: 'ACME',
    amount: 3,
    invoices: [{ id: 'i1', name: 'May', amount: 3 }],
  },
]
const total = computed((): number =>
  rows.leafRows.value.reduce((sum, row) => sum + row.amount, 0),
)

const helper = defineDataTableColumns<Account>()
const columns = [
  helper.accessorKey('name', {
    header: 'Name',
    footerCell: ({ rows: matching }) =>
      `Total of ${String(matching.filter(({ row }) => row.amount > 0).length)}`,
  }),
  helper.accessorKey('amount', {
    header: 'Amount',
    footerCell: () => total.value.toFixed(2),
  }),
]

const plain: DataTableColumnDef<Account>[] = [
  // @ts-expect-error the total row has no single record.
  { id: 'name', footerCell: ({ row }) => String(row) },
]

const sorting = ref<DataTableColumnSort[]>([])
const columnFilters = ref<DataTableColumnFilter[]>([])
const globalFilter = ref<unknown>('')
const rows = useGhostDataTableSubRows({
  data: accounts,
  columns,
  getRowId: (row) => row.id,
  getSubRows: (row) => row.invoices,
  sorting,
  columnFilters,
  globalFilter,
})

useGhostDataTableSubRows({
  data: accounts,
  columns: plain,
  getRowId: (row) => row.id,
  // @ts-expect-error the sub-rows are records of the same type.
  getSubRows: (row) => [row.name],
})
</script>

<template>
  <GhostDataTable
    v-model:sorting="sorting"
    v-model:column-filters="columnFilters"
    v-model:global-filter="globalFilter"
    :data="rows.data.value"
    :columns="columns"
    :get-row-id="(row) => row.id"
    manual-sorting
    manual-filtering
  >
    <GhostDataTablePreset :columns="columns">
      <template #name="{ row, rowId }">
        <button v-bind="rows.getToggleProps(rowId)">
          {{ row.name.toUpperCase() }}
          {{ rows.getRowInfo(rowId).depth.toFixed(0) }}
        </button>
        <!-- @vue-expect-error `name` is a string. -->
        {{ row.name.toFixed(2) }}
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>
