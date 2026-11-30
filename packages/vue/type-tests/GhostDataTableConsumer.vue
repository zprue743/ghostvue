<script setup lang="ts">
import { ref } from 'vue'

import GhostDataTable from '../src/GhostDataTable.vue'
import type {
  DataTableColumnDef,
  DataTableRowId,
  DataTableStateChangePayload,
} from '../src/ghost-data-table'

interface Invoice {
  id: string
  customer: string
  amount: number
}

const data = ref<Invoice[]>([{ id: 'inv-1', customer: 'ACME', amount: 1 }])
const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'amount', accessorKey: 'amount' },
]
const selectedRowIds = ref<DataTableRowId[]>([])

function onStateChange(payload: DataTableStateChangePayload): number {
  return payload.requestId
}
</script>

<template>
  <!-- TData is inferred from `data`, so slot rows carry the consumer row type. -->
  <GhostDataTable
    v-model:selected-row-ids="selectedRowIds"
    :data="data"
    :columns="columns"
    :get-row-id="(row) => row.id"
    @state-change="onStateChange"
  >
    <template #default="{ rows, getBodyCellContext, headerSelectionState }">
      <span v-for="row in rows" :key="row.rowId">
        {{ row.row.amount.toFixed(2) }}
        <!-- @vue-expect-error `customer` is a string. -->
        {{ row.row.customer.toFixed(2) }}
        <!-- @vue-expect-error generic cell contexts keep `getValue(): unknown`. -->
        {{ getBodyCellContext(row.rowId, 'amount').getValue().toFixed(2) }}
        {{ headerSelectionState.allSelected }}
      </span>
    </template>
  </GhostDataTable>

  <!-- Multi-column sort: modifier-free mode, slot rank, and clearSorting. -->
  <GhostDataTable
    :data="data"
    :columns="columns"
    :get-row-id="(row) => row.id"
    enable-multi-sort
    :max-multi-sort-col-count="2"
    :is-multi-sort-event="(event) => event.altKey"
  >
    <template
      #default="{
        headers,
        getSortIndex,
        getSortButtonProps,
        clearSorting,
        sortAnnouncement,
      }"
    >
      <button
        v-for="header in headers"
        :key="header.id"
        v-bind="getSortButtonProps(header.id, { describedById: 'rank' })"
        @click="header.toggleSort"
      >
        {{ header.sortPriority?.toFixed(0) }} {{ header.sortIndex.toFixed(0) }}
        {{ getSortIndex(header.id).toFixed(0) }}
        <!-- @vue-expect-error sortPriority is undefined while unsorted. -->
        {{ header.sortPriority.toFixed(0) }}
      </button>
      <button type="button" @click="clearSorting">Clear sorting</button>
      <span>{{ sortAnnouncement.toUpperCase() }}</span>
    </template>
  </GhostDataTable>
  <!-- @vue-expect-error isMultiSortEvent returns a boolean. -->
  <GhostDataTable
    :data="data"
    :columns="columns"
    :get-row-id="(row) => row.id"
    :is-multi-sort-event="() => 'yes'"
  />
</template>
