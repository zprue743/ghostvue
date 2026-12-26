<script setup lang="ts">
import { ref } from 'vue'
import {
  GhostCheckbox,
  GhostDataTable,
  GhostDataTableViewport,
  GhostTable,
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
  defineDataTableColumns,
  type DataTableRowId,
} from '@ghostvue/vue'

interface LedgerEntry {
  id: string
  account: string
  memo: string
  amount: number
}

const accounts = ['Operating', 'Payroll', 'Reserve', 'Travel', 'Vendors']

// 10,000 local rows, generated deterministically so every load matches.
const ledger: LedgerEntry[] = Array.from({ length: 10_000 }, (_, index) => ({
  id: `entry-${String(index + 1)}`,
  account: accounts[index % accounts.length] ?? 'Operating',
  memo: `Entry ${String(index + 1)}`,
  amount: ((index * 7919) % 100_000) / 100,
}))

const helper = defineDataTableColumns<LedgerEntry>()
const columns = [
  helper.accessorKey('memo', { header: 'Memo', enableSorting: true }),
  helper.accessorKey('account', { header: 'Account', enableSorting: true }),
  helper.accessorKey('amount', { header: 'Amount', enableSorting: true }),
]

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
const count = new Intl.NumberFormat('en-US')

const search = ref('')
const selectedRowIds = ref<DataTableRowId[]>([])
</script>

<template>
  <div class="ledger">
    <GhostDataTable
      v-model:global-filter="search"
      v-model:selected-row-ids="selectedRowIds"
      :data="ledger"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :enable-pagination="false"
      :enable-row-selection="true"
      aria-label="Ledger entries"
    >
      <template
        #default="{
          headers,
          getHeaderCellProps,
          getSortButtonProps,
          getBodyCellContext,
          getRowSelectionCheckboxProps,
          getHeaderSelectionCheckboxProps,
          headerSelectionState,
          toggleAllRowsSelected,
          rowCount,
          virtualRange,
          selectedCount,
          resetRowSelection,
        }"
      >
        <!-- Search, summary, and counts stay outside the viewport. -->
        <div class="toolbar">
          <label>
            Search memo or account
            <input v-model="search" type="search" />
          </label>
          <p data-testid="ledger-range">
            Rows {{ count.format(virtualRange.visibleStart + 1) }}–{{
              count.format(virtualRange.visibleEnd)
            }}
            of {{ count.format(rowCount) }} · {{ count.format(selectedCount) }}
            selected
          </p>
        </div>
        <GhostDataTableViewport
          v-slot="{ virtualItems, headerRowProps, tableRootProps, getRowProps }"
          :row-height="40"
          class="viewport"
        >
          <GhostTable v-bind="tableRootProps">
            <GhostTableHead>
              <GhostTableRow v-bind="headerRowProps">
                <GhostTableHeaderCell scope="col" aria-label="Selection">
                  <GhostCheckbox
                    v-bind="
                      getHeaderSelectionCheckboxProps({
                        label: 'Select all matching entries',
                      })
                    "
                    :model-value="headerSelectionState.allSelected"
                    :indeterminate="headerSelectionState.someSelected"
                    @update:model-value="toggleAllRowsSelected"
                  />
                </GhostTableHeaderCell>
                <GhostTableHeaderCell
                  v-for="header in headers"
                  :key="header.id"
                  v-bind="getHeaderCellProps(header.id)"
                >
                  <button
                    v-bind="getSortButtonProps(header.id)"
                    @click="header.toggleSort"
                  >
                    {{ header.column.header }}
                  </button>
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
                <GhostTableRow v-else v-bind="getRowProps(item.row.rowId)">
                  <GhostTableCell>
                    <GhostCheckbox
                      v-bind="
                        getRowSelectionCheckboxProps(item.row.rowId, {
                          label: `Select ${item.row.rowId}`,
                        })
                      "
                      :model-value="item.row.isSelected"
                      @update:model-value="item.row.toggleSelected"
                    />
                  </GhostTableCell>
                  <GhostTableCell>{{
                    getBodyCellContext(item.row.rowId, 'memo').getValue()
                  }}</GhostTableCell>
                  <GhostTableCell>{{
                    getBodyCellContext(item.row.rowId, 'account').getValue()
                  }}</GhostTableCell>
                  <GhostTableCell>{{
                    currency.format(
                      Number(
                        getBodyCellContext(item.row.rowId, 'amount').getValue(),
                      ),
                    )
                  }}</GhostTableCell>
                </GhostTableRow>
              </template>
            </GhostTableBody>
          </GhostTable>
        </GhostDataTableViewport>
        <div>
          <button type="button" @click="resetRowSelection">
            Clear selection
          </button>
        </div>
      </template>
    </GhostDataTable>
  </div>
</template>

<style scoped>
.ledger {
  display: grid;
  gap: 0.75rem;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 0.75rem;
}

.toolbar p {
  margin: 0;
}

/* The viewport needs a bounded block size; it is the scroll container. */
.viewport {
  block-size: 20rem;
  /* Keeps a focused row from hiding under the sticky header. */
  scroll-padding-block-start: 40px;
}

/* Fixed row mode: every row is exactly 40px, with no spacing between rows. */
.viewport :deep(table) {
  inline-size: 100%;
  /* Below this width the region scrolls, so no column is cut. */
  min-inline-size: 32rem;
  table-layout: fixed;
  border-collapse: collapse;
}

.viewport :deep(tr) {
  block-size: 40px;
}

.viewport :deep(td),
.viewport :deep(th) {
  overflow: hidden;
  padding-block: 0;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.viewport :deep(th:first-child) {
  inline-size: 3rem;
}

.viewport :deep(th) {
  position: sticky;
  inset-block-start: 0;
  background: Canvas;
}
</style>
