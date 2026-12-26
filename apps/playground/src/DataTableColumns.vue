<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostDataTable,
  GhostDataTablePreset,
  defineDataTableColumns,
  useGhostDataTableColumnLayout,
  type GhostDataTablePresetExposed,
} from '@ghostvue/vue'

interface Shipment {
  id: string
  notes: string
}

// Every note wraps to several lines, so a row is much taller with the column.
const shipments: Shipment[] = Array.from({ length: 1000 }, (_, index) => ({
  id: `shp-${String(index)}`,
  notes: 'Leave at the loading dock and call the warehouse first. '.repeat(2),
}))

const helper = defineDataTableColumns<Shipment>()
const columns = [
  helper.accessorKey('id', { header: 'Shipment', enableSorting: false }),
  helper.accessorKey('notes', { header: 'Notes', enableSorting: false }),
  { id: 'actions', header: 'Actions', enableSorting: false },
]

const { items, visibleColumns, setColumnVisible } =
  useGhostDataTableColumnLayout({
    columns,
    defaultLayout: { order: [], hidden: ['actions'] },
  })

const preset = useTemplateRef<GhostDataTablePresetExposed>('preset')
const target = ref('shp-800')
</script>

<template>
  <div class="fixture">
    <h1>Data table columns</h1>
    <fieldset>
      <legend>Columns</legend>
      <label v-for="item in items" :key="item.id">
        <input
          type="checkbox"
          :checked="item.visible"
          @change="setColumnVisible(item.id, !item.visible)"
        />
        {{ item.label }}
      </label>
    </fieldset>
    <button
      type="button"
      @click="preset?.scrollToRow(target, { align: 'start' })"
    >
      Go to {{ target }}
    </button>
    <!-- Every 40th row has a control, so Tab has to search unmounted rows. -->
    <GhostDataTable
      :data="shipments"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :enable-pagination="false"
      aria-label="Shipments"
    >
      <GhostDataTablePreset
        ref="preset"
        :columns="visibleColumns"
        :show-global-filter="false"
        :virtualization="{
          rowHeight: 24,
          rowHeightMode: 'measured',
          tabSearchLimit: 1000,
          viewportAttrs: { class: 'viewport' },
        }"
      >
        <template #actions="{ rowId, rowIndex }">
          <button v-if="rowIndex % 40 === 39" type="button">
            Track {{ rowId }}
          </button>
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>
    <button type="button">After the table</button>
  </div>
</template>

<style scoped>
.fixture :deep(.viewport) {
  inline-size: 24rem;
  block-size: 20rem;
}

.fixture :deep(.viewport table) {
  border-collapse: collapse;
}
</style>
