<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'

import {
  GhostButton,
  GhostCheckbox,
  GhostDataTable,
  GhostDataTableColumnResizer,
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
  // The customer names the row, so a screen reader reads it with each value.
  helper.accessorKey('customer', { header: 'Customer', rowHeader: true }),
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
const {
  layout,
  items,
  visibleColumns,
  setColumnVisible,
  setColumnWidths,
  setColumnPinned,
  moveColumn,
  resetLayout,
} = useGhostDataTableColumnLayout({
  columns,
  layout: saved,
  onLayoutChange(next) {
    saved.value = next
    store()
  },
  // Hiding the column the rows are sorted by would leave their order
  // unexplained, and its sort button could not clear the sort.
  alwaysVisible: () => ['customer', ...sorting.value.map(({ id }) => id)],
})

function store(): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved.value))
  } catch {
    // Without storage the choice lasts until the page closes.
  }
}

// A drag brings new widths with every frame. They are shown at once, and
// stored when the handle reports `resizeEnd`.
function showWidths(widths: Record<string, number>): void {
  saved.value = { ...layout.value, widths }
}

// Widths and pins need no check: the helper leaves out what cannot be drawn.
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

const labelOf = (id: string): string =>
  items.value.find((item) => item.id === id)?.label ?? id

/** A column moves only among those pinned to the same edge as itself. */
function canMove(index: number, step: 1 | -1): boolean {
  const neighbor = items.value[index + step]
  return !!neighbor && neighbor.pinned === items.value[index]?.pinned
}

/** Says where a column went. */
async function announcePlace(event: MouseEvent, id: string): Promise<void> {
  const button = event.currentTarget
  await nextTick()
  // Moving a list item in the DOM can drop focus from the button inside it.
  if (button instanceof HTMLElement) button.focus()
  const index = items.value.findIndex((item) => item.id === id)
  const pinned = items.value[index]?.pinned ? ', pinned' : ''
  status.value = `${labelOf(id)}, column ${String(index + 1)} of ${String(items.value.length)}${pinned}`
}

function move(event: MouseEvent, id: string, toIndex: number): void {
  if (moveColumn(id, toIndex)) void announcePlace(event, id)
}

function togglePin(event: MouseEvent, id: string, pinned: boolean): void {
  if (setColumnPinned(id, pinned ? undefined : 'start')) {
    void announcePlace(event, id)
  }
}

const table = useTemplateRef<HTMLElement>('table')

/** The same change as dragging the handle, for people who cannot drag. */
function resize(id: string, change: number): void {
  const widths = { ...layout.value.widths }
  // Until the first change the browser sizes the columns. Every column then
  // keeps the width it has.
  for (const header of table.value?.querySelectorAll<HTMLElement>(
    'th[data-column-id]',
  ) ?? []) {
    widths[header.dataset['columnId'] ?? ''] ??=
      header.getBoundingClientRect().width
  }
  const width = Math.min(600, Math.max(64, (widths[id] ?? 160) + change))
  setColumnWidths({ ...widths, [id]: Math.round(width) })
  status.value = `${labelOf(id)}, ${String(Math.round(width))} pixels wide`
}

function reset(): void {
  resetLayout()
  status.value = 'All columns shown in their original order and width'
}
</script>

<template>
  <div ref="table">
    <GhostDataTable
      v-model:sorting="sorting"
      class="invoices"
      :data="invoices"
      :columns="columns"
      :get-row-id="(row) => row.id"
      variant="card"
      size="sm"
      aria-label="Invoices with chosen columns"
    >
      <GhostDataTablePreset
        :columns="visibleColumns"
        :column-widths="layout.widths"
        :pinned-columns="layout.pinned"
        :header-controls="['customer']"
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
            <GhostPopoverContent placement="bottom-end" aria-label="Columns">
              <div class="columns">
                <div
                  class="columns__scroll"
                  role="region"
                  aria-label="Column list"
                >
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
                      <div class="columns__actions">
                        <!--
                          aria-disabled, not disabled: a column that reaches the
                          end of its group keeps focus on the button that moved it.
                        -->
                        <GhostButton
                          icon-only
                          size="sm"
                          tone="neutral"
                          variant="ghost"
                          :aria-label="`Move ${item.label} earlier`"
                          :aria-disabled="
                            canMove(index, -1) ? undefined : 'true'
                          "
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
                            canMove(index, 1) ? undefined : 'true'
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
                        <GhostButton
                          icon-only
                          size="sm"
                          tone="neutral"
                          variant="ghost"
                          :aria-label="`Make ${item.label} narrower`"
                          :disabled="!item.visible"
                          @click="resize(item.id, -32)"
                          ><svg
                            data-part="icon"
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            width="16"
                            height="16"
                          >
                            <path
                              d="M1 8h5M4 5.5 6.5 8 4 10.5M15 8h-5M12 5.5 9.5 8l2.5 2.5"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="1.5"
                            /></svg
                        ></GhostButton>
                        <GhostButton
                          icon-only
                          size="sm"
                          tone="neutral"
                          variant="ghost"
                          :aria-label="`Make ${item.label} wider`"
                          :disabled="!item.visible"
                          @click="resize(item.id, 32)"
                          ><svg
                            data-part="icon"
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            width="16"
                            height="16"
                          >
                            <path
                              d="M7 8H1.5M4 5.5 1.5 8 4 10.5M9 8h5.5M12 5.5 14.5 8 12 10.5"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="1.5"
                            /></svg
                        ></GhostButton>
                        <GhostButton
                          icon-only
                          size="sm"
                          tone="neutral"
                          variant="ghost"
                          :aria-label="`Pin ${item.label}`"
                          :aria-pressed="item.pinned !== undefined"
                          @click="
                            togglePin(
                              $event,
                              item.id,
                              item.pinned !== undefined,
                            )
                          "
                          ><svg
                            data-part="icon"
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            width="16"
                            height="16"
                          >
                            <path
                              d="M5.5 2.5h5M6.5 2.5v4L4 9.5h8l-2.5-3v-4M8 9.5v4"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="1.5"
                            /></svg
                        ></GhostButton>
                      </div>
                    </li>
                  </ol>
                </div>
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
        <template #headerControl="{ columnId, label, disabled }">
          <GhostDataTableColumnResizer
            :column-id="columnId"
            :label="`Width of ${label}`"
            :widths="layout.widths"
            :min="64"
            :max="600"
            :disabled="disabled"
            @update:widths="showWidths"
            @resize-end="store"
          />
        </template>
        <template #id="{ value }">
          <span class="invoice-id">{{ value }}</span>
        </template>
        <template #amount="{ value }">
          <span class="invoice-amount">{{ currency.format(value) }}</span>
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>
  </div>
</template>

<style scoped>
.columns {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  min-inline-size: 15rem;
}

.columns__scroll {
  max-block-size: 50dvh;
  overflow-y: auto;
  /* Room for focus rings, which the scrolling area would cut off. */
  padding: var(--ghost-focus-ring-width);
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
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ghost-space-gap-xs);
}

.columns__actions {
  display: flex;
  gap: var(--ghost-space-gap-xs);
}

.columns__label {
  display: flex;
  flex: 1 0 auto;
  align-items: center;
  /* Not a flex basis: Firefox and Safari leave that out of the popover's width. */
  min-inline-size: 7rem;
  gap: var(--ghost-space-gap-sm);
  font-size: var(--ghost-type-size-sm);
}

/* In forced colors the button's own pressed look stays. */
@media (forced-colors: none) {
  .columns__item [aria-pressed='true'] {
    color: var(--ghost-text-primary);
    background: var(--ghost-surface-subtle-bg);
  }
}

/* Amounts end on one line, under their heading, so sizes compare at a glance. */
.invoice-amount {
  display: block;
  text-align: end;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.invoices :deep(th[data-column-id='amount']) {
  text-align: end;
}

.invoices :deep(th[data-column-id='amount'] > button) {
  justify-content: flex-end;
}

/* An invoice number never breaks at its hyphen. */
.invoice-id {
  white-space: nowrap;
}
</style>
