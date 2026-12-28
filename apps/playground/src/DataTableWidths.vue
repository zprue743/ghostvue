<script setup lang="ts">
import { computed, nextTick, ref, shallowRef } from 'vue'

import * as themed from '@ghostvue/themes'
import * as headless from '@ghostvue/vue'
import {
  defineDataTableColumns,
  useGhostDataTableColumnLayout,
  type DataTableColumnFilter,
  type DataTableColumnLayout,
  type DataTableColumnSort,
} from '@ghostvue/vue'

/*
 * Column widths, pins and header controls. `?headless` uses the unstyled parts
 * with the CSS from the guide, `?table` the plain renderer instead of the
 * preset, `?virtual` a virtualized preset, `?rtl` right to left, `?page` lets
 * the box around the table scroll instead of the table's own container,
 * `?controls` adds selection and details columns, `?sticky` a sticky header,
 * and `?uncontrolled` leaves `widths` off the handles.
 * `?filter` puts a filter button beside the handles, and `?wide` lets the table
 * take the whole page.
 */
const query = new URLSearchParams(window.location.search)
const has = (name: string): boolean => query.has(name)
const parts = has('headless') ? headless : themed
const virtual = has('virtual')

interface Account {
  id: string
  customer: string
  owner: string
  region: string
  plan: string
  balance: number
}

const accounts: readonly Account[] = Array.from(
  { length: virtual ? 400 : 8 },
  (_, index) => ({
    id: `AC-${String(index + 1).padStart(3, '0')}`,
    customer: index % 2 ? 'Northstar Studio' : 'Fieldwork Laboratories',
    owner: index % 3 ? 'Priya Shah' : 'Marcus Reed',
    region: index % 2 ? 'North' : 'South',
    plan: index % 3 ? 'Team' : 'Business',
    balance: (index * 7919) % 5000,
  }),
)

const helper = defineDataTableColumns<Account>()
const columns = [
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('id', { header: 'Account' }),
  helper.accessorKey('owner', { header: 'Owner' }),
  helper.accessorKey('region', { header: 'Region' }),
  helper.accessorKey('plan', { header: 'Plan' }),
  helper.accessorKey('balance', { header: 'Balance' }),
]
type ColumnId = (typeof columns)[number]['id']
const resizable: readonly ColumnId[] = ['customer', 'owner', 'balance']

const saved = shallowRef<DataTableColumnLayout>({ order: [], hidden: [] })
const {
  layout,
  visibleColumns,
  setColumnVisible,
  setColumnWidths,
  setColumnPinned,
  moveColumn,
} = useGhostDataTableColumnLayout({
  columns,
  layout: saved,
  onLayoutChange: (next) => (saved.value = next),
})

const sorting = ref<DataTableColumnSort[]>([])
const columnFilters = ref<DataTableColumnFilter[]>([])
const frozen = ref(false)
const log: string[] = []

const tableProps = computed(() => ({
  columns: visibleColumns.value,
  headerControls: resizable,
  columnWidths: layout.value.widths,
  pinnedColumns: layout.value.pinned,
  class: 'accounts',
  ...(virtual || has('page')
    ? {}
    : { containHorizontal: true, scrollLabel: 'Accounts table' }),
}))

function onWidths(widths: Record<string, number>): void {
  log.push(`widths ${JSON.stringify(widths)}`)
  if (!has('uncontrolled')) setColumnWidths(widths)
}

Object.assign(window, {
  widthsFixture: {
    log,
    layout: () => layout.value,
    sorting: () => sorting.value,
    pin: async (id: string, side?: 'start' | 'end') => {
      setColumnPinned(id, side)
      await nextTick()
    },
    move: async (id: string, index: number) => {
      moveColumn(id, index)
      await nextTick()
    },
    show: async (id: string, visible: boolean) => {
      setColumnVisible(id, visible)
      await nextTick()
    },
    disable: async (value: boolean) => {
      frozen.value = value
      await nextTick()
    },
  },
})
</script>

<template>
  <div
    :class="[
      'host',
      has('headless') ? 'plain' : 'ghost-theme',
      { wide: has('wide') },
    ]"
    :dir="has('rtl') ? 'rtl' : 'ltr'"
  >
    <h1 class="hidden">Data table widths</h1>
    <component
      :is="parts.GhostDataTable"
      v-model:sorting="sorting"
      v-model:column-filters="columnFilters"
      :data="accounts"
      :columns="columns"
      :get-row-id="(row: Account) => row.id"
      :enable-pagination="false"
      :enable-row-selection="has('controls')"
      :enable-row-expansion="has('controls')"
      :disabled="frozen"
      aria-label="Accounts"
      v-bind="has('sticky') ? { stickyHeader: true } : {}"
    >
      <component
        :is="
          has('table') ? parts.GhostDataTableTable : parts.GhostDataTablePreset
        "
        v-bind="{
          ...tableProps,
          ...(has('table') ? {} : { showGlobalFilter: false }),
          ...(virtual
            ? {
                virtualization: {
                  rowHeight: 48,
                  viewportAttrs: { style: { blockSize: '320px' } },
                },
              }
            : {}),
        }"
      >
        <template
          #headerControl="{
            columnId,
            label,
            disabled,
          }: {
            columnId: string
            label: string
            disabled: boolean
          }"
        >
          <button
            v-if="has('filter')"
            type="button"
            :disabled="disabled"
            @click="log.push(`filter ${columnId}`)"
          >
            <span aria-hidden="true">▾</span>
            <span class="hidden">Filter {{ label }}</span>
          </button>
          <component
            :is="parts.GhostDataTableColumnResizer"
            :column-id="columnId"
            :label="`Width of ${label}`"
            :disabled="disabled"
            v-bind="has('uncontrolled') ? {} : { widths: layout.widths }"
            @update:widths="onWidths"
            @resize-end="log.push(`end ${JSON.stringify($event)}`)"
          />
        </template>
        <template #owner="{ value, rowId }: { value: string; rowId: string }">
          <button type="button" :data-owner="rowId">{{ value }}</button>
        </template>
        <template #plan="{ value, rowId }: { value: string; rowId: string }">
          <button type="button" :data-plan="rowId">{{ value }}</button>
        </template>
        <template #detail="{ rowId }: { rowId: string }">
          Details of {{ rowId }}
        </template>
      </component>
    </component>
    <button type="button">After</button>
  </div>
</template>

<style>
body {
  margin: 0;
}

.host {
  box-sizing: border-box;
  max-inline-size: 640px;
  overflow: auto;
  padding: 8px;
}

.host.wide {
  max-inline-size: none;
}

.hidden {
  block-size: 1px;
  inline-size: 1px;
  overflow: hidden;
  position: absolute;
}

/* The guide's CSS for unstyled tables ("Column widths and pins"). */
.plain .accounts {
  border-collapse: separate;
  border-spacing: 0;
}

.plain .ghost-table-scroll-container {
  overflow-x: auto;
  position: relative;
}

.plain .accounts [data-header-control] {
  padding-inline-end: 24px;
  position: relative;
}

.plain .accounts [data-pinned] {
  background: Canvas;
  z-index: 1;
}

.plain .ghost-data-table-column-resizer {
  background: linear-gradient(ButtonBorder, ButtonBorder) center / 1px 100%
    no-repeat;
  cursor: col-resize;
  inline-size: 24px;
  inset-block: 0;
  inset-inline-end: 0;
  position: absolute;
}

.plain [data-pinned='end'] .ghost-data-table-column-resizer {
  inset-inline: 0 auto;
}

@media (pointer: coarse) {
  .plain .accounts [data-header-control] {
    padding-inline-end: 44px;
  }

  .plain .ghost-data-table-column-resizer {
    inline-size: 44px;
  }
}
</style>
