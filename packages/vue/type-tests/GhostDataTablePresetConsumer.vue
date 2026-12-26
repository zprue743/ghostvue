<script setup lang="ts">
import { ref } from 'vue'

import GhostDataTable from '../src/GhostDataTable.vue'
import GhostDataTablePreset from '../src/GhostDataTablePreset.vue'
import { defineDataTableColumns } from '../src/define-data-table-columns'
import type {
  DataTableRowId,
  DataTableSelection,
  DataTableSelectionAnnouncementContext,
} from '../src/ghost-data-table'

/*
 * GhostDataTablePreset slot and prop types (spec "Default rendering
 * convenience"). Each `@vue-expect-error` fails vue-tsc as an unused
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
const footerColumn = [
  helper.accessorKey('amount', { id: 'footer', header: 'Total' }),
]
const expandIndicatorColumn = [
  helper.accessorKey('amount', { id: 'expandIndicator', header: 'Total' }),
]
const emptyActionsColumn = [
  helper.accessorKey('amount', { id: 'emptyActions', header: 'Total' }),
]

const data = ref<Invoice[]>([{ id: 'inv-1', customer: 'ACME', amount: 1 }])

const selection = ref<DataTableSelection>({ mode: 'ids', ids: [] })

function selectionLabel(
  context: DataTableSelectionAnnouncementContext,
): string {
  return `${context.reason}: ${String(context.count)}`
}

function send(next: DataTableSelection): string {
  return next.mode === 'query' ? next.excludedIds.join() : next.ids.join()
}

function selectLabel(rowId: DataTableRowId): string {
  return `Pick ${String(rowId)}`
}
</script>

<template>
  <GhostDataTable :data="data" :columns="columns" :get-row-id="(row) => row.id">
    <GhostDataTablePreset
      :columns="columns"
      empty-title="No invoices"
      search-label="Search invoices"
      selection-header-label="Selection"
      expansion-header-label="Details"
      select-all-label="Select every invoice"
      :row-selection-label="selectLabel"
      :show-global-filter="false"
    >
      <!-- Typed cell slots, as on GhostDataTableTable. -->
      <template #amount="{ value }">
        {{ value.toFixed(2) }}
        <!-- @vue-expect-error `amount` is a number. -->
        {{ value.toUpperCase() }}
      </template>
      <!-- The detail row is typed from the column array. -->
      <template #detail="{ row, rowId, rowIndex }">
        {{ row.customer.toUpperCase() }} {{ rowId }} {{ rowIndex.toFixed(0) }}
        <!-- @vue-expect-error `customer` is a string. -->
        {{ row.customer.toFixed(2) }}
      </template>
      <template #toolbar>Toolbar</template>
      <template #search="{ value, setValue, label, disabled }">
        <input
          :value="value.toUpperCase()"
          :aria-label="label"
          :disabled="disabled"
          @input="setValue('next')"
        />
      </template>
    </GhostDataTablePreset>

    <!-- Range selection, with each message optional. -->
    <GhostDataTablePreset enable-range-selection :messages="{}" />
    <GhostDataTablePreset
      enable-range-selection
      :messages="{
        rangeSelected: (count, selected) =>
          `${count.toFixed(0)} ${selected ? 'added' : 'removed'}`,
      }"
    />
    <!-- @vue-expect-error `rangeSelected` receives a number first. -->
    <GhostDataTablePreset
      :messages="{ rangeSelected: (count: string) => count }"
    />
    <!-- @vue-expect-error emptyTitle is a string. -->
    <GhostDataTablePreset :empty-title="1" />
    <GhostDataTablePreset :columns="footerColumn">
      <template #footer="{ value }">
        {{ value.toFixed(2) }}
        <!-- @vue-expect-error Legacy footer cell is numeric. -->
        {{ value.toUpperCase() }}
      </template>
    </GhostDataTablePreset>
    <GhostDataTablePreset :columns="footerColumn" :layout-slots="['footer']">
      <template #footer="footer">
        {{ footer.pageCount }}
        <!-- @vue-expect-error Opted-in footer has pagination props. -->
        {{ footer.value }}
      </template>
    </GhostDataTablePreset>

    <!-- Opted-in empty-state slots fill the empty row's description and actions. -->
    <GhostDataTablePreset
      :layout-slots="['emptyDescription', 'emptyActions']"
      empty-title="No invoices"
    >
      <template #emptyDescription>No invoices match these filters.</template>
      <template #emptyActions>
        <button type="button">Clear filters</button>
      </template>
    </GhostDataTablePreset>
    <!-- Without the opt-in, the names are not preset slots. -->
    <GhostDataTablePreset :columns="columns">
      <!-- @vue-expect-error emptyDescription is not opted in. -->
      <template #emptyDescription>Unused</template>
    </GhostDataTablePreset>
    <GhostDataTablePreset :columns="columns" :layout-slots="['footer']">
      <!-- @vue-expect-error Only footer is opted in. -->
      <template #emptyActions>Unused</template>
    </GhostDataTablePreset>
    <!-- A column named emptyActions keeps its typed cell slot without the opt-in. -->
    <GhostDataTablePreset :columns="emptyActionsColumn">
      <template #emptyActions="{ value }">
        {{ value.toFixed(2) }}
        <!-- @vue-expect-error Legacy emptyActions cell is numeric. -->
        {{ value.toUpperCase() }}
      </template>
    </GhostDataTablePreset>

    <!-- Opted-in expandIndicator receives the row's expanded state. -->
    <GhostDataTablePreset
      :columns="columns"
      :layout-slots="['expandIndicator']"
    >
      <template #expandIndicator="{ expanded }">
        <svg aria-hidden="true" focusable="false">
          <path :d="expanded ? 'M3 8h10' : 'M8 3v10'" />
        </svg>
        {{ expanded satisfies boolean }}
        <!-- @vue-expect-error `expanded` is a boolean. -->
        {{ expanded.toUpperCase() }}
      </template>
    </GhostDataTablePreset>
    <GhostDataTablePreset :columns="columns" :layout-slots="['footer']">
      <!-- @vue-expect-error expandIndicator is not opted in. -->
      <template #expandIndicator="{ expanded }">{{ expanded }}</template>
    </GhostDataTablePreset>
    <!-- A column named expandIndicator keeps its typed cell slot without the opt-in. -->
    <GhostDataTablePreset :columns="expandIndicatorColumn">
      <template #expandIndicator="{ value }">
        {{ value.toFixed(2) }}
        <!-- @vue-expect-error Legacy expandIndicator cell is numeric. -->
        {{ value.toUpperCase() }}
      </template>
    </GhostDataTablePreset>
    <GhostDataTablePreset
      :columns="expandIndicatorColumn"
      :layout-slots="['expandIndicator']"
    >
      <template #expandIndicator="slotProps">
        {{ slotProps.expanded }}
        <!-- @vue-expect-error Opted-in expandIndicator has no cell value. -->
        {{ slotProps.value }}
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
  <!-- Query-wide selection: v-model:selection and the bulk-action props. -->
  <GhostDataTable
    v-model:selection="selection"
    :data="data"
    :columns="columns"
    :get-row-id="(row) => row.id"
    :row-count="2300"
    :row-count-exact="false"
    enable-row-selection
    enable-query-selection
    manual-pagination
    manual-filtering
  >
    <template #default="{ selectAllMatching, canSelectAllMatching }">
      <button :disabled="!canSelectAllMatching" @click="selectAllMatching()">
        Select all
      </button>
      <GhostDataTablePreset
        :columns="columns"
        :layout-slots="['bulkActions']"
        :selection-announcement-label="selectionLabel"
      >
        <template
          #bulkActions="{
            selection: current,
            selectedCount,
            selectedCountKind,
            excludedCount,
            selectAllMatching: optIn,
          }"
        >
          {{ send(current) }} {{ selectedCount.toFixed(0) }}
          {{ selectedCountKind.toUpperCase() }} {{ excludedCount.toFixed(0) }}
          <button @click="optIn({ queryKey: 'audit' })">Opt in</button>
          <!-- @vue-expect-error excludedIds needs a narrowed query selection. -->
          {{ current.excludedIds }}
        </template>
      </GhostDataTablePreset>
    </template>
  </GhostDataTable>
</template>
