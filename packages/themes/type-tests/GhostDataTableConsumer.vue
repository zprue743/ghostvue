<script setup lang="ts">
import { useTemplateRef } from 'vue'
import {
  GhostDataTable,
  GhostDataTablePreset,
  GhostDataTableTable,
  defineDataTableColumns,
  type GhostDataTablePresetExposed,
  type GhostDataTableThemedExposed,
} from '../src/components'

interface Invoice {
  id: string
  amount: number
}

const invoice: Invoice = { id: 'inv-1', amount: 42 }
const data = [invoice]
const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('amount', { id: 'footer', header: 'Amount' }),
]
const expandIndicatorColumns = [
  helper.accessorKey('amount', { id: 'expandIndicator', header: 'Amount' }),
]
const root = useTemplateRef<GhostDataTableThemedExposed<Invoice>>('root')
const preset = useTemplateRef<GhostDataTablePresetExposed>('preset')
type ThemedPresetRef = InstanceType<typeof GhostDataTablePreset>
function returnTo(instance: ThemedPresetRef): boolean {
  instance.scrollToOffset(preset.value?.getScrollOffset() ?? 0)
  instance.invalidateTabbableCache(['inv-1'])
  // @ts-expect-error The visible range stays internal to the preset.
  String(instance.range)
  return instance.scrollToRow('inv-1', { align: 'nearest' })
}
const presetRef = (instance: unknown) => {
  if (instance) returnTo(instance as ThemedPresetRef)
}
function firstPage() {
  root.value?.setPageIndex(1)
}
function resetSort() {
  root.value?.toggleSorting('footer', true)
  root.value?.toggleRowSelected('inv-2', undefined, { range: true })
  root.value?.clearSorting()
}
</script>

<template>
  <GhostDataTable
    ref="root"
    :data="data"
    :columns="columns"
    :get-row-id="(row) => row.id"
    enable-multi-sort
    :max-multi-sort-col-count="2"
    :is-multi-sort-event="() => true"
  >
    <template #default="{ headers }">
      {{ headers[0]?.column.accessorFn?.(invoice, 0) }}
      <GhostDataTableTable :columns="columns">
        <template #footer="{ value }">
          {{ value.toFixed(2) }}
          <!-- @vue-expect-error The column value is numeric. -->
          {{ value.toUpperCase() }}
        </template>
      </GhostDataTableTable>
      <GhostDataTablePreset
        ref="preset"
        :columns="columns"
        :virtualization="{ rowHeight: 48, rowHeightMode: 'measured' }"
      />
      <!-- @vue-expect-error `rowSize` is not a virtualization setting. -->
      <GhostDataTablePreset
        :ref="presetRef"
        :columns="columns"
        :virtualization="{
          rowHeight: 48,
          rowSize: 48,
        }"
      />
      <GhostDataTablePreset
        :columns="columns"
        enable-range-selection
        :messages="{ rangeSelected: (count) => `${count.toFixed(0)} rows` }"
      />
      <GhostDataTablePreset :columns="columns" :layout-slots="['bulkActions']">
        <template #footer="{ value }">{{ value.toFixed(2) }}</template>
        <template #bulkActions="{ selectedCount, clearSelection }">
          <button type="button" @click="clearSelection">
            {{ selectedCount.toFixed(0) }}
          </button>
        </template>
        <template #detail="{ row }">{{ row.id.toUpperCase() }}</template>
      </GhostDataTablePreset>
      <GhostDataTablePreset
        :columns="columns"
        :layout-slots="['footer']"
        :sort-description-label="(context) => context.label"
        :sort-announcement-label="(entries) => String(entries.length)"
      >
        <template #footer="footer">
          <button type="button" @click="footer.setPageIndex(1)">
            {{ footer.pageCount }}
          </button>
          <!-- @vue-expect-error Opted-in footer uses pagination props. -->
          {{ footer.value }}
        </template>
      </GhostDataTablePreset>
      <!-- The themed pass-through keeps the opted-in expandIndicator props. -->
      <GhostDataTablePreset
        :columns="columns"
        :layout-slots="['expandIndicator']"
      >
        <template #expandIndicator="{ expanded }">
          {{ expanded satisfies boolean }}
          <!-- @vue-expect-error `expanded` is a boolean. -->
          {{ expanded.toUpperCase() }}
        </template>
      </GhostDataTablePreset>
      <!-- Without the opt-in, a column named expandIndicator keeps its cell slot. -->
      <GhostDataTablePreset :columns="expandIndicatorColumns">
        <template #expandIndicator="slotProps">
          {{ slotProps.value.toFixed(2) }}
          <!-- @vue-expect-error The layout signature is not opted in. -->
          {{ slotProps.expanded }}
        </template>
      </GhostDataTablePreset>
    </template>
  </GhostDataTable>
  <button type="button" @click="firstPage">First page</button>
  <button type="button" @click="resetSort">Clear sorting</button>
</template>
