<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  GhostBadge,
  GhostButton,
  GhostCheckbox,
  GhostDataTable,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTable,
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
  defineDataTableColumns,
  type DataTableColumnSort,
  type DataTableRowId,
} from '@ghostvue/themes'

interface Invoice {
  id: string
  customer: string
  /** ISO date, so the column sorts chronologically as text. */
  due: string
  status: 'Open' | 'Paid' | 'Past due'
  /** US dollars. Format for display; sort on the number. */
  amount: number
}

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('customer', { header: 'Customer', enableSorting: true }),
  helper.accessorKey('due', { header: 'Due', enableSorting: true }),
  helper.accessorKey('status', { header: 'Status', enableSorting: true }),
  helper.accessorKey('amount', { header: 'Amount', enableSorting: true }),
]

const invoices: readonly Invoice[] = [
  {
    id: 'INV-1048',
    customer: 'Northstar Studio',
    due: '2026-12-18',
    status: 'Open',
    amount: 2480,
  },
  {
    id: 'INV-1047',
    customer: 'Fieldwork Labs',
    due: '2026-11-15',
    status: 'Past due',
    amount: 3725,
  },
  {
    id: 'INV-1046',
    customer: 'Canopy Digital',
    due: '2026-12-14',
    status: 'Paid',
    amount: 1560,
  },
  {
    id: 'INV-1045',
    customer: 'Harbor & Co.',
    due: '2026-11-12',
    status: 'Past due',
    amount: 980.5,
  },
]

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
// The due dates are calendar days, so format them in UTC to avoid a shift.
const dueDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

function display(columnId: string, value: unknown): string {
  if (columnId === 'amount') return currency.format(Number(value))
  if (columnId === 'due') return dueDate.format(new Date(String(value)))
  return String(value)
}

function tone(status: unknown) {
  if (status === 'Paid') return 'success'
  return status === 'Past due' ? 'danger' : 'neutral'
}

const selectedRowIds = ref<DataTableRowId[]>(['INV-1047'])
// The select, the direction button and the headers all read and write this.
const sorting = ref<DataTableColumnSort[]>([{ id: 'due', desc: false }])

const sortColumn = computed({
  get: () => sorting.value[0]?.id,
  set: (id) => {
    if (id === undefined) return
    sorting.value = [{ id, desc: sorting.value[0]?.desc ?? false }]
  },
})

function reverse(): void {
  const current = sorting.value[0]
  if (current) sorting.value = [{ id: current.id, desc: !current.desc }]
}
</script>

<template>
  <!-- The list follows the width of this box, not of the window. -->
  <div class="phone-list">
    <GhostDataTable
      v-model:sorting="sorting"
      v-model:selected-row-ids="selectedRowIds"
      :data="invoices"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :enable-pagination="false"
      enable-row-selection
      size="sm"
      aria-label="Invoices"
    >
      <template
        #default="{
          tableRootProps,
          headers,
          rows,
          getHeaderCellProps,
          getSortButtonProps,
          getRowProps,
          getBodyCellContext,
          getRowSelectionCheckboxProps,
          getHeaderSelectionCheckboxProps,
          headerSelectionState,
          toggleAllRowsSelected,
        }"
      >
        <div class="phone-list__sort">
          <span id="phone-list-sort-label">Sort by</span>
          <GhostSelect v-model="sortColumn" placeholder="Not sorted">
            <GhostSelectTrigger aria-labelledby="phone-list-sort-label">
              <GhostSelectValue />
            </GhostSelectTrigger>
            <GhostSelectContent>
              <GhostSelectOption
                v-for="header in headers"
                :key="header.id"
                :value="header.id"
              >
                {{ header.column.header }}
              </GhostSelectOption>
            </GhostSelectContent>
          </GhostSelect>
          <!-- aria-disabled, not disabled: it keeps keyboard focus. -->
          <GhostButton
            tone="neutral"
            variant="outline"
            v-bind="sorting.length ? {} : { 'aria-disabled': 'true' }"
            @click="reverse"
          >
            {{ sorting[0]?.desc ? 'Descending' : 'Ascending' }}
          </GhostButton>
        </div>

        <!--
          A narrow layout changes the CSS display of the table. Some browsers
          then drop the table roles, so every part names its own.
        -->
        <GhostTable v-bind="tableRootProps" role="table">
          <GhostTableHead role="rowgroup">
            <GhostTableRow role="row">
              <GhostTableHeaderCell
                class="phone-list__select-all"
                role="columnheader"
                scope="col"
                aria-label="Selection"
              >
                <GhostCheckbox
                  v-bind="
                    getHeaderSelectionCheckboxProps({
                      label: 'Select all invoices',
                    })
                  "
                  :model-value="headerSelectionState.allSelected"
                  :indeterminate="headerSelectionState.someSelected"
                  @update:model-value="toggleAllRowsSelected"
                />
                <span class="phone-list__label" aria-hidden="true">
                  Select all
                </span>
              </GhostTableHeaderCell>
              <GhostTableHeaderCell
                v-for="header in headers"
                :key="header.id"
                v-bind="getHeaderCellProps(header.id)"
                :data-column-id="header.id"
                class="phone-list__heading"
                role="columnheader"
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
          <GhostTableBody role="rowgroup">
            <GhostTableRow
              v-for="row in rows"
              :key="row.rowId"
              v-bind="getRowProps(row.rowId)"
              role="row"
            >
              <GhostTableCell class="phone-list__check" role="cell">
                <GhostCheckbox
                  v-bind="
                    getRowSelectionCheckboxProps(row.rowId, {
                      label: `Select invoice ${row.rowId}`,
                    })
                  "
                  :model-value="row.isSelected"
                  @update:model-value="row.toggleSelected"
                />
              </GhostTableCell>
              <GhostTableCell
                v-for="header in headers"
                :key="header.id"
                class="phone-list__value"
                role="cell"
              >
                <!-- The column header already names the value to readers. -->
                <span class="phone-list__label" aria-hidden="true">
                  {{ header.column.header }}
                </span>
                <GhostBadge
                  v-if="header.id === 'status'"
                  :tone="
                    tone(getBodyCellContext(row.rowId, header.id).getValue())
                  "
                  variant="soft"
                  size="sm"
                >
                  {{ getBodyCellContext(row.rowId, header.id).getValue() }}
                </GhostBadge>
                <span
                  v-else
                  :class="{ 'phone-list__amount': header.id === 'amount' }"
                >
                  {{
                    display(
                      header.id,
                      getBodyCellContext(row.rowId, header.id).getValue(),
                    )
                  }}
                </span>
              </GhostTableCell>
            </GhostTableRow>
          </GhostTableBody>
        </GhostTable>
      </template>
    </GhostDataTable>
  </div>
</template>

<style scoped>
.phone-list {
  container: phone-list / inline-size;
  inline-size: 100%;
}

.phone-list__sort {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ghost-space-gap-sm);
  font-size: var(--ghost-type-size-sm);
}

.phone-list__label {
  display: inline;
}

/*
 * The narrow list is the base, and a wide box gets the table back. Every
 * selector inside :deep() sits in :where(), so all of them weigh the same and
 * the wide rules at the end win.
 */
.phone-list :deep(:where(table, thead, tbody)) {
  display: block;
}

.phone-list :deep(:where(thead tr)) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.phone-list :deep(:where(.phone-list__select-all)) {
  display: flex;
  align-items: center;
  gap: var(--ghost-space-gap-sm);
  border: 0;
}

/*
 * The headings leave the screen but stay for screen readers. A keyboard user
 * who tabs to one sees the whole row of them, so focus never hides. Tapping
 * "Select all" must not show them and move the rows.
 */
.phone-list
  :deep(
    :where(
      thead:not(:has(.phone-list__heading :focus-visible)) .phone-list__heading
    )
  ) {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.phone-list :deep(:where(.phone-list__heading)) {
  border: 0;
}

.phone-list :deep(:where(tbody tr)) {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
}

.phone-list :deep(:where(tbody td)) {
  border: 0;
  padding-inline: var(--ghost-space-inset-xs);
}

.phone-list :deep(:where(.phone-list__check)) {
  grid-row: span 4;
}

.phone-list :deep(:where(.phone-list__value)) {
  display: grid;
  grid-column: 2;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  justify-items: start;
  align-items: baseline;
  gap: var(--ghost-space-gap-sm);
  padding-block: var(--ghost-space-inset-2xs);
  overflow-wrap: anywhere;
}

.phone-list :deep(:where(.phone-list__value .phone-list__label)) {
  color: var(--ghost-text-muted);
}

@container phone-list (min-width: 34rem) {
  /* An open list is portaled, so the focus in it is not within the bar. */
  .phone-list__sort:not(:focus-within, :has([aria-expanded='true'])) {
    display: none;
  }

  /* Back to what the theme and the browser give a table. */
  .phone-list :deep(:where(table, thead, tbody, tr, th, td)) {
    all: revert-layer;
  }

  .phone-list :deep(:where(.phone-list__label)) {
    display: none;
  }

  /* In the table, amounts end on one line, under their heading. */
  .phone-list :deep(th[data-column-id='amount']) {
    text-align: end;
  }

  .phone-list :deep(th[data-column-id='amount'] > button) {
    justify-content: flex-end;
  }

  .phone-list__amount {
    display: block;
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
}
</style>
