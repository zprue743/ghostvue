<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostCard,
  GhostInput,
  GhostNumberInput,
  GhostPagination,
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
} from '@ghostvue/themes'

interface Order {
  id: string
  customer: string
}

const customers = [
  'Northstar Studio',
  'Fieldwork Labs',
  'Canopy Digital',
  'Harbor & Co.',
  'Summit Supply',
] as const

// Deterministic local data. A real app fetches one page and the total.
const orders: readonly Order[] = Array.from({ length: 128 }, (_, index) => ({
  id: `ORD-${String(4001 + index)}`,
  customer: customers[index % customers.length] ?? 'Unknown',
}))

const pageSizes = [5, 10, 20, 50] as const

const query = ref('')
const size = ref(5)
const page = ref(4)

const matches = computed(() => {
  const text = query.value.trim().toLowerCase()
  return orders.filter((order) =>
    `${order.id} ${order.customer}`.toLowerCase().includes(text),
  )
})
const total = computed(() => matches.value.length)
const pageCount = computed(() =>
  Math.max(1, Math.ceil(total.value / size.value)),
)

const firstRow = computed(() => (page.value - 1) * size.value)
const visible = computed(() =>
  matches.value.slice(firstRow.value, firstRow.value + size.value),
)
const rangeText = computed(() =>
  total.value === 0
    ? 'No results'
    : `${String(firstRow.value + 1)}–${String(firstRow.value + visible.value.length)} of ${String(total.value)}`,
)

// Stay at the first row the user was looking at, not at the page number.
function setSize(next: number): void {
  const row = firstRow.value
  size.value = next
  page.value = Math.floor(row / next) + 1
}

// The pager shows the last page when the total shrinks, but it does not emit:
// clamp the page where the total changes.
function search(next: string): void {
  query.value = next
  page.value = Math.min(page.value, pageCount.value)
}

function jump(next: number | null | undefined): void {
  if (next != null) page.value = next
}
</script>

<template>
  <GhostCard class="orders">
    <div class="orders__field orders__search">
      <label for="orders-search">Search orders</label>
      <GhostInput
        id="orders-search"
        type="search"
        :model-value="query"
        @update:model-value="search"
      />
    </div>

    <GhostTable contain-horizontal scroll-label="Orders" aria-label="Orders">
      <GhostTableHead>
        <GhostTableRow>
          <GhostTableHeaderCell scope="col">Order</GhostTableHeaderCell>
          <GhostTableHeaderCell scope="col">Customer</GhostTableHeaderCell>
        </GhostTableRow>
      </GhostTableHead>
      <GhostTableBody>
        <GhostTableRow v-for="order in visible" :key="order.id">
          <GhostTableHeaderCell scope="row">{{
            order.id
          }}</GhostTableHeaderCell>
          <GhostTableCell>{{ order.customer }}</GhostTableCell>
        </GhostTableRow>
      </GhostTableBody>
    </GhostTable>

    <template #footer>
      <div class="orders__footer">
        <div class="orders__field">
          <label for="orders-size">Rows per page</label>
          <!-- A Select holds a string, so the size is turned into a number. -->
          <GhostSelect
            :model-value="String(size)"
            @update:model-value="setSize(Number($event))"
          >
            <GhostSelectTrigger id="orders-size" size="sm">
              <GhostSelectValue />
            </GhostSelectTrigger>
            <GhostSelectContent>
              <GhostSelectOption
                v-for="option in pageSizes"
                :key="option"
                :value="String(option)"
              >
                {{ option }}
              </GhostSelectOption>
            </GhostSelectContent>
          </GhostSelect>
        </div>
        <p class="orders__range" role="status">{{ rangeText }}</p>
        <GhostPagination
          v-model="page"
          :page-count="pageCount"
          size="sm"
          aria-label="Order pages"
        />
        <div class="orders__field">
          <label for="orders-page">Go to page</label>
          <GhostNumberInput
            id="orders-page"
            class="orders__page"
            size="sm"
            :model-value="page"
            :min="1"
            :max="pageCount"
            @update:model-value="jump"
          />
        </div>
      </div>
    </template>
  </GhostCard>
</template>

<style scoped>
.orders {
  inline-size: 100%;
  max-inline-size: 44rem;
}

.orders__footer {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-lg);
  justify-content: space-between;
}

.orders__field {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-sm);
}

.orders__search {
  margin-block-end: var(--ghost-space-stack-sm);
}

.orders__page {
  inline-size: 8rem;
}

.orders__range {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  font-variant-numeric: var(--ghost-type-numeric-tabular);
  margin: 0;
}
</style>
