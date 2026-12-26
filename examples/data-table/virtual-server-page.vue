<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  GhostDataTable,
  GhostDataTableViewport,
  GhostPagination,
  GhostTable,
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
  defineDataTableColumns,
  type DataTablePaginationState,
  type DataTableRowId,
} from '@ghostvue/vue'

interface Shipment {
  id: string
  destination: string
  notes: string
}

const PAGE_SIZE = 1000
const TOTAL = 3000

const destinations = ['Lisbon', 'Osaka', 'Nairobi', 'Toronto', 'Tallinn']
const remarks = [
  'Left the depot on time.',
  'Held at customs while the declared value is checked against the invoice.',
  'Split across two vehicles because the pallet count changed after loading.',
  'Delivered.',
]

/*
 * Stands in for a server: one page of 1,000 rows per request. Notes have
 * different lengths and wrap, so rows are measured instead of fixed.
 */
function fetchPage(pageIndex: number): Shipment[] {
  const first = (pageIndex - 1) * PAGE_SIZE
  return Array.from({ length: PAGE_SIZE }, (_, offset) => {
    const index = first + offset
    return {
      id: `shp-${String(index + 1)}`,
      destination: destinations[index % destinations.length] ?? 'Lisbon',
      notes: remarks[index % remarks.length] ?? '',
    }
  })
}

const helper = defineDataTableColumns<Shipment>()
const columns = [
  helper.accessorKey('id', { header: 'Shipment', enableSorting: false }),
  helper.accessorKey('destination', {
    header: 'Destination',
    enableSorting: false,
  }),
  helper.accessorKey('notes', { header: 'Notes', enableSorting: false }),
]

const pagination = ref<DataTablePaginationState>({
  pageIndex: 1,
  pageSize: PAGE_SIZE,
})
const rows = ref<Shipment[]>(fetchPage(1))
const expandedRowIds = ref<DataTableRowId[]>([])
const pageCount = computed(() => Math.ceil(TOTAL / PAGE_SIZE))

function changePage(pageIndex: number): void {
  pagination.value = { ...pagination.value, pageIndex }
  rows.value = fetchPage(pageIndex)
}
</script>

<template>
  <div class="server-page">
    <GhostDataTable
      v-model:expanded-row-ids="expandedRowIds"
      :pagination="pagination"
      :data="rows"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :manual-pagination="true"
      :row-count="TOTAL"
      :enable-row-expansion="true"
      aria-label="Shipments"
    >
      <template
        #default="{ headers, getBodyCellContext, getRowExpandButtonProps }"
      >
        <GhostDataTableViewport
          v-slot="{ virtualItems, headerRowProps, tableRootProps, getRowProps }"
          :row-height="40"
          row-height-mode="measured"
          class="viewport"
        >
          <GhostTable v-bind="tableRootProps">
            <GhostTableHead>
              <GhostTableRow v-bind="headerRowProps">
                <GhostTableHeaderCell scope="col">Details</GhostTableHeaderCell>
                <GhostTableHeaderCell
                  v-for="header in headers"
                  :key="header.id"
                  scope="col"
                >
                  {{ header.column.header }}
                </GhostTableHeaderCell>
              </GhostTableRow>
            </GhostTableHead>
            <GhostTableBody>
              <template v-for="item in virtualItems" :key="item.key">
                <GhostTableRow
                  v-if="item.type === 'spacer'"
                  v-bind="item.spacerProps"
                >
                  <GhostTableCell :colspan="headers.length + 1" />
                </GhostTableRow>
                <template v-else>
                  <GhostTableRow v-bind="getRowProps(item.row.rowId)">
                    <GhostTableCell>
                      <button
                        v-bind="
                          getRowExpandButtonProps(item.row.rowId, {
                            label: `Show details for ${item.row.rowId}`,
                          })
                        "
                        @click="item.row.toggleExpanded"
                      >
                        Details
                      </button>
                    </GhostTableCell>
                    <GhostTableCell v-for="header in headers" :key="header.id">
                      {{
                        getBodyCellContext(item.row.rowId, header.id).getValue()
                      }}
                    </GhostTableCell>
                  </GhostTableRow>
                  <GhostTableRow
                    v-if="item.row.isExpanded"
                    v-bind="item.row.detailRowProps"
                  >
                    <GhostTableCell :colspan="headers.length + 1">
                      Tracking history for {{ item.row.rowId }}: picked up,
                      sorted at the regional hub, and loaded for the final leg.
                    </GhostTableCell>
                  </GhostTableRow>
                </template>
              </template>
            </GhostTableBody>
          </GhostTable>
        </GhostDataTableViewport>
        <GhostPagination
          :model-value="pagination.pageIndex"
          :page-count="pageCount"
          @update:model-value="changePage"
        />
      </template>
    </GhostDataTable>
  </div>
</template>

<style scoped>
.server-page {
  display: grid;
  gap: 0.75rem;
}

.viewport {
  block-size: 20rem;
}

/* Measured rows: no fixed height, so notes may wrap. */
.viewport :deep(table) {
  inline-size: 100%;
  /* Below this width the region scrolls, so no column is cut. */
  min-inline-size: 32rem;
  table-layout: fixed;
  border-collapse: collapse;
}

.viewport :deep(th:first-child) {
  inline-size: 6rem;
}

.viewport :deep(td) {
  vertical-align: top;
}

.server-page :deep(.ghost-pagination__list) {
  display: flex;
  gap: 0.25rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
