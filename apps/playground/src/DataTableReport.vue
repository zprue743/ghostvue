<script setup lang="ts">
import { computed, nextTick, ref, shallowRef } from 'vue'

import * as themed from '@ghostvue/themes'
import * as headless from '@ghostvue/vue'
import {
  defineDataTableColumns,
  useGhostDataTableSubRows,
  type DataTableColumnFilter,
  type DataTableColumnSort,
} from '@ghostvue/vue'

/*
 * Total row and nested rows. `?headless` uses the unstyled parts with the CSS
 * from the guide, `?virtual` a virtualized preset, `?rtl` right to left,
 * `?pins` pins a column
 * to each edge, and `?nested` puts invoices below their
 * customers.
 */
const query = new URLSearchParams(window.location.search)
const has = (name: string): boolean => query.has(name)
const parts = has('headless') ? headless : themed
const virtual = has('virtual')
const nested = has('nested')

interface Entry {
  id: string
  name: string
  region: string
  amount: number
  invoices?: readonly Entry[]
}

function makeCustomer(index: number): Entry {
  const id = `C-${String(index).padStart(3, '0')}`
  return {
    id,
    name: `Customer ${String(index)}`,
    region: index % 2 ? 'North' : 'South',
    amount: nested ? 0 : (index * 7919) % 5000,
    ...(nested
      ? {
          invoices: [2, 1, 3].map((number) => ({
            id: `${id}-${String(number)}`,
            name: `Invoice ${String(index)}.${String(number)}`,
            region: 'North',
            amount: number * 100,
          })),
        }
      : {}),
  }
}

const entries = shallowRef<readonly Entry[]>(
  Array.from({ length: virtual ? 200 : 12 }, (_, index) =>
    makeCustomer(index + 1),
  ),
)
const sum = (rows: readonly Entry[]): number =>
  rows.reduce((total, row) => total + row.amount, 0)

const helper = defineDataTableColumns<Entry>()
const columns = [
  helper.accessorKey('name', { header: 'Name', footerCell: () => 'Total' }),
  helper.accessorKey('id', { header: 'Number' }),
  helper.accessorKey('region', { header: 'Region' }),
  helper.accessorKey('amount', {
    header: 'Amount',
    footerCell: ({ rows: matching }) =>
      String(nested ? nestedTotal.value : sum(matching.map(({ row }) => row))),
  }),
]

const sorting = ref<DataTableColumnSort[]>([])
const columnFilters = ref<DataTableColumnFilter[]>([])
const search = ref<unknown>('')
const widths = ref<Record<string, number>>(
  has('pins') ? { name: 160, id: 300, region: 300, amount: 100 } : {},
)

const rows = useGhostDataTableSubRows({
  data: entries,
  columns,
  getRowId: (row) => row.id,
  getSubRows: (row) => row.invoices,
  sorting,
  columnFilters,
  globalFilter: search,
})

const nestedTotal = computed((): number => sum(rows.leafRows.value))

const resizable: readonly ['name'] = ['name']
const pins = { name: 'start', amount: 'end' } as const

const presetProps = computed(() => ({
  columns,
  class: 'report',
  headerControls: resizable,
  columnWidths: widths.value,
  searchLabel: 'Search report',
  ...(has('pins') ? { pinnedColumns: pins } : {}),
  ...(virtual
    ? {
        virtualization: {
          rowHeight: 48,
          viewportAttrs: { style: { blockSize: '320px' } },
        },
      }
    : { containHorizontal: true, scrollLabel: 'Report table' }),
}))

Object.assign(window, {
  reportFixture: {
    /** Puts a new customer before the others, as a reload would. */
    insert: async () => {
      entries.value = [makeCustomer(999), ...entries.value]
      await nextTick()
    },
  },
})
</script>

<template>
  <div
    :class="['host', has('headless') ? 'plain' : 'ghost-theme']"
    :dir="has('rtl') ? 'rtl' : 'ltr'"
  >
    <h1 class="hidden">Data table report</h1>
    <component
      :is="parts.GhostDataTable"
      v-model:sorting="sorting"
      v-model:column-filters="columnFilters"
      v-model:global-filter="search"
      :data="nested ? rows.data.value : entries"
      :columns="columns"
      :get-row-id="(row: Entry) => row.id"
      :enable-pagination="false"
      :manual-sorting="nested"
      :manual-filtering="nested"
      enable-row-selection
      aria-label="Report"
      v-bind="virtual ? { stickyHeader: true } : {}"
    >
      <component :is="parts.GhostDataTablePreset" v-bind="presetProps">
        <template
          #headerControl="{
            columnId,
            label,
          }: {
            columnId: string
            label: string
          }"
        >
          <component
            :is="parts.GhostDataTableColumnResizer"
            :column-id="columnId"
            :label="`Width of ${label}`"
            :widths="widths"
            @update:widths="widths = $event"
          />
        </template>
        <template
          #name="{
            value,
            row,
            rowId,
          }: {
            value: string
            row: Entry
            rowId: string
          }"
        >
          <button
            v-if="nested && rows.getRowInfo(rowId).hasSubRows"
            v-bind="rows.getToggleProps(rowId)"
            :aria-label="`Invoices of ${row.name}`"
          >
            <span aria-hidden="true">▸</span>
          </button>
          {{ value }}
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
  max-inline-size: 660px;
  padding: 8px;
}

.host .report {
  min-inline-size: 760px;
}

.hidden {
  block-size: 1px;
  inline-size: 1px;
  overflow: hidden;
  position: absolute;
}

/* The guide's CSS for unstyled tables ("Total row" and "Column widths"). */
.plain .report {
  border-collapse: separate;
  border-spacing: 0;
}

.plain :is(.ghost-table-scroll-container, .ghost-data-table-viewport) {
  overflow: auto;
  position: relative;
}

.plain .report td {
  block-size: 48px;
  box-sizing: border-box;
  padding-block: 0;
}

.plain .report tfoot td {
  background: Canvas;
  z-index: 2;
}

.plain .report [data-header-control] {
  padding-inline-end: 24px;
  position: relative;
}

.plain .report [data-pinned] {
  background: Canvas;
  z-index: 1;
}

.plain .report tfoot [data-pinned] {
  z-index: 3;
}

.plain .ghost-data-table-column-resizer {
  cursor: col-resize;
  inline-size: 24px;
  inset-block: 0;
  inset-inline-end: 0;
  position: absolute;
}
</style>
