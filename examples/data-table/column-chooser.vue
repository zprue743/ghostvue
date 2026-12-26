<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'

import {
  GhostButton,
  GhostCheckbox,
  GhostDataTable,
  GhostDataTablePreset,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  defineDataTableColumns,
  useGhostDataTableColumnLayout,
  type DataTableColumnLayout,
  type DataTableColumnSort,
} from '@ghostvue/themes'
import { GhostVisuallyHidden } from '@ghostvue/vue'

interface Invoice {
  id: string
  customer: string
  status: string
  due: string
  amount: number
}

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('id', { header: 'Invoice' }),
  helper.accessorKey('status', { header: 'Status' }),
  helper.accessorKey('due', { header: 'Due' }),
  helper.accessorKey('amount', { header: 'Amount' }),
]

const invoices: readonly Invoice[] = [
  {
    id: 'INV-2058',
    customer: 'Juniper Health',
    status: 'Open',
    due: '2027-01-06',
    amount: 645.75,
  },
  {
    id: 'INV-2057',
    customer: 'Orbit Analytics',
    status: 'Open',
    due: '2026-12-31',
    amount: 4200,
  },
  {
    id: 'INV-2056',
    customer: 'Lumen Works',
    status: 'Paid',
    due: '2026-12-24',
    amount: 1260,
  },
  {
    id: 'INV-2055',
    customer: 'Summit Supply',
    status: 'Past due',
    due: '2026-12-20',
    amount: 2140,
  },
  {
    id: 'INV-2054',
    customer: 'Harbor & Co.',
    status: 'Paid',
    due: '2026-12-14',
    amount: 980.5,
  },
]

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

const storageKey = 'ghostvue-example:invoice-columns'
const sorting = ref<DataTableColumnSort[]>([{ id: 'amount', desc: true }])

// An empty layout, not `undefined`, means nothing is saved yet. The server
// cannot read browser storage, so the saved layout loads after mount.
const saved = ref<DataTableColumnLayout>({ order: [], hidden: [] })
const { items, visibleColumns, setColumnVisible, moveColumn, resetLayout } =
  useGhostDataTableColumnLayout({
    columns,
    layout: saved,
    onLayoutChange: save,
    // Hiding the column the rows are sorted by would leave their order
    // unexplained, and its sort button could not clear the sort.
    alwaysVisible: () => ['customer', ...sorting.value.map(({ id }) => id)],
  })

function save(next: DataTableColumnLayout): void {
  saved.value = next
  try {
    localStorage.setItem(storageKey, JSON.stringify(next))
  } catch {
    // Without storage the choice lasts until the page closes.
  }
}

function isLayout(value: unknown): value is DataTableColumnLayout {
  if (typeof value !== 'object' || value === null) return false
  if (!('order' in value) || !('hidden' in value)) return false
  return [value.order, value.hidden].every(
    (ids) => Array.isArray(ids) && ids.every((id) => typeof id === 'string'),
  )
}

onMounted(() => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '')
    if (isLayout(stored)) saved.value = stored
  } catch {
    // Nothing usable is stored: keep every column.
  }
})

// Sorting a column also un-hides it for good. Otherwise clearing the sort
// would remove a column that was saved as hidden, with focus on its header.
watch(
  [sorting, saved],
  () => {
    for (const { id } of sorting.value) setColumnVisible(id, true)
  },
  { immediate: true },
)

const status = ref('')

async function move(
  event: MouseEvent,
  id: string,
  toIndex: number,
): Promise<void> {
  const button = event.currentTarget
  if (!moveColumn(id, toIndex)) return
  await nextTick()
  // Moving a list item in the DOM can drop focus from the button inside it.
  if (button instanceof HTMLElement) button.focus()
  const index = items.value.findIndex((item) => item.id === id)
  const label = items.value[index]?.label ?? id
  status.value = `${label}, column ${String(index + 1)} of ${String(items.value.length)}`
}

function reset(): void {
  resetLayout()
  status.value = 'All columns shown in their original order'
}
</script>

<template>
  <GhostDataTable
    v-model:sorting="sorting"
    :data="invoices"
    :columns="columns"
    :get-row-id="(row) => row.id"
    variant="card"
    size="sm"
    aria-label="Invoices with chosen columns"
  >
    <GhostDataTablePreset
      :columns="visibleColumns"
      :layout-slots="['toolbarEnd']"
      search-label="Search invoices"
      contain-horizontal
      scroll-label="Invoices with chosen columns table"
    >
      <template #toolbarEnd>
        <GhostPopover>
          <GhostPopoverTrigger
            :as="GhostButton"
            size="sm"
            tone="neutral"
            variant="outline"
          >
            Columns
          </GhostPopoverTrigger>
          <GhostPopoverContent
            :offset="8"
            placement="bottom-end"
            aria-label="Columns"
          >
            <div class="columns">
              <ol class="columns__list">
                <li
                  v-for="(item, index) in items"
                  :key="item.id"
                  class="columns__item"
                >
                  <label class="columns__label">
                    <GhostCheckbox
                      :model-value="item.visible"
                      :disabled="item.visible && !item.canHide"
                      @update:model-value="
                        setColumnVisible(item.id, $event === true)
                      "
                    />
                    {{ item.label }}
                  </label>
                  <!--
                    aria-disabled, not disabled: a column that reaches the end
                    of the list keeps focus on the button that moved it.
                  -->
                  <GhostButton
                    icon-only
                    size="sm"
                    tone="neutral"
                    variant="ghost"
                    :aria-label="`Move ${item.label} earlier`"
                    :aria-disabled="index === 0 ? 'true' : undefined"
                    @click="move($event, item.id, index - 1)"
                  >
                    <svg
                      data-part="icon"
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      width="16"
                      height="16"
                    >
                      <path
                        d="M8 13V3M4 7l4-4 4 4"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                      />
                    </svg>
                  </GhostButton>
                  <GhostButton
                    icon-only
                    size="sm"
                    tone="neutral"
                    variant="ghost"
                    :aria-label="`Move ${item.label} later`"
                    :aria-disabled="
                      index === items.length - 1 ? 'true' : undefined
                    "
                    @click="move($event, item.id, index + 1)"
                  >
                    <svg
                      data-part="icon"
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      width="16"
                      height="16"
                    >
                      <path
                        d="M8 3v10M4 9l4 4 4-4"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                      />
                    </svg>
                  </GhostButton>
                </li>
              </ol>
              <GhostButton
                size="sm"
                tone="neutral"
                variant="soft"
                @click="reset"
              >
                Reset columns
              </GhostButton>
              <GhostVisuallyHidden role="status">
                {{ status }}
              </GhostVisuallyHidden>
            </div>
          </GhostPopoverContent>
        </GhostPopover>
      </template>
      <template #amount="{ value }">
        <span class="invoice-amount">{{ currency.format(value) }}</span>
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>

<style scoped>
.columns {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  min-inline-size: 15rem;
}

.columns__list {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

.columns__item {
  display: flex;
  align-items: center;
  gap: var(--ghost-space-gap-xs);
}

.columns__label {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--ghost-space-gap-sm);
  font-size: var(--ghost-type-size-sm);
}

/* `aria-disabled` keeps the button focusable; mute its arrow to match. */
.columns__item [aria-disabled='true'] svg {
  opacity: var(--ghost-action-disabled-opacity);
}

/* Tabular figures keep the decimal places aligned down the column. */
.invoice-amount {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
