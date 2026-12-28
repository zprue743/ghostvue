<script setup lang="ts">
import { ref } from 'vue'

import GhostDataTable from '../src/GhostDataTable.vue'
import GhostDataTableColumnResizer from '../src/GhostDataTableColumnResizer.vue'
import GhostDataTablePreset from '../src/GhostDataTablePreset.vue'
import GhostDataTableTable from '../src/GhostDataTableTable.vue'
import { defineDataTableColumns } from '../src/define-data-table-columns'
import type { GhostDataTableColumnResizeEndEvent } from '../src/ghost-data-table-column-resizer'
import { useGhostDataTableColumnLayout } from '../src/use-ghost-data-table-column-layout'

/*
 * `headerControls`, `columnWidths`, `pinnedColumns` and the column handle
 * (DataTable spec "Header filter-control amendment" case 11 and "Column widths
 * and pins"). Each `@vue-expect-error` fails vue-tsc as an unused directive if
 * the guarded error disappears.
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
// A column may already use the name of the slot.
const legacyColumns = [
  helper.accessorKey('amount', { id: 'headerControl', header: 'Amount' }),
]
const data: Invoice[] = [{ id: 'inv-1', customer: 'ACME', amount: 1 }]

const { layout, visibleColumns, setColumnWidths, setColumnPinned } =
  useGhostDataTableColumnLayout({ columns })
const pin = (): boolean => setColumnPinned('amount', 'end')
// @ts-expect-error a column is pinned to the start or the end.
const pinLeft = (): boolean => setColumnPinned('amount', 'left')
const widths = ref<Record<string, number>>()
const save = ({ columnId, width }: GhostDataTableColumnResizeEndEvent) =>
  `${columnId}: ${width.toFixed(0)}`
</script>

<template>
  <GhostDataTable :data="data" :columns="columns" :get-row-id="(row) => row.id">
    <GhostDataTableTable
      :columns="visibleColumns"
      :header-controls="['customer']"
      :column-widths="layout.widths"
      :pinned-columns="layout.pinned"
    >
      <template #headerControl="slotProps">
        {{ slotProps.columnId satisfies 'customer' }}
        {{ slotProps.label.toUpperCase() }}
        {{ slotProps.disabled satisfies boolean }}
        <!-- @vue-expect-error Listed ids give the header signature. -->
        {{ slotProps.value }}
        <GhostDataTableColumnResizer
          :column-id="slotProps.columnId"
          :label="`Width of ${slotProps.label}`"
          :widths="layout.widths"
          :value-text="(width) => width.toFixed(0)"
          @update:widths="setColumnWidths"
          @resize-end="save"
        />
        <GhostDataTableColumnResizer
          v-model:widths="widths"
          column-id="amount"
          label="Width of Amount"
        />
        <!-- @vue-expect-error The handle needs a name. -->
        <GhostDataTableColumnResizer column-id="amount" />
      </template>
      <template #amount="{ value }">{{ value.toFixed(2) }}</template>
    </GhostDataTableTable>
    <!-- @vue-expect-error Only ids of typed columns can be listed. -->
    <GhostDataTableTable :columns="columns" :header-controls="['gone']" />
    <!-- Without listed ids, the name is a cell slot. -->
    <GhostDataTableTable :columns="legacyColumns">
      <template #headerControl="slotProps">
        {{ slotProps.value.toFixed(2) }}
        <!-- @vue-expect-error The header signature is not opted in. -->
        {{ slotProps.label }}
      </template>
    </GhostDataTableTable>
    <GhostDataTablePreset
      :columns="visibleColumns"
      :header-controls="['customer']"
      :column-widths="layout.widths"
      :pinned-columns="layout.pinned"
    >
      <template #headerControl="slotProps">
        {{ slotProps.columnId satisfies 'customer' }}
        {{ slotProps.label.toUpperCase() }}
        {{ slotProps.disabled satisfies boolean }}
        <!-- @vue-expect-error Listed ids give the header signature. -->
        {{ slotProps.value }}
        <GhostDataTableColumnResizer
          :column-id="slotProps.columnId"
          :label="`Width of ${slotProps.label}`"
          :widths="layout.widths"
          :value-text="(width) => width.toFixed(0)"
          @update:widths="setColumnWidths"
          @resize-end="save"
        />
        <GhostDataTableColumnResizer
          v-model:widths="widths"
          column-id="amount"
          label="Width of Amount"
        />
        <!-- @vue-expect-error The handle needs a name. -->
        <GhostDataTableColumnResizer column-id="amount" />
      </template>
      <template #amount="{ value }">{{ value.toFixed(2) }}</template>
    </GhostDataTablePreset>
    <!-- @vue-expect-error Only ids of typed columns can be listed. -->
    <GhostDataTablePreset :columns="columns" :header-controls="['gone']" />
    <!-- Without listed ids, the name is a cell slot. -->
    <GhostDataTablePreset :columns="legacyColumns">
      <template #headerControl="slotProps">
        {{ slotProps.value.toFixed(2) }}
        <!-- @vue-expect-error The header signature is not opted in. -->
        {{ slotProps.label }}
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
  <button type="button" @click="pin">Pin</button>
  <button type="button" @click="pinLeft">Pin left</button>
</template>
