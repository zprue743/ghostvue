<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

import {
  getDataTableFilterChoices,
  isActiveDataTableFilter,
} from '@ghostvue/core/table'
import {
  GhostButton,
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostDataTable,
  GhostDataTablePreset,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  defineDataTableColumns,
  type DataTableColumnFilter,
  type GhostDataTableThemedExposed,
} from '@ghostvue/themes'

interface Invoice {
  id: string
  customer: string
  region: string
  /** `null` until someone has looked at the invoice. */
  status: string | null
}

const invoices: readonly Invoice[] = [
  {
    id: 'INV-3012',
    customer: 'Juniper Health',
    region: 'West',
    status: 'Open',
  },
  {
    id: 'INV-3011',
    customer: 'Orbit Analytics',
    region: 'East',
    status: 'Paid',
  },
  { id: 'INV-3010', customer: 'Lumen Works', region: 'North', status: 'Paid' },
  { id: 'INV-3009', customer: 'Summit Supply', region: 'North', status: null },
  { id: 'INV-3008', customer: 'Harbor & Co.', region: 'East', status: 'Paid' },
  {
    id: 'INV-3007',
    customer: 'Canopy Digital',
    region: 'West',
    status: 'Overdue',
  },
  {
    id: 'INV-3006',
    customer: 'Fieldwork Labs',
    region: 'North',
    status: 'Paid',
  },
  {
    id: 'INV-3005',
    customer: 'Northstar Studio',
    region: 'East',
    status: 'Open',
  },
]

/** The checkbox value of the rows without a status. */
const none = 'none'

/** The picked values, or nothing while the filter is off. */
function pickedValues(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : []
}

/*
 * Compares whole values. The table's own filter finds text inside a value, so
 * "Paid" would also match "Unpaid".
 */
function isPicked(value: string | null, filterValue: unknown): boolean {
  return pickedValues(filterValue).includes(value ?? none)
}

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('id', { header: 'Invoice' }),
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('region', {
    header: 'Region',
    filterFn: (row, _columnId, value) => isPicked(row.region, value),
  }),
  helper.accessorKey('status', {
    header: 'Status',
    filterFn: (row, _columnId, value) => isPicked(row.status, value),
  }),
]

const columnFilters = ref<DataTableColumnFilter[]>([])
const table =
  useTemplateRef<GhostDataTableThemedExposed<Invoice>>('invoiceTable')

function picked(columnId: string): string[] {
  return pickedValues(
    columnFilters.value.find((filter) => filter.id === columnId)?.value,
  )
}

function pick(columnId: string, values: string[]): void {
  // `undefined` removes the filter, so every row comes back.
  table.value?.setColumnFilter(columnId, values.length > 0 ? values : undefined)
}

interface Choice {
  value: string
  label: string
  count: number
}

/** The choices of one column, counted over what the other filters leave. */
function countChoices(columnId: string): Choice[] {
  const { values, missing } = getDataTableFilterChoices(
    invoices,
    columns,
    columnId,
    { columnFilters: columnFilters.value, globalFilter: null },
  )
  const choices = values.map(({ value, count }) => ({
    value: String(value),
    label: String(value),
    count,
  }))
  if (missing > 0) {
    choices.push({ value: none, label: 'No status', count: missing })
  }
  // A picked value stays, also when the other filters leave no row with it.
  // Otherwise nobody could turn it off again.
  for (const value of picked(columnId)) {
    if (choices.some((choice) => choice.value === value)) continue
    const label = value === none ? 'No status' : value
    choices.push({ value, label, count: 0 })
  }
  return choices
}

// Each one runs only while its popover is open and reads it.
const choices = {
  region: computed(() => countChoices('region')),
  status: computed(() => countChoices('status')),
}

const rows = (count: number): string =>
  `${String(count)} ${count === 1 ? 'row' : 'rows'}`

function filterName(columnId: string, label: string): string {
  const values = picked(columnId).map((value) =>
    value === none ? 'no status' : value,
  )
  return [`Filter ${label}`, ...values].join(', ')
}

const hasFilters = computed(() =>
  columnFilters.value.some((filter) => isActiveDataTableFilter(filter.value)),
)
</script>

<template>
  <GhostDataTable
    ref="invoiceTable"
    v-model:column-filters="columnFilters"
    :data="invoices"
    :columns="columns"
    :get-row-id="(row) => row.id"
    size="sm"
    variant="card"
    aria-label="Invoices with counted filters"
  >
    <GhostDataTablePreset
      :columns="columns"
      :header-controls="['region', 'status']"
      :layout-slots="['footer']"
      :show-global-filter="false"
      contain-horizontal
      scroll-label="Counted invoices"
      empty-title="No invoices match both filters"
      :empty-heading-level="2"
    >
      <template #headerControl="{ columnId, label, disabled }">
        <GhostPopover v-if="columnId === 'region' || columnId === 'status'">
          <!-- The name says what is picked, so the filter shows without color. -->
          <GhostPopoverTrigger
            :as="GhostButton"
            :aria-label="filterName(columnId, label)"
            :disabled="disabled"
            :tone="picked(columnId).length > 0 ? 'accent' : 'neutral'"
            :variant="picked(columnId).length > 0 ? 'soft' : 'ghost'"
            icon-only
            size="sm"
          >
            <svg
              data-part="icon"
              aria-hidden="true"
              viewBox="0 0 16 16"
              width="16"
              height="16"
            >
              <path
                d="M2.5 4h11M4.5 8h7M6.5 12h3"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
              />
            </svg>
          </GhostPopoverTrigger>
          <!-- In a portal, so the table's scroll container cannot clip it. -->
          <GhostPopoverContent
            :aria-label="`Filter ${label}`"
            :offset="8"
            placement="bottom-end"
            portal
          >
            <div class="choices">
              <GhostCheckboxGroup
                :model-value="picked(columnId)"
                @update:model-value="pick(columnId, $event)"
              >
                <legend>{{ label }}</legend>
                <label
                  v-for="choice in choices[columnId].value"
                  :key="choice.value"
                  class="choice"
                >
                  <!-- One name for both: "Paid, 4 rows". -->
                  <GhostCheckbox
                    :value="choice.value"
                    :aria-label="`${choice.label}, ${rows(choice.count)}`"
                  />
                  <span>{{ choice.label }}</span>
                  <span class="choice__count" aria-hidden="true">
                    {{ choice.count }}
                  </span>
                </label>
              </GhostCheckboxGroup>
              <!-- Stays in place when it has nothing to do, and keeps focus. -->
              <GhostButton
                class="choices__clear"
                size="sm"
                tone="neutral"
                variant="ghost"
                :aria-disabled="
                  picked(columnId).length === 0 ? 'true' : undefined
                "
                @click="pick(columnId, [])"
              >
                <span>Clear</span>
              </GhostButton>
            </div>
          </GhostPopoverContent>
        </GhostPopover>
      </template>
      <template #id="{ value }">
        <span class="invoice-id">{{ value }}</span>
      </template>
      <template #status="{ value }">
        <span :class="{ 'no-status': value === null }">
          {{ value ?? 'No status' }}
        </span>
      </template>
      <template #footer="{ rowCount }">
        <span role="status">
          {{ rowCount }} {{ rowCount === 1 ? 'invoice' : 'invoices'
          }}{{ hasFilters ? ` of ${invoices.length}` : '' }}
        </span>
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>

<style scoped>
.choices {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  /* Not wider than a phone when the text is large. */
  min-inline-size: min(10rem, 60vw);
}

.choices__clear {
  justify-self: start;
}

.choice {
  align-items: center;
  color: var(--ghost-text-default);
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
}

/* Tabular figures keep the counts aligned down the list. */
.choice__count {
  color: var(--ghost-text-muted);
  font-variant-numeric: tabular-nums;
  margin-inline-start: auto;
}

.no-status {
  color: var(--ghost-text-muted);
}

/* An invoice number never breaks at its hyphen. */
.invoice-id {
  white-space: nowrap;
}
</style>
